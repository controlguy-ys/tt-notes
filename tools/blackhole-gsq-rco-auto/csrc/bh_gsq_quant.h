// SPDX-License-Identifier: Apache-2.0
#pragma once

#include "bh_gsq_abi.h"

#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace bh_gsq {

struct QuantMetrics {
    double bpw = 0.0;
    double sqnr_db = 0.0;
    double cosine_sim = 0.0;
    double rmse = 0.0;
    double max_abs_err = 0.0;
    size_t packed_bytes = 0;
};

struct RcoTensorEntry {
    std::string name;
    std::string gguf_qtype;
    uint64_t rows = 0;
    uint64_t cols = 0;
    double sensitivity = 0.0;
    uint32_t assigned_fmt = BH_FMT_BFP4;
};

uint16_t f32_to_bf16(float v);
float bf16_to_f32(uint16_t h);

// Pack one 16-row strip (shape [16, k], row-major FP32) into Blackhole hardware strip bytes.
std::vector<uint8_t> pack_strip_bf16(const float *w16, uint32_t k);
std::vector<uint8_t> pack_strip_bfp8(const float *w16, uint32_t k);
std::vector<uint8_t> pack_strip_bfp4(const float *w16, uint32_t k, bool gsq_opt = true);
std::vector<uint8_t> pack_strip_bfp2(const float *w16, uint32_t k, bool gsq_opt = true);
std::vector<uint8_t> pack_strip_tq1_75(const float *w16, uint32_t k, bool gsq_opt = false);

// Fit an optimal 8-level non-uniform GSQ codebook on sample weights (Lloyd-Max / coordinate descent).
BhGsqCodebook fit_iq3_codebook(const float *samples, size_t n, int iters = 24);
BhGsqCodebook default_iq3_codebook();
void build_iq3_single_lut(const BhGsqCodebook &cb, uint8_t single_lut[16][8]);
void build_iq3_pair_lut(const BhGsqCodebook &cb, uint16_t pair_lut[16][64]);
std::vector<uint8_t> pack_strip_iq3(const float *w16, uint32_t k, const BhGsqCodebook &cb);

// Unpack any Blackhole hardware strip back to [16, k] row-major FP32 (exact hardware decode).
void unpack_strip(const uint8_t *packed, uint32_t fmt, uint32_t k, float *out16,
                  const BhGsqCodebook *cb = nullptr);

// Bit-exact host MatVec proxy for one 16-row strip: y[16] = W_decoded[16, k] @ x_bf16[k].
void matvec_strip_proxy(const uint8_t *packed, uint32_t fmt, uint32_t k, const uint16_t *x_bf16,
                        float y_out[16], const BhGsqCodebook *cb = nullptr, bool hw_srcb_trunc = false);

// Evaluate reconstruction metrics of a full [rows, cols] FP32 matrix (rows multiple of 16, cols multiple of 64).
QuantMetrics evaluate_matrix_quant(const float *w, uint32_t rows, uint32_t cols, uint32_t fmt,
                                   bool gsq_opt = true, const BhGsqCodebook *cb_in = nullptr,
                                   BhGsqCodebook *cb_out = nullptr);

// RCO sensitivity-guided allocator across projection tensors to meet a target average bpw budget.
double solve_rco_allocation(std::vector<RcoTensorEntry> &entries, double target_bpw, bool allow_iq3 = true);
const char *fmt_name(uint32_t fmt);

// Extract a 64-K-tile-aligned K range [kt_start, kt_start + kt_count) from a BH_CHUNK_K-chunked strip
// into a valid BH_CHUNK_K-chunked output strip (zero dequant/requant, 100% NVMe-cache compatible).
void slice_strip_k_range(const uint8_t *src, uint32_t fmt, uint32_t k_total,
                         uint32_t kt_start, uint32_t kt_count, uint8_t *dst);

// M8 Generalized Dense K-Split per-tile plan descriptor (BH_RUN_FLAG_KSPLIT_GEN, 120 tiles).
struct KsGenTilePlan {
    uint32_t base_strips = 0u;
    uint32_t stripA = 0u;      // Absolute tail strip index [base_strips*120 .. total_strips-1]
    uint32_t stripB = 0u;
    uint16_t kA = 0u;          // Cols in Slice A (multiple of 64, 0 if none)
    uint16_t kB = 0u;          // Cols in Slice B (multiple of 64, 0 if none; in_offB is always 0)
    uint16_t in_offA = 0u;     // Input col offset for Slice A
    uint8_t peerA = 0xFFu;     // Owner tile for Slice A (0xFF if owned or kA==0)
    uint8_t peerB = 0xFFu;     // Owner tile for Slice B (0xFF if owned or kB==0)
    uint8_t peerA_slot = 0u;   // Receive slot [0..2] on peerA
    uint8_t peerB_slot = 0u;   // Receive slot [0..2] on peerB
    uint8_t num_recv = 0u;     // Number of helper partials received [0..3]
    uint8_t recv_tile[3] = {0u, 0u, 0u};
    uint8_t recv_ack_mask = 0u; // bit j: 0=helper sent Slice A (ACK0), 1=helper sent Slice B (ACK1)
    uint32_t out_row_off = 0u; // Owned tail strip output row offset
};

bool ksplit_gen_enabled(size_t n_tiles, uint32_t out_rows, uint32_t k, uint32_t fmt);
std::vector<KsGenTilePlan> build_ksplit_gen_plan(uint32_t out_rows, uint32_t k);

// M9a: DeepSeek-V4.1 indexer key incremental striped BF16 packer (shared between strata-bh runtime & microbench).
// Global 16-key strip S = p/16 -> chip = S % n_chips, tile = (S / n_chips) % n_tiles.
// Each strip is 4,096 B (8 x 16x16 col-major BF16 tiles, 100% bit-exact for kKvFp4p E2M1 * pow2 keys!).
struct BhIndexKeyShadow {
    uint32_t chip_id = 0u;
    uint32_t n_chips = 4u;
    uint32_t n_tiles = 120u;
    uint32_t k_len_packed = 0u;
    uint32_t n_strips_chip = 0u;
    bool bfp8 = false;                           // M10c: true when tile_bf16 holds BFP8_b (2,176 B/strip)
    std::vector<std::vector<uint8_t>> tile_bf16; // [n_tiles], each my_strips * (bfp8 ? 2176 : 4096) B

    void reset(uint32_t chip, uint32_t chips, uint32_t tiles = 120u, bool use_bfp8 = false) {
        chip_id = chip;
        n_chips = chips;
        n_tiles = tiles;
        k_len_packed = 0u;
        n_strips_chip = 0u;
        bfp8 = use_bfp8;
        tile_bf16.assign(tiles, {});
    }
};

// Unpack one DeepSeek-V4.1 kKvFp4p row (80 B = 64 B E2M1 nibbles + 4 B UE8M0 scales + 12 B pad) to 128 FP32 / BF16.
void unpack_index_fp4p_row128_f32(const uint8_t *kr, float *dst128);
void unpack_index_fp4p_row128_bf16(const uint8_t *kr, uint16_t *dst128);

// Compute deterministic per-tile GDDR6 stride (bytes/tile on a channel) and exact tight per-channel bytes required.
uint32_t bh_index_tile_dram_stride(uint32_t k_len_total, uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles = 120u);
uint64_t bh_index_dram_bytes_per_ch(uint32_t k_len_total, uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles = 120u,
                                    bool bfp8 = false);

// Incrementally pack k_fp4p [k_start .. k_end) (80 B/row) into chip's shadow (re-packs boundary partial strip cleanly).
void pack_index_keys_fp4p_chip(const uint8_t *k_fp4p, uint32_t k_start, uint32_t k_end,
                               uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles,
                               BhIndexKeyShadow &shadow);

// M10c: Incrementally pack k_fp4p [k_start .. k_end) as native Blackhole BFP8_b (2,176 B/strip -> K=1M = 4.25 MiB/ch!).
void pack_index_keys_fp4p_bfp8_chip(const uint8_t *k_fp4p, uint32_t k_start, uint32_t k_end,
                                    uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles,
                                    BhIndexKeyShadow &shadow);

// Same exact striped BF16 packing from FP32 [k_len, 128] rows (for unit tests & silicon microbench).
void pack_index_keys_f32_chip(const float *k_f32, uint32_t k_start, uint32_t k_end,
                              uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles,
                              BhIndexKeyShadow &shadow);

} // namespace bh_gsq
