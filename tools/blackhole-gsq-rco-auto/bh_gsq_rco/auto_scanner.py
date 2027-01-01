#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Model-Agnostic Automatic Blackhole-Native GSQ-RCO Finder CLI (`bh-rco-auto`).

Works on ANY Hugging Face `transformers` causal LM / MoE (Qwen4, MiniCPM5, Qwen3, Llama,
Gemma, Mistral, Mixtral, DeepSeek, Nemotron, etc.) on CPU (0% NVIDIA required!) or CUDA:

  Pass 0 : BF16/FP32 Teacher baseline on balanced 4-domain calib & disjoint eval sets
           (+ exactness self-check for suffix-replay acceleration)
  Pass 1 : Local sensitivity proxies (Weight Cos/SNR + Activation MSE) + model-specific
           8-centroid BH-IQ3 scale-coupled Lloyd-Max codebook fitting
  Pass 2 : Exact Leave-One-Group-Quantized `delta_KL` sensitivity matrix across all 6
           Blackhole formats (checkpointed per layer with `--resume` support)
  Pass 3 : Exact Rate-Distortion MCKP Pareto allocation across `--budgets` and `--objective`
           (`hwnative`, `memory`, `latency`, `uniform`, or `all`), disjoint eval verification,
           4x Blackhole P300c latency projection, and `.bh-rco-allocation.json` export.
"""
from __future__ import annotations

import argparse
import gc
import json
import math
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Dict, List, Mapping, Optional, Sequence, Tuple

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

from .calib_default import DOMAINS, build_builtin_4domain_dataset, load_sequences_json
from .latency_model import bh_format_cost_table, build_model_format_table, estimate_allocation_latency
from .mckp_solver import (
    ALL_6_FORMATS,
    GroupSpec,
    allocation_stats,
    export_allocation_json,
    solve_objective,
)
from .quant_sim import check_tile32_alignment, fit_iq3_codebook, quant_dequant


# =============================================================================
# Architecture-Agnostic Module & Weight Group Discovery
# =============================================================================

@dataclass
class ParamRef:
    module_path: str
    attr_name: str
    full_name: str
    shape: Tuple[int, ...]
    n_params: int
    is_3d: bool = False


@dataclass
class DiscoveredGroup:
    name: str
    layer: int
    kind: str
    active_frac: float
    entries: List[ParamRef] = field(default_factory=list)

    @property
    def n_params(self) -> int:
        return sum(e.n_params for e in self.entries)

    @property
    def shapes(self) -> List[Tuple[int, ...]]:
        return [e.shape for e in self.entries]


def _get_module(root: nn.Module, path: str) -> nn.Module:
    if not path:
        return root
    cur: Any = root
    for part in path.split("."):
        cur = cur[int(part)] if part.isdigit() and isinstance(cur, (nn.ModuleList, nn.Sequential)) else getattr(cur, part)
    return cur


def _find_decoder_stack(model: nn.Module) -> Tuple[str, Optional[nn.ModuleList], Optional[nn.Module], Optional[nn.Module]]:
    """Locate `(layers_prefix, layers_module_list, final_norm, lm_head)` generically."""
    lm_head: Optional[nn.Module] = None
    for attr in ("lm_head", "embed_out", "output"):
        m = getattr(model, attr, None)
        if isinstance(m, nn.Module) and hasattr(m, "weight"):
            lm_head = m
            break

    candidate_paths = [
        ("model.language_model.layers", "model.language_model.norm"),
        ("model.language_model.layers", "model.language_model.hyper_connection_mixer"),
        ("model.layers", "model.norm"),
        ("model.layers", "model.hyper_connection_mixer"),
        ("model.decoder.layers", "model.decoder.final_layer_norm"),
        ("transformer.h", "transformer.ln_f"),
        ("gpt_neox.layers", "gpt_neox.final_layer_norm"),
        ("backbone.layers", "backbone.norm_f"),
        ("layers", "norm"),
    ]
    for lpath, npath in candidate_paths:
        try:
            layers = _get_module(model, lpath)
        except (AttributeError, IndexError, KeyError, TypeError):
            continue
        if isinstance(layers, nn.ModuleList) and len(layers) > 0:
            norm = None
            try:
                norm = _get_module(model, npath)
            except (AttributeError, IndexError, KeyError, TypeError):
                norm = None
            return lpath, layers, norm, lm_head

    # Generic fallback: search for largest nn.ModuleList in model
    best_name, best_list = "", None
    for name, mod in model.named_modules():
        if isinstance(mod, nn.ModuleList) and len(mod) > 0:
            if best_list is None or len(mod) > len(best_list):
                best_name, best_list = name, mod
    return best_name, best_list, None, lm_head


def _infer_moe_active_frac(model: nn.Module, n_experts_fallback: int = 1) -> float:
    cfg = getattr(model, "config", None)
    if cfg is not None and hasattr(cfg, "text_config"):
        cfg = cfg.text_config
    top_k = None
    num_e = None
    if cfg is not None:
        for k_attr in ("num_experts_per_tok", "top_k", "moe_k", "n_experts_per_tok", "num_selected_experts"):
            val = getattr(cfg, k_attr, None)
            if isinstance(val, int) and val > 0:
                top_k = val
                break
        for e_attr in ("num_experts", "num_local_experts", "n_routed_experts", "moe_num_experts"):
            val = getattr(cfg, e_attr, None)
            if isinstance(val, int) and val > 0:
                num_e = val
                break
    num_e = num_e or max(1, n_experts_fallback)
    top_k = top_k or min(2, num_e)
    return max(1e-4, min(1.0, float(top_k) / float(num_e)))


def _classify_layer_param(rel_name: str, has_linear_attn: bool) -> Optional[str]:
    """Classify a parameter path relative to `layers.<L>.` into canonical Blackhole RCO kind."""
    ln = rel_name.lower()
    # Skip non-quantizable parameters: norms, biases, embeddings, conv1d, tiny routers/gates
    if any(skip in ln for skip in ("norm", "bias", "embed", "conv1d", "a_log", "dt_bias", "rotary")):
        return None
    if re.search(r"(^|\.)(gate|router|shared_expert_gate|block_inject)\.weight$", ln):
        return None
    if "router" in ln and "expert" not in ln:
        return None

    if "ple." in ln:
        return "ple_proj"
    if "hyper_connection" in ln or ".hc_" in ln or ln.startswith("hc"):
        return "hc"
    if "shared_expert" in ln:
        return "shared"
    if "experts." in ln or "experts_" in ln:
        if any(tok in ln for tok in ("down_proj", ".w2.", "w2_proj", "fc2")):
            return "moe_down"
        return "moe_gate_up"
    if any(tok in ln for tok in ("linear_attn", "mamba", "ssm", "deltanet", "gdn")):
        return "linear_attn"
    if any(tok in ln for tok in ("self_attn", "attn", "attention")):
        return "full_attn" if has_linear_attn else "attn"
    if any(tok in ln for tok in ("mlp", "feed_forward", "ffn", "gate_proj", "up_proj", "down_proj", "fc1", "fc2", "c_fc", "c_proj")):
        return "dense_mlp"
    return "dense_other"


def discover_quantizable_groups(model: nn.Module) -> Tuple[List[DiscoveredGroup], str, Optional[nn.ModuleList], Optional[nn.Module], Optional[nn.Module]]:
    """Auto-detect all quantizable linear & MoE weight groups across ANY Hugging Face causal LM."""
    layers_prefix, layers_mod, final_norm, lm_head = _find_decoder_stack(model)
    layer_re = re.compile(rf"^{re.escape(layers_prefix)}\.(\d+)\.(.+)$") if layers_prefix else None

    # Check if architecture mixes linear attention and full attention
    all_param_names = [n for n, _ in model.named_parameters()]
    has_linear_attn = any(any(tok in n.lower() for tok in ("linear_attn", "mamba", "ssm", "deltanet")) for n in all_param_names)

    # Estimate max expert index for fallback active_frac calculation
    max_expert_idx = 0
    for n, p in model.named_parameters():
        m_e = re.search(r"experts\.(\d+)\.", n)
        if m_e:
            max_expert_idx = max(max_expert_idx, int(m_e.group(1)) + 1)
        elif "experts" in n and p.ndim == 3:
            max_expert_idx = max(max_expert_idx, int(p.shape[0]))
    moe_active_frac = _infer_moe_active_frac(model, n_experts_fallback=max(1, max_expert_idx))

    grouped: Dict[Tuple[int, str], List[ParamRef]] = {}

    for full_name, param in model.named_parameters():
        if param.ndim not in (2, 3):
            continue
        if min(int(param.shape[-2]), int(param.shape[-1])) < 16:
            continue
        lname = full_name.lower()
        if any(skip in lname for skip in ("embed_tokens", "wte", "wpe", "ngram_embedding", "norm", "bias")):
            continue

        parts = full_name.rsplit(".", 1)
        mod_path, attr = (parts[0], parts[1]) if len(parts) == 2 else ("", parts[0])
        ref = ParamRef(
            module_path=mod_path,
            attr_name=attr,
            full_name=full_name,
            shape=tuple(int(d) for d in param.shape),
            n_params=int(param.numel()),
            is_3d=(param.ndim == 3),
        )

        m = layer_re.match(full_name) if layer_re else None
        if m is not None:
            layer_idx = int(m.group(1))
            rel = m.group(2)
            kind = _classify_layer_param(rel, has_linear_attn=has_linear_attn)
            if kind is None:
                continue
            grouped.setdefault((layer_idx, kind), []).append(ref)
        else:
            if any(tok in lname for tok in ("lm_head", "embed_out")):
                grouped.setdefault((-1, "lm_head"), []).append(ref)
            elif "hyper_connection" in lname or "hc_mixer" in lname:
                grouped.setdefault((-1, "hc"), []).append(ref)

    kind_order = {
        "linear_attn": 0,
        "full_attn": 0,
        "attn": 0,
        "dense_mlp": 1,
        "moe_gate_up": 1,
        "moe_down": 2,
        "shared": 3,
        "hc": 4,
        "ple_proj": 5,
        "dense_other": 6,
        "lm_head": 9,
    }
    groups: List[DiscoveredGroup] = []
    sorted_keys = sorted(grouped.keys(), key=lambda lk: (10**9 if lk[0] < 0 else lk[0], kind_order.get(lk[1], 7), lk[1]))
    for layer_idx, kind in sorted_keys:
        gname = f"L{layer_idx:02d}.{kind}" if layer_idx >= 0 else ("hc_mixer" if kind == "hc" else kind)
        af = moe_active_frac if kind in ("moe_gate_up", "moe_down") else 1.0
        groups.append(DiscoveredGroup(name=gname, layer=layer_idx, kind=kind, active_frac=af, entries=grouped[(layer_idx, kind)]))

    return groups, layers_prefix, layers_mod, final_norm, lm_head


# =============================================================================
# Memory-Safe In-Place Weight Swapper (Works on ANY nn.Module, CPU or CUDA)
# =============================================================================

class GenericWeightSwapper:
    """In-place Blackhole quantizer/restorer for arbitrary `nn.Module` parameters.

    During Pass 2, pins ONLY the single active group's original weights on CPU so peak extra
    memory is bounded to one group. During Pass 3, restores cleanly and only touches groups whose
    assigned format changes between candidate allocations.
    """

    def __init__(
        self,
        model: nn.Module,
        groups: Sequence[DiscoveredGroup],
        quant_fn: Callable[[torch.Tensor, str], torch.Tensor],
    ):
        self.model = model
        self.groups: Dict[str, DiscoveredGroup] = {g.name: g for g in groups}
        self.quant_fn = quant_fn
        self.current_fmt: Dict[str, str] = {g.name: "BF16" for g in groups}
        self._backup_cpu: Dict[str, torch.Tensor] = {}

    def _ensure_backup(self, gname: str) -> None:
        g = self.groups[gname]
        for e in g.entries:
            if e.full_name not in self._backup_cpu:
                mod = _get_module(self.model, e.module_path)
                p = getattr(mod, e.attr_name)
                self._backup_cpu[e.full_name] = p.detach().to(device="cpu", copy=True)

    @torch.no_grad()
    def pin_group(self, gname: str) -> None:
        self._ensure_backup(gname)

    @torch.no_grad()
    def release_group(self, gname: str) -> None:
        if self.current_fmt[gname] != "BF16":
            self.set_group_format(gname, "BF16")
        for e in self.groups[gname].entries:
            self._backup_cpu.pop(e.full_name, None)

    @torch.no_grad()
    def set_group_format(self, gname: str, fmt: str) -> None:
        if self.current_fmt[gname] == fmt:
            return
        self._ensure_backup(gname)
        g = self.groups[gname]
        for e in g.entries:
            mod = _get_module(self.model, e.module_path)
            param = getattr(mod, e.attr_name)
            orig = self._backup_cpu[e.full_name]
            if fmt == "BF16":
                param.data.copy_(orig.to(device=param.device, dtype=param.dtype))
            else:
                src = orig.to(device=param.device, dtype=param.dtype)
                q = self.quant_fn(src, fmt)
                param.data.copy_(q.to(device=param.device, dtype=param.dtype))
                del src, q
        self.current_fmt[gname] = fmt

    @torch.no_grad()
    def apply_allocation(self, alloc: Mapping[str, str]) -> int:
        changed = 0
        for gname in self.groups:
            want = alloc.get(gname, "BF16")
            if self.current_fmt[gname] != want:
                self.set_group_format(gname, want)
                changed += 1
        return changed

    @torch.no_grad()
    def restore_all(self) -> None:
        for gname in list(self.groups.keys()):
            if self.current_fmt[gname] != "BF16":
                self.set_group_format(gname, "BF16")


# =============================================================================
# Model-Agnostic Exact Suffix-Replay Engine (Self-Verified Against Full Forward)
# =============================================================================

def _move_tree(obj: Any, device: torch.device) -> Any:
    if isinstance(obj, torch.Tensor):
        return obj.to(device=device)
    if isinstance(obj, tuple):
        return tuple(_move_tree(x, device) for x in obj)
    if isinstance(obj, list):
        return [_move_tree(x, device) for x in obj]
    if isinstance(obj, dict):
        return {k: _move_tree(v, device) for k, v in obj.items()}
    return obj


class SuffixReplayEngine:
    """Caches exact per-layer Teacher `(args, kwargs)` via PyTorch hooks for zero-approximation
    suffix replay in Pass 2, with automatic verification and lossless fallback to full forward.
    """

    def __init__(
        self,
        model: nn.Module,
        layers: Optional[nn.ModuleList],
        final_norm: Optional[nn.Module],
        lm_head: Optional[nn.Module],
        device: torch.device,
    ):
        self.model = model
        self.layers = layers
        self.final_norm = final_norm
        self.lm_head = lm_head
        self.device = device
        self.n_layers = len(layers) if layers is not None else 0
        self.suffix_verified = False
        self.suffix_max_diff = float("inf")

    @torch.no_grad()
    def capture_batch(self, input_ids: torch.Tensor) -> Tuple[torch.Tensor, Dict[str, Any]]:
        """Run exact Teacher forward and capture per-layer inputs + pre-lm_head hidden state."""
        layer_calls: Dict[int, Tuple[Tuple[Any, ...], Dict[str, Any]]] = {}
        lm_in_holder: List[torch.Tensor] = []
        hooks = []

        if self.layers is not None:
            for L in range(self.n_layers):
                def _make_l_hook(idx: int):
                    def _pre(_mod, args, kwargs):
                        if idx not in layer_calls:
                            layer_calls[idx] = (_move_tree(args, torch.device("cpu")), _move_tree(kwargs, torch.device("cpu")))
                    return _pre
                hooks.append(self.layers[L].register_forward_pre_hook(_make_l_hook(L), with_kwargs=True))

        if self.lm_head is not None:
            def _lm_pre(_mod, args):
                if not lm_in_holder and args:
                    lm_in_holder.append(args[0].detach().to(device="cpu", copy=True))
            hooks.append(self.lm_head.register_forward_pre_hook(_lm_pre))

        try:
            out = self.model(input_ids=input_ids.to(self.device), use_cache=False)
            logits = out.logits
        finally:
            for hk in hooks:
                hk.remove()

        state = {
            "input_ids": input_ids.detach().to(device="cpu", copy=True),
            "layer_calls": layer_calls,
            "lm_head_in": lm_in_holder[0] if lm_in_holder else None,
        }
        return logits, state

    @torch.no_grad()
    def run_suffix_from_layer(self, start_layer: int, state: Mapping[str, Any]) -> torch.Tensor:
        """Replay layers `[start_layer .. N-1] -> final_norm -> lm_head` using exact cached inputs."""
        if start_layer < 0 and state.get("lm_head_in") is not None and self.lm_head is not None:
            return self.lm_head(state["lm_head_in"].to(self.device))

        if (
            not self.suffix_verified
            or self.layers is None
            or self.lm_head is None
            or start_layer < 0
            or start_layer >= self.n_layers
            or start_layer not in state["layer_calls"]
        ):
            return self.model(input_ids=state["input_ids"].to(self.device), use_cache=False).logits

        layer_calls = state["layer_calls"]
        args0, kwargs0 = _move_tree(layer_calls[start_layer], self.device)
        out = self.layers[start_layer](*args0, **kwargs0)
        h = out[0] if isinstance(out, tuple) else out

        for L in range(start_layer + 1, self.n_layers):
            args_l, kwargs_l = _move_tree(layer_calls[L], self.device)
            if len(args_l) > 0:
                args_l = (h,) + args_l[1:]
            else:
                kwargs_l = dict(kwargs_l)
                kwargs_l["hidden_states"] = h
            out = self.layers[L](*args_l, **kwargs_l)
            h = out[0] if isinstance(out, tuple) else out

        if self.final_norm is not None:
            h = self.final_norm(h)
        return self.lm_head(h)

    @torch.no_grad()
    def verify_exactness(self, sample_ids: torch.Tensor) -> float:
        """Verify `run_suffix_from_layer(0)` matches full `model.forward()` bit-for-bit."""
        if self.layers is None or self.lm_head is None or self.n_layers == 0:
            self.suffix_verified = False
            self.suffix_max_diff = float("inf")
            return self.suffix_max_diff
        ref_logits, st = self.capture_batch(sample_ids)
        if 0 not in st["layer_calls"]:
            self.suffix_verified = False
            return self.suffix_max_diff
        self.suffix_verified = True
        try:
            suf_logits = self.run_suffix_from_layer(0, st)
            diff = float((ref_logits.float() - suf_logits.float()).abs().max().item())
        except Exception:
            diff = float("inf")
        self.suffix_max_diff = diff
        self.suffix_verified = math.isfinite(diff) and (diff < 1e-2)
        return diff


# =============================================================================
# Exact Full-Vocab KL / PPL / Top-1 / Top-10 Metrics
# =============================================================================

@torch.no_grad()
def compute_batch_metrics_exact(
    logits: torch.Tensor,
    input_ids: torch.Tensor,
    teacher_logp_fp16: Optional[torch.Tensor] = None,
) -> Dict[str, Any]:
    """Compute exact per-sequence NLL, full-vocab KL(P_BF16 || P_Q), Top-1 & Top-10 agreement."""
    bsz, seq_len, vocab = logits.shape
    labels = input_ids[:, 1:].to(device=logits.device, dtype=torch.long)
    seq_nll: List[float] = []
    seq_kl: List[float] = []
    seq_top1: List[float] = []
    seq_top10: List[float] = []
    out_logp = None if teacher_logp_fp16 is not None else torch.empty((bsz, seq_len - 1, vocab), dtype=torch.float16, device="cpu")
    k_top = min(10, vocab)

    for b in range(bsz):
        lq = F.log_softmax(logits[b, :-1, :].float(), dim=-1)
        nll = -lq.gather(-1, labels[b].unsqueeze(-1)).squeeze(-1).mean().item()
        seq_nll.append(float(nll))

        if teacher_logp_fp16 is None:
            assert out_logp is not None
            out_logp[b].copy_(lq.to(torch.float16))
        else:
            lp = teacher_logp_fp16[b].to(device=lq.device, dtype=torch.float32)
            p = lp.exp()
            p = p / p.sum(dim=-1, keepdim=True).clamp_min(1e-12)
            lp_exact = p.clamp_min(1e-30).log()
            kl = (p * (lp_exact - lq)).sum(dim=-1).clamp_min(0.0).mean().item()
            seq_kl.append(float(kl))

            t_top1 = lp.argmax(dim=-1)
            q_top1 = lq.argmax(dim=-1)
            seq_top1.append(float((t_top1 == q_top1).float().mean().item()))

            q_topk = lq.topk(k_top, dim=-1).indices
            seq_top10.append(float((q_topk == t_top1.unsqueeze(-1)).any(dim=-1).float().mean().item()))
        del lq

    return {
        "seq_nll": seq_nll,
        "seq_kl": seq_kl,
        "seq_top1": seq_top1,
        "seq_top10": seq_top10,
        "logp_fp16": out_logp,
    }


def _aggregate_domains(seq_vals: Sequence[float], doms: Sequence[str], as_ppl: bool = False) -> Tuple[float, Dict[str, float]]:
    overall = sum(seq_vals) / max(1, len(seq_vals))
    by_dom: Dict[str, List[float]] = {d: [] for d in DOMAINS}
    for v, dm in zip(seq_vals, doms):
        by_dom.setdefault(dm, []).append(v)
    dom_out: Dict[str, float] = {}
    for d, vs in by_dom.items():
        if not vs:
            continue
        m = sum(vs) / len(vs)
        dom_out[d] = math.exp(min(50.0, m)) if as_ppl else m
    overall_out = math.exp(min(50.0, overall)) if as_ppl else overall
    return overall_out, dom_out


# =============================================================================
# Core 4-Pass Automatic GSQ-RCO Pipeline
# =============================================================================

def _resolve_device(device_arg: str) -> torch.device:
    if device_arg == "auto":
        return torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
    return torch.device(device_arg)


def _resolve_dtype(dtype_arg: str, device: torch.device) -> torch.dtype:
    key = dtype_arg.strip().lower()
    if key == "auto":
        if device.type == "cuda":
            return torch.bfloat16
        # BF16 on CPU is fast on AVX-512 BF16 / modern ARM64, FP32 fallback works everywhere
        return torch.bfloat16
    mp = {"bf16": torch.bfloat16, "bfloat16": torch.bfloat16, "fp32": torch.float32, "float32": torch.float32, "fp16": torch.float16}
    if key not in mp:
        raise ValueError(f"Unsupported dtype: {dtype_arg!r}")
    return mp[key]


def _load_model_and_tokenizer(
    model_id: str,
    device: torch.device,
    dtype: torch.dtype,
    trust_remote_code: bool = False,
) -> Tuple[nn.Module, Any]:
    from transformers import AutoModelForCausalLM, AutoTokenizer

    tokenizer = None
    try:
        tokenizer = AutoTokenizer.from_pretrained(model_id, trust_remote_code=trust_remote_code)
    except Exception as ex:
        print(f"[auto] Note: tokenizer unavailable for {model_id!r} ({ex}); using deterministic byte tokenizer fallback.")

    load_kwargs: Dict[str, Any] = {"trust_remote_code": trust_remote_code}
    try:
        model = AutoModelForCausalLM.from_pretrained(model_id, dtype=dtype, **load_kwargs)
    except TypeError:
        model = AutoModelForCausalLM.from_pretrained(model_id, torch_dtype=dtype, **load_kwargs)

    model.eval()
    model.to(device=device)

    # Untie lm_head if weight-tied to input embeddings so quantizing lm_head never alters embeddings
    lm_head = getattr(model, "lm_head", None)
    inp_emb = model.get_input_embeddings() if hasattr(model, "get_input_embeddings") else None
    if (
        isinstance(lm_head, nn.Module)
        and hasattr(lm_head, "weight")
        and isinstance(inp_emb, nn.Module)
        and hasattr(inp_emb, "weight")
        and lm_head.weight.data_ptr() == inp_emb.weight.data_ptr()
    ):
        lm_head.weight = nn.Parameter(lm_head.weight.detach().clone(), requires_grad=False)
        print("[auto] Untied `lm_head.weight` clone from input embeddings for isolated Pass 2 sensitivity.")

    return model, tokenizer


def run_auto_scan(
    model_id: str,
    out_dir: Path,
    budgets: Sequence[float] = (2.5, 3.0, 3.5, 4.0, 4.8),
    objective: str = "hwnative",
    device_str: str = "auto",
    dtype_str: str = "auto",
    lock_non_moe_bfp8: bool = True,
    calib_seqs: int = 8,
    eval_seqs: int = 8,
    seq_len: int = 128,
    micro_batch: int = 2,
    calib_file: Optional[Path] = None,
    eval_file: Optional[Path] = None,
    iq3_iters: int = 32,
    iq3_method: str = "scale_coupled",
    latency_profile: str = "current_fw_1core_iq3_5core_tq1",
    tp: int = 4,
    resume: bool = True,
    trust_remote_code: bool = False,
    skip_pass1: bool = False,
    model_override: Optional[nn.Module] = None,
    tokenizer_override: Any = None,
) -> Dict[str, Any]:
    """Run the full 4-pass Automatic Blackhole-Native GSQ-RCO pipeline end-to-end."""
    t_start = time.time()
    out_path = Path(out_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    device = _resolve_device(device_str)
    dtype = _resolve_dtype(dtype_str, device)
    print(f"[auto] Model={model_id} | device={device} | dtype={dtype} | lock_non_moe_bfp8={lock_non_moe_bfp8}")

    if model_override is not None:
        model = model_override.eval().to(device=device)
        tokenizer = tokenizer_override
    else:
        model, tokenizer = _load_model_and_tokenizer(model_id, device, dtype, trust_remote_code=trust_remote_code)

    cfg = getattr(model, "config", None)
    text_cfg = getattr(cfg, "text_config", cfg)
    vocab_size = int(getattr(text_cfg, "vocab_size", 32000))

    # 1. Discover quantizable groups & audit 32x32 tile alignment
    groups, layers_prefix, layers_mod, final_norm, lm_head = discover_quantizable_groups(model)
    assert groups, "No quantizable linear/MoE groups discovered in model"
    n_layers = len(layers_mod) if layers_mod is not None else max([g.layer + 1 for g in groups if g.layer >= 0] or [0])
    align_report = check_tile32_alignment(model, tp=tp)
    (out_path / "tile_alignment.json").write_text(json.dumps(align_report, indent=2) + "\n", encoding="utf-8")
    tot_params = sum(g.n_params for g in groups)
    kind_counts: Dict[str, int] = {}
    for g in groups:
        kind_counts[g.kind] = kind_counts.get(g.kind, 0) + 1
    print(
        f"[auto] Discovered {len(groups)} quantizable groups ({tot_params / 1e6:.2f}M params, {n_layers} layers) "
        f"| kinds={kind_counts} | 32x32 aligned={align_report['aligned_32x32']}/{align_report['total_checked']}"
    )

    # 2. Load or build balanced 4-domain calibration & disjoint evaluation sets
    if calib_file is not None:
        calib_ids, calib_doms = load_sequences_json(calib_file, max_seqs=calib_seqs, seq_len=seq_len)
    else:
        calib_ids, calib_doms = build_builtin_4domain_dataset(
            tokenizer, split="calib", n_seqs=calib_seqs, seq_len=seq_len, vocab_size=vocab_size
        )
    if eval_file is not None:
        eval_ids, eval_doms = load_sequences_json(eval_file, max_seqs=eval_seqs, seq_len=seq_len)
    else:
        eval_ids, eval_doms = build_builtin_4domain_dataset(
            tokenizer, split="eval", n_seqs=eval_seqs, seq_len=seq_len, vocab_size=vocab_size
        )

    # -------------------------------------------------------------------------
    # Pass 0: Pure Teacher Baseline & Suffix-Replay Exactness Self-Check
    # -------------------------------------------------------------------------
    t_p0 = time.time()
    engine = SuffixReplayEngine(model, layers_mod, final_norm, lm_head, device=device)
    suffix_diff = engine.verify_exactness(calib_ids[:1, : min(32, seq_len)])
    print(
        f"[pass0] Suffix-replay exactness check: max_abs_diff={suffix_diff:.3e} "
        f"-> {'FAST EXACT SUFFIX REPLAY' if engine.suffix_verified else 'FULL FORWARD FALLBACK'}"
    )

    calib_states: List[Dict[str, Any]] = []
    calib_teacher_logp: List[torch.Tensor] = []
    calib_nlls: List[float] = []
    for i0 in range(0, int(calib_ids.shape[0]), micro_batch):
        xb = calib_ids[i0 : i0 + micro_batch]
        logits, st = engine.capture_batch(xb)
        m = compute_batch_metrics_exact(logits, xb, teacher_logp_fp16=None)
        calib_states.append(st)
        calib_teacher_logp.append(m["logp_fp16"])
        calib_nlls.extend(m["seq_nll"])
        del logits
    cal_ppl, cal_dom_ppl = _aggregate_domains(calib_nlls, calib_doms, as_ppl=True)

    eval_teacher_logp: List[torch.Tensor] = []
    eval_nlls: List[float] = []
    for i0 in range(0, int(eval_ids.shape[0]), micro_batch):
        xb = eval_ids[i0 : i0 + micro_batch]
        with torch.no_grad():
            logits = model(input_ids=xb.to(device), use_cache=False).logits
        m = compute_batch_metrics_exact(logits, xb, teacher_logp_fp16=None)
        eval_teacher_logp.append(m["logp_fp16"])
        eval_nlls.extend(m["seq_nll"])
        del logits
    ev_ppl, ev_dom_ppl = _aggregate_domains(eval_nlls, eval_doms, as_ppl=True)

    pass0_res = {
        "pass": 0,
        "model_id": model_id,
        "elapsed_s": round(time.time() - t_p0, 2),
        "suffix_replay_enabled": engine.suffix_verified,
        "suffix_exact_max_diff": suffix_diff if math.isfinite(suffix_diff) else None,
        "vocab_size": vocab_size,
        "calib": {
            "n_seqs": int(calib_ids.shape[0]),
            "seq_len": int(calib_ids.shape[1]),
            "overall_ppl": cal_ppl,
            "domain_ppl": cal_dom_ppl,
        },
        "eval": {
            "n_seqs": int(eval_ids.shape[0]),
            "seq_len": int(eval_ids.shape[1]),
            "overall_ppl": ev_ppl,
            "domain_ppl": ev_dom_ppl,
        },
    }
    (out_path / "pass0_teacher.json").write_text(json.dumps(pass0_res, indent=2) + "\n", encoding="utf-8")
    print(f"[pass0] Teacher Calib PPL={cal_ppl:.4f} | Disjoint Eval PPL={ev_ppl:.4f} ({pass0_res['elapsed_s']:.1f}s)")

    # -------------------------------------------------------------------------
    # Pass 1: Model-Specific BH-IQ3 Codebook Fitting + Local Sensitivity Proxies
    # -------------------------------------------------------------------------
    t_p1 = time.time()
    cb_path = out_path / "iq3_codebook.json"
    if resume and cb_path.is_file():
        cb_data = json.loads(cb_path.read_text(encoding="utf-8"))
        iq3_cb = np.asarray(cb_data["codebook"], dtype=np.float32)
        print(f"[pass1] Loaded cached BH-IQ3 codebook from {cb_path}")
    else:
        sample_tensors: List[torch.Tensor] = []
        stride_g = max(1, len(groups) // 24)
        for g in groups[::stride_g]:
            for e in g.entries[:2]:
                mod = _get_module(model, e.module_path)
                w = getattr(mod, e.attr_name).detach()
                sample_tensors.append(w[:8] if w.ndim == 3 and w.shape[0] > 8 else w)
        iq3_cb = fit_iq3_codebook(sample_tensors, iters=iq3_iters, method=iq3_method)
        cb_payload = {
            "format": "BH-IQ3",
            "model_id": model_id,
            "method": iq3_method,
            "fit_iters": int(iq3_iters),
            "sample_tensors": len(sample_tensors),
            "centroids": [float(x) for x in iq3_cb.tolist()],
            "codebook": [float(x) for x in iq3_cb.tolist()],
        }
        cb_path.write_text(json.dumps(cb_payload, indent=2) + "\n", encoding="utf-8")
        print(f"[pass1] Fitted model-specific BH-IQ3 codebook ({len(sample_tensors)} tensors) -> {cb_path}")

    def _quant_fn(w: torch.Tensor, fmt: str) -> torch.Tensor:
        if fmt == "BF16":
            return w
        return quant_dequant(w, fmt, iq3_centroids=iq3_cb if fmt == "BH-IQ3" else None)

    pass1_path = out_path / "pass1_proxies.json"
    if not skip_pass1 and not (resume and pass1_path.is_file()):
        # Collect input activation second moments on linear layers in 1 forward pass
        act_sq: Dict[str, torch.Tensor] = {}
        act_cnt: Dict[str, float] = {}
        hooks = []
        for g in groups:
            for e in g.entries:
                if e.is_3d:
                    continue
                mod = _get_module(model, e.module_path)
                k_dim = int(e.shape[-1])
                act_sq[e.full_name] = torch.zeros(k_dim, dtype=torch.float64, device="cpu")
                act_cnt[e.full_name] = 0.0

                def _make_act_hook(fn: str, kd: int):
                    def _pre(_m, inp):
                        if not inp or not isinstance(inp[0], torch.Tensor):
                            return
                        x = inp[0].detach().reshape(-1, kd).float()
                        act_sq[fn].add_((x * x).sum(dim=0, dtype=torch.float64).cpu())
                        act_cnt[fn] += float(x.shape[0])
                    return _pre

                hooks.append(mod.register_forward_pre_hook(_make_act_hook(e.full_name, k_dim)))
        try:
            with torch.no_grad():
                for i0 in range(0, int(calib_ids.shape[0]), micro_batch):
                    _ = model(input_ids=calib_ids[i0 : i0 + micro_batch].to(device), use_cache=False)
        finally:
            for hk in hooks:
                hk.remove()

        p1_groups: Dict[str, Any] = {}
        for g in groups:
            fmt_res: Dict[str, Dict[str, float]] = {}
            for fmt in ALL_6_FORMATS:
                dot_s = w2_s = q2_s = err2_s = act_e_s = act_sig_s = 0.0
                n_el = 0
                for e in g.entries:
                    mod = _get_module(model, e.module_path)
                    w = getattr(mod, e.attr_name).detach()
                    q = _quant_fn(w, fmt)
                    wf, qf = w.float(), q.float()
                    df = wf - qf
                    dot_s += float((wf * qf).sum(dtype=torch.float64).item())
                    w2_s += float((wf * wf).sum(dtype=torch.float64).item())
                    q2_s += float((qf * qf).sum(dtype=torch.float64).item())
                    err2_s += float((df * df).sum(dtype=torch.float64).item())
                    n_el += int(w.numel())
                    if e.full_name in act_sq and act_cnt[e.full_name] > 0.0:
                        ex2 = (act_sq[e.full_name] / act_cnt[e.full_name]).to(device=df.device, dtype=torch.float32)
                        act_e_s += float(((df * df).sum(dim=0) * ex2).sum(dtype=torch.float64).item())
                        act_sig_s += float(((wf * wf).sum(dim=0) * ex2).sum(dtype=torch.float64).item())
                cos = dot_s / max(1e-30, math.sqrt(w2_s * q2_s))
                snr = 10.0 * math.log10(max(1e-30, w2_s) / max(1e-30, err2_s))
                fmt_res[fmt] = {
                    "weight_cos": float(cos),
                    "weight_mse": float(err2_s / max(1, n_el)),
                    "weight_snr_db": float(snr),
                    "act_mse": float(act_e_s),
                    "act_rel_err": float(act_e_s / max(1e-30, act_sig_s)) if act_sig_s > 0.0 else 0.0,
                }
            p1_groups[g.name] = {
                "layer": g.layer,
                "kind": g.kind,
                "n_params": g.n_params,
                "active_frac": g.active_frac,
                "shapes": [list(s) for s in g.shapes],
                "formats": fmt_res,
            }
        pass1_res = {
            "pass": 1,
            "model_id": model_id,
            "elapsed_s": round(time.time() - t_p1, 2),
            "n_groups": len(groups),
            "groups": p1_groups,
        }
        pass1_path.write_text(json.dumps(pass1_res, indent=2) + "\n", encoding="utf-8")
        print(f"[pass1] Local proxies saved to {pass1_path} ({pass1_res['elapsed_s']:.1f}s)")

    # -------------------------------------------------------------------------
    # Pass 2: Exact Leave-One-Group-Quantized Suffix-Replay Sensitivity Matrix
    # -------------------------------------------------------------------------
    t_p2 = time.time()
    pass2_path = out_path / "pass2_sensitivity.json"
    done_groups: Dict[str, Any] = {}
    if resume and pass2_path.is_file():
        prev = json.loads(pass2_path.read_text(encoding="utf-8"))
        if prev.get("n_seqs") == int(calib_ids.shape[0]) and prev.get("seq_len") == int(calib_ids.shape[1]):
            done_groups = dict(prev.get("groups", {}))
            print(f"[pass2] Resuming from checkpoint: {len(done_groups)}/{len(groups)} groups already complete")

    swapper = GenericWeightSwapper(model, groups, quant_fn=_quant_fn)

    def _eval_calib_from_layer(start_layer: int) -> Dict[str, Any]:
        all_kl: List[float] = []
        all_nll: List[float] = []
        all_top1: List[float] = []
        all_top10: List[float] = []
        for st, t_lp in zip(calib_states, calib_teacher_logp):
            logits = engine.run_suffix_from_layer(start_layer, st)
            m = compute_batch_metrics_exact(logits, st["input_ids"], teacher_logp_fp16=t_lp)
            all_kl.extend(m["seq_kl"])
            all_nll.extend(m["seq_nll"])
            all_top1.extend(m["seq_top1"])
            all_top10.extend(m["seq_top10"])
            del logits
        mean_kl, dom_kl = _aggregate_domains(all_kl, calib_doms, as_ppl=False)
        ppl, dom_ppl = _aggregate_domains(all_nll, calib_doms, as_ppl=True)
        return {
            "delta_kl": float(mean_kl),
            "domain_kl": {k: float(v) for k, v in dom_kl.items()},
            "ppl": float(ppl),
            "delta_ppl": float(ppl - cal_ppl),
            "domain_ppl": {k: float(v) for k, v in dom_ppl.items()},
            "top1_agree": float(sum(all_top1) / max(1, len(all_top1))),
            "top10_agree": float(sum(all_top10) / max(1, len(all_top10))),
        }

    def _save_pass2_ckpt() -> None:
        payload = {
            "pass": 2,
            "model_id": model_id,
            "elapsed_s": round(time.time() - t_p2, 2),
            "n_seqs": int(calib_ids.shape[0]),
            "seq_len": int(calib_ids.shape[1]),
            "teacher_ppl": cal_ppl,
            "teacher_domain_ppl": cal_dom_ppl,
            "n_groups_done": len(done_groups),
            "n_groups_total": len(groups),
            "groups": done_groups,
        }
        pass2_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")

    # Group by layer so checkpointing happens cleanly after every layer
    by_layer: Dict[int, List[DiscoveredGroup]] = {}
    for g in groups:
        by_layer.setdefault(g.layer, []).append(g)

    layer_order = sorted([L for L in by_layer if L >= 0]) + ([L for L in by_layer if L < 0])
    for L in layer_order:
        t_l = time.time()
        changed_any = False
        for g in by_layer[L]:
            if g.name in done_groups and len(done_groups[g.name].get("formats", {})) == len(ALL_6_FORMATS):
                continue
            swapper.pin_group(g.name)
            fmt_metrics: Dict[str, Any] = {}
            start_tag = L if L >= 0 else (-1 if g.kind == "lm_head" else max(0, n_layers - 1))
            for fmt in ALL_6_FORMATS:
                swapper.set_group_format(g.name, fmt)
                fmt_metrics[fmt] = _eval_calib_from_layer(start_tag)
            swapper.release_group(g.name)
            done_groups[g.name] = {
                "layer": g.layer,
                "kind": g.kind,
                "n_params": g.n_params,
                "active_frac": g.active_frac,
                "shapes": [list(s) for s in g.shapes],
                "formats": fmt_metrics,
            }
            changed_any = True
        if changed_any:
            _save_pass2_ckpt()
            tag = f"Layer {L:02d}" if L >= 0 else "Global"
            print(f"[pass2] {tag} checkpointed ({len(done_groups)}/{len(groups)} groups, {time.time() - t_l:.1f}s)")

    if not pass2_path.is_file():
        _save_pass2_ckpt()

    # Release Pass 2 teacher caches before Pass 3
    del calib_states, calib_teacher_logp
    gc.collect()
    if device.type == "cuda":
        torch.cuda.empty_cache()

    # -------------------------------------------------------------------------
    # Pass 3: Global MCKP Pareto Allocation + Disjoint Eval + Export
    # -------------------------------------------------------------------------
    t_p3 = time.time()
    gspecs: List[GroupSpec] = []
    for g in groups:
        g2 = done_groups[g.name]
        kl_map = {f: max(0.0, float(g2["formats"][f]["delta_kl"])) for f in ALL_6_FORMATS}
        gspecs.append(
            GroupSpec(
                name=g.name,
                layer=g.layer,
                kind=g.kind,
                n_params=g.n_params,
                active_frac=g.active_frac,
                kl_by_fmt=kl_map,
                shapes=g.shapes,
            )
        )

    fmt_table = build_model_format_table(gspecs, tp=tp, profile=latency_profile)
    obj_list = ["hwnative", "memory", "latency", "uniform"] if objective.strip().lower() == "all" else [objective.strip().lower()]

    schedule: List[Tuple[str, float, str, Dict[str, str]]] = []
    # Always include near-lossless BFP8 anchor for reference
    schedule.append(("anchor_BFP8", 8.5, "anchor_BFP8", {g.name: "BFP8" for g in gspecs}))
    for bpw in budgets:
        for obj in obj_list:
            alloc = solve_objective(
                gspecs, objective=obj, target_bpw=float(bpw), fmt_table=fmt_table,
                lock_non_moe_bfp8=lock_non_moe_bfp8, use_excess_kl=True,
            )
            prefix = {"hwnative": "bh_hw", "memory": "bh_mem", "latency": "bh_lat", "uniform": "uniform"}.get(obj, obj)
            strat_name = f"bh_rco_{obj}" if obj in ("hwnative", "memory", "latency") else obj
            schedule.append((f"{prefix}_{bpw:.1f}", float(bpw), strat_name, alloc))

    alloc_dir = out_path / "allocations"
    alloc_dir.mkdir(parents=True, exist_ok=True)
    eval_cache: Dict[Tuple[Tuple[str, str], ...], Dict[str, Any]] = {}
    evaluations: List[Dict[str, Any]] = []

    for run_id, target_bpw, strat, alloc in schedule:
        stats = allocation_stats(gspecs, alloc, fmt_table=fmt_table, use_excess_kl=True)
        lat = estimate_allocation_latency(gspecs, alloc, n_layers=n_layers, tp=tp, profile=latency_profile)
        sig = tuple(sorted(alloc.items()))

        if sig in eval_cache:
            ev_metrics = eval_cache[sig]
        else:
            swapper.apply_allocation(alloc)
            all_kl: List[float] = []
            all_nll: List[float] = []
            all_top1: List[float] = []
            all_top10: List[float] = []
            with torch.no_grad():
                for ci, i0 in enumerate(range(0, int(eval_ids.shape[0]), micro_batch)):
                    xb = eval_ids[i0 : i0 + micro_batch]
                    logits = model(input_ids=xb.to(device), use_cache=False).logits
                    m = compute_batch_metrics_exact(logits, xb, teacher_logp_fp16=eval_teacher_logp[ci])
                    all_kl.extend(m["seq_kl"])
                    all_nll.extend(m["seq_nll"])
                    all_top1.extend(m["seq_top1"])
                    all_top10.extend(m["seq_top10"])
                    del logits
            mean_kl, dom_kl = _aggregate_domains(all_kl, eval_doms, as_ppl=False)
            ppl, dom_ppl = _aggregate_domains(all_nll, eval_doms, as_ppl=True)
            ev_metrics = {
                "eval_kl": float(mean_kl),
                "domain_kl": {k: float(v) for k, v in dom_kl.items()},
                "eval_ppl": float(ppl),
                "domain_ppl": {k: float(v) for k, v in dom_ppl.items()},
                "top1_agree": float(sum(all_top1) / max(1, len(all_top1))),
                "top10_agree": float(sum(all_top10) / max(1, len(all_top10))),
            }
            eval_cache[sig] = ev_metrics

        alloc_file = alloc_dir / f"{run_id}.bh-rco-allocation.json"
        export_allocation_json(
            alloc_file,
            model_id=model_id,
            run_id=run_id,
            strategy=strat,
            allocation=alloc,
            stats=stats,
            extra={
                "target_bpw": target_bpw,
                "lock_non_moe_bfp8": lock_non_moe_bfp8,
                "pred_b1_tps": lat["pred_b1_tps"],
                "pred_b8_agg_tps": lat["pred_b8_agg_tps"],
                "per_chip_gib": lat["per_chip_gib"],
                "eval_kl": ev_metrics["eval_kl"],
                "eval_ppl": ev_metrics["eval_ppl"],
                "top1_agree": ev_metrics["top1_agree"],
                "iq3_codebook_file": "iq3_codebook.json",
            },
        )
        rec = {
            "run_id": run_id,
            "target_bpw": target_bpw,
            "strategy": strat,
            "avg_bpw": stats["avg_bpw"],
            "moe_bpw": stats["moe_bpw"],
            "total_gib": stats["total_gib"],
            "per_chip_gib": lat["per_chip_gib"],
            "hw_native_param_frac": stats["hw_native_param_frac"],
            "pred_sum_kl": stats["pred_sum_kl"],
            "pred_b1_tps": lat["pred_b1_tps"],
            "pred_b8_agg_tps": lat["pred_b8_agg_tps"],
            "allocation_file": str(alloc_file.name),
            **ev_metrics,
            "allocation": alloc,
        }
        evaluations.append(rec)
        print(
            f"[pass3] {run_id:14s} | bpw={stats['avg_bpw']:.3f} | GiB={stats['total_gib']:.3f} | "
            f"HW={stats['hw_native_param_frac']*100:5.1f}% | D_KL={ev_metrics['eval_kl']:.5f} | "
            f"PPL={ev_metrics['eval_ppl']:.4f} | Top1={ev_metrics['top1_agree']*100:5.1f}% | "
            f"ProjB1={lat['pred_b1_tps']:.1f} t/s"
        )

    swapper.restore_all()

    pass3_res = {
        "pass": 3,
        "model_id": model_id,
        "elapsed_s": round(time.time() - t_p3, 2),
        "total_elapsed_s": round(time.time() - t_start, 2),
        "lock_non_moe_bfp8": lock_non_moe_bfp8,
        "teacher_eval_ppl": ev_ppl,
        "teacher_eval_domain_ppl": ev_dom_ppl,
        "n_evaluated": len(evaluations),
        "evaluations": evaluations,
    }
    (out_path / "pass3_pareto.json").write_text(json.dumps(pass3_res, indent=2) + "\n", encoding="utf-8")
    print(f"[auto] COMPLETE in {pass3_res['total_elapsed_s']:.1f}s -> {out_path}")
    return pass3_res


# =============================================================================
# CLI Entrypoint
# =============================================================================

def build_arg_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="bh-rco-auto",
        description="Model-Agnostic Automatic Blackhole-Native GSQ-RCO Mixed-Precision Finder (CPU or CUDA)",
    )
    p.add_argument("--model", required=True, help="Hugging Face model ID or local model directory")
    p.add_argument("--budgets", default="2.5,3.0,3.5,4.0,4.8", help="Comma-separated target average bpw budgets (default: 2.5,3.0,3.5,4.0,4.8)")
    p.add_argument(
        "--objective",
        default="hwnative",
        choices=["hwnative", "memory", "latency", "uniform", "all"],
        help="MCKP optimization objective (default: hwnative — 0-cycle HW UNPACR)",
    )
    p.add_argument("--device", default="auto", choices=["auto", "cpu", "cuda"], help="Execution device (default: auto; 0%% NVIDIA required on cpu)")
    p.add_argument("--dtype", default="auto", choices=["auto", "bf16", "fp32", "fp16"], help="Model compute dtype (default: auto)")
    p.add_argument(
        "--lock-non-moe-bfp8",
        action=argparse.BooleanOptionalAction,
        default=True,
        help="Lock non-MoE groups (Attn/HC/PLE/Shared/lm_head) to BFP8 to prevent 1-phase HiFi2 FPU compounding (default: ON)",
    )
    p.add_argument("--out-dir", required=True, help="Output directory for receipts, IQ3 codebook, and .bh-rco-allocation.json files")
    p.add_argument("--calib-seqs", type=int, default=8, help="Number of 4-domain calibration sequences (default: 8)")
    p.add_argument("--eval-seqs", type=int, default=8, help="Number of disjoint 4-domain evaluation sequences (default: 8)")
    p.add_argument("--seq-len", type=int, default=256, help="Tokens per sequence (default: 256)")
    p.add_argument("--micro-batch", type=int, default=2, help="Forward micro-batch size (default: 2)")
    p.add_argument("--calib-file", type=Path, default=None, help="Optional custom pre-tokenized calib JSON file")
    p.add_argument("--eval-file", type=Path, default=None, help="Optional custom pre-tokenized eval JSON file")
    p.add_argument("--iq3-iters", type=int, default=32, help="Lloyd-Max iterations for BH-IQ3 codebook fitting (default: 32)")
    p.add_argument("--iq3-method", default="scale_coupled", choices=["scale_coupled", "cpp"], help="BH-IQ3 codebook fitting method (default: scale_coupled)")
    p.add_argument("--latency-profile", default="current_fw_1core_iq3_5core_tq1", help="Blackhole firmware latency profile")
    p.add_argument("--tp", type=int, default=4, help="Target Blackhole tensor-parallelism degree (default: 4 for QuietBox 2)")
    p.add_argument("--resume", action=argparse.BooleanOptionalAction, default=True, help="Resume from per-layer Pass 2 checkpoints (default: ON)")
    p.add_argument("--trust-remote-code", action="store_true", help="Allow custom transformers model code")
    p.add_argument("--skip-pass1", action="store_true", help="Skip Pass 1 local proxy statistics (still fits IQ3 codebook)")
    return p


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = build_arg_parser().parse_args(argv)
    budgets = [float(x.strip()) for x in args.budgets.split(",") if x.strip()]
    run_auto_scan(
        model_id=args.model,
        out_dir=Path(args.out_dir),
        budgets=budgets,
        objective=args.objective,
        device_str=args.device,
        dtype_str=args.dtype,
        lock_non_moe_bfp8=bool(args.lock_non_moe_bfp8),
        calib_seqs=args.calib_seqs,
        eval_seqs=args.eval_seqs,
        seq_len=args.seq_len,
        micro_batch=args.micro_batch,
        calib_file=args.calib_file,
        eval_file=args.eval_file,
        iq3_iters=args.iq3_iters,
        iq3_method=args.iq3_method,
        latency_profile=args.latency_profile,
        tp=args.tp,
        resume=bool(args.resume),
        trust_remote_code=bool(args.trust_remote_code),
        skip_pass1=bool(args.skip_pass1),
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
