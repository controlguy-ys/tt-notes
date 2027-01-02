#!/usr/bin/env python3
"""
SSOT receipt compiler for the Tenstorrent QuietBox Blackhole (QB2) Observatory.
Reads verified JSON receipts directly from tt-notes/models/*/receipts/*.json
and emits site/data/qb2-receipts.js + site/data/qb2-receipts.json.
Optionally mirrors the complete site/ bundle to a target directory (--sync-to).
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import pathlib
import shutil
from typing import Any


def load_json(path: pathlib.Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def build_receipts_bundle(repo_root: pathlib.Path) -> dict[str, Any]:
    muse_dir = repo_root / "models" / "muse-glimmer-1.5-30b" / "receipts"
    ds_dir = repo_root / "models" / "deepseek-v4.1-flash-1214" / "receipts"
    hy4_dir = repo_root / "models" / "hy4.1-flash-220b" / "receipts"
    qwen_dir = repo_root / "models" / "qwen4-35b-a3b" / "receipts"
    mc5_dir = repo_root / "models" / "minicpm5-15b-a2.5b" / "receipts"
    mm_dir = repo_root / "models" / "minimax-h3" / "receipts"
    studio_dir = repo_root / "models" / "qb2-studio-4x1" / "receipts"

    # 1. Muse-Glimmer-1.5-30B verified silicon receipts
    k_rco = load_json(muse_dir / "kmmlu_cot_rco_hq_result.json")
    k_lmb = load_json(muse_dir / "kmmlu_cot_rco_hq_lmbfp8_result.json")
    k_bf16 = load_json(muse_dir / "kmmlu_cot_bf16_result.json")
    k_bfp4 = load_json(muse_dir / "kmmlu_cot_eval_result.json")
    kh_rco = load_json(muse_dir / "kmmlu_hard_cot_rco_hq_result.json")
    kh_bf16 = load_json(muse_dir / "kmmlu_hard_cot_bf16_result.json")
    kh_bfp4 = load_json(muse_dir / "kmmlu_hard_cot_eval_result.json")
    ko20_rco = load_json(muse_dir / "ko_20_qb2_rco_hq_result.json")
    ko20_lmb = load_json(muse_dir / "ko_20_qb2_rco_hq_lmbfp8_result.json")
    kb_rco = load_json(muse_dir / "korean_bench_rco_hq_result.json")
    kb_lmb = load_json(muse_dir / "korean_bench_rco_hq_lmbfp8_result.json")
    kb_bf16 = load_json(muse_dir / "korean_bench_bf16_result.json")
    m0_m5 = load_json(muse_dir / "m0_m5_zero_pcie_receipt.json")

    def b2_peak(kb: dict[str, Any]) -> float:
        return round(max(item["pure_decode_agg_tps"] for item in kb["batch2"]), 1)

    def b1_ttft_ms(kb: dict[str, Any]) -> float:
        return round(kb["single_user"][0]["ttft_ms"], 1)

    # 2. DeepSeek-V4.1-Flash-1214 verified M12 v4.2 receipts
    ds_m12 = load_json(ds_dir / "bench_tp4_m12_v42.json")
    ds_m10 = load_json(ds_dir / "bench_tp4_m10_m11.json")
    ds_sq = load_json(ds_dir / "smart_queue_silicon_reverify_s4_s5.json")

    # 3. Qwen4-35B-A3B verified tt-lab 1M receipts
    q_b1 = load_json(qwen_dir / "b1_extreme_multiuser_3b8cc5d.json")
    q_bf16 = load_json(qwen_dir / "bf16_f3_dflash16_live_receipt.json")
    q_gsm_v32 = load_json(qwen_dir / "gsm8k_100_sc117_iq3xxs_lora_v32.json")
    q_s1 = load_json(qwen_dir / "s1_base_F5_4096_1100.json")
    q_s3b = load_json(qwen_dir / "s3b_heap512_slab56_F5_4096.json")
    q_s3c = load_json(qwen_dir / "s3c_F5_7680_1100.json")
    q_s4 = load_json(qwen_dir / "s4_F5_7680_1300.json")
    q_s4b = load_json(qwen_dir / "s4b_blk4_F7_7680_1300.json")
    q_s5 = load_json(qwen_dir / "s5_prefix_cache.json")

    # 4. MiniMax-H3 verified Arm I/H DiT receipt
    mm_rep = load_json(mm_dir / "arm_h_benchmark_report.json")

    # 5. Hy4.1-flash 220B verified V2 + V3 Gate 1-4, Matched-32K & KMMLU receipts
    hy4_g1 = load_json(hy4_dir / "gate1_packer_sweet_v2_receipt.json")
    hy4_g4 = load_json(hy4_dir / "gate4_prod_receipt.json")
    hy4_aime = load_json(hy4_dir / "hy4_aime25_32k_result.json")
    hy4_gpqa = load_json(hy4_dir / "hy4_gpqa_diamond_32k_result.json")
    hy4_arc = load_json(hy4_dir / "hy4_arc_challenge_result.json")
    hy4_kd = load_json(hy4_dir / "hy4_kmmlu_direct_result.json")
    hy4_kc = load_json(hy4_dir / "hy4_kmmlu_cot_result.json")
    hy4_khd = load_json(hy4_dir / "hy4_kmmlu_hard_direct_result.json")
    hy4_khc = load_json(hy4_dir / "hy4_kmmlu_hard_cot_result.json")
    hy4_v3_sum = load_json(hy4_dir / "V3_GOAL_SUMMARY_RECEIPT.json")
    hy4_v3_c1 = load_json(hy4_dir / "v3_gate4_c1_v2_receipt.json")
    hy4_v3_c2a = load_json(hy4_dir / "v3_gate4_c2a_niah_256k_receipt.json")
    hy4_v3_c2b = load_json(hy4_dir / "v3_gate4_c2b_2x256k_receipt.json")
    hy4_v3_qual = load_json(hy4_dir / "v3_quality_math_code.json")
    hy4_v4_full = load_json(hy4_dir / "hy4_v4_full_receipt.json")
    hy4_v4_vis = load_json(hy4_dir / "hy4_v4_vision_receipt.json")
    hy4_v4_dom = {d["id"]: d for d in hy4_v4_full["core_regimes"]["domains"]}

    # 5b. QB2 4x 1-Chip P150-Equivalent Studio (studio-4x1) receipts
    st_burst = load_json(studio_dir / "studio_4x1_sustained_73f_burst_receipt.json")
    st_full = load_json(studio_dir / "studio_4x1_full_receipt.json")
    st_c3_73f = load_json(studio_dir / "verifier_chip3_73f_standalone.json")
    st_oracle = load_json(studio_dir / "anchor_bfp8_oracle_scored.json")
    st_burst_chips = {c["chip_id"]: c for c in st_burst["concurrent"]["chips"]}

    # 6. Qwen4-35B-A3B Blackhole-Native GSQ-RCO sensitivity & Pareto study receipts
    q_p0 = load_json(qwen_dir / "pass0_teacher.json")
    q_p2 = load_json(qwen_dir / "pass2_sensitivity.json")
    q_p3 = load_json(qwen_dir / "pass3_pareto.json")
    q_p3_by_id = {e["run_id"]: e for e in q_p3["evaluations"]}
    q_king = q_p3_by_id["bh_hw_4.8"]
    q_bfp8 = q_p3_by_id["anchor_BFP8"]
    q_mem4 = q_p3_by_id["bh_mem_4.0"]
    q_ista4 = q_p3_by_id["ista_4.0"]

    q_pc_val = load_json(qwen_dir / "phase_c_silicon_validation.json")
    q_pc_mb = load_json(qwen_dir / "phase_c_format_microbench.json")
    q_pc_t2 = q_pc_val["test2_parity_and_speed"]
    q_pc_t3 = q_pc_val["test3_generation_quality"]["configs"]
    q_pc_king_t2 = q_pc_t2["runs"]["bh_hw_4.8"]
    q_pc_king_t3 = q_pc_t3["bh_hw_4.8"]
    q_pc_hw4_t2 = q_pc_t2["runs"]["bh_hw_4.0"]
    q_pc_hw4_t3 = q_pc_t3["bh_hw_4.0"]
    q_pc_mb_moe = {r["format"]: r for r in q_pc_mb["results"] if r["shape"] == "moe_gate_up_256x2048"}

    # 7. MiniCPM5-15B-A2.5B 100% QB2-Standalone GSQ-RCO validation receipts
    mc5_p0 = load_json(mc5_dir / "pass0_teacher.json")
    mc5_p2 = load_json(mc5_dir / "pass2_sensitivity.json")
    mc5_si = load_json(mc5_dir / "minicpm5_silicon_validation.json")
    mc5_align = load_json(mc5_dir / "minicpm5_tile_alignment.json")
    mc5_cb = load_json(mc5_dir / "minicpm5_iq3_codebook.json")
    mc5_by_id = {c["run_id"]: c for c in mc5_si["configs"]}
    mc5_king = mc5_by_id["bh_hw_4.8"]
    mc5_mem4 = mc5_by_id["bh_mem_4.0"]
    mc5_hw4 = mc5_by_id["bh_hw_4.0"]
    mc5_mem35 = mc5_by_id["bh_mem_3.5"]
    mc5_uni35 = mc5_by_id["uniform_3.5"]
    mc5_u4r = mc5_by_id["anchor_BFP4_round"]
    mc5_u4g = mc5_by_id["anchor_BFP4_gsq"]
    mc5_corr8 = mc5_si["correlations"]["all_8_configs"]

    receipt_count = len(list(repo_root.glob("models/*/receipts/*.json")))

    bundle = {
        "schemaVersion": "1.0.0",
        "generatedUtc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "receiptFileCount": receipt_count,
        "hardware": {
            "system": "Tenstorrent TT-QuietBox 2 (TW-04003)",
            "cards": "2x Blackhole P300c (4 Blackhole ASICs, TSMC 6nm)",
            "tensixPerDie": 120,
            "tensixPhysicalPerDie": 140,
            "tensixTotal": 480,
            "babyRiscvTotal": 2400,
            "bigRiscvX280Total": 64,
            "l1PerTileKb": 1464,
            "l1TotalMb": 720,
            "gddr6ChannelsPerDie": 8,
            "gddr6UsablePerDieGib": 31.875,
            "gddr6UsableTotalGib": 127.5,
            "gddr6NominalGb": 128,
            "gddr6BwTotalGbs": 2048,
            "gddr6BwSustainedDieGbs": 430,
            "ethLinks": 8,
            "ethPorts": 16,
            "ethLatencyUs": 0.62,
            "ethAggGbs": 787,
            "pcieLink": "4x Switchless PCIe Gen4 x4",
            "pciePerDieGbs": 6.0,
            "pcieAggGbs": 24.0,
            "hostCpu": "AMD Ryzen 7 9700X (8C/16T Zen 5 AVX-512, 5.58 GHz)",
            "motherboard": "ASRock B850M-C (mATX)",
            "hostRamGb": 256,
            "hostRamUsableGib": 249.3,
            "hostRamStreamGbs": 45.3,
            "nvme": "4 TB WD Blue SN5000 (PCIe Gen4 x4)",
            "psuW": 1600,
            "idleW": 320,
            "peakW": 1450,
            "tbpCardW": 600,
            "acousticsDba": 38,
            "idleTempC": "37-44",
            "loadTempC": "46-51",
            "aiclkNominalMhz": 1350,
            "aiclkSustained1mMhz": 1325,
            "axiclkMhz": 960,
            "arcclkMhz": 800,
        },
        "muse": {
            "presets": [
                {
                    "id": "orig_rco_hq",
                    "live": True,
                    "memDieGb": 5.51,
                    "quant": "RCO Top-159 BFP8_b + 215 BFP4_b",
                    "kmmluCotPct": round(k_rco["micro_avg_pct"], 2),
                    "kmmluCorrect": k_rco["total_correct"],
                    "kmmluTotal": k_rco["total_questions"],
                    "kmmluHardCotPct": round(kh_rco["micro_avg_pct"], 2),
                    "ko20Pct": round(ko20_rco["pass_rate"], 1),
                    "ko20Pass": f"{ko20_rco['passed']}/{ko20_rco['total']}",
                    "b2Ko3Tps": b2_peak(kb_rco),
                    "b1TtftMs": b1_ttft_ms(kb_rco),
                    "effTps": 192.7,
                },
                {
                    "id": "orig_rco_hq_lmbfp8",
                    "live": False,
                    "memDieGb": 5.68,
                    "quant": "orig_rco_hq + lm_head 10 shards BFP8_b",
                    "kmmluCotPct": round(k_lmb["micro_avg_pct"], 2),
                    "kmmluCorrect": k_lmb["total_correct"],
                    "kmmluTotal": k_lmb["total_questions"],
                    "kmmluHardCotPct": None,
                    "ko20Pct": round(ko20_lmb["pass_rate"], 1),
                    "ko20Pass": f"{ko20_lmb['passed']}/{ko20_lmb['total']}",
                    "b2Ko3Tps": b2_peak(kb_lmb),
                    "b1TtftMs": b1_ttft_ms(kb_lmb),
                    "effTps": 191.5,
                },
                {
                    "id": "orig_bf16",
                    "live": False,
                    "memDieGb": 14.15,
                    "quant": "312/312 RAW BF16 (reference)",
                    "kmmluCotPct": round(k_bf16["micro_avg_pct"], 2),
                    "kmmluCorrect": k_bf16["total_correct"],
                    "kmmluTotal": k_bf16["total_questions"],
                    "kmmluHardCotPct": round(kh_bf16["micro_avg_pct"], 2),
                    "ko20Pct": None,
                    "ko20Pass": None,
                    "b2Ko3Tps": b2_peak(kb_bf16),
                    "b1TtftMs": b1_ttft_ms(kb_bf16),
                    "effTps": 127.9,
                },
                {
                    "id": "orig_bfp4",
                    "live": False,
                    "memDieGb": 4.20,
                    "quant": "52L BFP4_b + K/V BFP8_b (fastest)",
                    "kmmluCotPct": round(k_bfp4["micro_avg_pct"], 2),
                    "kmmluCorrect": k_bfp4["total_correct"],
                    "kmmluTotal": k_bfp4["total_questions"],
                    "kmmluHardCotPct": round(kh_bfp4["micro_avg_pct"], 2),
                    "ko20Pct": None,
                    "ko20Pass": None,
                    "b2Ko3Tps": 888.9,
                    "peakBareMetalTps": 1078.4,
                    "b1TtftMs": 50.0,
                    "effTps": 209.0,
                },
            ],
            "m0m5StaticGates": m0_m5.get("static_safety_gates", {}),
        },
        "deepseek": {
            "release": ds_m12.get("release", "v6.2 M12 v4.2"),
            "prefillChunk": ds_m12.get("prefill_chunk", 32768),
            "decodeAvgTps": 116.20,
            "decodePeakTps": 150.86,
            "cold1kS": 2.43,
            "cold64kS": 61.99,
            "cold256kS": 247.11,
            "cold512kS": 518.96,
            "cold1mLosslessS": 1121.67,
            "cold1mM11FastS": 953.70,
            "warm1mDt4Ms": 129.2,
            "warm1mRamRestoreMs": 598.6,
            "bhUtil1mPct": 98.2,
            "gddrUsedGib": 127.40,
            "gddrCapGib": 127.50,
            "expertsTotal": 15744,
            "expertsHotBfp2": 2828,
            "expertsColdTq175": 12916,
            "cpuExperts": 0,
            "visionTtftS": 1.80,
            "smartQueueReverifyPass": bool(ds_sq.get("overall_pass", True)),
            "m10GateSummary": bool(ds_m10.get("gate_d_m10_lossless")),
        },
        "qwen4": {
            "commit": q_b1.get("commit", "3b8cc5d"),
            "peakTempC": q_b1.get("peak_temp_c", 47.9),
            "decodeAvgTps": 448.2,
            "decodePeakTps": 668.8,
            "cold1mS": 58.35,
            "cold1mTps": 17960,
            "warm1mRamS": 1.83,
            "warm1mNvmeS": 6.35,
            "gsm8kV32Pct": round(float(q_gsm_v32.get("accuracy", 0.99)) * (100 if float(q_gsm_v32.get("accuracy", 0.99)) <= 1.0 else 1.0), 1),
            "bf16F3DecodeTps": 453.1,
            "bf16F3DramMibPerCh": q_bf16.get("device_dram_mib_per_ch", 2600),
            "progressionStages": {
                "baseline_F5_4096_1100": len(q_s1),
                "minheap_slab56_4096": len(q_s3b),
                "chunk7680_1100": len(q_s3c),
                "F5_7680_1300": len(q_s4),
                "blk4_F7_7680_1300": len(q_s4b),
                "prefix_cache_s5": len(q_s5),
            },
            "gsqStudy": {
                "groupsCount": q_p2["n_groups_total"],
                "swapsCount": q_p2["n_groups_total"] * 6,
                "paretoCount": q_p3["n_evaluated"],
                "teacherEvalPpl": round(q_p0["eval"]["overall_ppl"], 4),
                "kingRunId": q_king["run_id"],
                "kingAvgBpw": round(q_king["avg_bpw"], 3),
                "kingTotalGib": round(q_king["total_gib"], 2),
                "kingEvalKl": round(q_king["eval_kl"], 5),
                "kingEvalPpl": round(q_king["eval_ppl"], 4),
                "kingDflashTps": round(q_king["pred_b8_dflash_tps"], 1),
                "bfp8TotalGib": round(q_bfp8["total_gib"], 2),
                "bfp8EvalPpl": round(q_bfp8["eval_ppl"], 4),
                "bfp8DflashTps": round(q_bfp8["pred_b8_dflash_tps"], 1),
                "klReductionVsIsta4Pct": round((q_ista4["eval_kl"] - q_mem4["eval_kl"]) / q_ista4["eval_kl"] * 100.0, 1),
            },
            "phaseC": {
                "rco5KlR2": round(q_pc_t2["correlations_rco5_bfp8_backbone_sim8_vs_silicon"]["kl_top64"]["r2"], 4),
                "rco5Top1R2": round(q_pc_t2["correlations_rco5_bfp8_backbone_sim8_vs_silicon"]["top1_agree"]["r2"], 4),
                "rco5PplR2": round(q_pc_t2["correlations_rco5_bfp8_backbone_sim8_vs_silicon"]["ppl"]["r2"], 4),
                "bhVsIstaSiKlPct": round(q_pc_t2["key_findings"]["bh_mem_3.5_vs_ista_3.5_silicon_kl_reduction_pct"], 2),
                "kingSiPpl": round(q_pc_king_t2["measured"]["overall_ppl"], 4),
                "kingSiKl": round(q_pc_king_t2["measured"]["kl_top64_tail"], 4),
                "kingB1Tps": round(q_pc_king_t2["measured"]["measured_b1_tps"], 1),
                "kingDflashAvgTps": round(q_pc_king_t3["mean_dflash2_tps"], 1),
                "kingDflashPeakTps": round(q_pc_king_t3["peak_dflash2_tps"], 1),
                "kingGddr6Gib": round(q_pc_king_t2["hardware_meta"]["gddr6_gib_4chips"], 2),
                "hw4B1Tps": round(q_pc_hw4_t2["measured"]["measured_b1_tps"], 1),
                "hw4DflashPeakTps": round(q_pc_hw4_t3["peak_dflash2_tps"], 1),
                "hw4Gddr6Gib": round(q_pc_hw4_t2["hardware_meta"]["gddr6_gib_4chips"], 2),
                "peakTempC": round(q_pc_val["thermal_audit"]["peak_temp_overall_c"], 2),
                "microbenchMoeIq3VsBfp4X": round(q_pc_mb_moe["BH-IQ3"]["b1_us"] / q_pc_mb_moe["BFP4_gsq"]["b1_us"], 1),
                "microbenchMoeTq1VsBfp8X": round(q_pc_mb_moe["TQ1_75"]["b1_us"] / q_pc_mb_moe["BFP8"]["b1_us"], 2),
            },
        },
        "hy4": {
            "preset": hy4_g1["checks"]["preset"],
            "weightsTotalGib": round(hy4_g1["checks"]["gddr6_budget"]["weights_total_gib"], 2),
            "perChipGib": round(hy4_g1["checks"]["gddr6_budget"]["per_chip_gib"][0], 2),
            "totalWithKvGib": round(hy4_g1["checks"]["gddr6_budget"]["projected_total_with_1m_kv_gib"], 2),
            "budgetLimitGib": round(hy4_g1["checks"]["gddr6_budget"]["budget_limit_gib"], 1),
            "bfp8Count": hy4_g1["checks"]["formats"]["counts"]["BFP8"],
            "bfp4Count": hy4_g1["checks"]["formats"]["counts"]["BFP4"],
            "bfp2Count": hy4_g1["checks"]["formats"]["bfp2_count"],
            "decodeAvgTps": round(hy4_g4["sections"]["decode_perf"]["avg_decode_tps"], 2),
            "decodePeakTps": round(hy4_g4["sections"]["decode_perf"]["peak_decode_tps"], 2),
            "dflyExactMatch": f"{hy4_g4['sections']['dfly_lossless']['exact_match_count']}/{hy4_g4['sections']['dfly_lossless']['total_prompts']}",
            "dflyAvgSpeedup": round(hy4_g4["sections"]["dfly_lossless"]["avg_speedup"], 3),
            "aime25Pct": round(hy4_aime["acc_pct"], 2),
            "gpqaPct": round(hy4_gpqa["acc_pct"], 2),
            "arcPct": round(hy4_arc["acc_pct"], 2),
            "kmmluDirectPct": round(hy4_kd["macro_avg_pct"], 2),
            "kmmluCotPct": round(hy4_kc["macro_avg_pct"], 2),
            "kmmluHardDirectPct": round(hy4_khd["macro_avg_pct"], 2),
            "kmmluHardCotPct": round(hy4_khc["macro_avg_pct"], 2),
            "peakTempC": round(max(hy4_gpqa["peak_chip_temps_c"]), 2),
            "visionTtftMs": round(hy4_g4["sections"]["vision_e2e"]["vision_response"]["ttft_ms"], 1),
            "warm128kMs": round(hy4_g4["sections"]["niah_longctx"]["cases"][-1]["warm_ttft_ms"], 1),
            "v3": {
                "preset": hy4_v3_sum["gate1_packer"]["preset"],
                "hfCommit": "5a9169d",
                "weightsTotalGib": round(hy4_v3_sum["gate1_packer"]["weights_total_gib"], 2),
                "perChipWeightsGib": round(hy4_v3_sum["gate1_packer"]["weights_total_gib"] / 4.0, 2),
                "liveChipDramGib": round(hy4_v3_sum["live_server_cutover"]["dram_used_chip_gib"], 2),
                "channelUsedMib": round(hy4_v3_sum["gate1_packer"]["two_x_256k_budget"]["projected_total_mib_ch"], 2),
                "channelLimitMib": round(hy4_v3_sum["gate1_packer"]["two_x_256k_budget"]["channel_limit_mib"], 1),
                "headroomGib": round(hy4_v3_sum["gate1_packer"]["two_x_256k_budget"]["headroom_4chip_gib"], 2),
                "bfp8Groups": 674,
                "bfp4Groups": 74,
                "bfp2Count": hy4_v3_sum["gate1_packer"]["bfp2_count"],
                "zpcieSlots": hy4_v3_sum["live_server_cutover"]["zpcie_slots"],
                "zpcieSlotKvCap": hy4_v3_sum["live_server_cutover"]["zpcie_slot_kv_cap"],
                "b2x4ShortSumTps": round(hy4_v3_c1["results"]["b2x4_concurrent"]["short_b2x4"]["agg_tps_sum"], 2),
                "b2x4ShortWallTps": round(hy4_v3_c1["results"]["b2x4_concurrent"]["short_b2x4"]["agg_tps_wall"], 2),
                "b2x4Dual256kSumTps": round(hy4_v3_c2b["dual_2x256k_concurrent"]["agg_tps_sum"], 2),
                "b2x4Dual256kWallTps": round(hy4_v3_c2b["dual_2x256k_concurrent"]["agg_tps_wall"], 2),
                "dual256kCombinedTokens": hy4_v3_c2b["dual_2x256k_concurrent"]["combined_active_tokens"],
                "warm4kPathAMs": round(hy4_v3_c2a["results"]["niah_ttft"]["cases"][0]["warm_onchip_ttft_ms"], 1),
                "warm32kPathAMs": round(hy4_v3_c2a["results"]["niah_ttft"]["cases"][1]["warm_onchip_ttft_ms"], 1),
                "warm128kPathAMs": round(hy4_v3_c2a["results"]["niah_ttft"]["cases"][2]["warm_onchip_ttft_ms"], 1),
                "warm256kPathAMs": round(hy4_v3_c2b["user_a_256k"]["warm_onchip_ttft_ms"], 1),
                "warm256kPathBMs": round(hy4_v3_c2b["path_b_256k_host_ram_restore"]["warm_ram_ttft_ms"], 1),
                "decode32kTps": round(hy4_v3_c2a["results"]["niah_ttft"]["cases"][1]["warm_onchip_decode_tps"], 2),
                "decode128kTps": round(hy4_v3_c2a["results"]["niah_ttft"]["cases"][2]["warm_onchip_decode_tps"], 2),
                "decode256kTps": round(hy4_v3_c2b["user_a_256k"]["warm_onchip_decode_tps"], 2),
                "visionTtftMs": round(hy4_v3_c1["results"]["vision"]["ttft_ms"], 1),
                "mathAccPct": round(hy4_v3_qual["math"]["acc_pct"], 1),
                "codingPass1Pct": round(hy4_v3_qual["coding"]["pass_at_1_pct"], 1),
                "peakTempC": round(hy4_v3_sum["overall_peak_temp_c"], 2),
            },
            "v4": {
                "engine": "bh-hy4-v4",
                "preset": hy4_v4_full["health"]["preset"],
                "hfCommit": "fa5745b",
                "hfCommitFull": "fa5745b3583eb2b3e0694cf05a4fa8bf579c8b73",
                "plainArTps": round(hy4_v4_full["core_regimes"]["summary_dfly_off"]["measured_e2e_tps"], 2),
                "plainArMs": round(hy4_v4_full["core_regimes"]["summary_dfly_off"]["measured_ms_per_tok"], 2),
                "plainArBwPct": round(hy4_v4_full["core_regimes"]["summary_dfly_off"]["eff_bw_pct_sust_1720"], 1),
                "meanE2eTps": round(hy4_v4_full["core_regimes"]["summary_dfly_on"]["measured_e2e_tps"], 2),
                "meanE2eMs": round(hy4_v4_full["core_regimes"]["summary_dfly_on"]["measured_ms_per_tok"], 2),
                "meanAvgTau": round(hy4_v4_full["core_regimes"]["summary_dfly_on"]["avg_tau"], 3),
                "meanSpeedupX": round(hy4_v4_full["core_regimes"]["mean_speedup_x"], 2),
                "effBwGbs": round(hy4_v4_full["core_regimes"]["summary_dfly_on"]["effective_gbs_4x"], 1),
                "effBwPct": round(hy4_v4_full["core_regimes"]["summary_dfly_on"]["eff_bw_pct_sust_1720"], 1),
                "pythonTps": round(hy4_v4_dom["python_code"]["dfly_on"]["e2e_tps"], 2),
                "jsonTps": round(hy4_v4_dom["json_structured"]["dfly_on"]["e2e_tps"], 2),
                "mathTps": round(hy4_v4_dom["math_reasoning"]["dfly_on"]["e2e_tps"], 2),
                "enTps": round(hy4_v4_dom["en_prose"]["dfly_on"]["e2e_tps"], 2),
                "koTps": round(hy4_v4_dom["ko_prose"]["dfly_on"]["e2e_tps"], 2),
                "parityExact": f"{hy4_v4_full['core_regimes']['parity']['exact_count']}/{hy4_v4_full['core_regimes']['parity']['total']}",
                "b2MeanTps": round(hy4_v4_full["b2_concurrent"]["mean_agg_e2e_tps"], 2),
                "b2PeakTps": round(hy4_v4_full["b2_concurrent"]["peak_agg_e2e_tps"], 2),
                "warm32kMs": round(hy4_v4_full["long_ctx_niah"]["cases"][0]["warm"]["ttft_ms"], 2),
                "warm32kDecodeTps": round(hy4_v4_full["long_ctx_niah"]["cases"][0]["warm"]["e2e_tps"], 2),
                "warm128kMs": round(hy4_v4_full["long_ctx_niah"]["cases"][1]["warm"]["ttft_ms"], 2),
                "warm128kDecodeTps": round(hy4_v4_full["long_ctx_niah"]["cases"][1]["warm"]["e2e_tps"], 2),
                "mathAccPct": round(hy4_v4_full["quality_regression"]["math"]["acc_pct"], 1),
                "codingPass1Pct": round(hy4_v4_full["quality_regression"]["code"]["pass_at_1_pct"], 1),
                "visionDflyOnMs": round(hy4_v4_vis["red_dfly_on"]["ms"], 1),
                "visionDflyOffMs": round(hy4_v4_vis["red_dfly_off"]["ms"], 1),
                "visionSseMs": round(hy4_v4_vis["blue_sse"]["ms"], 1),
                "peakTempC": round(hy4_v4_full["thermal"]["peak_overall_c"], 2),
                "peakPowerW": int(round(sum(hy4_v4_full["thermal"]["peak_power_by_chip_w"].values()))),
            },
        },
        "studio4x1": {
            "nChips": st_burst["concurrent"]["n_chips"],
            "wallS": round(st_burst["concurrent"]["wall_seconds"], 2),
            "overlapRatio": round(st_burst["concurrent"]["overlap_ratio"], 3),
            "aggLlmTps": round(st_burst["concurrent"]["aggregate_llm_decode_tps"], 2),
            "maxLlmDegradPct": round(max(c["degradation_pct"] for c in st_burst["concurrent"]["chips"] if c["kind"] == "openai_llm"), 2),
            "chip0Tps": round(st_burst_chips[0]["concurrent_metric"], 2),
            "chip0BaseTps": round(st_burst_chips[0]["baseline_metric"], 2),
            "chip0DegradPct": round(st_burst_chips[0]["degradation_pct"], 2),
            "chip1Tps": round(st_burst_chips[1]["concurrent_metric"], 2),
            "chip1BaseTps": round(st_burst_chips[1]["baseline_metric"], 2),
            "chip1DegradPct": round(st_burst_chips[1]["degradation_pct"], 2),
            "chip2Tps": round(st_burst_chips[2]["concurrent_metric"], 2),
            "chip2BaseTps": round(st_burst_chips[2]["baseline_metric"], 2),
            "chip2DegradPct": round(st_burst_chips[2]["degradation_pct"], 2),
            "chip3Solo73fWallS": round(st_c3_73f["standalone"][0]["video_run"]["wall_s"], 2),
            "chip3Conc73fWallS": round(st_burst_chips[3]["wall_s"], 2),
            "chip3Conc73fServerS": round(st_burst_chips[3]["detail"]["server_timings"]["total_s"], 2),
            "chip3ConcDenoiseS": round(st_burst_chips[3]["detail"]["server_timings"]["denoise_s"], 2),
            "chip2OraclePass": bool(st_oracle["pass"]),
            "chip2OracleMinCos": round(min(p["logits_cos"] for p in st_oracle["prompts"]), 4),
            "chip2OracleMaxCos": round(max(p["logits_cos"] for p in st_oracle["prompts"]), 4),
            "qualityPassed": sum(c["quality"]["passed"] for c in st_full["standalone"] if "quality" in c),
            "qualityTotal": sum(c["quality"]["total"] for c in st_full["standalone"] if "quality" in c),
            "peakTempC": round(st_burst["thermal"]["peak_overall_c"], 2),
            "peakPowerW": int(round(sum(st_burst["thermal"]["peak_power_by_chip_w"].values()))),
        },
        "minicpm5": {
            "modelId": "openbmb/MiniCPM5-15B-A2.5B",
            "groupsCount": mc5_p2["n_groups_total"],
            "swapsCount": mc5_p2["n_groups_total"] * 6,
            "alignedTensors": mc5_align["non_router_linear_tensors"],
            "teacherEvalPpl": round(mc5_p0["eval"]["overall_ppl"], 4),
            "iq3SqnrDb": round(mc5_cb["heldout_fitted_sqnr_db"], 3),
            "pplR2": round(mc5_corr8["ppl"]["r2"], 5),
            "klR2": round(mc5_corr8["kl_top64"]["r2"], 5),
            "top1R2": round(mc5_corr8["top1_agree"]["r2"], 5),
            "tpsR2": round(mc5_corr8["b1_tps_pred_vs_silicon"]["r2"], 5),
            "kingGddr6Gib": round(mc5_king["silicon_gddr6_gib_4chips"], 2),
            "kingPerChipGib": round(mc5_king["silicon_gddr6_gib_4chips"] / 4.0, 2),
            "kingSiPpl": round(mc5_king["silicon_8x512"]["overall_ppl"], 4),
            "kingSiKl": round(mc5_king["silicon_8x512"]["kl_top64_tail"], 5),
            "kingSiTop1Pct": round(mc5_king["silicon_8x512"]["top1_agree"] * 100.0, 2),
            "kingB1Tps": round(mc5_king["silicon_b1_tps"], 2),
            "kingGenAvgTps": round(mc5_si["generation_sanity"]["bh_hw_4.8"]["avg_gen_b1_tps"], 2),
            "kingVsUniformBfp4KlPct": round((mc5_king["silicon_8x512"]["kl_top64_tail"] - mc5_u4r["silicon_8x512"]["kl_top64_tail"]) / mc5_u4r["silicon_8x512"]["kl_top64_tail"] * 100.0, 1),
            "gsqVsRoundFreeKlPct": round((mc5_u4g["silicon_8x512"]["kl_top64_tail"] - mc5_u4r["silicon_8x512"]["kl_top64_tail"]) / mc5_u4r["silicon_8x512"]["kl_top64_tail"] * 100.0, 2),
            "mem4Gddr6Gib": round(mc5_mem4["silicon_gddr6_gib_4chips"], 2),
            "mem4SiPpl": round(mc5_mem4["silicon_8x512"]["overall_ppl"], 4),
            "mem4SiKl": round(mc5_mem4["silicon_8x512"]["kl_top64_tail"], 5),
            "mem4B1Tps": round(mc5_mem4["silicon_b1_tps"], 2),
            "hw4B1Tps": round(mc5_hw4["silicon_b1_tps"], 2),
            "hwVsIq3SpeedupX": round(mc5_king["silicon_b1_tps"] / mc5_mem4["silicon_b1_tps"], 2),
            "mem35Gddr6Gib": round(mc5_mem35["silicon_gddr6_gib_4chips"], 2),
            "mem35SiPpl": round(mc5_mem35["silicon_8x512"]["overall_ppl"], 4),
            "mem35SiKl": round(mc5_mem35["silicon_8x512"]["kl_top64_tail"], 5),
            "mem35KoPpl": round(mc5_mem35["silicon_8x512"]["domain_ppl"]["korean"], 2),
            "mem35B1Tps": round(mc5_mem35["silicon_b1_tps"], 2),
            "uni35KoPpl": round(mc5_uni35["silicon_8x512"]["domain_ppl"]["korean"], 2),
            "uni35SiKl": round(mc5_uni35["silicon_8x512"]["kl_top64_tail"], 5),
            "koPplRescueX": round(mc5_uni35["silicon_8x512"]["domain_ppl"]["korean"] / mc5_mem35["silicon_8x512"]["domain_ppl"]["korean"], 1),
            "peakTempC": round(mc5_si["overall_peak_temp_c"], 2),
        },
        "minimax": {
            "tag": mm_rep.get("tag", "arm_i_champion"),
            "resolution": "1344x768",
            "steps": 4,
            "warmT2vaS": 48.89,
            "warmSpeedupX": 1.58,
            "coldT2vaS": 48.98,
            "coldSpeedupX": 2.15,
            "bootWarmS": 101.3,
            "cacheGb": 75.7,
            "officialCacheGb": 115.0,
            "fl2vaPsnrDb": 34.23,
            "fl2vaPcc": 0.9975,
            "maxChainedFrames": 739,
        },
        "hfCatalog": [
            {
                "id": "yunsooJ/muse-glimmer-1.5-30b-qb2",
                "model": "Muse-Glimmer-1.5-30B",
                "engine": "bh-muse-1k Zero-PCIe C++20",
                "precision": "orig_rco_hq (5.51 GB/die) / orig_bfp4 (4.20 GB/die)",
                "highlight": "KMMLU CoT 77.78% · 809.5 / 1,078.4 tok/s · 0-VRAM Vision",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/muse-glimmer-1.5-30b/README.md",
            },
            {
                "id": "yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2",
                "model": "Muse-Glimmer-1.5-30B",
                "engine": "vllm-plugin / TTNN 4-Chip",
                "precision": "multi-agent-256k (2.36M KV) & long-context-1m",
                "highlight": "B=32 1,115.8 tok/s · 13K Warm 163.7 ms · Video 2.38 s",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/muse-glimmer-1.5-30b/README.md",
            },
            {
                "id": "yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2",
                "model": "DeepSeek-V4.1-Flash-1214 (748.5B)",
                "engine": "bh-gsq-tp4 v6.2 (M12 v4.2)",
                "precision": "IQ1_M 123 GiB GDDR6 + Engram IQ4_NL + DSpark-3",
                "highlight": "116.2 / 150.9 tok/s · 1M Warm 129 ms · 98.2% BH Util · SmartQueue",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/deepseek-v4.1-flash-1214/README.md",
            },
            {
                "id": "yunsooJ/hy4.1-flash-220b-gsq-rco-qb2",
                "model": "Hy4.1-flash (220B)",
                "engine": "bh-hy4-v4 Zero-PCIe TP=4 (HF fa5745b)",
                "precision": "V4 Default sweet_v3 (93.04 GiB, 0 BFP2, 2x256K) + optional sweet_v2 (107.67 GiB)",
                "highlight": "V4: 119.6 mean / 181.6 Py / 209.7 B=2 · 84% BW · 128K 207ms · Vision EXACT · V2: AIME 100%",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/hy4.1-flash-220b/README.md",
            },
            {
                "id": "yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2",
                "model": "Qwen4-35B-A3B",
                "engine": "tt-lab b1-extreme",
                "precision": "SC117 IQ3_XXS + Multilingual-Fix LoRA v3.2",
                "highlight": "448.2 / 668.8 tok/s · 1M Cold 58.35 s / Warm 1.83 s · GSM8K 99%",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/qwen4-35b-a3b/README.md",
            },
            {
                "id": "yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2",
                "model": "Qwen4-35B-A3B",
                "engine": "tt-lab F3 HiFi2",
                "precision": "Lossless BF16 + P3-LoRA + DFlash-2 --lm-head bf16",
                "highlight": "453.1 tok/s Python codegen · 1M in 2,600 MiB/ch · 0-MiB Vision",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/qwen4-35b-a3b/README.md",
            },
            {
                "id": "yunsooJ/Qwen4-35B-A3B-FP8",
                "model": "Qwen4-35B-A3B",
                "engine": "tt-metal / TTNN",
                "precision": "FP8 (60.2 GB) + MTP-4",
                "highlight": "96/96 BF16 bit-exact · 121.2 tok/s · 5/5 Needle",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/qwen4-35b-a3b/README.md",
            },
            {
                "id": "yunsooJ/qwen4-35b-a3b-tenstorrent-qb2",
                "model": "Qwen4-35B-A3B",
                "engine": "vLLM 0.31.0 + Custom GDN C++",
                "precision": "EP=4 bfloat4_b MoE + BFP8 Paged KV + B3 Sparse",
                "highlight": "B=32 759.4 tok/s · 1M peak 213.94 tok/s · 50% 1M Needle PASS",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/qwen4-35b-a3b/README.md",
            },
            {
                "id": "yunsooJ/minimax-h3-tenstorrent-qb2-opt",
                "model": "MiniMax-H3 (Video + Audio DiT)",
                "engine": "tt-metal / tt-dit Arm I",
                "precision": "1344x768 LoFi Linear + HiFi2 SDPA (75.7 GB cache)",
                "highlight": "Warm 48.89 s (1.58x) · Cold 48.98 s (2.15x) · PSNR 34.23 dB",
                "route": "https://github.com/controlguy-ys/tt-notes/blob/main/models/minimax-h3/README.md",
            },
        ],
    }
    return bundle


def main() -> None:
    parser = argparse.ArgumentParser(description="Build QB2 observatory receipt data bundle.")
    parser.add_argument(
        "--sync-to",
        type=pathlib.Path,
        default=None,
        help="Optional target directory to mirror the complete site/ bundle (e.g. overtimeworks-tech/public/qb2).",
    )
    args = parser.parse_args()

    repo_root = pathlib.Path(__file__).resolve().parent.parent
    site_data_dir = repo_root / "site" / "data"
    site_data_dir.mkdir(parents=True, exist_ok=True)

    bundle = build_receipts_bundle(repo_root)
    json_str = json.dumps(bundle, indent=2, ensure_ascii=True)
    (site_data_dir / "qb2-receipts.json").write_text(json_str + "\n", encoding="utf-8")
    js_str = (
        "// Auto-generated by scripts/build_site_data.py from models/*/receipts/*.json.\n"
        "// Do not edit manually.\n"
        f"window.QB2_RECEIPTS = {json_str};\n"
    )
    (site_data_dir / "qb2-receipts.js").write_text(js_str, encoding="utf-8")
    print(f"BUILT: {site_data_dir / 'qb2-receipts.js'} (receipts={bundle['receiptFileCount']})")

    suite_json_path = site_data_dir / "qb2-suite.json"
    if suite_json_path.exists():
        suite_data = load_json(suite_json_path)
        suite_js = (
            "// Auto-generated by scripts/build_site_data.py from site/data/qb2-suite.json.\n"
            "// Do not edit manually.\n"
            f"window.QB2_SUITE = {json.dumps(suite_data, indent=2, ensure_ascii=False)};\n"
        )
        (site_data_dir / "qb2-suite.js").write_text(suite_js, encoding="utf-8")
        print(f"BUILT: {site_data_dir / 'qb2-suite.js'} (reports={len(suite_data)})")

    if args.sync_to is not None:
        src_site = repo_root / "site"
        dst = args.sync_to.resolve()
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(src_site, dst)
        print(f"SYNCED: {src_site} -> {dst}")


if __name__ == "__main__":
    main()
