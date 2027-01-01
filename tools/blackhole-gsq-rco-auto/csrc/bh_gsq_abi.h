// SPDX-License-Identifier: Apache-2.0
// Shared L1 memory map, format descriptors, and command protocol for BH-GSQ-Engine
// (Tenstorrent Blackhole P300c / P150b: 120 usable Tensix tiles, 8 GDDR6 channels).
// Compiled by both host C++20 (g++ -std=gnu++20) and Blackhole BRISC firmware (riscv-tt-elf-g++).
#pragma once

#include <stdint.h>

// -----------------------------------------------------------------------------
// Blackhole hardware & engine limits
#define BH_MAX_TILES            128u
#define BH_DRAM_CHANNELS        8u
#define BH_DRAM_CHANNEL_BYTES   (4080ull * 1024ull * 1024ull)
#define BH_CHUNK_K              2048u
#define BH_MAX_RUNS             16u
#define BH_IQ3_CODEBOOK_MAX     16u
#define BH_IQ3_LEVELS           8u

// Preserved ARC throttle scratch region in L1 ([0x10, 0x20)).
#define BH_L1_ARC_SCRATCH_ADDR  0x000010u
#define BH_L1_ARC_SCRATCH_SIZE  0x000010u

// -----------------------------------------------------------------------------
// Per-tile L1 SRAM map (0x000000..0x180000 = 1.5 MiB)
#define BH_FW_BASE              0x000000u
#define BH_FW_END               0x027800u  // 158 KiB: .text..bss (M12 v4.1 compact 24 KiB CTRL -> 96 KiB INPUT restored!)
#define BH_ONCE_ADDR            0x027800u  //   2 KiB: .once (hw_init ~952 B)
#define BH_ONCE_BYTES           0x000800u
#define BH_CTRL_BASE            0x028000u  //  24 KiB: compact control block, codebooks, sync slots, 16 KiB CMD (ends 0x02E000)
#define BH_CTRL_BYTES           0x006000u
#define BH_INPUT_ADDR           0x02E000u  //  96 KiB: BF16 activation input vector (RING_B6 96 KiB + IDX_L1_OUT0 disjoint!)
#define BH_INPUT_BYTES          0x018000u
#define BH_STAGE_ADDR           0x046000u  // 192 KiB: 3 x 64 KiB triple-buffered DRAM staging
#define BH_STAGE_BYTES          0x010000u
#define BH_STAGE_COUNT          3u
#define BH_IQ3_UNPACK_ADDR      0x076000u  // 128 KiB: 2 x 64 KiB ping-pong L1 BF16 tiles from BH-IQ3 dequant
#define BH_IQ3_UNPACK_BYTES     0x010000u
#define BH_OUTPUT_ADDR          0x096000u  // 160 KiB: per-tile FP32 matvec outputs
#define BH_OUTPUT_BYTES         0x01A000u  // 104 KiB: per-tile local FP32 matvec outputs
#define BH_EXT_RUN_TABLE_ADDR   0x0B0000u  //  64 KiB: 2,048 x 32 B persistent model run descriptors
#define BH_MAX_EXT_RUNS         2048u
#define BH_GATHER_ADDR          0x0C0000u  // 768 KiB: Tile 0 gathered contiguous FP32 output (up to 196,608 floats)
#define BH_GATHER_BYTES         0x0C0000u
#define BH_L1_END               0x180000u

// -----------------------------------------------------------------------------
// Control block offsets inside [BH_CTRL_BASE, BH_CTRL_BASE + BH_CTRL_BYTES)
#define BH_SENTINEL_ADDR        (BH_CTRL_BASE + 0x0000u)
#define BH_GO_ADDR              (BH_CTRL_BASE + 0x0004u)
#define BH_CMD_ADDR             (BH_CTRL_BASE + 0x0008u)
#define BH_ARG0_ADDR            (BH_CTRL_BASE + 0x000Cu)
#define BH_ARG1_ADDR            (BH_CTRL_BASE + 0x0010u)
#define BH_ERROR_ADDR           (BH_CTRL_BASE + 0x0014u)
#define BH_WAYPOINT_ADDR        (BH_CTRL_BASE + 0x0018u)
#define BH_TILE_INDEX_ADDR      (BH_CTRL_BASE + 0x001Cu)
#define BH_TILE_COUNT_ADDR      (BH_CTRL_BASE + 0x0020u)
#define BH_OWN_DRAM_COORD_ADDR  (BH_CTRL_BASE + 0x0024u)
#define BH_CYCLES_LO_ADDR       (BH_CTRL_BASE + 0x0028u)
#define BH_CYCLES_HI_ADDR       (BH_CTRL_BASE + 0x002Cu)
#define BH_RUN_COUNT_ADDR       (BH_CTRL_BASE + 0x0030u)
#define BH_STACK_CANARY_STATUS  (BH_CTRL_BASE + 0x0034u)
#define BH_TILE0_COORD_ADDR     (BH_CTRL_BASE + 0x0040u)
#define BH_NOC1_COORD_ADDR      (BH_CTRL_BASE + 0x0044u)  // Own NoC1 logical coord written by hw_init
#define BH_TILE0_NOC1_COORD_ADDR (BH_CTRL_BASE + 0x0048u) // Tile 0 NoC1 coord for odd-slave Dual-NoC gather (0=NoC0 only)
#define BH_SLAVE_RUN_ADDR       (BH_CTRL_BASE + 0x0050u)  // 16B-aligned trigger dst: [+0]=run,[+4]=delta,[+8]=0,[+12]=seq
#define BH_SLAVE_DELTA_ADDR     (BH_CTRL_BASE + 0x0054u)
#define BH_SLAVE_BATCH_ADDR     (BH_CTRL_BASE + 0x0058u)  // batch_n | (out_rows << 8)
#define BH_SLAVE_SEQ_ADDR       (BH_CTRL_BASE + 0x005Cu)  // written LAST in 16B beat
#define BH_BCAST_BUF_ADDR       (BH_CTRL_BASE + 0x0060u)  // 16B-aligned trigger src
#define BH_DONE_BUF_ADDR        (BH_CTRL_BASE + 0x0070u)  // 16B-aligned done src {seq, 0, 0, 0}
#define BH_HOST_PCIE_COORD_ADDR (BH_CTRL_BASE + 0x0080u)  // Blackhole PCIe tile NoC coord (19 | 24<<6)
#define BH_HOST_DMA_LO_ADDR     (BH_CTRL_BASE + 0x0084u)  // Host pinned DMA base low 32 bits
#define BH_HOST_DMA_HI_ADDR     (BH_CTRL_BASE + 0x0088u)  // Host pinned DMA base high 32 bits
#define BH_HOST_OUT_BYTES_ADDR  (BH_CTRL_BASE + 0x008Cu)  // Byte count to DMA-write back to host dma_out
#define BH_HOST_BATCH_ADDR      (BH_CTRL_BASE + 0x0090u)  // [7:0]=batch_n, [27:8]=out_rows, bit28=KM_PACKED, bit29=OUT_BF16, bit30=PACKED8, bit31=WIDE_IN
#define BH_BATCH_FLAG_KM_PACKED (1u << 28)                // Input is K-major g8-group [kt][g8*8][16] BF16 (SrcA-reuse B=9..64)
#define BH_BATCH_FLAG_OUT_BF16  (1u << 29)                // Pack & gather contiguous BF16 (2 B/elem) instead of FP32 (4 B/elem)
#define BH_BATCH_FLAG_PACKED8   (1u << 30)                // Input is pre-packed into 8-row SrcB groups [g][kt][8][16] BF16
#define BH_BATCH_FLAG_WIDE_IN   (1u << 31)                // Wide prefill: input at BH_WIDE_IN_ADDR (384 KiB), DMA out at 0x60000
#define BH_BATCH_ROWS_MASK      0x0FFFFF00u
#define BH_MOE_SYNC_ADDR        (BH_CTRL_BASE + 0x00A0u)  // 16B-aligned per-expert h_c sync mailbox {tok_h, h_bytes, 0, 0}
#define BH_MOE_SYNC_BUF_ADDR    (BH_CTRL_BASE + 0x00B0u)  // 16B-aligned per-expert h_c sync src buffer
#define BH_MCAST_COUNT_ADDR     (BH_CTRL_BASE + 0x00C0u)  // >0 = hardware 2D NoC0 multicast rect count (1..4), 0 = tree fallback
#define BH_MCAST_RECTS_ADDR     (BH_CTRL_BASE + 0x00C4u)  // 4 x 4 B packed mcast rects: x1|(y1<<6)|(x0<<12)|(y0<<18)
#define BH_MCAST_MAX_RECTS      4u
#define BH_HOST_DMA_SIZE_ADDR   (BH_CTRL_BASE + 0x00D8u)  // M12: allocated host DMA buffer bytes (1 MiB or 4 MiB)
#define BH_DMA_IN_OFFSET        0x00000u  // 128 KiB standard input (or 384 KiB [0x00000..0x60000) in WIDE_IN prefill mode)
#define BH_DMA_OUT_OFFSET       0x20000u  // 768 KiB standard output in host pinned DMA buffer
#define BH_DMA_WIDE_OUT_OFFSET  0x60000u  // 384 KiB output [0x60000..0xC0000) in WIDE_IN prefill mode
#define BH_DMA_DONE_OFFSET      0xE0000u  //  16 B completion flag in host pinned DMA buffer
#define BH_DMA_CMD_OFFSET       0xE1000u  //  60 KiB command payload (MoE layer / Exec ring) in host DMA buffer
#define BH_DMA_TOTAL_BYTES      0x100000u // 1 MiB legacy per chip
#define BH_DMA_BIG_OUT0_OFFSET  0x100000u // M12: 1.5 MiB ping-pong DMA slot 0 (above legacy 1 MiB region)
#define BH_DMA_BIG_OUT1_OFFSET  0x280000u // M12: 1.5 MiB ping-pong DMA slot 1 (ends 0x400000)
#define BH_DMA_BIG_HALF_BYTES   0x180000u // M12: 1.5 MiB per ping-pong burst slot
#define BH_DMA_M12_TOTAL_BYTES  0x400000u // M12: 4 MiB host pinned DMA buffer per chip (fallback 1 MiB)
#define BH_DONE_SLOTS_ADDR      (BH_CTRL_BASE + 0x1000u)  // 128 x 16 B = 2048 B (Tile 0 16B-aligned completion slots)
#define BH_TILE_COORDS_ADDR     (BH_CTRL_BASE + 0x1800u)  // 128 x 4 B = 512 B (all tile NoC coords)
#define BH_TRISC_JOB_ADDR       (BH_CTRL_BASE + 0x1A00u)  // 256 B: BRISC -> TRISC0/1/2 + NCRISC parallel worker mailbox
#define BH_TRISC_SRC_ADDR       (BH_TRISC_JOB_ADDR + 0x00u)
#define BH_TRISC_DST_ADDR       (BH_TRISC_JOB_ADDR + 0x04u)
#define BH_TRISC_CK_ADDR        (BH_TRISC_JOB_ADDR + 0x08u) // [15:0]=ck_tiles, [22:16]=rows, bit30=pack_km, bit31=pack8
#define BH_TRISC_SEQ_ADDR       (BH_TRISC_JOB_ADDR + 0x0Cu)
#define BH_TRISC_RANGE_ADDR     (BH_TRISC_JOB_ADDR + 0x10u) // 4 x {t0, t1} = 32 B (0x10..0x2F)
#define BH_TRISC_DONE_BASE      (BH_TRISC_JOB_ADDR + 0x30u) // 4 x 16 B padded done slots (0x30, 0x40, 0x50, 0x60)
#define BH_TRISC_EXTRA0_ADDR    (BH_TRISC_JOB_ADDR + 0x70u) // in_stride bytes (pack8 / pack_km mode)
#define BH_TRISC_EXTRA1_ADDR    (BH_TRISC_JOB_ADDR + 0x74u) // tok_idx[0..3] packed bytes (pack8 mode)
#define BH_TRISC_EXTRA2_ADDR    (BH_TRISC_JOB_ADDR + 0x78u) // tok_idx[4..7] packed bytes (pack8 mode)
#define BH_NCRISC_STATUS_ADDR   (BH_TRISC_JOB_ADDR + 0x7Cu) // 1 = NCRISC active (5-core), 0 = 4-core fallback
#define BH_TRISC_MODE_PACK8     0x80000000u
#define BH_TRISC_MODE_PACK_KM   0x40000000u
#define BH_TRISC_MODE_SCATTER_ACC 0x20000000u
#define BH_TRISC_MODE_F32_TO_BF16 0x10000000u
#define BH_TRISC_MODE_PACK8_KS    0x08000000u
#define BH_TRISC_MODE_TRANSPOSE_SB 0x04000000u
#define BH_TRISC_MODE_SCATTER_ACC_SM 0x02000000u
#define BH_TRISC_MODE_IDX_HIST  0x01000000u
#define BH_TRISC_MODE_SA_WORK   0x00800000u
#define BH_TRISC_MODE_MUSE_WORK 0x00400000u
// Persistent K-split & M7 sync/ack/control slots in control L1 (immune to BH_OUTPUT_ADDR writes up to 104 KiB!)
#define BH_KSPLIT_SYNC0_ADDR    (BH_CTRL_BASE + 0x1B00u) // 16 B persistent peer ready slot 0
#define BH_KSPLIT_SYNC1_ADDR    (BH_CTRL_BASE + 0x1B10u) // 16 B persistent peer ready slot 1
#define BH_KSPLIT_ACK0_ADDR     (BH_CTRL_BASE + 0x1B20u) // 16 B persistent peer consumed ack 0
#define BH_KSPLIT_ACK1_ADDR     (BH_CTRL_BASE + 0x1B30u) // 16 B persistent peer consumed ack 1
#define BH_KSPLIT_TX_ADDR       (BH_CTRL_BASE + 0x1B40u) // 16 B persistent peer sync/ack tx staging
#define BH_STEAL_SYNC_ADDR      (BH_CTRL_BASE + 0x1B50u) // 16 B M7a channel-local down strip-steal sync slot
#define BH_PF_HOST_ACK_ADDR     (BH_CTRL_BASE + 0x1B60u) //  4 B M7b host->device ping-pong DMA burst ack
#define BH_PF_SUB_SYNC_ADDR     (BH_CTRL_BASE + 0x1B70u) // 16 B M7b Tile 0->slaves per-sub-batch sync mailbox
#define BH_PF_SUB_BUF_ADDR      (BH_CTRL_BASE + 0x1B80u) // 16 B M7b Tile 0 mcast src buffer for sub-batch sync
#define BH_PF_TOK_ADDR          (BH_CTRL_BASE + 0x1B90u) // 64 B M7b current sub-batch uint16_t tok_ids[32]
#define BH_PF_WT_ADDR           (BH_CTRL_BASE + 0x1BD0u) // 128 B M7b current sub-batch float weights[32]
#define BH_DRAM_COORDS_ADDR     (BH_CTRL_BASE + 0x1C50u) // 32 B: 8 GDDR6 channel NoC0 coords (ch 0..7)
#define BH_PF_PROF_ADDR         (BH_CTRL_BASE + 0x1C70u) // 24 B: 6 x uint32_t M7b phase cycles>>10 (x,gu,swi,dn,dl,tot)
#define BH_KSPLIT_SYNC2_ADDR    (BH_CTRL_BASE + 0x1C90u) // 16 B M8 persistent peer ready slot 2 (4-way K-split)
#define BH_KSPLIT_ACK2_ADDR     (BH_CTRL_BASE + 0x1CA0u) // 16 B M8 persistent peer consumed ack 2 (reserved)
#define BH_PF_TOK1_ADDR         (BH_CTRL_BASE + 0x1CC0u) // 64 B M8b slot-1 sub-batch uint16_t tok_ids[32]
#define BH_PF_WT1_ADDR          (BH_CTRL_BASE + 0x1D00u) // 128 B M8b slot-1 sub-batch float weights[32]
#define BH_STREAM_IN_RDY_ADDR   (BH_CTRL_BASE + 0x1D80u) //  4 B M8d host->device stream dense input ready counter
// M12b: 3rd 64-token tok_ids/weights control slot for 3-slot lookahead x[sub+1] overlap (ends +0x1F40 <= +0x2000)
#define BH_PF64_TOK2_ADDR       (BH_CTRL_BASE + 0x1DC0u) // 128 B: slot-2 uint16_t tok_ids[64]
#define BH_PF64_WT2_ADDR        (BH_CTRL_BASE + 0x1E40u) // 256 B: slot-2 float weights[64]
#define BH_MOE_CMD_ADDR         (BH_CTRL_BASE + 0x2000u) // 16 KiB: BH_CMD_MOE_LAYER / EXEC_RING / PREFILL_MOE / STREAM_DENSE payload
#define BH_MOE_CMD_BYTES        0x004000u
// Wide prefill L1 partition inside [0x0C0000, 0x180000) (used only when BH_BATCH_FLAG_WIDE_IN is set):
// - [0x0C0000, 0x120000) (384 KiB): Tile 0 gathered FP32 output
// - [0x120000, 0x180000) (384 KiB): All tiles wide prefill input (up to B=32 at K=5120 = 320 KiB!)
#define BH_WIDE_OUT_MAX_BYTES   0x060000u
#define BH_WIDE_IN_ADDR         0x120000u
#define BH_WIDE_IN_BYTES        0x060000u
// Per-tile 8-row SrcB scratch inside [BH_OUTPUT_ADDR + 0x2000, BH_OUTPUT_ADDR + BH_OUTPUT_BYTES) during BH_CMD_MOE_LAYER:
// - [0x096000, 0x097C00) ( 7 KiB): local matvec outputs (<= 112 strip-tokens)
// - [0x097C00, 0x098000) ( 1 KiB): tmp_8row chunk-add staging
// - [0x098000, 0x0AC000) (80 KiB): 8-row packed x_layer for T<=8, K<=5120 (repacked ONCE per layer!)
// - [0x0AC000, 0x0B0000) (16 KiB): 8-row packed h_c for n_tok<=8, n_ff_local<=1024 (repacked once per expert!)
#define BH_MOE_OUT_LIMIT_BYTES  0x000800u  // 2 KiB local matvec output (MOE: <=32 strip-toks; K-split gu: 1 strip x <=32 toks)
#define BH_KSPLIT_P0_ADDR       (BH_OUTPUT_ADDR + 0x000800u) // 2 KiB: K-split peer partial 0 (<=32 toks x 64B; +0x1000 for B>32)
#define BH_KSPLIT_P1_ADDR       (BH_OUTPUT_ADDR + 0x001000u) // 2 KiB: K-split peer partial 1 (<=32 toks x 64B; +0x2000 for B>32)
#define BH_MOE_TMP8_ADDR        (BH_OUTPUT_ADDR + 0x001C00u)
#define BH_MOE_XPACK_ADDR       (BH_OUTPUT_ADDR + 0x002000u)
#define BH_MOE_XPACK_BYTES      0x014000u
#define BH_MOE_HPACK_ADDR       (BH_OUTPUT_ADDR + 0x016000u)
#define BH_MOE_HPACK_BYTES      0x004000u
// Disjoint L1 regions inside [0x0C0000, 0x180000) used exclusively during BH_CMD_MOE_LAYER (M7a Single Super-Wave!):
// - [0x0C0000, 0x158000) (608 KiB): Tile 0 gathered FP32 gate_up during Wave Phase 1 (holds 66 token-experts in 1 wave!);
//                                    reused as final gathered output [T, out_rows] AFTER all waves finish!
// - [0x158000, 0x170000) ( 96 KiB): All tiles BF16 SwiGLU activation h_c during Wave Phase 2/3 (holds 85 token-experts!)
// - [0x170000, 0x180000) ( 64 KiB): All tiles FP32 weighted output accumulator:
//                                    [0x170000..0x178000) own acc (32 KiB), [0x178000..0x17C000) peer1, [0x17C000..0x180000) peer2
#define BH_MOE_GATHER_MAX_BYTES 0x080000u
#define BH_MOE_GU_ADDR          0x0C0000u
#define BH_MOE_GU_BYTES         0x098000u
#define BH_MOE_H_ADDR           0x158000u
#define BH_MOE_H_BYTES          0x018000u
#define BH_MOE_ACC_ADDR         0x170000u
#define BH_MOE_ACC_BYTES        0x008000u
#define BH_MOE_ACC_PEER1_ADDR   0x178000u
#define BH_MOE_ACC_PEER2_ADDR   0x17C000u
#define BH_CODEBOOK_ADDR        (BH_CTRL_BASE + 0x0100u)  // 16 x 32 B = 512 B (FP32 non-uniform centroids)
#define BH_RUN_TABLE_ADDR       (BH_CTRL_BASE + 0x0300u)  // 16 x 32 B = 512 B legacy table (ends at +0x0500)
// M9b/M12 v4.1: 64-token ping-pong prefill MoE tok_ids/weights slots in [+0x0500..+0x0800) (all 64B-aligned!)
#define BH_PF64_TOK0_ADDR       (BH_CTRL_BASE + 0x0500u)  // 128 B: slot-0 uint16_t tok_ids[64]
#define BH_PF64_WT0_ADDR        (BH_CTRL_BASE + 0x0580u)  // 256 B: slot-0 float weights[64]
#define BH_PF64_TOK1_ADDR       (BH_CTRL_BASE + 0x0680u)  // 128 B: slot-1 uint16_t tok_ids[64]
#define BH_PF64_WT1_ADDR        (BH_CTRL_BASE + 0x0700u)  // 256 B: slot-1 float weights[64]
#define BH_IQ3_LUT_ADDR         (BH_CTRL_BASE + 0x0800u)  // 16 x 64 x 2 B = 2,048 B (zero-FP paired BFP8 LUT, ends +0x1000)

// Sentinel / handshake values
#define BH_SENTINEL_READY       0x47535131u  // "GSQ1"
#define BH_STACK_CANARY_MAGIC   0x5A5A3C3Cu

// Command opcodes
#define BH_CMD_NOP              0u
#define BH_CMD_MATVEC_RUNS      1u  // Execute run_count descriptors in BH_RUN_TABLE_ADDR
#define BH_CMD_BENCH_STREAM     2u  // arg0 = repeat count; measures 120-tile DRAM + MatVec cycles
#define BH_CMD_PARK             3u  // Clean halt / idle
#define BH_CMD_EXEC_RUN_FAST    4u  // Tile 0 NoC tree-broadcasts x_bf16 + {run_idx,delta,seq} -> 120 tiles -> gather to Tile 0
#define BH_CMD_MOE_LAYER        5u  // Fused on-chip multi-expert + shared expert layer (gate_up -> SFPU SwiGLU -> down -> acc)
#define BH_CMD_EXEC_RING        6u  // Fused multi-run dense command ring (N runs in 1 doorbell, 0 inter-run barriers)
#define BH_CMD_EXPERT_BATCH     7u  // Fused prefill expert: gate_up -> SFPU SwiGLU -> down (B=1..32) in 1 doorbell
#define BH_CMD_PREFILL_MOE      8u  // M7b/M8b GDDR6-resident prefill MoE layer (zero per-expert PCIe x/y I/O!)
#define BH_CMD_STREAM_DENSE     9u  // M8d double-buffered ping-pong streaming dense MatMul in 1 doorbell
#define BH_CMD_INDEX_TOPK       10u // M9a fused 120-tile ReLU(Q*K^T)*W + exact 2-pass radix Top-K on GDDR6 keys
#define BH_CMD_STREAM_WO_CHAIN  11u // M9c fused on-chip 2x wo_a -> pack_km -> K-sharded wo_b streaming chain
#define BH_CMD_SPARSE_ATTN      12u // M10b 120-tile token-parallel 16-head Flash Sparse Attention (HD=512, K=V)

// Slave broadcast trigger opcodes encoded in BH_SLAVE_RUN_ADDR high bits (normal run_idx < 2048)
#define BH_SLAVE_OP_RUN_FAST     0u
#define BH_SLAVE_OP_MOE_LAYER    0x80000001u
#define BH_SLAVE_OP_EXEC_RING    0x80000002u
#define BH_SLAVE_OP_MOE_DOWN     0x80000003u
#define BH_SLAVE_OP_EXPERT_BATCH 0x80000004u
#define BH_SLAVE_OP_PREFILL_MOE  0x80000005u
#define BH_SLAVE_OP_STREAM_DENSE 0x80000006u
#define BH_SLAVE_OP_INDEX_TOPK   0x80000007u
#define BH_SLAVE_OP_WO_CHAIN     0x80000008u
#define BH_SLAVE_OP_SPARSE_ATTN  0x80000009u

#define BH_MOE_MAX_EXPERTS         128u
#define BH_MOE_MAX_TOKENS          16u
#define BH_MOE_FLAG_ACCUM_INIT     0u
#define BH_MOE_FLAG_ACCUM_ADD      1u
#define BH_MOE_FLAG_OUT_BF16       2u // Gather & PCIe DMA contiguous BF16 (2 B/elem) instead of FP32
#define BH_MOE_ENTRY_FLAG_NO_CLAMP 1u
#define BH_RING_MAX_ENTRIES        32u
#define BH_RING_FLAG_PACKED8       1u // Ring input at BH_INPUT_ADDR is host-prepacked 8-row SrcB
#define BH_RING_FLAG_OUT_BF16      2u // Ring gathers & returns contiguous BF16 (2 B/elem) instead of FP32
#define BH_RING_ENTRY_FLAG_SYNC_PRE 1u // Full 120-tile barrier before this entry (mixed K-split topologies)
#define BH_EXPB_FLAG_PACKED8_IN    1u // Expert batch input is host-prepacked 8-row SrcB
#define BH_EXPB_FLAG_WIDE_IN       2u // Expert batch input lives in BH_WIDE_IN_ADDR (384 KiB)
#define BH_EXPB_FLAG_OUT_BF16      4u // Expert batch gathers & returns BF16 (2 B/elem) instead of FP32
#define BH_EXPB_FLAG_KM_PACKED     8u // Expert batch input is K-major [kt][g8*8][16] BF16 (SrcA-reuse B=9..32)
#define BH_RUN_FLAG_KSPLIT_5T3S    (1u << 16) // 120-tile 5-tile/3-strip K-split for 1152x5120 gate_up (192 K-tiles/tile!)
#define BH_RUN_FLAG_DN_STEAL       (1u << 17) // M7a 120-tile channel-local down strip-stealing (3.00 -> 2.67 strips/tile!)
#define BH_RUN_FLAG_KSPLIT_GEN     (1u << 18) // M8 generalized dense K-split (P-way, 2-slice frac, and multi-wave tail)
#define BH_RUN_BASE_STRIPS_SHIFT   20u
#define BH_RUN_BASE_STRIPS_MASK    (0x3Fu << BH_RUN_BASE_STRIPS_SHIFT)

// M7b GDDR6-resident prefill MoE constants
#define BH_DRAM_PREFILL_BASE       (4064ull * 1024ull * 1024ull) // 16 MiB/ch [4064..4080 MiB) for T<=4096
#define BH_PF_MOE_MAX_EXPERTS      500u
#define BH_PF_MOE_SUB_B            32u
#define BH_PF_MOE_SUB_B_MAX        64u // M9b: routed dist_swi experts stream SUB_B=64 (x_km in BH_GATHER, h_pack in BH_INPUT)
#define BH_PF_MOE_DMA_BURST_T      36u  // 36 * 5120 * 2 B = 360 KiB <= 384 KiB legacy ping-pong DMA half
#define BH_PF_MOE_DMA_BURST_T_BIG  144u // M12b v3: 144 * 5120 * 2 B = 1.44 MiB x 2 ping-pong <= 4 MiB DMA (15 bursts!)
#define BH_PF_MOE_FLAG_ACCUM_ADD   1u
#define BH_PF_MOE_FLAG_SKIP_READ   2u
#define BH_PF_MOE_FLAG_OUT_BF16    4u
#define BH_PF_MOE_FLAG_NO_STEAL    8u   // Disable M8b prefill channel-local down strip-stealing for A/B
#define BH_PF_MOE_FLAG_Y_BF16      16u  // M9b: 64B-aligned BF16 GDDR6 (or L1) y accumulator
#define BH_PF_MOE_FLAG_NO_SUB64    32u  // M9b: force legacy SUB_B=32 for A/B comparison
#define BH_PF_MOE_FLAG_Y_L1        64u  // M10a: Per-tile L1-resident Y accumulator at top of BH_GATHER (0 GDDR6 Y RMW!)
#define BH_PF_MOE_FLAG_NO_WCACHE   128u // M10a: Disable multi-sub-batch L1 weight caching (PF_W_GU/DN_CACHE) for A/B
#define BH_PF_MOE_FLAG_DIRECT_DMA  256u // M10a: All 120 tiles write dl bursts directly to Host PCIe DMA in parallel!
#define BH_PF_MOE_FLAG_BIG_DMA     512u // M12b: Use 4 MiB DMA BIG_OUT0/1 (1.5 MiB/slot, burst_t=144 ping-pong)
#define BH_PF_MOE_FLAG_NO_X_OVERLAP 1024u // M12b: Disable x[sub+1] gather overlap behind swi/dn for A/B
#define BH_HAS_PREFILL_MOE_Y_L1    1
#define BH_HAS_M12_CHAIN           1

// M10a shared host/master/slave L1-resident Y layout helpers inside [BH_GATHER_ADDR, BH_L1_END) (768 KiB).
static inline constexpr uint32_t bh_pf_y_l1_bytes(uint32_t num_tokens, uint32_t max_tile_strips, bool y_bf16) {
    const uint32_t row_b = max_tile_strips * (y_bf16 ? 32u : 64u);
    return (num_tokens * row_b + 63u) & ~63u;
}
static inline constexpr uint32_t bh_pf_y_l1_addr(uint32_t num_tokens, uint32_t max_tile_strips, bool y_bf16) {
    return BH_L1_END - bh_pf_y_l1_bytes(num_tokens, max_tile_strips, y_bf16);
}
static inline constexpr uint32_t bh_pf_y_l1_sub_lim(uint32_t num_tokens, uint32_t max_tile_strips,
                                                    uint32_t k_in, bool y_bf16) {
    const uint32_t yb = bh_pf_y_l1_bytes(num_tokens, max_tile_strips, y_bf16);
    if (yb >= BH_GATHER_BYTES || k_in == 0u) return 0u;
    const uint32_t avail = BH_GATHER_BYTES - yb;
    const uint32_t sub = (avail / (k_in * 16u)) * 8u;
    return (sub > BH_PF_MOE_SUB_B_MAX) ? BH_PF_MOE_SUB_B_MAX : sub;
}
static inline constexpr uint32_t bh_pf_dl_half_bytes(uint32_t num_tokens, uint32_t out_rows, uint32_t n_tiles,
                                                     uint32_t flags) {
    uint32_t half_cap = BH_WIDE_OUT_MAX_BYTES;
    if (flags & BH_PF_MOE_FLAG_DIRECT_DMA) {
        if (flags & BH_PF_MOE_FLAG_BIG_DMA) {
            return BH_DMA_BIG_HALF_BYTES; // 1.5 MiB direct tile->PCIe DMA half
        }
        return half_cap; // Direct tile->PCIe DMA uses zero Tile 0 gather L1!
    }
    if ((flags & BH_PF_MOE_FLAG_Y_L1) && n_tiles > 0u) {
        const uint32_t total_strips = out_rows >> 4;
        const uint32_t max_s = (total_strips + n_tiles - 1u) / n_tiles;
        const bool y_bf16 = (flags & BH_PF_MOE_FLAG_Y_BF16) != 0u;
        const uint32_t yb = bh_pf_y_l1_bytes(num_tokens, max_s, y_bf16);
        const uint32_t avail_half = (yb < BH_GATHER_BYTES) ? (((BH_GATHER_BYTES - yb) >> 1) & ~63u) : 0u;
        if (avail_half < half_cap) half_cap = avail_half;
    }
    return half_cap;
}
static inline constexpr uint32_t bh_pf_dl_burst_t(uint32_t num_tokens, uint32_t out_rows, uint32_t n_tiles,
                                                  uint32_t flags) {
    if (out_rows == 0u) return 0u;
    const uint32_t half_cap = bh_pf_dl_half_bytes(num_tokens, out_rows, n_tiles, flags);
    const uint32_t cap = half_cap / (out_rows * 2u);
    const uint32_t max_bt = ((flags & BH_PF_MOE_FLAG_DIRECT_DMA) && (flags & BH_PF_MOE_FLAG_BIG_DMA))
                                ? BH_PF_MOE_DMA_BURST_T_BIG
                                : BH_PF_MOE_DMA_BURST_T;
    return (cap < max_bt) ? cap : max_bt;
}

// -----------------------------------------------------------------------------
// Weight format IDs (hardware-native values match Blackhole Tensix DataFormat enum)
#define BH_FMT_BF16             5u   // 16.00 bpw: 512 B / 16x16 tile (hardware UNPACR)
#define BH_FMT_BFP8             6u   //  8.50 bpw: 16 exp + 256 data = 272 B / 16x16 tile (hardware UNPACR)
#define BH_FMT_BFP4             7u   //  4.50 bpw: 16 exp + 128 data = 144 B / 16x16 tile (hardware UNPACR)
#define BH_FMT_BFP2             15u  //  2.50 bpw: 16 exp +  64 data =  80 B / 16x16 tile (hardware UNPACR Bfp2_b)
#define BH_FMT_IQ3              32u  //  3.75 bpw: 16 B exp + 8 B 4b-fscale + 96 B (256x3b) = 120 B / 16x16 tile
#define BH_FMT_TQ1_75           33u  //  1.75 bpw: 4 B 8b-exp (64w) + 52 B base-3 ternary = 56 B / 16x16 tile -> BFP2_b

static inline constexpr bool bh_fmt_is_hw_bfp(uint32_t fmt) {
    return fmt == BH_FMT_BFP8 || fmt == BH_FMT_BFP4 || fmt == BH_FMT_BFP2;
}

static inline constexpr uint32_t bh_tile_bytes(uint32_t fmt) {
    switch (fmt) {
        case BH_FMT_BF16: return 512u;
        case BH_FMT_BFP8: return 16u + 256u;  // 272 B
        case BH_FMT_BFP4: return 16u + 128u;  // 144 B
        case BH_FMT_BFP2: return 16u + 64u;   //  80 B
        case BH_FMT_IQ3:    return 16u + 8u + 96u; // 120 B
        case BH_FMT_TQ1_75: return 4u + 52u;       //  56 B
        default:            return 0u;
    }
}

static inline constexpr uint32_t bh_chunk_bytes(uint32_t fmt, uint32_t ck) {
    const uint32_t width = ck < BH_CHUNK_K ? ck : BH_CHUNK_K;
    return (width / 16u) * bh_tile_bytes(fmt);
}

static inline constexpr uint32_t bh_strip_bytes(uint32_t fmt, uint32_t k) {
    return (k / 16u) * bh_tile_bytes(fmt);
}

// Blackhole GDDR6 NoC reads require 64-byte aligned DRAM addresses.
// Pad per-strip DRAM stride to 64 bytes (only adds +32 B for BH_FMT_TQ1_75 when k % 128 == 64, e.g. k=576).
static inline constexpr uint32_t bh_strip_dram_stride(uint32_t fmt, uint32_t k) {
    return (bh_strip_bytes(fmt, k) + 63u) & ~63u;
}

// 32-byte per-strip-group mixed-precision matvec descriptor
struct BhGsqRun {
    uint32_t dram_addr;     // Byte offset in this tile's DRAM channel
    uint32_t dram_coord;    // Packed NoC coordinate (x | (y << 6))
    uint32_t k;             // Inner dimension (multiple of 64)
    uint32_t strips;        // Number of 16-row strips (rows = strips * 16)
    uint32_t format_flags;  // [7:0] = BH_FMT_*, [9:8] = fidelity phases (1 or 2), [15:12] = IQ3 codebook_id
    uint32_t input_offset;  // Element offset in BH_INPUT_ADDR (BF16 elements)
    uint32_t output_offset; // Element offset in BH_OUTPUT_ADDR (FP32 elements)
    uint32_t reserved;
};
static_assert(sizeof(BhGsqRun) == 32u, "BhGsqRun must be 32 bytes");

struct BhGsqCodebook {
    float centroids[BH_IQ3_LEVELS]; // 8 non-uniform GSQ levels (ascending), 32 bytes
};
static_assert(sizeof(BhGsqCodebook) == 32u, "BhGsqCodebook must be 32 bytes");

// 32-byte header for BH_CMD_MOE_LAYER at BH_MOE_CMD_ADDR / BH_DMA_CMD_OFFSET
struct BhMoeLayerHeader {
    uint32_t num_tokens;       // T in [1, BH_MOE_MAX_TOKENS]
    uint32_t num_experts;      // E in [1, BH_MOE_MAX_EXPERTS]
    uint32_t k_in;             // Input dim (e.g. 5120, multiple of 64)
    uint32_t out_rows;         // Output dim (e.g. 5120, multiple of 16)
    uint32_t flags;            // BH_MOE_FLAG_ACCUM_INIT (0) or BH_MOE_FLAG_ACCUM_ADD (1)
    uint32_t swiglu_lim_bits;  // IEEE-754 float bits: 0x41200000 (+10.0f for DSV4.1), 0 = unclamped
    uint32_t reserved1;        // Firmware-internal base_sync (stamped by Tile 0 before broadcast)
    uint32_t reserved2;
};
static_assert(sizeof(BhMoeLayerHeader) == 32u, "BhMoeLayerHeader must be 32 bytes");

// 96-byte per-expert entry for BH_CMD_MOE_LAYER (16B aligned)
struct BhMoeExpertEntry {
    uint16_t run_gu;                     // Extended run index for gate_up [2*n_ff_local, k_in]
    uint16_t run_dn;                     // Extended run index for down    [out_rows, n_ff_local]
    uint32_t dram_delta_gu;              // Byte delta added to run_gu dram_addr
    uint32_t dram_delta_dn;              // Byte delta added to run_dn dram_addr
    uint16_t n_tok;                      // Active tokens for this expert in [1, num_tokens]
    uint16_t flags;                      // Reserved (0)
    uint8_t  tok_idx[BH_MOE_MAX_TOKENS]; // Layer token indices [0..num_tokens-1]
    float    weight[BH_MOE_MAX_TOKENS];  // Routing weights w[b] (1.0f for shared expert)
};
static_assert(sizeof(BhMoeExpertEntry) == 96u, "BhMoeExpertEntry must be 96 bytes");
static_assert(sizeof(BhMoeLayerHeader) + BH_MOE_MAX_EXPERTS * sizeof(BhMoeExpertEntry) <= BH_MOE_CMD_BYTES,
              "BH_CMD_MOE_LAYER payload must fit in BH_MOE_CMD_BYTES");

// 16-byte header for BH_CMD_EXEC_RING at BH_MOE_CMD_ADDR / BH_DMA_CMD_OFFSET
struct BhExecRingHeader {
    uint32_t num_entries;     // N in [1, BH_RING_MAX_ENTRIES]
    uint32_t total_in_bytes;  // Total BF16 input bytes pulled & broadcast once (16B aligned, <= BH_INPUT_BYTES)
    uint32_t total_out_bytes; // Total FP32 output bytes gathered & pushed once (<= BH_GATHER_BYTES)
    uint32_t flags;           // Reserved (0)
};
static_assert(sizeof(BhExecRingHeader) == 16u, "BhExecRingHeader must be 16 bytes");

// 32-byte per-run entry for BH_CMD_EXEC_RING
struct BhExecRingEntry {
    uint32_t run_idx;         // Extended run table index [0 .. BH_MAX_EXT_RUNS-1]
    uint32_t dram_delta;      // Byte delta added to run dram_addr
    uint32_t batch_n;         // Number of tokens T >= 1
    uint32_t out_rows;        // Output rows per token
    uint32_t in_byte_offset;  // Byte offset in BH_INPUT_ADDR (16B aligned)
    uint32_t out_byte_offset; // Byte offset in BH_GATHER_ADDR (16B aligned)
    uint32_t reserved0;
    uint32_t reserved1;
};
static_assert(sizeof(BhExecRingEntry) == 32u, "BhExecRingEntry must be 32 bytes");
static_assert(sizeof(BhExecRingHeader) + BH_RING_MAX_ENTRIES * sizeof(BhExecRingEntry) <= BH_MOE_CMD_BYTES,
              "BH_CMD_EXEC_RING payload must fit in BH_MOE_CMD_BYTES");

// 32-byte descriptor for BH_CMD_EXPERT_BATCH (fused prefill gate_up -> SFPU SwiGLU -> down, B=1..32)
struct BhExpertBatchDesc {
    uint16_t run_gu;          // Extended run index for gate_up [2*n_ff_local, k_in]
    uint16_t run_dn;          // Extended run index for down    [out_rows, n_ff_local]
    uint32_t dram_delta_gu;   // Byte delta added to run_gu dram_addr
    uint32_t dram_delta_dn;   // Byte delta added to run_dn dram_addr
    uint32_t batch_n;         // Number of tokens B in [1, 32]
    uint32_t out_rows;        // Output rows per token (e.g. 5120)
    uint32_t swiglu_lim_bits; // IEEE-754 float bits: 0x41200000 (+10.0f for DSV4.1), 0 = unclamped
    uint32_t flags;           // BH_EXPB_FLAG_* bitmask
    uint32_t sync_base;       // Firmware-internal base_sync (stamped by Tile 0 before broadcast)
};
static_assert(sizeof(BhExpertBatchDesc) == 32u, "BhExpertBatchDesc must be 32 bytes");

// 48-byte header for M7b BH_CMD_PREFILL_MOE (GDDR6-resident x_bf16 + tile-major y_fp32)
struct BhPrefillMoeHeader {
    uint32_t num_tokens;        // T in [1, max_slab_t] (<= 4096 for 16 MiB/ch, <= 2048 for 8 MiB/ch)
    uint32_t num_experts;       // E in [1, BH_PF_MOE_MAX_EXPERTS] (routed + optional shared expert)
    uint32_t k_in;              // Input dim (e.g. 5120, multiple of 64)
    uint32_t out_rows;          // Output dim (e.g. 5120, multiple of 16)
    uint32_t swiglu_lim_bits;   // IEEE-754 float bits: 0x41200000 (+10.0f for DSV4.1), 0 = unclamped
    uint32_t flags;             // BH_PF_MOE_FLAG_* bitmask
    uint32_t dram_scratch_base; // Per-channel GDDR6 base (e.g. 0xFE000000 for 4064 MiB or 0x09000000 for 144 MiB)
    uint32_t y_dram_off;        // Byte offset from dram_scratch_base to tile-major y_fp32 on every channel
    uint32_t entries_dram_off;  // Byte offset in ch 0 GDDR6 from dram_scratch_base to BhPrefillMoeEntry[E]
    uint32_t tok_ids_dram_off;  // Byte offset in ch 0 GDDR6 from dram_scratch_base to uint16_t tok_ids[total_pairs]
    uint32_t weights_dram_off;  // Byte offset in ch 0 GDDR6 from dram_scratch_base to float weights[total_pairs]
    uint32_t sync_base;         // Firmware-internal base_sync (stamped by Tile 0 before broadcast)
};
static_assert(sizeof(BhPrefillMoeHeader) == 48u, "BhPrefillMoeHeader must be 48 bytes");

// 32-byte per-expert entry for M7b BH_CMD_PREFILL_MOE
struct BhPrefillMoeEntry {
    uint16_t run_gu;            // Extended run index for gate_up (HOT 2046, COLD 2044, or BFP4 shared)
    uint16_t run_dn;            // Extended run index for down    (HOT 2047, COLD 2045, or BFP4 shared)
    uint32_t dram_delta_gu;     // Byte delta added to run_gu dram_addr
    uint32_t dram_delta_dn;     // Byte delta added to run_dn dram_addr
    uint32_t pair_offset;       // Start index into ch 0 tok_ids[] and weights[]
    uint32_t n_tok;             // Total routed tokens for this expert (1..num_tokens; FW loops in sub-batches <= 32)
    uint32_t flags;             // bit0 = BH_MOE_ENTRY_FLAG_NO_CLAMP
    uint32_t reserved0;
    uint32_t reserved1;
};
static_assert(sizeof(BhPrefillMoeEntry) == 32u, "BhPrefillMoeEntry must be 32 bytes");
static_assert(64u + BH_PF_MOE_MAX_EXPERTS * sizeof(BhPrefillMoeEntry) <= BH_MOE_CMD_BYTES,
              "BH_CMD_PREFILL_MOE entries must fit inside BH_MOE_CMD_BYTES");

// M12d: BH_CMD_STREAM_DENSE flag to write BF16 output directly to 8-ch GDDR6 pf_scratch (ZERO PCIe download!)
// When set, dma_out[0] = dram_scratch_base (per-ch), dma_out[1] = out_dram_off (64B-aligned).
// Token t is striped to ch = t & 7 at dram_scratch_base + out_dram_off + (t >> 3) * (((out_rows*2)+63)&~63).
#define BH_STREAM_FLAG_OUT_DRAM (1u << 27)
// 64-byte descriptor for M8d BH_CMD_STREAM_DENSE (double-buffered ping-pong streaming dense MatMul)
struct BhStreamDenseDesc {
    uint32_t run_idx;     // Extended run index [0 .. BH_MAX_EXT_RUNS-1]
    uint32_t dram_delta;  // Byte delta added to run dram_addr
    uint32_t total_b;     // Total tokens to process across stream
    uint32_t chunk_b;     // Max tokens per ping-pong chunk (e.g. 16, 24, 32)
    uint32_t out_rows;    // Output rows per token (multiple of 16)
    uint32_t k_full;      // Full K dimension (multiple of 64)
    uint32_t flags;       // BH_BATCH_FLAG_KM_PACKED | PACKED8 | OUT_BF16 | BH_STREAM_FLAG_OUT_DRAM
    uint32_t sync_base;   // Firmware-internal sync base (stamped by Tile 0 before broadcast)
    uint32_t l1_in[2];    // Ping-pong L1 input addresses (all 120 tiles)
    uint32_t l1_out[2];   // Ping-pong L1 gather addresses (Tile 0)
    uint32_t dma_in[2];   // Ping-pong Host DMA input offsets inside [0..0xE0000)
    uint32_t dma_out[2];  // Ping-pong Host DMA output offsets, OR {dram_scratch_base, out_dram_off} if OUT_DRAM
};
static_assert(sizeof(BhStreamDenseDesc) == 64u, "BhStreamDenseDesc must be 64 bytes");

// M9a: BH_CMD_INDEX_TOPK constants, pair output, and 64-byte descriptor
#define BH_HAS_INDEX_TOPK       1
#define BH_IDX_WAVE_Q           32u       // Max queries per wave (<= 32; 2 queries = 64 rows per Dst pass)
#define BH_IDX_HEADS            32u       // DeepSeek-V4.1 indexer head count
#define BH_IDX_HD               128u      // DeepSeek-V4.1 indexer head dim
#define BH_IDX_MAX_TOPK         512u      // DeepSeek-V4.1 indexer top_k
#define BH_IDX_STRIP_BYTES      4096u     // 16 keys x 128 BF16 = 8 x 16x16 col-major BF16 tiles (4 KiB exact)
#define BH_IDX_STRIP_BYTES_BFP8 2176u     // M10c: 16 keys x 128 BFP8_b = 128 B exps + 2048 B data (64B aligned!)
#define BH_IDX_FLAG_HIFI2       1u        // bit0: use phases=2 HiFi2 (default 0 = phases=1 LoFi, exact for E2M1 FP4p)
#define BH_IDX_FLAG_PACKED_CH   2u        // M10c: tight per-channel strip prefix (K=1,048,576 BF16 = exact 8.000 MiB/ch!)
#define BH_IDX_FLAG_BFP8_K      4u        // M10c: BFP8_b packed keys (2,176 B/strip -> K=1,048,576 = 4.250 MiB/ch!)
#define BH_IDX_STRIDE_PACKED_BF16 1u      // Sentinel returned by upload_index_keys_bf16 for tight BF16 layout
#define BH_IDX_STRIDE_PACKED_BFP8 2u      // Sentinel returned by upload_index_keys_bf16 for tight BFP8_b layout
#define BH_HAS_INDEX_TOPK_1M    1

// M10c shared host/firmware tight per-channel strip prefix helper (exact 0-waste packing for K <= 1,048,576!)
static inline constexpr uint32_t bh_index_tile_strip_prefix(uint32_t tile_idx, uint32_t n_strips_chip,
                                                            uint32_t n_tiles) {
    uint32_t sum = 0u;
    for (uint32_t u = tile_idx & 7u; u < tile_idx; u += 8u) {
        if (n_strips_chip > u) {
            sum += (n_strips_chip - 1u - u) / n_tiles + 1u;
        }
    }
    return sum;
}
#define BH_IDX_DMA_IN_BYTES     0x41080u  // 256 KiB Q_km + 4 KiB W + 128 B q_lims
#define BH_IDX_DMA_IN0          0x00000u
#define BH_IDX_DMA_IN1          0x41100u
#define BH_IDX_DMA_OUT0         0x83000u  // 128 KiB (32 * 512 * 8 B)
#define BH_IDX_DMA_OUT1         0xA3000u  // ends at 0xC3000 <= BH_DMA_DONE_OFFSET (0xE0000)
#define BH_IDX_MAX_TIES         384u      // Exact Tile-0 tie buffer capacity per query (32 * 384 * 8 B = 96 KiB)

struct BhIndexPair {
    float score;
    int32_t idx;
};
static_assert(sizeof(BhIndexPair) == 8u, "BhIndexPair must be 8 bytes");

struct BhIndexTopkDesc {
    uint32_t dram_scratch_base; // Per-channel GDDR6 base (e.g. 4072 MiB = 0xFE800000)
    uint32_t tile_dram_stride;  // Byte stride between tiles on same GDDR6 channel (multiple of 4096)
    uint32_t num_q;             // Total queries in this command (1..65535)
    uint32_t k_len_total;       // Total global keys across all chips
    uint32_t n_strips_chip;     // Total 16-key strips assigned to this chip
    uint32_t chip_id;           // Chip index [0 .. n_chips-1]
    uint32_t n_chips;           // Total chips (4 for TP=4, 1 for single-chip test)
    uint32_t topk_k;            // Target Top-K per query per chip [1 .. BH_IDX_MAX_TOPK]
    uint32_t flags;             // BH_IDX_FLAG_* bitmask
    uint32_t sync_base;         // Firmware-internal sync base (stamped by Tile 0 before broadcast)
    uint32_t reserved[6];
};
static_assert(sizeof(BhIndexTopkDesc) == 64u, "BhIndexTopkDesc must be 64 bytes");

// M9c/M12d: BH_CMD_STREAM_WO_CHAIN — fused on-chip 2x wo_a -> 5-core pack_km -> K-sharded wo_b streaming chain
// When BH_WO_CHAIN_FLAG_IN_DRAM is set, BH_ARG0_ADDR=dram_scratch_base, BH_ARG1_ADDR=in_dram_off;
// Tile 0 reads raw BF16 [2*k_a] per token from ch=t&7 (first k_a -> wo_a0, second k_a -> wo_a1) and packs km on-chip.
#define BH_HAS_STREAM_WO_CHAIN   1
#define BH_WO_CHAIN_FLAG_IN_DRAM    (1u << 27)
#define BH_WO_CHAIN_FLAG_DIRECT_DMA (1u << 26) // M12 v4: wo_b tiles DMA directly to host 4 MiB BIG_DMA (tile-major)
#define BH_WO_CHAIN_FLAG_DIST_A     (1u << 25) // M12 v4: 32-tile parallel O DRAM read+pack_km & direct KM wo_a gather

struct BhStreamWoChainDesc {
    uint32_t run_a0;      // Extended run index for wo_a slice 0 [out_rows_a, k_a]
    uint32_t run_a1;      // Extended run index for wo_a slice 1 [out_rows_a, k_a]
    uint32_t run_b;       // Extended run index for K-sharded wo_b [out_rows_b, 2*out_rows_a]
    uint32_t total_b;     // Total tokens to stream
    uint32_t chunk_b;     // Max tokens per ping-pong chunk (16 for 4096->1024x2->5120)
    uint32_t k_a;         // wo_a inner dim (4096, multiple of 64)
    uint32_t out_rows_a;  // Per-slice wo_a output dim (1024, multiple of 16 -> k_b = 2 * out_rows_a)
    uint32_t out_rows_b;  // wo_b output dim (5120, multiple of 16)
    uint32_t flags;       // BH_BATCH_FLAG_KM_PACKED | PACKED8 | OUT_BF16
    uint32_t sync_base;   // Firmware-internal sync base (stamped by Tile 0 before broadcast)
    uint32_t l1_in[2];    // Ping-pong all-tile L1 for x_a0 / x_a1 (128 KiB each at chunk_b=16)
    uint32_t l1_oa_raw;   // Tile 0 gathered BF16 oa [chunk_b, 2*out_rows_a] (64 KiB)
    uint32_t l1_oa_km;    // All-tile 5-core packed oa_km for wo_b (64 KiB)
    uint32_t l1_out[2];   // Tile 0 ping-pong gathered BF16 y_partial [chunk_b, out_rows_b] (160 KiB each)
};
static_assert(sizeof(BhStreamWoChainDesc) == 64u, "BhStreamWoChainDesc must be 64 bytes");

// M10b: BH_CMD_SPARSE_ATTN — 120-tile token-parallel Flash Sparse Attention (16 heads/chip, HD=512, shared K=V)
#define BH_HAS_SPARSE_ATTN      1
#define BH_SA_HEADS_CHIP        16u
#define BH_SA_HD                512u
#define BH_SA_FP4_ROW_BYTES     288u    // Exact DeepSeek-V4.1 kKvFp4 payload: 256 B E2M1 nibbles + 32 B E4M3 scales
#define BH_SA_FP4_DRAM_STRIDE   320u    // 64B-aligned GDDR6 row stride ((288 + 63) & ~63)
#define BH_SA_BF16_ROW_BYTES    1024u   // 512 BF16 elements
#define BH_SA_Q_ROW_BYTES       16384u  // 16 heads * 512 BF16
#define BH_SA_O_BF16_BYTES      16384u  // 16 heads * 512 BF16
#define BH_SA_O_FP32_BYTES      32768u  // 16 heads * 512 FP32
#define BH_SA_MAX_SEL           512u    // Max sparse selected rows per token
#define BH_SA_BLK_ROWS          64u     // FlashAttention KV block size (<= 64)
#define BH_SA_FLAG_CKV_BF16     1u      // bit0: ckv pool stores BF16 (1024 B/row) instead of FP4 (320 B/row)
#define BH_SA_FLAG_OUT_FP32     2u      // bit1: output O as FP32 (32 KiB/tok) instead of BF16 (16 KiB/tok)
#define BH_SA_FLAG_LOFI         4u      // bit2: use phases=1 LoFi FPU instead of default phases=2 HiFi2
#define BH_SA_FLAG_SKIP_READ    8u      // bit3: skip host DMA download (keep O in o_dram_off for chaining)
#define BH_SA_FLAG_DIRECT_DMA   16u     // bit4: burst tiles write SA_L1_OUT_BUF directly to Host PCIe DMA in parallel
#define BH_SA_FLAG_BFP8_KV      32u     // bit5 (M12c): FP4 -> HW BFP8_b LUT + transposed QK^T + 4-tile PV + 2x KV_KM overlap
#define BH_SA_FLAG_ROPE_Q       64u     // bit6 (M12c): fuse forward RoPE on last rope_rd dims of Q using rope_dram_off
#define BH_SA_FLAG_INVROPE_O    128u    // bit7 (M12c): fuse inverse RoPE on last rope_rd dims of O using rope_dram_off
#define BH_SA_FLAG_QUANT_E4M3_O 256u    // bit8 (M12c): fuse bit-exact DSV4.1 fo.quant=1 E4M3 block-32 round-trip on O
#define BH_SA_FLAG_Q_IN_DRAM    512u    // bit9 (M12d): Q already resides in GDDR6 at q_dram_off (skip host Q upload)
#define BH_SA_FLAG_O_IN_DRAM    1024u   // bit10 (M12d): write O to GDDR6 at o_dram_off (supports in-place o_dram_off == 0!)
#define BH_SA_FLAG_BIG_DMA      2048u   // bit11 (M12c): use 4 MiB DMA BIG_OUT0/1 slots for host O download

struct BhSparseAttnTokMeta {
    uint32_t win_row0;   // Start row index in slab's win_bf16 table
    uint32_t n_win;      // Number of contiguous BF16 window rows
    uint32_t n_sel;      // Number of sparse selected ckv rows (<= BH_SA_MAX_SEL)
    uint32_t reserved;
};
static_assert(sizeof(BhSparseAttnTokMeta) == 16u, "BhSparseAttnTokMeta must be 16 bytes");

struct BhSparseAttnDesc {
    uint32_t dram_scratch_base; // Per-channel GDDR6 scratch base (e.g. 4072 MiB)
    uint32_t q_dram_off;        // Q[t] on ch = t & 7, slot = t >> 3 (16384 B/tok)
    uint32_t meta_dram_off;     // BhSparseAttnTokMeta[t] on ch = t & 7, slot = t >> 3 (64 B/tok)
    uint32_t sel_dram_off;      // uint32_t sel_idx[t] on ch = t & 7, slot = t >> 3 (sel_stride_bytes/tok)
    uint32_t sel_stride_bytes;  // 64B-aligned byte stride per token in sel_idx (0..2048 B)
    uint32_t win_dram_off;      // Contiguous BF16 window KV pool striped ch = r & 7, slot = r >> 3 (1024 B/row)
    uint32_t ckv_dram_off;      // Deduplicated FP4 (320 B/row) or BF16 (1024 B/row) pool striped ch = r & 7
    uint32_t o_dram_off;        // Optional GDDR6 O output offset (0 unless SKIP_READ chaining)
    uint32_t num_tokens;        // Tokens in this slab
    uint32_t flags;             // BH_SA_FLAG_* bitmask
    uint32_t scale_bits;        // IEEE FP32 bits of attention scale (0 -> 1/sqrt(512) = 0x3D3504F3)
    uint32_t sync_base;         // Firmware-internal sync base (stamped by Tile 0)
    uint32_t rope_dram_off;     // M12c: striped cos[rd/2], sin[rd/2] FP32 (ch=t&7, slot=t>>3, stride=rope_stride_bytes)
    uint32_t rope_rd;           // M12c: tail RoPE dims (0 or 64; applied to [BH_SA_HD - rope_rd .. BH_SA_HD - 1])
    uint32_t rope_stride_bytes; // M12c: 64B-aligned byte stride per token in rope_dram_off (e.g. 256 B for rd=64)
    uint32_t reserved0;
    uint32_t sink_bits[16];     // Per-head FP32 sink logits for this chip's 16 heads
};
static_assert(sizeof(BhSparseAttnDesc) == 128u, "BhSparseAttnDesc must be 128 bytes");

// Muse-Glimmer-1.5 Turbo fused commands (BH_CMD_MUSE_OP = 16u)
#define BH_CMD_MUSE_OP             16u
#define BH_SLAVE_OP_MUSE_OP        0x80000010u
#define BH_MUSE_OP_DENSE_DDMA      1u
#define BH_MUSE_OP_QKV_DDMA        2u
#define BH_MUSE_OP_FUSED_FFN_DDMA  3u
#define BH_MUSE_OP_LMHEAD_TOP      4u
#define BH_MUSE_FLAG_PAR_READ8     1u

struct BhMuseOpDesc {
    uint32_t sub_op;
    uint32_t batch_n;
    uint32_t run0;
    uint32_t run1;
    uint32_t run2;
    uint32_t k_in;
    uint32_t in_bytes;
    uint32_t flags;
    uint32_t out_off1;
    uint32_t out_off2;
    uint32_t sync_base;
    uint32_t reserved[5];
};
static_assert(sizeof(BhMuseOpDesc) == 64u, "BhMuseOpDesc must be 64 bytes");

// M1: 8-link Blackhole Ethernet ring BFP8 compressed All-Reduce (control L1 [0x1F40..0x2000) disjoint!)
#define BH_MUSE_ETH_CFG_ADDR       (BH_CTRL_BASE + 0x1F40u) // 64 B: BhMuseEthCfg
#define BH_MUSE_ETH_DONE_ADDR      (BH_CTRL_BASE + 0x1F80u) // 64 B: 4 x 16 B ERISC1 completion slots
#define BH_MUSE_ETH_TRIG_ADDR      (BH_CTRL_BASE + 0x1FC0u) // 32 B: Q4EthCollTrigger staging
#define BH_MUSE_ETH_SEQ_ADDR       (BH_CTRL_BASE + 0x1FE0u) //  4 B: monotonic ERISC1 seq counter
#define BH_MUSE_OP_ETH_AR_BENCH    5u

struct BhMuseEthCfg {
    uint32_t eth_active;       // 1 when 4-chip 8-link ERISC1 ring is booted
    uint32_t ring_idx;         // 0..3 position of this chip in the ring
    uint32_t eth_coords[4];    // 4 local ERISC1 coords: [0]=CW0, [1]=CCW0, [2]=CW1, [3]=CCW1
    uint32_t quad_coords[4];   // 4 local Tensix quadrant courier coords Q[0..3]
    uint32_t quad_tile_idx[4]; // 4 local Tensix quadrant courier tile indices (0, 30, 60, 90)
    uint32_t reserved[2];      // pad to 64 B ([0x1F40..0x1F80))
};
static_assert(sizeof(BhMuseEthCfg) == 64u, "BhMuseEthCfg must be 64 bytes");

// M2: 100% On-Chip 52-Layer Target Forward (BH_MUSE_OP_STEP52 = 6u, Zero-PCIe!)
#define BH_MUSE_OP_STEP52          6u
#define BH_MUSE_OP_KV_COMPACT      7u
#define BH_MUSE_RT_DRAM_BASE       0xA0000000u // 1024 MiB/ch: norms(1M) + rope(16M) + kv(62M) + taps(8M)
#define BH_MUSE_RT_NORMS_OFF       0x00000000u // 1 MiB/ch: 15 tiles x 64 KiB (53 x 1 KiB layer norms)
#define BH_MUSE_RT_ROPE_OFF        0x00100000u // 16 MiB/ch: 32768 x 512 B (cos[64]+sin[64] FP32), replicated on all 8 ch
#define BH_MUSE_RT_KV_OFF          0x01100000u // 123.5 MiB/ch: 4 slots x (39 SWA-2048 + 13 NoPE-32768), striped ch=pos&7
#define BH_MUSE_RT_TAP_OFF         0x09000000u // 8 MiB/ch: 5 taps x 15 tiles x 16 KiB (strip-major KM BF16!)

#define BH_MUSE_S52_FLAG_PAR_READ8     1u
#define BH_MUSE_S52_FLAG_COMPUTE_LOGIT 2u
#define BH_MUSE_S52_FLAG_CAPTURE_TAPS  4u
#define BH_MUSE_S52_FLAG_DUMP_TAPS_DMA 8u  // M2 transition: DMA 5 taps to host BIG_OUT0/1 for host DFlash-2
#define BH_MUSE_S52_FLAG_USE_BF16_AR   16u // Force BF16 ETH AR instead of HW Bfp8_b (for A/B accuracy check)
#define BH_MUSE_S52_FLAG_PROFILE       32u // Record 6-phase cycle breakdown at BH_PF_PROF_ADDR

struct BhMuseStep52Desc {
    uint32_t sub_op;           // Must be BH_MUSE_OP_STEP52 (6u) at offset 0 (compatible with BhMuseOpDesc header!)
    uint32_t batch_n;          // B in [1, 48]
    uint32_t rt_dram_base;     // BH_MUSE_RT_DRAM_BASE
    uint32_t lm_run_base;      // 52 * 7 = 364
    uint32_t vocab_base;       // chip * 50512
    uint32_t k_in;             // 6656
    uint32_t in_bytes;         // KM-packed input bytes (((B==1?1:((B+7)&~7)) * 6656 * 2))
    uint32_t flags;            // BH_MUSE_S52_FLAG_*
    uint32_t n_layers;         // 52 (or <52 for layer-0 debug!)
    uint32_t lm_shards;        // 10
    uint32_t sync_base;        // stamped by Tile 0
    uint32_t slot_ctx_len[4];  // committed KV length per user slot BEFORE this batch
    uint32_t reserved;
    uint32_t tok_slot[64];     // user slot [0..1] per batch token
    uint32_t tok_pos[64];      // RoPE position per batch token
    uint32_t tok_kv_pos[64];   // KV cache write position per batch token
    uint32_t tok_u_base[64];   // user block start index in [0..B-1]
    uint32_t tok_u_len[64];    // user block length [1..32]
    uint32_t tok_tree_mask[64];// bitmask of visible nodes inside [u_base .. u_base+u_len-1]
};
static_assert(sizeof(BhMuseStep52Desc) == 1600u, "BhMuseStep52Desc must be 1600 bytes");
static_assert(sizeof(BhMuseStep52Desc) <= BH_MOE_CMD_BYTES, "BhMuseStep52Desc must fit in BH_MOE_CMD_BYTES");

// Compact accepted speculative tree KV entries into sequential positions in GDDR6 (0-PCIe!)
struct BhMuseKvCompactDesc {
    uint32_t sub_op;           // BH_MUSE_OP_KV_COMPACT (7u)
    uint32_t batch_n;          // number of KV entries to copy (<= 64)
    uint32_t rt_dram_base;     // BH_MUSE_RT_DRAM_BASE
    uint32_t n_layers;         // 52
    uint32_t reserved0;
    uint32_t k_in;             // 0
    uint32_t in_bytes;         // 0
    uint32_t flags;            // 0
    uint32_t reserved1[2];
    uint32_t sync_base;        // stamped by Tile 0
    uint32_t reserved2[5];
    uint32_t slot[64];         // user slot per entry
    uint32_t src_pos[64];      // source kv_pos in GDDR6
    uint32_t dst_pos[64];      // destination sequential kv_pos in GDDR6
};
static_assert(sizeof(BhMuseKvCompactDesc) == 832u, "BhMuseKvCompactDesc must be 832 bytes");

// M3: 100% On-Chip Zero-PCIe 5-Layer DFlash-2 Drafter (BH_MUSE_OP_DF_INGEST = 8u, BH_MUSE_OP_DF_DRAFT5 = 9u)
#define BH_MUSE_OP_DF_INGEST       8u
#define BH_MUSE_OP_DF_DRAFT5       9u
#define BH_MUSE_RT_DF_NORMS_OFF    0x0A000000u // 1 MiB/ch: 15 tiles x 32 KiB (enc/out norms + 5L norms/conv_base/qknorm)
#define BH_MUSE_RT_DF_KV_OFF       0x0A100000u // 5 MiB/ch: 4 slots x 5L x 2048-ring x 1024 B (2KV heads BF16), striped ch=p&7

struct BhMuseDfIngestDesc {
    uint32_t sub_op;            // BH_MUSE_OP_DF_INGEST (8u)
    uint32_t batch_n;           // B accepted tokens [1..48]
    uint32_t rt_dram_base;      // BH_MUSE_RT_DRAM_BASE
    uint32_t df_fc_run_base;    // 374 (5 tap runs of [1664, 6656]/chip)
    uint32_t df_layer_run_base; // 379 (5 layers x 8 runs/layer)
    uint32_t k_in;              // 0
    uint32_t in_bytes;          // 0 (reads taps directly from GDDR6 BH_MUSE_RT_TAP_OFF!)
    uint32_t flags;             // 0
    uint32_t tap_b_pad;         // b_pad used when Target wrote BH_MUSE_RT_TAP_OFF
    uint32_t reserved0;
    uint32_t sync_base;         // stamped by Tile 0
    uint32_t reserved1[5];
    uint32_t tap_src_row[64];   // row index in Target tap buffer for each accepted token
    uint32_t tok_slot[64];      // user slot [0..1]
    uint32_t tok_pos[64];       // absolute sequence position
};
static_assert(sizeof(BhMuseDfIngestDesc) == 832u, "BhMuseDfIngestDesc must be 832 bytes");

struct BhMuseDfDraftDesc {
    uint32_t sub_op;            // BH_MUSE_OP_DF_DRAFT5 (9u)
    uint32_t batch_n;           // B = n_users * 16 (16 or 32)
    uint32_t rt_dram_base;      // BH_MUSE_RT_DRAM_BASE
    uint32_t df_layer_run_base; // 379
    uint32_t lm_run_base;       // 364 (shared Target LM Head 10 shards)
    uint32_t k_in;              // 6656
    uint32_t in_bytes;          // KM-packed embed bytes (416 KiB @ B=32)
    uint32_t flags;             // bit0=PAR_READ8, bit1=RUN_SELECTOR_PROJ, bit4=USE_BF16_AR
    uint32_t vocab_base;        // chip * 50512
    uint32_t df_sel_run_idx;    // run index for selector_hidden [256, 6656]
    uint32_t sync_base;         // stamped by Tile 0
    uint32_t n_users;           // 1 or 2
    uint32_t lm_shards;         // 10
    uint32_t slot_df_kv_len[4]; // current DFlash context KV length per user slot
    uint32_t reserved[3];
    uint32_t tok_slot[64];      // user slot per batch token
    uint32_t tok_pos[64];       // absolute position per batch token
};
static_assert(sizeof(BhMuseDfDraftDesc) == 592u, "BhMuseDfDraftDesc must be 592 bytes");
