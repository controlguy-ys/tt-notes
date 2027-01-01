// SPDX-License-Identifier: Apache-2.0
#include "bh_gsq_quant.h"

#include <algorithm>
#include <array>
#include <bit>
#include <cmath>
#include <cstdlib>
#include <cstring>
#include <limits>
#include <numeric>
#include <stdexcept>

namespace bh_gsq {

uint16_t f32_to_bf16(float v) {
    uint32_t u = std::bit_cast<uint32_t>(v);
    if ((u & 0x7FFFFFFFu) > 0x7F800000u) {
        return uint16_t((u >> 16) | 0x0040u);
    }
    uint32_t lsb = (u >> 16) & 1u;
    return uint16_t((u + 0x7FFFu + lsb) >> 16);
}

float bf16_to_f32(uint16_t h) {
    return std::bit_cast<float>(uint32_t(h) << 16);
}

const char *fmt_name(uint32_t fmt) {
    switch (fmt) {
        case BH_FMT_BF16: return "BF16";
        case BH_FMT_BFP8: return "BFP8_b";
        case BH_FMT_BFP4: return "BFP4_b";
        case BH_FMT_BFP2: return "BFP2_b";
        case BH_FMT_IQ3:    return "BH-IQ3";
        case BH_FMT_TQ1_75: return "BH-TQ1_75";
        default:            return "UNKNOWN";
    }
}

static inline float decode_bfp8_datum(uint8_t shared_exp, uint8_t code) {
    uint32_t sign = (code >> 7) & 1u;
    uint32_t mag = code & 0x7Fu;
    if (mag == 0u || shared_exp == 0u) {
        return 0.0f;
    }
    int lz = __builtin_clz(mag) - 25;
    int exp = int(shared_exp) - lz;
    if (exp <= 0) {
        return 0.0f;
    }
    uint32_t man = ((mag << (lz + 1)) & 0x7Fu) << 16;
    uint32_t bits = (sign << 31) | (uint32_t(exp) << 23) | man;
    return std::bit_cast<float>(bits);
}

static inline float decode_bfp4_datum(uint8_t shared_exp, uint8_t nibble) {
    uint32_t sign = (nibble >> 3) & 1u;
    uint32_t mag = nibble & 0x7u;
    if (mag == 0u || shared_exp == 0u) {
        return 0.0f;
    }
    int lz = __builtin_clz(mag) - 29;
    int exp = int(shared_exp) - lz;
    if (exp <= 0) {
        return 0.0f;
    }
    uint32_t man = ((mag << (lz + 1)) & 0x7u) << 20;
    uint32_t bits = (sign << 31) | (uint32_t(exp) << 23) | man;
    return std::bit_cast<float>(bits);
}

static inline float decode_bfp2_datum(uint8_t shared_exp, uint8_t code2) {
    uint32_t sign = (code2 >> 1) & 1u;
    uint32_t mag = code2 & 1u;
    if (mag == 0u || shared_exp == 0u) {
        return 0.0f;
    }
    uint32_t bits = (sign << 31) | (uint32_t(shared_exp) << 23);
    return std::bit_cast<float>(bits);
}

static uint8_t block_max_exp(const float vals[16]) {
    float max_abs = 0.0f;
    for (int i = 0; i < 16; ++i) {
        max_abs = std::max(max_abs, std::fabs(vals[i]));
    }
    if (max_abs == 0.0f) {
        return 0u;
    }
    uint32_t bits = std::bit_cast<uint32_t>(max_abs);
    uint32_t exp = (bits >> 23) & 0xFFu;
    return uint8_t(std::clamp<uint32_t>(exp, 1u, 254u));
}

std::vector<uint8_t> pack_strip_bf16(const float *w16, uint32_t k) {
    const uint32_t k_tiles = k / 16u;
    std::vector<uint8_t> out(size_t(k_tiles) * 512u, 0u);
    auto *dst = reinterpret_cast<uint16_t *>(out.data());
    for (uint32_t kt = 0u; kt < k_tiles; ++kt) {
        uint16_t *tile = dst + size_t(kt) * 256u;
        for (uint32_t r = 0u; r < 16u; ++r) {
            const float *src = w16 + size_t(r) * k + size_t(kt) * 16u;
            for (uint32_t c = 0u; c < 16u; ++c) {
                tile[(c >> 1) * 32u + (c & 1u) * 16u + r] = f32_to_bf16(src[c]);
            }
        }
    }
    return out;
}

static constexpr uint8_t kBfpMinExp = 7u;

static uint8_t col_max_exp(const float col[16]) {
    uint8_t e = block_max_exp(col);
    return (e < kBfpMinExp) ? 0u : e;
}

// Per-chunk (<= BH_CHUNK_K = 2048 cols = 128 tiles) column-shared Blackhole BFP8_b layout (transpose=false):
// Each chunk stores [ck_tiles * 16 B column exponents] followed by [ck_tiles * 256 B column-major mantissas].
std::vector<uint8_t> pack_strip_bfp8(const float *w16, uint32_t k) {
    const uint32_t k_tiles = k / 16u;
    std::vector<uint8_t> out(size_t(k_tiles) * 272u, 0u);
    const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
    size_t dst_off = 0u;

    for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
        const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
        uint8_t *exps = out.data() + dst_off;
        uint8_t *data = exps + size_t(ck_tiles) * 16u;
        dst_off += size_t(ck_tiles) * 272u;

        for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
            const uint32_t kt = kt0 + lt;
            uint8_t *te = exps + size_t(lt) * 16u;
            uint8_t *td = data + size_t(lt) * 256u;
            for (uint32_t c = 0u; c < 16u; ++c) {
                float col[16];
                for (uint32_t r = 0u; r < 16u; ++r) {
                    col[r] = w16[size_t(r) * k + size_t(kt) * 16u + c];
                }
                uint8_t e = col_max_exp(col);
                te[c] = e;
                if (e == 0u) continue;
                const float inv_step = std::ldexp(1.0f, 6 - (int(e) - 127));
                for (uint32_t r = 0u; r < 16u; ++r) {
                    float v = col[r];
                    uint8_t sign = (std::bit_cast<uint32_t>(v) >> 31) & 1u;
                    int q = int(std::lrint(std::fabs(v) * inv_step));
                    q = std::clamp(q, 0, 127);
                    td[c * 16u + r] = (q == 0) ? 0u : uint8_t((sign << 7) | uint8_t(q));
                }
            }
        }
    }
    return out;
}

// Per-chunk column-shared Blackhole BFP4_b layout (transpose=false):
// Each chunk stores [ck_tiles * 16 B column exponents] followed by [ck_tiles * 128 B column-major nibbles].
std::vector<uint8_t> pack_strip_bfp4(const float *w16, uint32_t k, bool gsq_opt) {
    const uint32_t k_tiles = k / 16u;
    std::vector<uint8_t> out(size_t(k_tiles) * 144u, 0u);
    const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
    size_t dst_off = 0u;

    // uniform 0.25*scale grid (0..7)

    for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
        const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
        uint8_t *exps = out.data() + dst_off;
        uint8_t *data = exps + size_t(ck_tiles) * 16u;
        dst_off += size_t(ck_tiles) * 144u;

        for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
            const uint32_t kt = kt0 + lt;
            uint8_t *te = exps + size_t(lt) * 16u;
            uint8_t *td = data + size_t(lt) * 128u;
            for (uint32_t c = 0u; c < 16u; ++c) {
                float col[16];
                for (uint32_t r = 0u; r < 16u; ++r) {
                    col[r] = w16[size_t(r) * k + size_t(kt) * 16u + c];
                }
                uint8_t e0 = col_max_exp(col);
                if (e0 == 0u) {
                    te[c] = 0u;
                    continue;
                }
                uint8_t best_e = e0;
                uint8_t best_q[16] = {};
                double best_err = std::numeric_limits<double>::infinity();

                if (!gsq_opt) {
                    best_e = e0;
                    const float inv_step = std::ldexp(1.0f, 129 - int(e0));
                    for (uint32_t r = 0u; r < 16u; ++r) {
                        float v = col[r];
                        uint8_t sign = (std::bit_cast<uint32_t>(v) >> 31) & 1u;
                        int m = int(std::fabs(v) * inv_step + 0.5f);
                        if (m > 7) m = 7;
                        best_q[r] = (m == 0) ? 0u : uint8_t((sign << 3) | uint8_t(m));
                    }
                } else {
                    int lo = std::max(int(kBfpMinExp), int(e0) - 1);
                    int hi = std::min(254, int(e0) + 1);
                    for (int cand_e = lo; cand_e <= hi; ++cand_e) {
                        const float step = std::ldexp(1.0f, cand_e - 129);
                        const float inv_step = std::ldexp(1.0f, 129 - cand_e);
                        double err = 0.0;
                        uint8_t qtmp[16];
                        for (uint32_t r = 0u; r < 16u; ++r) {
                            float v = col[r];
                            uint8_t sign = (std::bit_cast<uint32_t>(v) >> 31) & 1u;
                            float av = std::fabs(v);
                            int best_m = int(av * inv_step + 0.5f);
                            if (best_m > 7) best_m = 7;
                            float d = av - float(best_m) * step;
                            err += double(d) * double(d);
                            qtmp[r] = (best_m == 0) ? 0u : uint8_t((sign << 3) | uint8_t(best_m));
                        }
                        if (err < best_err) {
                            best_err = err;
                            best_e = uint8_t(cand_e);
                            std::memcpy(best_q, qtmp, 16u);
                        }
                    }
                }
                te[c] = best_e;
                for (uint32_t r = 0u; r < 16u; r += 2u) {
                    td[c * 8u + (r >> 1)] = uint8_t((best_q[r] & 0xFu) | ((best_q[r + 1u] & 0xFu) << 4));
                }
            }
        }
    }
    return out;
}

// Per-chunk column-shared Blackhole BFP2_b layout (format=15, transpose=false):
// Each chunk stores [ck_tiles * 16 B column exponents] followed by [ck_tiles * 64 B column-major 2-bit codes].
std::vector<uint8_t> pack_strip_bfp2(const float *w16, uint32_t k, bool gsq_opt) {
    const uint32_t k_tiles = k / 16u;
    std::vector<uint8_t> out(size_t(k_tiles) * 80u, 0u);
    const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
    size_t dst_off = 0u;

    for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
        const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
        uint8_t *exps = out.data() + dst_off;
        uint8_t *data = exps + size_t(ck_tiles) * 16u;
        dst_off += size_t(ck_tiles) * 80u;

        for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
            const uint32_t kt = kt0 + lt;
            uint8_t *te = exps + size_t(lt) * 16u;
            uint8_t *td = data + size_t(lt) * 64u;
            for (uint32_t c = 0u; c < 16u; ++c) {
                float col[16];
                for (uint32_t r = 0u; r < 16u; ++r) {
                    col[r] = w16[size_t(r) * k + size_t(kt) * 16u + c];
                }
                uint8_t e0 = col_max_exp(col);
                if (e0 == 0u) {
                    te[c] = 0u;
                    continue;
                }
                uint8_t best_e = e0;
                uint8_t best_q[16] = {};
                double best_err = std::numeric_limits<double>::infinity();

                if (!gsq_opt) {
                    best_e = e0;
                    const float thresh = std::ldexp(1.0f, int(e0) - 128);
                    for (uint32_t r = 0u; r < 16u; ++r) {
                        float v = col[r];
                        if (std::fabs(v) >= thresh) {
                            uint8_t sign = (std::bit_cast<uint32_t>(v) >> 31) & 1u;
                            best_q[r] = uint8_t((sign << 1) | 1u);
                        } else {
                            best_q[r] = 0u;
                        }
                    }
                } else {
                int lo = std::max(int(kBfpMinExp), int(e0) - 3);
                int hi = std::min(254, int(e0) + 1);
                for (int cand_e = lo; cand_e <= hi; ++cand_e) {
                    const float level = std::ldexp(1.0f, cand_e - 127);
                    const float thresh = 0.5f * level;
                    double err = 0.0;
                    uint8_t qtmp[16];
                    for (uint32_t r = 0u; r < 16u; ++r) {
                        float v = col[r];
                        float av = std::fabs(v);
                        if (av >= thresh) {
                            uint8_t sign = (std::bit_cast<uint32_t>(v) >> 31) & 1u;
                            float recon = sign ? -level : level;
                            double d = double(v) - double(recon);
                            err += d * d;
                            qtmp[r] = uint8_t((sign << 1) | 1u); // 0b01 (+1) or 0b11 (-1), never 0b10
                        } else {
                            err += double(v) * double(v);
                            qtmp[r] = 0u;
                        }
                    }
                    if (err < best_err) {
                        best_err = err;
                        best_e = uint8_t(cand_e);
                        std::memcpy(best_q, qtmp, 16u);
                    }
                }
                }
                te[c] = best_e;
                for (uint32_t r = 0u; r < 16u; r += 4u) {
                    td[c * 4u + (r >> 2)] = uint8_t((best_q[r] & 3u) | ((best_q[r + 1u] & 3u) << 2) |
                                                    ((best_q[r + 2u] & 3u) << 4) | ((best_q[r + 3u] & 3u) << 6));
                }
            }
        }
    }
    return out;
}

BhGsqCodebook default_iq3_codebook() {
    // Symmetric 8-level Gaussian Lloyd-Max codebook normalized to max(|C|) = 1.0
    BhGsqCodebook cb{};
    constexpr float kInit[8] = {-1.000000f, -0.624496f, -0.351307f, -0.113890f,
                                 0.113890f,  0.351307f,  0.624496f,  1.000000f};
    std::memcpy(cb.centroids, kInit, sizeof(kInit));
    return cb;
}

void build_iq3_single_lut(const BhGsqCodebook &cb, uint8_t single_lut[16][8]) {
    float max_c = 1e-6f;
    for (int c = 0; c < 8; ++c) max_c = std::max(max_c, std::fabs(cb.centroids[c]));
    for (int fs = 0; fs < 16; ++fs) {
        // Fine scale covers [1.0, 2.0) in 16 linear steps: (16 + fs) / 16.0 -> BFP8 mantissa in [0..124]
        const float m_fs = float(16 + fs) / 16.0f;
        for (int c = 0; c < 8; ++c) {
            float v = (cb.centroids[c] / max_c) * m_fs;
            uint8_t sign = (v < 0.0f) ? 1u : 0u;
            int q = int(std::lrint(std::fabs(v) * 64.0f));
            q = std::clamp(q, 0, 127);
            single_lut[fs][c] = (q == 0) ? 0u : uint8_t((sign << 7) | uint8_t(q));
        }
    }
}

void build_iq3_pair_lut(const BhGsqCodebook &cb, uint16_t pair_lut[16][64]) {
    uint8_t single[16][8];
    build_iq3_single_lut(cb, single);
    for (int fs = 0; fs < 16; ++fs) {
        for (int c0 = 0; c0 < 8; ++c0) {
            for (int c1 = 0; c1 < 8; ++c1) {
                pair_lut[fs][c0 | (c1 << 3)] = uint16_t(single[fs][c0]) | (uint16_t(single[fs][c1]) << 8);
            }
        }
    }
}

BhGsqCodebook fit_iq3_codebook(const float *w, size_t n, int iters) {
    BhGsqCodebook cb = default_iq3_codebook();
    if (n < 32u) return cb;
    std::vector<float> norm;
    norm.reserve(std::min<size_t>(n, 65536u));
    const size_t stride = std::max<size_t>(1u, (n / 16u) / 4096u);
    for (size_t blk = 0; blk + 16u <= n; blk += 16u * stride) {
        float ma = 0.0f;
        for (size_t i = 0; i < 16u; ++i) ma = std::max(ma, std::fabs(w[blk + i]));
        if (ma < 1e-8f) continue;
        for (size_t i = 0; i < 16u; ++i) norm.push_back(w[blk + i] / ma);
    }
    if (norm.size() < 32u) return cb;
    for (int it = 0; it < iters; ++it) {
        double sum[8] = {};
        uint64_t cnt[8] = {};
        for (float v : norm) {
            int best = 0;
            float bd = std::fabs(v - cb.centroids[0]);
            for (int c = 1; c < 8; ++c) {
                float d = std::fabs(v - cb.centroids[c]);
                if (d < bd) { bd = d; best = c; }
            }
            sum[best] += double(v);
            cnt[best] += 1u;
        }
        for (int c = 0; c < 8; ++c) {
            if (cnt[c] > 0u) cb.centroids[c] = float(sum[c] / double(cnt[c]));
        }
        std::sort(cb.centroids, cb.centroids + 8);
        float max_c = std::max(std::fabs(cb.centroids[0]), std::fabs(cb.centroids[7]));
        if (max_c > 1e-6f) {
            for (int c = 0; c < 8; ++c) cb.centroids[c] /= max_c;
        }
    }
    return cb;
}

// Per-chunk BH-IQ3 (3.75 bpw, 120 B/tile) -> zero-FP paired LUT directly into Blackhole BFP8_b staging!
// Each chunk (<= BH_CHUNK_K = 2048 cols = 128 tiles) stores:
//   [0 .. ck_tiles*16):              uint8_t column exponents (exact BFP8_b exponent block!)
//   [ck_tiles*16 .. ck_tiles*24):    uint8_t packed 4-bit fine-scales (byte j = fs[2j] | (fs[2j+1] << 4))
//   [ck_tiles*24 .. ck_tiles*120):   96 B/tile = 8 col-pairs x 12 B (3 x uint32_t aligned, 32 x 3-bit codes)
std::vector<uint8_t> pack_strip_iq3(const float *w16, uint32_t k, const BhGsqCodebook &cb) {
    const uint32_t k_tiles = k / 16u;
    std::vector<uint8_t> out(size_t(k_tiles) * 120u, 0u);
    const uint32_t chunk_tiles = BH_CHUNK_K / 16u;

    uint8_t single_lut[16][8];
    build_iq3_single_lut(cb, single_lut);
    // Precompute exact BFP8 reconstructed base values for E=127 (scale by 2^(cand_e - 127))
    float base_val[16][8];
    for (int fs = 0; fs < 16; ++fs) {
        for (int c = 0; c < 8; ++c) {
            base_val[fs][c] = decode_bfp8_datum(127u, single_lut[fs][c]);
        }
    }

    size_t dst_off = 0u;
    for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
        const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
        uint8_t *exps = out.data() + dst_off;
        uint8_t *fscales = exps + size_t(ck_tiles) * 16u;
        uint8_t *qbytes = fscales + size_t(ck_tiles) * 8u;
        dst_off += size_t(ck_tiles) * 120u;

        for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
            const uint32_t kt = kt0 + lt;
            uint8_t *te = exps + size_t(lt) * 16u;
            uint8_t *tfs = fscales + size_t(lt) * 8u;
            uint8_t *tq = qbytes + size_t(lt) * 96u;

            uint8_t col_fs[16] = {};
            uint8_t col_codes[16][16] = {};

            for (uint32_t c = 0u; c < 16u; ++c) {
                float col[16];
                for (uint32_t r = 0u; r < 16u; ++r) {
                    col[r] = w16[size_t(r) * k + size_t(kt) * 16u + c];
                }
                uint8_t e0 = col_max_exp(col);
                if (e0 == 0u) {
                    te[c] = 0u;
                    col_fs[c] = 0u;
                    continue;
                }
                uint8_t best_e = e0;
                uint8_t best_fs = 0u;
                uint8_t best_q[16] = {};
                double best_err = std::numeric_limits<double>::infinity();

                int lo_e = std::max(int(kBfpMinExp), int(e0) - 1);
                int hi_e = std::min(254, int(e0));
                for (int cand_e = lo_e; cand_e <= hi_e; ++cand_e) {
                    const float p2 = std::ldexp(1.0f, cand_e - 127);
                    for (int fs = 0; fs < 16; ++fs) {
                        float lv[8];
                        for (int idx = 0; idx < 8; ++idx) lv[idx] = base_val[fs][idx] * p2;
                        double err = 0.0;
                        uint8_t qtmp[16];
                        for (uint32_t r = 0u; r < 16u; ++r) {
                            float v = col[r];
                            int best_idx = 0;
                            float bd = std::fabs(v - lv[0]);
                            for (int idx = 1; idx < 8; ++idx) {
                                float d = std::fabs(v - lv[idx]);
                                if (d < bd) { bd = d; best_idx = idx; }
                            }
                            err += double(bd) * double(bd);
                            qtmp[r] = uint8_t(best_idx);
                        }
                        if (err < best_err) {
                            best_err = err;
                            best_e = uint8_t(cand_e);
                            best_fs = uint8_t(fs);
                            std::memcpy(best_q, qtmp, 16u);
                        }
                    }
                }
                te[c] = best_e;
                col_fs[c] = best_fs;
                std::memcpy(col_codes[c], best_q, 16u);
            }

            // Pack 8 column-pairs: 1 byte fine-scales + 12 bytes (3 x uint32_t) 3-bit codes
            for (uint32_t pair = 0u; pair < 8u; ++pair) {
                const uint32_t c0 = pair * 2u;
                const uint32_t c1 = c0 + 1u;
                tfs[pair] = uint8_t((col_fs[c0] & 0xFu) | ((col_fs[c1] & 0xFu) << 4));

                // Bit-pack 32 x 3-bit codes into 96 bits (3 x uint32_t LSB-first)
                uint32_t w0 = 0u, w1 = 0u, w2 = 0u;
                for (uint32_t i = 0u; i < 32u; ++i) {
                    uint32_t code = (i < 16u) ? col_codes[c0][i] : col_codes[c1][i - 16u];
                    uint32_t bitpos = i * 3u;
                    if (bitpos < 32u) {
                        w0 |= code << bitpos;
                        if (bitpos + 3u > 32u) w1 |= code >> (32u - bitpos);
                    } else if (bitpos < 64u) {
                        uint32_t bp = bitpos - 32u;
                        w1 |= code << bp;
                        if (bp + 3u > 32u) w2 |= code >> (32u - bp);
                    } else {
                        w2 |= code << (bitpos - 64u);
                    }
                }
                std::memcpy(tq + pair * 12u + 0u, &w0, 4u);
                std::memcpy(tq + pair * 12u + 4u, &w1, 4u);
                std::memcpy(tq + pair * 12u + 8u, &w2, 4u);
            }
        }
    }
    return out;
}

// Per-chunk BH-TQ1_75 (1.750 bpw, 56 B/tile) -> zero-FP 4-core BRISC+TRISC0/1/2 TCM LUT unpack into Blackhole BFP2_b!
// Each chunk (<= BH_CHUNK_K = 2048 cols = 128 tiles) stores:
//   [0 .. ck_tiles*4):            uint8_t exp[lt*4 + g]: full 8-bit BFP2_b shared exponent per 4-col (64-weight) group
//   [ck_tiles*4 .. ck_tiles*56):  52 B/tile = uint32_t rem (16x2b row-15 codes) + 48 B (16 cols x 3 base-3 bytes for rows 0..14)
std::vector<uint8_t> pack_strip_tq1_75(const float *w16, uint32_t k, bool gsq_opt) {
    const uint32_t k_tiles = k / 16u;
    std::vector<uint8_t> out(size_t(k_tiles) * 56u, 0u);
    const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
    size_t dst_off = 0u;

    for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
        const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
        uint8_t *meta = out.data() + dst_off;
        uint8_t *payload = meta + size_t(ck_tiles) * 4u;
        dst_off += size_t(ck_tiles) * 56u;

        for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
            const uint32_t kt = kt0 + lt;
            uint8_t *tm = meta + size_t(lt) * 4u;
            uint8_t *tp = payload + size_t(lt) * 52u;
            uint32_t rem_word = 0u;
            uint8_t *code_bytes = tp + 4u;

            for (uint32_t g = 0u; g < 4u; ++g) {
                float blk[64];
                float sum_abs = 0.0f;
                float max_abs = 0.0f;
                for (uint32_t dc = 0u; dc < 4u; ++dc) {
                    const uint32_t c = g * 4u + dc;
                    for (uint32_t r = 0u; r < 16u; ++r) {
                        const float v = w16[size_t(r) * k + size_t(kt) * 16u + c];
                        blk[dc * 16u + r] = v;
                        const float av = std::fabs(v);
                        sum_abs += av;
                        if (av > max_abs) max_abs = av;
                    }
                }
                if (max_abs == 0.0f) {
                    tm[g] = 0u;
                    continue;
                }

                uint8_t best_e = 1u;
                if (!gsq_opt) {
                    // O(1) analytical optimal power-of-2 ternary scale (1-step Lloyd refinement)
                    float alpha = 1.4f * (sum_abs * (1.0f / 64.0f));
                    float sa = 0.0f;
                    int cnt = 0;
                    const float half_a = 0.5f * alpha;
                    for (int i = 0; i < 64; ++i) {
                        const float av = std::fabs(blk[i]);
                        if (av >= half_a) {
                            sa += av;
                            ++cnt;
                        }
                    }
                    if (cnt > 0) alpha = sa / float(cnt);
                    uint32_t u = std::bit_cast<uint32_t>(std::max(alpha, 1e-30f));
                    int e = int((u >> 23) & 0xFFu);
                    // Round in log2 domain: threshold sqrt(2) ≈ 1.4142 -> mantissa >= 0.4142 * 2^23 (0x3504F3)
                    if ((u & 0x7FFFFFu) >= 0x3504F3u) ++e;
                    best_e = uint8_t(std::clamp(e, int(kBfpMinExp), 254));
                } else {
                    uint32_t u = std::bit_cast<uint32_t>(max_abs);
                    int e0 = int((u >> 23) & 0xFFu);
                    double best_err = std::numeric_limits<double>::infinity();
                    int lo = std::max(int(kBfpMinExp), e0 - 2);
                    int hi = std::min(254, e0 + 1);
                    for (int ce = lo; ce <= hi; ++ce) {
                        float s = std::ldexp(1.0f, ce - 127);
                        float thr = 0.5f * s;
                        double err = 0.0;
                        for (int i = 0; i < 64; ++i) {
                            float v = blk[i];
                            float q = (std::fabs(v) >= thr) ? (v >= 0.0f ? s : -s) : 0.0f;
                            double d = double(v - q);
                            err += d * d;
                        }
                        if (err < best_err) {
                            best_err = err;
                            best_e = uint8_t(ce);
                        }
                    }
                }

                tm[g] = best_e;
                const float scale = std::ldexp(1.0f, int(best_e) - 127);
                const float thr = 0.5f * scale;

                for (uint32_t dc = 0u; dc < 4u; ++dc) {
                    const uint32_t c = g * 4u + dc;
                    uint8_t t[16];
                    for (uint32_t r = 0u; r < 16u; ++r) {
                        const float v = blk[dc * 16u + r];
                        if (v >= thr) t[r] = 1u;
                        else if (v <= -thr) t[r] = 2u;
                        else t[r] = 0u;
                    }
                    code_bytes[c * 3u + 0u] = uint8_t(t[0] + 3u * t[1] + 9u * t[2] + 27u * t[3] + 81u * t[4]);
                    code_bytes[c * 3u + 1u] = uint8_t(t[5] + 3u * t[6] + 9u * t[7] + 27u * t[8] + 81u * t[9]);
                    code_bytes[c * 3u + 2u] = uint8_t(t[10] + 3u * t[11] + 9u * t[12] + 27u * t[13] + 81u * t[14]);
                    rem_word |= uint32_t(t[15]) << (2u * c);
                }
            }
            std::memcpy(tp, &rem_word, 4u);
        }
    }
    return out;
}

void unpack_strip(const uint8_t *packed, uint32_t fmt, uint32_t k, float *out16, const BhGsqCodebook *cb) {
    const uint32_t k_tiles = k / 16u;
    if (fmt == BH_FMT_BF16) {
        const auto *src = reinterpret_cast<const uint16_t *>(packed);
        for (uint32_t kt = 0u; kt < k_tiles; ++kt) {
            const uint16_t *tile = src + size_t(kt) * 256u;
            for (uint32_t r = 0u; r < 16u; ++r) {
                for (uint32_t c = 0u; c < 16u; ++c) {
                    out16[size_t(r) * k + size_t(kt) * 16u + c] =
                        bf16_to_f32(tile[(c >> 1) * 32u + (c & 1u) * 16u + r]);
                }
            }
        }
    } else if (fmt == BH_FMT_BFP8) {
        const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
        size_t src_off = 0u;
        for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
            const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
            const uint8_t *exps = packed + src_off;
            const uint8_t *data = exps + size_t(ck_tiles) * 16u;
            src_off += size_t(ck_tiles) * 272u;
            for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
                const uint32_t kt = kt0 + lt;
                const uint8_t *te = exps + size_t(lt) * 16u;
                const uint8_t *td = data + size_t(lt) * 256u;
                for (uint32_t c = 0u; c < 16u; ++c) {
                    for (uint32_t r = 0u; r < 16u; ++r) {
                        out16[size_t(r) * k + size_t(kt) * 16u + c] = decode_bfp8_datum(te[c], td[c * 16u + r]);
                    }
                }
            }
        }
    } else if (fmt == BH_FMT_BFP4) {
        const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
        size_t src_off = 0u;
        for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
            const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
            const uint8_t *exps = packed + src_off;
            const uint8_t *data = exps + size_t(ck_tiles) * 16u;
            src_off += size_t(ck_tiles) * 144u;
            for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
                const uint32_t kt = kt0 + lt;
                const uint8_t *te = exps + size_t(lt) * 16u;
                const uint8_t *td = data + size_t(lt) * 128u;
                for (uint32_t c = 0u; c < 16u; ++c) {
                    for (uint32_t r = 0u; r < 16u; ++r) {
                        uint8_t byte = td[c * 8u + (r >> 1)];
                        uint8_t nib = (r & 1u) ? (byte >> 4) : (byte & 0xFu);
                        out16[size_t(r) * k + size_t(kt) * 16u + c] = decode_bfp4_datum(te[c], nib);
                    }
                }
            }
        }
    } else if (fmt == BH_FMT_BFP2) {
        const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
        size_t src_off = 0u;
        for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
            const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
            const uint8_t *exps = packed + src_off;
            const uint8_t *data = exps + size_t(ck_tiles) * 16u;
            src_off += size_t(ck_tiles) * 80u;
            for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
                const uint32_t kt = kt0 + lt;
                const uint8_t *te = exps + size_t(lt) * 16u;
                const uint8_t *td = data + size_t(lt) * 64u;
                for (uint32_t c = 0u; c < 16u; ++c) {
                    for (uint32_t r = 0u; r < 16u; ++r) {
                        uint8_t byte = td[c * 4u + (r >> 2)];
                        uint8_t code2 = (byte >> ((r & 3u) * 2u)) & 3u;
                        out16[size_t(r) * k + size_t(kt) * 16u + c] = decode_bfp2_datum(te[c], code2);
                    }
                }
            }
        }
    } else if (fmt == BH_FMT_IQ3) {
        BhGsqCodebook def_cb = default_iq3_codebook();
        const BhGsqCodebook &use_cb = cb ? *cb : def_cb;
        uint8_t single_lut[16][8];
        build_iq3_single_lut(use_cb, single_lut);
        const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
        size_t src_off = 0u;
        for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
            const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
            const uint8_t *exps = packed + src_off;
            const uint8_t *fscales = exps + size_t(ck_tiles) * 16u;
            const uint8_t *qbytes = fscales + size_t(ck_tiles) * 8u;
            src_off += size_t(ck_tiles) * 120u;
            for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
                const uint32_t kt = kt0 + lt;
                const uint8_t *te = exps + size_t(lt) * 16u;
                const uint8_t *tfs = fscales + size_t(lt) * 8u;
                const uint8_t *tq = qbytes + size_t(lt) * 96u;
                for (uint32_t pair = 0u; pair < 8u; ++pair) {
                    const uint32_t c0 = pair * 2u;
                    const uint32_t c1 = c0 + 1u;
                    const uint8_t fs0 = tfs[pair] & 0xFu;
                    const uint8_t fs1 = tfs[pair] >> 4;
                    uint32_t w0 = 0u, w1 = 0u, w2 = 0u;
                    std::memcpy(&w0, tq + pair * 12u + 0u, 4u);
                    std::memcpy(&w1, tq + pair * 12u + 4u, 4u);
                    std::memcpy(&w2, tq + pair * 12u + 8u, 4u);
                    for (uint32_t i = 0u; i < 32u; ++i) {
                        uint32_t bitpos = i * 3u;
                        uint32_t code = 0u;
                        if (bitpos < 32u) {
                            code = w0 >> bitpos;
                            if (bitpos + 3u > 32u) code |= w1 << (32u - bitpos);
                        } else if (bitpos < 64u) {
                            uint32_t bp = bitpos - 32u;
                            code = w1 >> bp;
                            if (bp + 3u > 32u) code |= w2 << (32u - bp);
                        } else {
                            code = w2 >> (bitpos - 64u);
                        }
                        code &= 7u;
                        const uint32_t col = (i < 16u) ? c0 : c1;
                        const uint32_t row = (i < 16u) ? i : (i - 16u);
                        const uint8_t fs = (i < 16u) ? fs0 : fs1;
                        out16[size_t(row) * k + size_t(kt) * 16u + col] =
                            decode_bfp8_datum(te[col], single_lut[fs][code]);
                    }
                }
            }
        }
    } else if (fmt == BH_FMT_TQ1_75) {
        const uint32_t chunk_tiles = BH_CHUNK_K / 16u;
        size_t src_off = 0u;
        for (uint32_t kt0 = 0u; kt0 < k_tiles; kt0 += chunk_tiles) {
            const uint32_t ck_tiles = std::min(chunk_tiles, k_tiles - kt0);
            const uint8_t *meta = packed + src_off;
            const uint8_t *payload = meta + size_t(ck_tiles) * 4u;
            src_off += size_t(ck_tiles) * 56u;
            for (uint32_t lt = 0u; lt < ck_tiles; ++lt) {
                const uint32_t kt = kt0 + lt;
                const uint8_t *tm = meta + size_t(lt) * 4u;
                const uint8_t *tp = payload + size_t(lt) * 52u;
                uint32_t rem_word = 0u;
                std::memcpy(&rem_word, tp, 4u);
                const uint8_t *code_bytes = tp + 4u;
                for (uint32_t g = 0u; g < 4u; ++g) {
                    const uint8_t shared_exp = tm[g];
                    auto dec_t = [&](uint8_t tv) -> float {
                        if (tv == 1u) return decode_bfp2_datum(shared_exp, 1u);
                        if (tv == 2u) return decode_bfp2_datum(shared_exp, 3u);
                        return 0.0f;
                    };
                    for (uint32_t dc = 0u; dc < 4u; ++dc) {
                        const uint32_t c = g * 4u + dc;
                        for (uint32_t grp = 0u; grp < 3u; ++grp) {
                            uint32_t b = code_bytes[c * 3u + grp];
                            for (uint32_t j = 0u; j < 5u; ++j) {
                                uint8_t tv = uint8_t(b % 3u);
                                b /= 3u;
                                out16[size_t(grp * 5u + j) * k + size_t(kt) * 16u + c] = dec_t(tv);
                            }
                        }
                        uint8_t tv15 = uint8_t((rem_word >> (2u * c)) & 3u);
                        out16[size_t(15u) * k + size_t(kt) * 16u + c] = dec_t(tv15);
                    }
                }
            }
        }
    } else {
        throw std::runtime_error("Unsupported BH-GSQ format: " + std::to_string(fmt));
    }
}

void matvec_strip_proxy(const uint8_t *packed, uint32_t fmt, uint32_t k, const uint16_t *x_bf16,
                        float y_out[16], const BhGsqCodebook *cb, bool hw_srcb_trunc) {
    std::vector<float> w_dec(16u * size_t(k));
    unpack_strip(packed, fmt, k, w_dec.data(), cb);

    float chain0[16] = {};
    float chain1[16] = {};
    const uint32_t k_tiles = k / 16u;
    for (uint32_t kt = 0u; kt < k_tiles; ++kt) {
        float *acc = (kt & 1u) ? chain1 : chain0;
        for (uint32_t r = 0u; r < 16u; ++r) {
            const float *wrow = w_dec.data() + size_t(r) * k + size_t(kt) * 16u;
            float s = acc[r];
            for (uint32_t c = 0u; c < 16u; ++c) {
                s += wrow[c] * bf16_to_f32(x_bf16[size_t(kt) * 16u + c]);
            }
            acc[r] = s;
        }
    }
    for (uint32_t r = 0u; r < 16u; ++r) {
        y_out[r] = chain0[r] + chain1[r];
    }
}

QuantMetrics evaluate_matrix_quant(const float *w, uint32_t rows, uint32_t cols, uint32_t fmt,
                                   bool gsq_opt, const BhGsqCodebook *cb_in, BhGsqCodebook *cb_out) {
    BhGsqCodebook cb = cb_in ? *cb_in : (fmt == BH_FMT_IQ3 ? fit_iq3_codebook(w, size_t(rows) * cols) : default_iq3_codebook());
    if (cb_out) {
        *cb_out = cb;
    }

    double sig_sq = 0.0, err_sq = 0.0, dot = 0.0, rec_sq = 0.0, max_err = 0.0;
    size_t total_bytes = 0u;
    std::vector<float> dec(16u * size_t(cols));

    for (uint32_t r0 = 0u; r0 < rows; r0 += 16u) {
        const float *strip_w = w + size_t(r0) * cols;
        std::vector<uint8_t> packed;
        if (fmt == BH_FMT_BF16) packed = pack_strip_bf16(strip_w, cols);
        else if (fmt == BH_FMT_BFP8) packed = pack_strip_bfp8(strip_w, cols);
        else if (fmt == BH_FMT_BFP4) packed = pack_strip_bfp4(strip_w, cols, gsq_opt);
        else if (fmt == BH_FMT_BFP2) packed = pack_strip_bfp2(strip_w, cols, gsq_opt);
        else if (fmt == BH_FMT_IQ3)    packed = pack_strip_iq3(strip_w, cols, cb);
        else if (fmt == BH_FMT_TQ1_75) packed = pack_strip_tq1_75(strip_w, cols, gsq_opt);
        else throw std::runtime_error("Unsupported format");

        total_bytes += packed.size();
        unpack_strip(packed.data(), fmt, cols, dec.data(), &cb);

        for (size_t i = 0; i < 16u * size_t(cols); ++i) {
            double a = double(strip_w[i]);
            double b = double(dec[i]);
            double d = a - b;
            sig_sq += a * a;
            rec_sq += b * b;
            dot += a * b;
            err_sq += d * d;
            max_err = std::max(max_err, std::fabs(d));
        }
    }

    const double n_elems = double(rows) * double(cols);
    QuantMetrics m{};
    m.packed_bytes = total_bytes;
    m.bpw = (double(total_bytes) * 8.0) / n_elems;
    m.rmse = std::sqrt(err_sq / n_elems);
    m.max_abs_err = max_err;
    m.sqnr_db = (err_sq > 0.0) ? (10.0 * std::log10(sig_sq / err_sq)) : 99.0;
    m.cosine_sim = (sig_sq > 0.0 && rec_sq > 0.0) ? (dot / (std::sqrt(sig_sq) * std::sqrt(rec_sq))) : 1.0;
    return m;
}

static double fmt_bpw(uint32_t fmt) {
    return double(bh_tile_bytes(fmt)) * 8.0 / 256.0;
}

double solve_rco_allocation(std::vector<RcoTensorEntry> &entries, double target_bpw, bool allow_iq3) {
    std::vector<uint32_t> ladder = allow_iq3
        ? std::vector<uint32_t>{BH_FMT_BFP2, BH_FMT_IQ3, BH_FMT_BFP4, BH_FMT_BFP8}
        : std::vector<uint32_t>{BH_FMT_BFP2, BH_FMT_BFP4, BH_FMT_BFP8};

    auto step_gain = [](uint32_t f_from, uint32_t f_to) -> double {
        auto base_q = [](uint32_t f) {
            if (f == BH_FMT_BFP2) return 8.5;
            if (f == BH_FMT_IQ3)  return 15.5;
            if (f == BH_FMT_BFP4) return 19.5;
            if (f == BH_FMT_BFP8) return 38.0;
            return 50.0;
        };
        return (base_q(f_to) - base_q(f_from)) / std::max(0.1, fmt_bpw(f_to) - fmt_bpw(f_from));
    };

    uint64_t total_params = 0;
    std::vector<size_t> level(entries.size(), 0u);
    for (size_t i = 0; i < entries.size(); ++i) {
        total_params += entries[i].rows * entries[i].cols;
        entries[i].assigned_fmt = ladder[0];
    }
    if (total_params == 0) {
        return 0.0;
    }

    const double budget_bits = target_bpw * double(total_params);
    double used_bits = fmt_bpw(ladder[0]) * double(total_params);

    for (;;) {
        int best_idx = -1;
        double best_score = -1.0;
        double best_delta_bits = 0.0;
        for (size_t i = 0; i < entries.size(); ++i) {
            if (level[i] + 1u >= ladder.size()) continue;
            uint32_t f0 = ladder[level[i]];
            uint32_t f1 = ladder[level[i] + 1u];
            double dbits = (fmt_bpw(f1) - fmt_bpw(f0)) * double(entries[i].rows * entries[i].cols);
            if (used_bits + dbits > budget_bits + 1e-6) continue;
            double score = entries[i].sensitivity * step_gain(f0, f1);
            if (score > best_score) {
                best_score = score;
                best_idx = int(i);
                best_delta_bits = dbits;
            }
        }
        if (best_idx < 0) {
            break;
        }
        level[size_t(best_idx)] += 1u;
        entries[size_t(best_idx)].assigned_fmt = ladder[level[size_t(best_idx)]];
        used_bits += best_delta_bits;
    }
    return used_bits / double(total_params);
}

void slice_strip_k_range(const uint8_t *src, uint32_t fmt, uint32_t k_total,
                         uint32_t kt_start, uint32_t kt_count, uint8_t *dst) {
    if (kt_count == 0u) return;
    const uint32_t meta_b = (fmt == BH_FMT_BF16) ? 0u : (fmt == BH_FMT_TQ1_75 ? 4u : 16u);
    const uint32_t data_b = bh_tile_bytes(fmt) - meta_b;
    const uint32_t total_kt = k_total / 16u;
    const uint32_t chunk_kt = BH_CHUNK_K / 16u; // 128
    size_t dst_off = 0u;
    for (uint32_t dk0 = 0u; dk0 < kt_count; dk0 += chunk_kt) {
        const uint32_t dck = std::min(chunk_kt, kt_count - dk0);
        uint8_t *d_meta = dst + dst_off;
        uint8_t *d_data = d_meta + size_t(dck) * meta_b;
        dst_off += size_t(dck) * (meta_b + data_b);
        uint32_t copied = 0u;
        while (copied < dck) {
            const uint32_t gkt = kt_start + dk0 + copied;
            const uint32_t sc = gkt / chunk_kt;
            const uint32_t sc_kt0 = sc * chunk_kt;
            const uint32_t sc_ck = std::min(chunk_kt, total_kt - sc_kt0);
            const uint32_t s_lt = gkt - sc_kt0;
            const uint32_t take = std::min(dck - copied, sc_ck - s_lt);
            const uint8_t *s_base = src + size_t(sc_kt0) * (meta_b + data_b);
            if (meta_b > 0u) {
                std::memcpy(d_meta + size_t(copied) * meta_b, s_base + size_t(s_lt) * meta_b,
                            size_t(take) * meta_b);
            }
            std::memcpy(d_data + size_t(copied) * data_b,
                        s_base + size_t(sc_ck) * meta_b + size_t(s_lt) * data_b,
                        size_t(take) * data_b);
            copied += take;
        }
    }
}

bool ksplit_gen_enabled(size_t n_tiles, uint32_t out_rows, uint32_t k, uint32_t fmt) {
    if (n_tiles != 120u || fmt == BH_FMT_IQ3 || k < 1024u || k > 32768u || (k % 64u) != 0u || (out_rows % 16u) != 0u) {
        return false;
    }
    if (out_rows == 1152u && k == 5120u) {
        return false; // Dedicated 5T3S path handles 1152x5120 gate_up
    }
    const char *dis_all = std::getenv("BH_KSPLIT_DISABLE");
    if (dis_all && dis_all[0] == '1') return false;
    // Silicon-verified default OFF: standard 120-tile + M8d STREAM_DENSE beats dense K-split on B=1..48;
    // opt-in via BH_DENSE_KSPLIT_GEN=1 for A/B experiments.
    const char *en_gen = std::getenv("BH_DENSE_KSPLIT_GEN");
    if (!(en_gen && en_gen[0] == '1')) return false;

    const uint32_t total_strips = out_rows / 16u;
    const uint32_t base = total_strips / 120u;
    const uint32_t rem = total_strips % 120u;
    if (rem == 0u) return false;
    if (base == 0u) return rem <= 104u;
    return base <= 6u && rem <= 96u;
}

std::vector<KsGenTilePlan> build_ksplit_gen_plan(uint32_t out_rows, uint32_t k) {
    constexpr uint32_t kTiles = 120u;
    std::vector<KsGenTilePlan> plan(kTiles);
    const uint32_t total_strips = out_rows / 16u;
    const uint32_t base = total_strips / kTiles;
    const uint32_t rem = total_strips % kTiles;
    const uint32_t k_blks = k / 64u;
    for (uint32_t t = 0u; t < kTiles; ++t) {
        plan[t].base_strips = base;
    }
    if (rem == 0u || k_blks < 2u) {
        return plan;
    }

    const uint32_t tail_strip0 = base * kTiles;
    if (rem <= 60u) {
        // Sub-case A: P-way exact strip split (P in [2..4], each strip owns P contiguous tiles)
        const uint32_t P = std::min({4u, kTiles / rem, k_blks});
        for (uint32_t s = 0u; s < rem; ++s) {
            const uint32_t t_own = s * P;
            uint32_t blk_off = 0u;
            for (uint32_t p = 0u; p < P; ++p) {
                const uint32_t blks = (k_blks / P) + (p < (k_blks % P) ? 1u : 0u);
                const uint32_t t = t_own + p;
                plan[t].stripA = tail_strip0 + s;
                plan[t].kA = uint16_t(blks * 64u);
                plan[t].in_offA = uint16_t(blk_off * 64u);
                if (p == 0u) {
                    plan[t].peerA = 0xFFu;
                    plan[t].out_row_off = (tail_strip0 + s) * 16u;
                    plan[t].num_recv = uint8_t(P - 1u);
                } else {
                    const uint32_t slot = p - 1u;
                    plan[t].peerA = uint8_t(t_own);
                    plan[t].peerA_slot = uint8_t(slot);
                    plan[t_own].recv_tile[slot] = uint8_t(t);
                    // bit slot = 0 (Slice A -> ACK0)
                }
                blk_off += blks;
            }
        }
        return plan;
    }

    // Sub-case B: Fractional 2-slice partition across ALL 120 tiles (60 < rem <= 104)
    const uint64_t total_blks = uint64_t(rem) * uint64_t(k_blks);
    std::vector<uint32_t> t_first(rem, kTiles);
    std::vector<uint32_t> t_last(rem, 0u);
    std::vector<bool> is_interior(kTiles, false);

    for (uint32_t t = 0u; t < kTiles; ++t) {
        const uint32_t a = uint32_t((uint64_t(t) * total_blks) / kTiles);
        const uint32_t b = uint32_t((uint64_t(t + 1u) * total_blks) / kTiles);
        const uint32_t s0 = a / k_blks;
        const uint32_t s1 = (b - 1u) / k_blks;
        if (s0 == s1) {
            is_interior[t] = true;
            plan[t].stripA = tail_strip0 + s0;
            plan[t].in_offA = uint16_t((a - s0 * k_blks) * 64u);
            plan[t].kA = uint16_t((b - a) * 64u);
            t_first[s0] = std::min(t_first[s0], t);
            t_last[s0] = std::max(t_last[s0], t);
        } else {
            const uint32_t split = (s0 + 1u) * k_blks;
            plan[t].stripA = tail_strip0 + s0;
            plan[t].in_offA = uint16_t((a - s0 * k_blks) * 64u);
            plan[t].kA = uint16_t((split - a) * 64u);
            plan[t].stripB = tail_strip0 + s1;
            plan[t].kB = uint16_t((b - split) * 64u);
            t_first[s0] = std::min(t_first[s0], t);
            t_last[s0] = std::max(t_last[s0], t);
            t_first[s1] = std::min(t_first[s1], t);
            t_last[s1] = std::max(t_last[s1], t);
        }
    }

    // Assign strictly increasing unique owner tile for each tail strip s in [0, rem)
    std::vector<uint32_t> owner(rem, 0u);
    for (uint32_t s = 0u; s < rem; ++s) {
        const uint32_t lo = (s > 0u && owner[s - 1u] == t_first[s]) ? (t_first[s] + 1u) : t_first[s];
        uint32_t chosen = lo;
        for (uint32_t t = lo; t <= t_last[s]; ++t) {
            if (is_interior[t]) {
                chosen = t;
                break;
            }
        }
        owner[s] = chosen;
        plan[chosen].out_row_off = (tail_strip0 + s) * 16u;
    }

    // Wire helper -> owner receive slots & ACK mask (bit j = 0 for Slice A/ACK0, 1 for Slice B/ACK1)
    for (uint32_t s = 0u; s < rem; ++s) {
        const uint32_t t_own = owner[s];
        const uint32_t abs_s = tail_strip0 + s;
        for (uint32_t t = t_first[s]; t <= t_last[s]; ++t) {
            if (t == t_own) continue;
            const uint8_t slot = plan[t_own].num_recv++;
            plan[t_own].recv_tile[slot] = uint8_t(t);
            if (plan[t].kA > 0u && plan[t].stripA == abs_s) {
                plan[t].peerA = uint8_t(t_own);
                plan[t].peerA_slot = slot;
            } else {
                plan[t].peerB = uint8_t(t_own);
                plan[t].peerB_slot = slot;
                plan[t_own].recv_ack_mask |= uint8_t(1u << slot);
            }
        }
    }
    return plan;
}

// -----------------------------------------------------------------------------
// M9a: DeepSeek-V4.1 indexer key incremental striped BF16 packer

static inline float idx_ue8m0_val(uint8_t b) {
    return std::bit_cast<float>(uint32_t(b) << 23);
}

static constexpr float kIdxE2m1_14[16] = {
     0.0f / 16384.0f,  0.5f / 16384.0f,  1.0f / 16384.0f,  1.5f / 16384.0f,
     2.0f / 16384.0f,  3.0f / 16384.0f,  4.0f / 16384.0f,  6.0f / 16384.0f,
    -0.0f / 16384.0f, -0.5f / 16384.0f, -1.0f / 16384.0f, -1.5f / 16384.0f,
    -2.0f / 16384.0f, -3.0f / 16384.0f, -4.0f / 16384.0f, -6.0f / 16384.0f,
};

void unpack_index_fp4p_row128_f32(const uint8_t *kr, float *dst128) {
    for (uint32_t g = 0u; g < 4u; ++g) {
        const float ks = 16384.0f * idx_ue8m0_val(kr[64u + g]);
        const uint8_t *pb = kr + g * 16u;
        float *out = dst128 + g * 32u;
        for (uint32_t i = 0u; i < 16u; ++i) {
            const uint8_t b = pb[i];
            out[2u * i + 0u] = kIdxE2m1_14[b & 0x0Fu] * ks;
            out[2u * i + 1u] = kIdxE2m1_14[b >> 4] * ks;
        }
    }
}

void unpack_index_fp4p_row128_bf16(const uint8_t *kr, uint16_t *dst128) {
    for (uint32_t g = 0u; g < 4u; ++g) {
        const float ks = 16384.0f * idx_ue8m0_val(kr[64u + g]);
        const uint8_t *pb = kr + g * 16u;
        uint16_t *out = dst128 + g * 32u;
        for (uint32_t i = 0u; i < 16u; ++i) {
            const uint8_t b = pb[i];
            // E2M1 * pow2 has at most 2 mantissa bits -> low 16 bits of FP32 are identically 0!
            out[2u * i + 0u] = uint16_t(std::bit_cast<uint32_t>(kIdxE2m1_14[b & 0x0Fu] * ks) >> 16);
            out[2u * i + 1u] = uint16_t(std::bit_cast<uint32_t>(kIdxE2m1_14[b >> 4] * ks) >> 16);
        }
    }
}

static inline void pack_index_strip_bf16_from_rows(const uint16_t raw[16][128], uint8_t *dst4096) {
    auto *dst16 = reinterpret_cast<uint16_t *>(dst4096);
    for (uint32_t kt = 0u; kt < 8u; ++kt) {
        uint16_t *tile = dst16 + kt * 256u;
        const uint32_t c0 = kt * 16u;
        for (uint32_t c = 0u; c < 16u; ++c) {
            uint16_t *col = tile + c * 16u;
            for (uint32_t r = 0u; r < 16u; ++r) {
                col[r] = raw[r][c0 + c];
            }
        }
    }
}

uint32_t bh_index_tile_dram_stride(uint32_t k_len_total, uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles) {
    if (k_len_total == 0u || n_chips == 0u || n_tiles == 0u) return 0u;
    const uint32_t s_tot = (k_len_total + 15u) >> 4;
    const uint32_t n_strips_chip = (s_tot > chip_id) ? ((s_tot - 1u - chip_id) / n_chips + 1u) : 0u;
    const uint32_t max_tile_strips = (n_strips_chip + n_tiles - 1u) / n_tiles;
    return max_tile_strips * BH_IDX_STRIP_BYTES;
}

uint64_t bh_index_dram_bytes_per_ch(uint32_t k_len_total, uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles,
                                    bool bfp8) {
    if (k_len_total == 0u || n_chips == 0u || n_tiles == 0u) return 0ull;
    const uint32_t s_tot = (k_len_total + 15u) >> 4;
    const uint32_t n_strips_chip = (s_tot > chip_id) ? ((s_tot - 1u - chip_id) / n_chips + 1u) : 0u;
    const uint64_t strip_b = bfp8 ? BH_IDX_STRIP_BYTES_BFP8 : BH_IDX_STRIP_BYTES;
    uint64_t max_ch_strips = 0ull;
    for (uint32_t ch = 0u; ch < BH_DRAM_CHANNELS; ++ch) {
        uint64_t ch_strips = 0ull;
        for (uint32_t tid = ch; tid < n_tiles; tid += BH_DRAM_CHANNELS) {
            if (n_strips_chip > tid) {
                ch_strips += (n_strips_chip - 1u - tid) / n_tiles + 1u;
            }
        }
        if (ch_strips > max_ch_strips) max_ch_strips = ch_strips;
    }
    return max_ch_strips * strip_b;
}

void pack_index_keys_fp4p_chip(const uint8_t *k_fp4p, uint32_t k_start, uint32_t k_end,
                               uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles,
                               BhIndexKeyShadow &shadow) {
    if (n_chips == 0u || n_tiles == 0u || chip_id >= n_chips) {
        throw std::invalid_argument("pack_index_keys_fp4p_chip invalid topology");
    }
    if (shadow.chip_id != chip_id || shadow.n_chips != n_chips || shadow.n_tiles != n_tiles ||
        shadow.bfp8 || shadow.tile_bf16.size() != n_tiles || k_start == 0u || k_end < shadow.k_len_packed) {
        shadow.reset(chip_id, n_chips, n_tiles, false);
        k_start = 0u;
    }
    if (k_end == 0u) return;
    const uint32_t s_tot = (k_end + 15u) >> 4;
    const uint32_t s_beg = (k_start >> 4);
    const uint32_t n_strips_chip = (s_tot > chip_id) ? ((s_tot - 1u - chip_id) / n_chips + 1u) : 0u;
    for (uint32_t tid = 0u; tid < n_tiles; ++tid) {
        const uint32_t my_strips = (n_strips_chip > tid) ? ((n_strips_chip - 1u - tid) / n_tiles + 1u) : 0u;
        const size_t need = size_t(my_strips) * BH_IDX_STRIP_BYTES;
        if (shadow.tile_bf16[tid].size() < need) {
            shadow.tile_bf16[tid].resize(need);
        }
    }

    // Advance s0 to first strip >= s_beg owned by chip_id
    uint32_t s0 = s_beg;
    const uint32_t rem = s0 % n_chips;
    if (rem <= chip_id) s0 += (chip_id - rem);
    else                s0 += (n_chips - rem + chip_id);

    uint16_t raw[16][128];
    for (uint32_t s = s0; s < s_tot; s += n_chips) {
        const uint32_t s_chip = s / n_chips;
        const uint32_t tid = s_chip % n_tiles;
        const uint32_t s_tile = s_chip / n_tiles;
        const uint32_t p0 = s * 16u;
        const uint32_t n_valid = (k_end - p0 < 16u) ? (k_end - p0) : 16u;
        for (uint32_t r = 0u; r < n_valid; ++r) {
            unpack_index_fp4p_row128_bf16(k_fp4p + size_t(p0 + r) * 80u, raw[r]);
        }
        if (n_valid < 16u) {
            std::memset(raw[n_valid], 0, size_t(16u - n_valid) * 128u * sizeof(uint16_t));
        }
        pack_index_strip_bf16_from_rows(raw, shadow.tile_bf16[tid].data() + size_t(s_tile) * BH_IDX_STRIP_BYTES);
    }
    shadow.k_len_packed = k_end;
    shadow.n_strips_chip = n_strips_chip;
}

void pack_index_keys_fp4p_bfp8_chip(const uint8_t *k_fp4p, uint32_t k_start, uint32_t k_end,
                                    uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles,
                                    BhIndexKeyShadow &shadow) {
    if (n_chips == 0u || n_tiles == 0u || chip_id >= n_chips) {
        throw std::invalid_argument("pack_index_keys_fp4p_bfp8_chip invalid topology");
    }
    if (shadow.chip_id != chip_id || shadow.n_chips != n_chips || shadow.n_tiles != n_tiles ||
        !shadow.bfp8 || shadow.tile_bf16.size() != n_tiles || k_start == 0u || k_end < shadow.k_len_packed) {
        shadow.reset(chip_id, n_chips, n_tiles, true);
        k_start = 0u;
    }
    if (k_end == 0u) return;
    const uint32_t s_tot = (k_end + 15u) >> 4;
    const uint32_t s_beg = (k_start >> 4);
    const uint32_t n_strips_chip = (s_tot > chip_id) ? ((s_tot - 1u - chip_id) / n_chips + 1u) : 0u;
    for (uint32_t tid = 0u; tid < n_tiles; ++tid) {
        const uint32_t my_strips = (n_strips_chip > tid) ? ((n_strips_chip - 1u - tid) / n_tiles + 1u) : 0u;
        const size_t need = size_t(my_strips) * BH_IDX_STRIP_BYTES_BFP8;
        if (shadow.tile_bf16[tid].size() < need) {
            shadow.tile_bf16[tid].resize(need);
        }
    }

    uint32_t s0 = s_beg;
    const uint32_t rem = s0 % n_chips;
    if (rem <= chip_id) s0 += (chip_id - rem);
    else                s0 += (n_chips - rem + chip_id);

    float raw[16][128];
    for (uint32_t s = s0; s < s_tot; s += n_chips) {
        const uint32_t s_chip = s / n_chips;
        const uint32_t tid = s_chip % n_tiles;
        const uint32_t s_tile = s_chip / n_tiles;
        const uint32_t p0 = s * 16u;
        const uint32_t n_valid = (k_end - p0 < 16u) ? (k_end - p0) : 16u;
        for (uint32_t r = 0u; r < n_valid; ++r) {
            unpack_index_fp4p_row128_f32(k_fp4p + size_t(p0 + r) * 80u, raw[r]);
        }
        if (n_valid < 16u) {
            std::memset(raw[n_valid], 0, size_t(16u - n_valid) * 128u * sizeof(float));
        }
        uint8_t *dst = shadow.tile_bf16[tid].data() + size_t(s_tile) * BH_IDX_STRIP_BYTES_BFP8;
        uint8_t *exps = dst;
        uint8_t *data = dst + 128u; // 8 tiles * 16 B shared exponents
        for (uint32_t kt = 0u; kt < 8u; ++kt) {
            uint8_t *te = exps + kt * 16u;
            uint8_t *td = data + kt * 256u;
            const uint32_t c0 = kt * 16u;
            for (uint32_t c = 0u; c < 16u; ++c) {
                float col[16];
                for (uint32_t r = 0u; r < 16u; ++r) col[r] = raw[r][c0 + c];
                const uint8_t e = col_max_exp(col);
                te[c] = e;
                if (e == 0u) {
                    std::memset(td + c * 16u, 0, 16u);
                    continue;
                }
                const float inv_step = std::ldexp(1.0f, 6 - (int(e) - 127));
                for (uint32_t r = 0u; r < 16u; ++r) {
                    const float v = col[r];
                    const uint8_t sign = (std::bit_cast<uint32_t>(v) >> 31) & 1u;
                    const int q = std::clamp(int(std::lrint(std::fabs(v) * inv_step)), 0, 127);
                    td[c * 16u + r] = (q == 0) ? 0u : uint8_t((sign << 7) | uint8_t(q));
                }
            }
        }
    }
    shadow.k_len_packed = k_end;
    shadow.n_strips_chip = n_strips_chip;
}

void pack_index_keys_f32_chip(const float *k_f32, uint32_t k_start, uint32_t k_end,
                              uint32_t chip_id, uint32_t n_chips, uint32_t n_tiles,
                              BhIndexKeyShadow &shadow) {
    if (n_chips == 0u || n_tiles == 0u || chip_id >= n_chips) {
        throw std::invalid_argument("pack_index_keys_f32_chip invalid topology");
    }
    if (shadow.chip_id != chip_id || shadow.n_chips != n_chips || shadow.n_tiles != n_tiles ||
        shadow.bfp8 || shadow.tile_bf16.size() != n_tiles || k_start == 0u || k_end < shadow.k_len_packed) {
        shadow.reset(chip_id, n_chips, n_tiles, false);
        k_start = 0u;
    }
    if (k_end == 0u) return;
    const uint32_t s_tot = (k_end + 15u) >> 4;
    const uint32_t s_beg = (k_start >> 4);
    const uint32_t n_strips_chip = (s_tot > chip_id) ? ((s_tot - 1u - chip_id) / n_chips + 1u) : 0u;
    for (uint32_t tid = 0u; tid < n_tiles; ++tid) {
        const uint32_t my_strips = (n_strips_chip > tid) ? ((n_strips_chip - 1u - tid) / n_tiles + 1u) : 0u;
        const size_t need = size_t(my_strips) * BH_IDX_STRIP_BYTES;
        if (shadow.tile_bf16[tid].size() < need) {
            shadow.tile_bf16[tid].resize(need);
        }
    }

    uint32_t s0 = s_beg;
    const uint32_t rem = s0 % n_chips;
    if (rem <= chip_id) s0 += (chip_id - rem);
    else                s0 += (n_chips - rem + chip_id);

    uint16_t raw[16][128];
    for (uint32_t s = s0; s < s_tot; s += n_chips) {
        const uint32_t s_chip = s / n_chips;
        const uint32_t tid = s_chip % n_tiles;
        const uint32_t s_tile = s_chip / n_tiles;
        const uint32_t p0 = s * 16u;
        const uint32_t n_valid = (k_end - p0 < 16u) ? (k_end - p0) : 16u;
        for (uint32_t r = 0u; r < n_valid; ++r) {
            const float *src = k_f32 + size_t(p0 + r) * 128u;
            for (uint32_t c = 0u; c < 128u; ++c) {
                raw[r][c] = f32_to_bf16(src[c]);
            }
        }
        if (n_valid < 16u) {
            std::memset(raw[n_valid], 0, size_t(16u - n_valid) * 128u * sizeof(uint16_t));
        }
        pack_index_strip_bf16_from_rows(raw, shadow.tile_bf16[tid].data() + size_t(s_tile) * BH_IDX_STRIP_BYTES);
    }
    shadow.k_len_packed = k_end;
    shadow.n_strips_chip = n_strips_chip;
}

} // namespace bh_gsq
