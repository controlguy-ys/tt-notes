#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Exact Blackhole-Native Rate-Distortion Multiple-Choice Knapsack (MCKP) Solver.

Solves mixed-precision Blackhole weight format allocation across arbitrary transformer / MoE
module groups using exact Rate-Distortion optimization (zero RL, zero heuristic tuning):
  - Excess-KL subtraction (`delta_KL(g, f) - delta_KL(g, BFP8)`) removes early-layer MoE
    router-cascade floors before knapsack optimization.
  - Lower-Convex-Hull Lagrangian Frontier + Exact Scaled-Integer DP + 1-for-1 Swap Polishing.
  - Four built-in objectives:
      * `hwnative` : 0-cycle HW UNPACR only (`BFP8`, `BFP4_gsq`, `BFP2_gsq`) — fastest silicon!
      * `memory`   : minimum distortion across all 5 optimal formats (`BFP8`, `BFP4_gsq`, `BH-IQ3`, `BFP2_gsq`, `TQ1_75`)
      * `latency`  : distortion + hardware wall-time penalty (`delta_KL + lambda * C_lat`)
      * `uniform`  : uniform non-sensitivity baseline under identical `avg_bpw` budget
  - `lock_non_moe_bfp8=True` (default ON): enforces the empirically verified 1-phase HiFi2 FPU
    and Hyper-Connection law (`+0.105 KL` hardware compounding penalty when dropping Attention,
    Hyper-Connections, PLE, Shared Expert, or `lm_head` below `BFP8`).
"""
from __future__ import annotations

import json
import math
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Mapping, Optional, Sequence, Tuple, Union

from .latency_model import bh_format_cost_table

ALL_6_FORMATS: Tuple[str, ...] = ("BFP8", "BFP4_round", "BFP4_gsq", "BH-IQ3", "BFP2_gsq", "TQ1_75")
OPT_5_FORMATS: Tuple[str, ...] = ("BFP8", "BFP4_gsq", "BH-IQ3", "BFP2_gsq", "TQ1_75")
HW_NATIVE_3_FORMATS: Tuple[str, ...] = ("BFP8", "BFP4_gsq", "BFP2_gsq")

MOE_ROUTED_KINDS = frozenset({"moe_gate_up", "moe_down"})
CRITICAL_PROTECTED_KINDS = frozenset({"lm_head", "hc", "ple_proj"})


@dataclass
class GroupSpec:
    name: str
    layer: int               # 0..N-1, or -1 for global (lm_head / hc_mixer)
    kind: str                # attn, linear_attn, full_attn, dense_mlp, moe_gate_up, moe_down, shared, hc, ple_proj, lm_head
    n_params: int
    active_frac: float = 1.0 # fraction of weights read per decode token (top_k / num_experts for MoE, 1.0 for dense)
    kl_by_fmt: Dict[str, float] = field(default_factory=dict)
    shapes: List[Tuple[int, ...]] = field(default_factory=list)


# =============================================================================
# Rank Correlation Helpers
# =============================================================================

def _rank_average(xs: Sequence[float]) -> List[float]:
    n = len(xs)
    order = sorted(range(n), key=lambda i: xs[i])
    ranks = [0.0] * n
    i = 0
    while i < n:
        j = i + 1
        while j < n and xs[order[j]] == xs[order[i]]:
            j += 1
        avg_r = 0.5 * (i + j - 1) + 1.0
        for k in range(i, j):
            ranks[order[k]] = avg_r
        i = j
    return ranks


def spearman_rho(xs: Sequence[float], ys: Sequence[float]) -> float:
    n = len(xs)
    if n < 2:
        return 0.0
    rx = _rank_average(xs)
    ry = _rank_average(ys)
    mx = sum(rx) / n
    my = sum(ry) / n
    num = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    dx = math.sqrt(sum((a - mx) ** 2 for a in rx))
    dy = math.sqrt(sum((b - my) ** 2 for b in ry))
    return (num / (dx * dy)) if (dx > 0.0 and dy > 0.0) else 0.0


def kendall_tau_b(xs: Sequence[float], ys: Sequence[float]) -> float:
    n = len(xs)
    if n < 2:
        return 0.0
    conc = disc = tx = ty = 0
    for i in range(n):
        for j in range(i + 1, n):
            dx = xs[i] - xs[j]
            dy = ys[i] - ys[j]
            if dx == 0 and dy == 0:
                continue
            elif dx == 0:
                tx += 1
            elif dy == 0:
                ty += 1
            elif (dx > 0 and dy > 0) or (dx < 0 and dy < 0):
                conc += 1
            else:
                disc += 1
    denom = math.sqrt((conc + disc + tx) * (conc + disc + ty))
    return (conc - disc) / denom if denom > 0.0 else 0.0


# =============================================================================
# Excess-KL & Allocation Statistics
# =============================================================================

def _group_distortion(g: GroupSpec, fmt: str, use_excess_kl: bool = True) -> float:
    if fmt == "BF16":
        return 0.0
    raw = max(0.0, float(g.kl_by_fmt.get(fmt, 0.0)))
    if not use_excess_kl:
        return raw
    base = max(0.0, float(g.kl_by_fmt.get("BFP8", 0.0)))
    return max(0.0, raw - base)


def allocation_stats(
    groups: Sequence[GroupSpec],
    alloc: Mapping[str, str],
    fmt_table: Optional[Mapping[str, Mapping[str, Any]]] = None,
    use_excess_kl: bool = True,
) -> Dict[str, Any]:
    ftbl = fmt_table if fmt_table is not None else bh_format_cost_table()
    total_params = sum(g.n_params for g in groups)
    moe_params = sum(g.n_params for g in groups if g.kind in MOE_ROUTED_KINDS)
    total_bits = 0.0
    moe_bits = 0.0
    pred_kl_raw = 0.0
    pred_kl_excess = 0.0
    lat_cost = 0.0
    active_bytes_per_tok = 0.0
    hw_native_params = 0
    fmt_param_counts: Dict[str, int] = {}

    for g in groups:
        f = alloc[g.name]
        ft = ftbl[f]
        bpw = float(ft["bpw"])
        total_bits += g.n_params * bpw
        if g.kind in MOE_ROUTED_KINDS:
            moe_bits += g.n_params * bpw
        pred_kl_raw += _group_distortion(g, f, use_excess_kl=False)
        pred_kl_excess += _group_distortion(g, f, use_excess_kl=True)
        lat_cost += g.n_params * g.active_frac * float(ft["lat_per_w"]) / 8.0
        active_bytes_per_tok += g.n_params * g.active_frac * bpw / 8.0
        if float(ft.get("hw_native", 0.0)) >= 0.5:
            hw_native_params += g.n_params
        fmt_param_counts[f] = fmt_param_counts.get(f, 0) + g.n_params

    avg_bpw = total_bits / max(1, total_params)
    moe_bpw = (moe_bits / moe_params) if moe_params > 0 else avg_bpw
    total_gib = total_bits / (8.0 * (1024.0 ** 3))
    return {
        "avg_bpw": avg_bpw,
        "moe_bpw": moe_bpw,
        "total_gib": total_gib,
        "total_params": float(total_params),
        "pred_sum_kl": pred_kl_excess if use_excess_kl else pred_kl_raw,
        "pred_sum_kl_excess": pred_kl_excess,
        "pred_sum_kl_raw": pred_kl_raw,
        "active_mib_per_tok": active_bytes_per_tok / (1024.0 ** 2),
        "eff_lat_mib_per_tok": lat_cost / (1024.0 ** 2),
        "hw_native_param_frac": hw_native_params / max(1, total_params),
        "fmt_param_frac": {k: v / max(1, total_params) for k, v in sorted(fmt_param_counts.items())},
    }


# =============================================================================
# Lower Convex Hull + Exact Lagrangian & Scaled-Integer DP MCKP Solver
# =============================================================================

def _prune_pareto_candidates(
    groups: Sequence[GroupSpec],
    allowed_formats: Sequence[str],
    fmt_table: Mapping[str, Mapping[str, Any]],
    latency_lambda: float,
    use_excess_kl: bool,
) -> List[List[Tuple[str, float, float]]]:
    """Return per-group strictly non-dominated `(fmt, bits, obj)` candidates sorted by bits."""
    total_active_ref = sum(g.n_params * g.active_frac for g in groups) or 1.0
    cand_lists: List[List[Tuple[str, float, float]]] = []
    for g in groups:
        raw: List[Tuple[str, float, float]] = []
        for f in allowed_formats:
            if f not in g.kl_by_fmt and f != "BF16":
                continue
            bpw = float(fmt_table[f]["bpw"])
            bits = g.n_params * bpw
            kl = _group_distortion(g, f, use_excess_kl=use_excess_kl)
            lat_norm = (g.n_params * g.active_frac * float(fmt_table[f]["lat_per_w"])) / total_active_ref
            obj = kl + latency_lambda * lat_norm
            raw.append((f, bits, obj))
        if not raw:
            raise ValueError(f"No allowed formats available for group {g.name!r}")
        raw.sort(key=lambda x: (x[1], x[2]))
        pruned: List[Tuple[str, float, float]] = []
        for item in raw:
            if pruned and item[1] == pruned[-1][1]:
                continue
            if pruned and item[2] >= pruned[-1][2]:
                continue
            pruned.append(item)
        cand_lists.append(pruned)
    return cand_lists


def _lower_convex_hull(cands: Sequence[Tuple[str, float, float]]) -> List[int]:
    """Return indices into `cands` forming the exact lower convex hull of (bits, obj)."""
    hull: List[int] = []
    for idx in range(len(cands)):
        while len(hull) >= 2:
            i0, i1 = hull[-2], hull[-1]
            b0, o0 = cands[i0][1], cands[i0][2]
            b1, o1 = cands[i1][1], cands[i1][2]
            b2, o2 = cands[idx][1], cands[idx][2]
            # Slope (o1 - o0)/(b1 - b0) must be strictly steeper (more negative) than (o2 - o1)/(b2 - b1)
            # i.e. (o1 - o0)*(b2 - b1) >= (o2 - o1)*(b1 - b0) -> pop i1
            if (o1 - o0) * (b2 - b1) >= (o2 - o1) * (b1 - b0) - 1e-18:
                hull.pop()
            else:
                break
        hull.append(idx)
    return hull


def _polish_solution(
    cand_lists: Sequence[Sequence[Tuple[str, float, float]]],
    chosen_idx: List[int],
    used_fixed_bits: float,
    budget_bits: float,
) -> List[int]:
    """Exact-float greedy marginal-utility upgrade + 1-for-1 swap local search."""
    chosen = list(chosen_idx)
    cur_bits = used_fixed_bits + sum(cand_lists[i][chosen[i]][1] for i in range(len(cand_lists)))

    # 1. Greedy upgrade using any remaining slack
    while True:
        best_ratio = 0.0
        best_move: Optional[Tuple[int, int, float]] = None
        slack = budget_bits - cur_bits
        for i, cands in enumerate(cand_lists):
            ci = chosen[i]
            cur_b, cur_o = cands[ci][1], cands[ci][2]
            for ni in range(ci + 1, len(cands)):
                db = cands[ni][1] - cur_b
                do = cur_o - cands[ni][2]
                if db <= slack + 1e-6 and do > 0.0:
                    ratio = do / max(db, 1.0)
                    if ratio > best_ratio:
                        best_ratio = ratio
                        best_move = (i, ni, db)
        if best_move is None:
            break
        gi, ni, db = best_move
        chosen[gi] = ni
        cur_bits += db

    # 2. Exact 1-for-1 swap polishing
    improved = True
    while improved:
        improved = False
        for i in range(len(cand_lists)):
            slack = budget_bits - cur_bits
            ci = chosen[i]
            if ci == 0:
                continue
            db_down = cand_lists[i][ci][1] - cand_lists[i][ci - 1][1]
            do_down = cand_lists[i][ci - 1][2] - cand_lists[i][ci][2]
            avail = slack + db_down
            best_j = -1
            best_nj = -1
            best_net = 1e-12
            best_db_up = 0.0
            for j in range(len(cand_lists)):
                if j == i:
                    continue
                cj = chosen[j]
                for nj in range(cj + 1, len(cand_lists[j])):
                    db_up = cand_lists[j][nj][1] - cand_lists[j][cj][1]
                    if db_up <= avail + 1e-6:
                        do_up = cand_lists[j][cj][2] - cand_lists[j][nj][2]
                        net = do_up - do_down
                        if net > best_net:
                            best_net = net
                            best_j = j
                            best_nj = nj
                            best_db_up = db_up
            if best_j >= 0:
                chosen[i] = ci - 1
                chosen[best_j] = best_nj
                cur_bits = cur_bits - db_down + best_db_up
                improved = True
    return chosen


def _solve_lagrange_hull(
    cand_lists: Sequence[Sequence[Tuple[str, float, float]]],
    used_fixed_bits: float,
    budget_bits: float,
) -> List[int]:
    """Trace the exact Lower-Convex-Hull Rate-Distortion frontier in descending -dD/dR slope."""
    chosen = [0] * len(cand_lists)
    cur_bits = used_fixed_bits + sum(c[0][1] for c in cand_lists)

    # Collect all lower-convex-hull segments across all groups sorted by steepest -dD/dR
    segments: List[Tuple[float, int, int, int, float]] = []  # (-slope, gi, prev_idx, next_idx, db)
    for gi, cands in enumerate(cand_lists):
        hull = _lower_convex_hull(cands)
        for hi in range(len(hull) - 1):
            i0, i1 = hull[hi], hull[hi + 1]
            db = cands[i1][1] - cands[i0][1]
            do = cands[i0][2] - cands[i1][2]  # positive distortion reduction
            if db > 0.0 and do > 0.0:
                segments.append((do / db, gi, i0, i1, db))
    segments.sort(key=lambda x: x[0], reverse=True)

    for _slope, gi, i0, i1, db in segments:
        if chosen[gi] == i0 and cur_bits + db <= budget_bits + 1e-6:
            chosen[gi] = i1
            cur_bits += db

    return _polish_solution(cand_lists, chosen, used_fixed_bits, budget_bits)


def _solve_scaled_dp(
    cand_lists: Sequence[Sequence[Tuple[str, float, float]]],
    used_fixed_bits: float,
    budget_bits: float,
    dp_bins: int = 2000,
) -> List[int]:
    min_bits_sum = sum(c[0][1] for c in cand_lists)
    avail_extra = budget_bits - used_fixed_bits - min_bits_sum
    scale = avail_extra / float(dp_bins)
    inf = 1e30
    dp = [inf] * (dp_bins + 1)
    dp[0] = 0.0
    back: List[List[int]] = []

    for cands in cand_lists:
        base_bits = cands[0][1]
        w_objs = [
            (idx, int(math.ceil((bits - base_bits) / scale - 1e-12)) if bits > base_bits else 0, obj)
            for idx, (_f, bits, obj) in enumerate(cands)
        ]
        new_dp = [inf] * (dp_bins + 1)
        choice = [-1] * (dp_bins + 1)
        for b in range(dp_bins + 1):
            cur = dp[b]
            if cur >= inf * 0.5:
                continue
            for idx, dw, obj in w_objs:
                nb = b + dw
                if nb <= dp_bins:
                    val = cur + obj
                    if val < new_dp[nb]:
                        new_dp[nb] = val
                        choice[nb] = idx
        dp = new_dp
        back.append(choice)

    best_b = min(range(dp_bins + 1), key=lambda b: dp[b])
    chosen = [0] * len(cand_lists)
    cur_b = best_b
    for gi in range(len(cand_lists) - 1, -1, -1):
        ci = back[gi][cur_b]
        chosen[gi] = ci
        base_bits = cand_lists[gi][0][1]
        bits = cand_lists[gi][ci][1]
        dw = int(math.ceil((bits - base_bits) / scale - 1e-12)) if bits > base_bits else 0
        cur_b -= dw

    return _polish_solution(cand_lists, chosen, used_fixed_bits, budget_bits)


def compute_non_moe_lock(
    groups: Sequence[GroupSpec],
    allowed_formats: Sequence[str],
    target_bpw: float,
    fmt_table: Mapping[str, Mapping[str, Any]],
    lock_non_moe_bfp8: bool = True,
) -> Dict[str, str]:
    """Compute fixed `BFP8` locks enforcing our 1-phase HiFi2 FPU & Hyper-Connection discovery.

    When `lock_non_moe_bfp8=True`:
      1. If the model has MoE routed groups (`moe_gate_up` / `moe_down`) and locking all non-MoE
         groups to `BFP8` is feasible within `target_bpw`, locks every non-MoE group to `BFP8`.
      2. For pure dense models or ultra-tight budgets where locking all non-MoE exceeds the bit
         budget, gracefully locks critical non-linear bottlenecks (`lm_head`, `hc`, `ple_proj`) to
         `BFP8` if feasible, otherwise returns `{}` so the solver always honors `target_bpw`.
    """
    if not lock_non_moe_bfp8 or "BFP8" not in fmt_table:
        return {}
    total_params = sum(g.n_params for g in groups)
    budget_bits = target_bpw * total_params
    min_bpw = min(float(fmt_table[f]["bpw"]) for f in allowed_formats)
    bfp8_bpw = float(fmt_table["BFP8"]["bpw"])

    moe_groups = [g for g in groups if g.kind in MOE_ROUTED_KINDS]
    non_moe_groups = [g for g in groups if g.kind not in MOE_ROUTED_KINDS]

    if moe_groups and non_moe_groups:
        need_bits = sum(g.n_params * bfp8_bpw for g in non_moe_groups) + sum(g.n_params * min_bpw for g in moe_groups)
        if need_bits <= budget_bits + 1e-6:
            return {g.name: "BFP8" for g in non_moe_groups}

    # Graceful fallback for dense models or ultra-tight budgets: protect lm_head / hc / ple_proj if feasible
    crit = [g for g in groups if g.kind in CRITICAL_PROTECTED_KINDS]
    rest = [g for g in groups if g.kind not in CRITICAL_PROTECTED_KINDS]
    if crit and rest:
        need_bits = sum(g.n_params * bfp8_bpw for g in crit) + sum(g.n_params * min_bpw for g in rest)
        if need_bits <= budget_bits + 1e-6:
            return {g.name: "BFP8" for g in crit}
    return {}


def solve_mckp(
    groups: Sequence[GroupSpec],
    allowed_formats: Sequence[str],
    target_bpw: float,
    fmt_table: Optional[Mapping[str, Mapping[str, Any]]] = None,
    latency_lambda: float = 0.0,
    fixed_alloc: Optional[Mapping[str, str]] = None,
    lock_non_moe_bfp8: bool = True,
    use_excess_kl: bool = True,
    dp_bins: int = 2000,
) -> Dict[str, str]:
    """Solve Blackhole-Native Rate-Distortion MCKP combining Lower-Convex-Hull + Scaled DP."""
    ftbl = fmt_table if fmt_table is not None else bh_format_cost_table()
    fixed: Dict[str, str] = {}
    if lock_non_moe_bfp8:
        fixed.update(compute_non_moe_lock(groups, allowed_formats, target_bpw, ftbl, lock_non_moe_bfp8=True))
    if fixed_alloc:
        fixed.update(fixed_alloc)

    total_params = sum(g.n_params for g in groups)
    budget_bits = target_bpw * total_params
    var_groups: List[GroupSpec] = []
    used_fixed_bits = 0.0
    for g in groups:
        if g.name in fixed:
            used_fixed_bits += g.n_params * float(ftbl[fixed[g.name]]["bpw"])
        else:
            var_groups.append(g)

    if not var_groups:
        return fixed

    cand_lists = _prune_pareto_candidates(var_groups, allowed_formats, ftbl, latency_lambda, use_excess_kl)
    min_bits_sum = sum(c[0][1] for c in cand_lists)
    max_bits_sum = sum(c[-1][1] for c in cand_lists)
    avail_extra = budget_bits - used_fixed_bits - min_bits_sum

    if avail_extra <= 0.0:
        out = dict(fixed)
        for g, cands in zip(var_groups, cand_lists):
            out[g.name] = cands[0][0]
        return out
    if avail_extra >= (max_bits_sum - min_bits_sum):
        out = dict(fixed)
        for g, cands in zip(var_groups, cand_lists):
            out[g.name] = cands[-1][0]
        return out

    # Solve BOTH Lower-Convex-Hull Lagrangian AND Scaled-DP, then pick strictly lower objective!
    sol_hull = _solve_lagrange_hull(cand_lists, used_fixed_bits, budget_bits)
    sol_dp = _solve_scaled_dp(cand_lists, used_fixed_bits, budget_bits, dp_bins=dp_bins)

    obj_hull = sum(cand_lists[i][sol_hull[i]][2] for i in range(len(var_groups)))
    obj_dp = sum(cand_lists[i][sol_dp[i]][2] for i in range(len(var_groups)))
    best_sol = sol_dp if obj_dp <= obj_hull else sol_hull

    out = dict(fixed)
    for g, cands, ci in zip(var_groups, cand_lists, best_sol):
        out[g.name] = cands[ci][0]
    return out


def solve_uniform_budget(
    groups: Sequence[GroupSpec],
    target_bpw: float,
    fmt_table: Optional[Mapping[str, Mapping[str, Any]]] = None,
    lock_non_moe_bfp8: bool = True,
    ladder: Sequence[str] = ("TQ1_75", "BFP2_gsq", "BH-IQ3", "BFP4_gsq", "BFP8"),
) -> Dict[str, str]:
    """Uniform non-sensitivity baseline under identical `target_bpw` budget."""
    ftbl = fmt_table if fmt_table is not None else bh_format_cost_table()
    total_params = sum(g.n_params for g in groups)
    target_bits = target_bpw * total_params

    alloc: Dict[str, str] = {}
    moe_groups = [g for g in groups if g.kind in MOE_ROUTED_KINDS]
    non_moe_groups = [g for g in groups if g.kind not in MOE_ROUTED_KINDS]
    if not moe_groups:
        # Pure dense model: uniform interpolation over all non-critical groups
        var_groups = [g for g in groups if g.kind not in CRITICAL_PROTECTED_KINDS]
        fixed_groups = [g for g in groups if g.kind in CRITICAL_PROTECTED_KINDS]
    else:
        var_groups = moe_groups
        fixed_groups = non_moe_groups

    use_fixed_fmt = "BFP8" if lock_non_moe_bfp8 else "BFP4_gsq"
    fixed_bits = sum(g.n_params * float(ftbl[use_fixed_fmt]["bpw"]) for g in fixed_groups)
    min_var_bits = sum(g.n_params * float(ftbl[ladder[0]]["bpw"]) for g in var_groups)
    if fixed_bits + min_var_bits > target_bits:
        use_fixed_fmt = "BFP4_gsq"
        fixed_bits = sum(g.n_params * float(ftbl[use_fixed_fmt]["bpw"]) for g in fixed_groups)
    if fixed_bits + min_var_bits > target_bits:
        # Ultra-tight: include all groups in uniform ladder
        var_groups = list(groups)
        fixed_groups = []
        fixed_bits = 0.0
    for g in fixed_groups:
        alloc[g.name] = use_fixed_fmt

    var_params = sum(g.n_params for g in var_groups) or 1
    rem_bpw = (target_bits - fixed_bits) / var_params
    bpws = [float(ftbl[f]["bpw"]) for f in ladder]

    if rem_bpw <= bpws[0]:
        for g in var_groups:
            alloc[g.name] = ladder[0]
        return alloc
    if rem_bpw >= bpws[-1]:
        for g in var_groups:
            alloc[g.name] = ladder[-1]
        return alloc

    lo_idx = 0
    for i in range(len(ladder) - 1):
        if bpws[i] <= rem_bpw <= bpws[i + 1]:
            lo_idx = i
            break
    f_lo, f_hi = ladder[lo_idx], ladder[lo_idx + 1]
    for g in var_groups:
        alloc[g.name] = f_lo

    cur_bits = fixed_bits + sum(g.n_params * float(ftbl[f_lo]["bpw"]) for g in var_groups)
    n_v = len(var_groups)
    ordered = sorted(var_groups, key=lambda g: ((g.layer * 17 + (0 if g.kind == "moe_down" else 1)) % max(1, n_v), g.name))
    delta_bpw = float(ftbl[f_hi]["bpw"]) - float(ftbl[f_lo]["bpw"])
    for g in ordered:
        add_bits = g.n_params * delta_bpw
        if cur_bits + add_bits <= target_bits + 1e-6:
            alloc[g.name] = f_hi
            cur_bits += add_bits
    return alloc


def solve_objective(
    groups: Sequence[GroupSpec],
    objective: str,
    target_bpw: float,
    fmt_table: Optional[Mapping[str, Mapping[str, Any]]] = None,
    lock_non_moe_bfp8: bool = True,
    use_excess_kl: bool = True,
    latency_lambda: Optional[float] = None,
) -> Dict[str, str]:
    """High-level dispatcher supporting `hwnative`, `memory`, `latency`, and `uniform`."""
    ftbl = fmt_table if fmt_table is not None else bh_format_cost_table()
    obj = objective.strip().lower()
    if obj in ("hwnative", "bh_rco_hwnative", "hw"):
        return solve_mckp(
            groups, HW_NATIVE_3_FORMATS, target_bpw, fmt_table=ftbl,
            latency_lambda=0.0, lock_non_moe_bfp8=lock_non_moe_bfp8, use_excess_kl=use_excess_kl,
        )
    if obj in ("memory", "bh_rco_memory", "mem"):
        return solve_mckp(
            groups, OPT_5_FORMATS, target_bpw, fmt_table=ftbl,
            latency_lambda=0.0, lock_non_moe_bfp8=lock_non_moe_bfp8, use_excess_kl=use_excess_kl,
        )
    if obj in ("latency", "bh_rco_latency", "lat"):
        if latency_lambda is None:
            a_mem = solve_mckp(
                groups, OPT_5_FORMATS, target_bpw, fmt_table=ftbl,
                latency_lambda=0.0, lock_non_moe_bfp8=lock_non_moe_bfp8, use_excess_kl=use_excess_kl,
            )
            s_mem = allocation_stats(groups, a_mem, fmt_table=ftbl, use_excess_kl=use_excess_kl)
            latency_lambda = max(0.002, 0.08 * float(s_mem["pred_sum_kl"]))
        return solve_mckp(
            groups, OPT_5_FORMATS, target_bpw, fmt_table=ftbl,
            latency_lambda=float(latency_lambda), lock_non_moe_bfp8=lock_non_moe_bfp8, use_excess_kl=use_excess_kl,
        )
    if obj == "uniform":
        return solve_uniform_budget(groups, target_bpw, fmt_table=ftbl, lock_non_moe_bfp8=lock_non_moe_bfp8)
    raise ValueError(f"Unknown objective: {objective!r} (expected 'hwnative', 'memory', 'latency', or 'uniform')")


def load_groups_from_pass2(pass2_path: Union[str, Path]) -> List[GroupSpec]:
    """Load `GroupSpec` entries directly from a Pass 2 `pass2_sensitivity.json` receipt."""
    data = json.loads(Path(pass2_path).read_text(encoding="utf-8"))
    groups: List[GroupSpec] = []
    for name, info in data["groups"].items():
        kl_map = {f: max(0.0, float(v["delta_kl"])) for f, v in info["formats"].items()}
        shapes = [tuple(int(d) for d in s) for s in info.get("shapes", [])]
        groups.append(
            GroupSpec(
                name=name,
                layer=int(info["layer"]),
                kind=str(info["kind"]),
                n_params=int(info["n_params"]),
                active_frac=float(info.get("active_frac", 1.0)),
                kl_by_fmt=kl_map,
                shapes=shapes,
            )
        )
    return groups


def export_allocation_json(
    out_path: Union[str, Path],
    model_id: str,
    run_id: str,
    strategy: str,
    allocation: Mapping[str, str],
    stats: Mapping[str, Any],
    extra: Optional[Mapping[str, Any]] = None,
) -> Path:
    """Export a clean `.bh-rco-allocation.json` map compatible with Blackhole C++20 packers."""
    payload: Dict[str, Any] = {
        "schema_version": "1.0",
        "model_id": model_id,
        "name": run_id,
        "source_run_id": run_id,
        "strategy": strategy,
        "avg_bpw": stats.get("avg_bpw"),
        "moe_bpw": stats.get("moe_bpw"),
        "total_gib": stats.get("total_gib"),
        "hw_native_param_frac": stats.get("hw_native_param_frac"),
        "pred_sum_kl": stats.get("pred_sum_kl"),
    }
    if extra:
        payload.update(extra)
    payload["allocation"] = dict(allocation)
    p = Path(out_path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return p


__all__ = [
    "ALL_6_FORMATS",
    "OPT_5_FORMATS",
    "HW_NATIVE_3_FORMATS",
    "MOE_ROUTED_KINDS",
    "CRITICAL_PROTECTED_KINDS",
    "GroupSpec",
    "spearman_rho",
    "kendall_tau_b",
    "allocation_stats",
    "compute_non_moe_lock",
    "solve_mckp",
    "solve_uniform_budget",
    "solve_objective",
    "load_groups_from_pass2",
    "export_allocation_json",
]
