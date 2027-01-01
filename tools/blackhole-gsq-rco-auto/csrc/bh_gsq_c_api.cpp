// SPDX-License-Identifier: Apache-2.0
// OpenMP-parallel C ABI wrapper around exact Blackhole bh_gsq_quant.{h,cpp} for Python/ctypes.
#include "bh_gsq_abi.h"
#include "bh_gsq_quant.h"

#include <algorithm>
#include <bit>
#include <cstdint>
#include <cstring>
#include <omp.h>
#include <vector>

namespace {

inline float decode_bfp8_c(uint8_t shared_exp, uint8_t code) {
    uint32_t sign = (code >> 7) & 1u;
    uint32_t mag = code & 0x7Fu;
    if (mag == 0u || shared_exp == 0u) return 0.0f;
    int lz = __builtin_clz(mag) - 25;
    int exp = int(shared_exp) - lz;
    if (exp <= 0) return 0.0f;
    uint32_t man = ((mag << (lz + 1)) & 0x7Fu) << 16;
    return std::bit_cast<float>((sign << 31) | (uint32_t(exp) << 23) | man);
}

inline bool is_valid_fmt(uint32_t fmt) {
    return fmt == BH_FMT_BF16 || fmt == BH_FMT_BFP8 || fmt == BH_FMT_BFP4 ||
           fmt == BH_FMT_BFP2 || fmt == BH_FMT_IQ3  || fmt == BH_FMT_TQ1_75;
}

} // namespace

extern "C" {

// Export exact C ABI symbol names without colliding with static inline constexpr helpers in bh_gsq_abi.h
uint32_t bh_strip_bytes_export(uint32_t fmt, uint32_t k) __asm__("bh_strip_bytes");
uint32_t bh_strip_bytes_export(uint32_t fmt, uint32_t k) {
    return bh_strip_bytes(fmt, k);
}

uint32_t bh_strip_dram_stride_export(uint32_t fmt, uint32_t k) __asm__("bh_strip_dram_stride");
uint32_t bh_strip_dram_stride_export(uint32_t fmt, uint32_t k) {
    return bh_strip_dram_stride(fmt, k);
}

double bh_fmt_bpw(uint32_t fmt) {
    const uint32_t tb = bh_tile_bytes(fmt);
    return (tb > 0u) ? (double(tb) * 8.0 / 256.0) : 0.0;
}

const char *bh_fmt_name_c(uint32_t fmt) {
    return bh_gsq::fmt_name(fmt);
}

void bh_default_iq3_codebook(float out_centroids[8]) {
    if (!out_centroids) return;
    BhGsqCodebook cb = bh_gsq::default_iq3_codebook();
    std::memcpy(out_centroids, cb.centroids, 8u * sizeof(float));
}

void bh_fit_iq3_codebook(const float *samples, uint64_t n, int iters, float out_centroids[8]) {
    if (!out_centroids) return;
    BhGsqCodebook cb = (samples && n > 0u)
                           ? bh_gsq::fit_iq3_codebook(samples, static_cast<size_t>(n), iters > 0 ? iters : 24)
                           : bh_gsq::default_iq3_codebook();
    std::memcpy(out_centroids, cb.centroids, 8u * sizeof(float));
}

void bh_iq3_base_vals(const float *centroids, float out_base_vals[128]) {
    if (!out_base_vals) return;
    BhGsqCodebook cb = bh_gsq::default_iq3_codebook();
    if (centroids) std::memcpy(cb.centroids, centroids, 8u * sizeof(float));
    uint8_t single_lut[16][8];
    bh_gsq::build_iq3_single_lut(cb, single_lut);
    for (int fs = 0; fs < 16; ++fs) {
        for (int c = 0; c < 8; ++c) {
            out_base_vals[fs * 8 + c] = decode_bfp8_c(127u, single_lut[fs][c]);
        }
    }
}

// Quantize & immediately dequantize a [batch, rows, cols] row-major FP32 tensor using exact
// Blackhole pack_strip_* + unpack_strip. Automatically zero-pads partial trailing <16 rows/cols.
// Returns 0 on success, negative error code on invalid args.
int bh_quant_dequant_f32(const float *w_in, float *w_out,
                         uint64_t batch, uint32_t rows, uint32_t cols,
                         uint32_t fmt, int gsq_opt,
                         const float *iq3_centroids) {
    if (!w_in || !w_out || batch == 0u || rows == 0u || cols == 0u || !is_valid_fmt(fmt)) {
        return -1;
    }
    BhGsqCodebook cb = bh_gsq::default_iq3_codebook();
    if (iq3_centroids) {
        std::memcpy(cb.centroids, iq3_centroids, 8u * sizeof(float));
    }
    const bool use_opt = (gsq_opt != 0);
    const uint32_t n_strips = (rows + 15u) / 16u;
    const uint32_t k_pad = (cols + 15u) & ~15u;
    const uint64_t mat_elems = uint64_t(rows) * uint64_t(cols);
    const uint64_t total_jobs = batch * uint64_t(n_strips);

    #pragma omp parallel
    {
        std::vector<float> in_buf(16u * size_t(k_pad), 0.0f);
        std::vector<float> out_buf(16u * size_t(k_pad), 0.0f);

        #pragma omp for schedule(static)
        for (int64_t job = 0; job < int64_t(total_jobs); ++job) {
            const uint64_t b = uint64_t(job) / uint64_t(n_strips);
            const uint32_t s = uint32_t(uint64_t(job) % uint64_t(n_strips));
            const uint32_t r0 = s * 16u;
            const uint32_t valid_r = std::min(16u, rows - r0);
            const float *src_mat = w_in + b * mat_elems;
            float *dst_mat = w_out + b * mat_elems;

            const bool exact_strip = (valid_r == 16u && k_pad == cols);
            const float *strip_ptr = nullptr;
            if (exact_strip) {
                strip_ptr = src_mat + uint64_t(r0) * cols;
            } else {
                std::fill(in_buf.begin(), in_buf.end(), 0.0f);
                for (uint32_t r = 0u; r < valid_r; ++r) {
                    std::memcpy(in_buf.data() + size_t(r) * k_pad,
                                src_mat + uint64_t(r0 + r) * cols,
                                size_t(cols) * sizeof(float));
                }
                strip_ptr = in_buf.data();
            }

            std::vector<uint8_t> packed;
            switch (fmt) {
                case BH_FMT_BF16:   packed = bh_gsq::pack_strip_bf16(strip_ptr, k_pad); break;
                case BH_FMT_BFP8:   packed = bh_gsq::pack_strip_bfp8(strip_ptr, k_pad); break;
                case BH_FMT_BFP4:   packed = bh_gsq::pack_strip_bfp4(strip_ptr, k_pad, use_opt); break;
                case BH_FMT_BFP2:   packed = bh_gsq::pack_strip_bfp2(strip_ptr, k_pad, use_opt); break;
                case BH_FMT_IQ3:    packed = bh_gsq::pack_strip_iq3(strip_ptr, k_pad, cb); break;
                case BH_FMT_TQ1_75: packed = bh_gsq::pack_strip_tq1_75(strip_ptr, k_pad, use_opt); break;
                default: break;
            }

            if (exact_strip) {
                bh_gsq::unpack_strip(packed.data(), fmt, k_pad, dst_mat + uint64_t(r0) * cols, &cb);
            } else {
                bh_gsq::unpack_strip(packed.data(), fmt, k_pad, out_buf.data(), &cb);
                for (uint32_t r = 0u; r < valid_r; ++r) {
                    std::memcpy(dst_mat + uint64_t(r0 + r) * cols,
                                out_buf.data() + size_t(r) * k_pad,
                                size_t(cols) * sizeof(float));
                }
            }
        }
    }
    return 0;
}

} // extern "C"
