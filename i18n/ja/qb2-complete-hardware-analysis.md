[English (Default)](../../hardware/qb2-complete-hardware-analysis.md) | [한국어](../ko/qb2-complete-hardware-analysis.md) | **日本語** | [中文](../zh/qb2-complete-hardware-analysis.md)

[← 日本語メインへ戻る](./README.md) · [数学・工学実装ガイド](./math_and_engineering_guide.md)

# Tenstorrent QuietBox Blackhole (QB2) 完全 6 層ハードウェア徹底解剖

> **対象範囲**: AC 電源・水冷熱設計から `17×12` NoC ダイフロアプラン、5-RISC-V Tensix コアパイプラインまで、**Tenstorrent TT-QuietBox 2（`TW-04003`, 2× Blackhole P300c）** の全物理・マイクロアーキテクチャ層を網羅的に解析します。
> **根拠表記ルール**: 全パラメータを **`[実測]`**（QB2 シリコン／ホスト直接計測）、**`[公式仕様]`**（Tenstorrent・部品メーカー公表値）、**`[算出]`**（検証済みジオメトリ／バイト式からの導出値）で厳密に区別します。

---

## システムアーキテクチャ全体像（AC 電源 → Tensix ゲート）

```mermaid
flowchart TB
    subgraph L1["Layer 1: シャーシ・電源・液冷エンベロープ"]
        PSU["1,600 W Cooler Master V Platinum V2 (C19)<br/>アイドル ~320 W / ピーク 1,300-1,500 W"]
        COOL["密閉液冷ループ + VRM 強制空冷<br/>~38 dBA · アイドル 37-44°C · 持続 46-51°C"]
    end

    subgraph L2["Layer 2: x86-64 ホストプラットフォーム (ASRock B850M-C)"]
        CPU["AMD Ryzen 7 9700X (Zen 5, 8C/16T, 5.58 GHz)<br/>32 MiB L3 · 512-bit AVX-512 (bf16/vnni)"]
        RAM["256 GB DDR5-5600 (実効 249.3 GiB)<br/>理論 89.6 GB/s / 実測読出上限 45.3 GB/s"]
        NVME["4 TB WD Blue SN5000 PCIe Gen4 x4 NVMe<br/>123 GiB 統合キャッシュ (~25 s ウォーム読込)"]
    end

    subgraph L3["Layer 3: スイッチレス PCIe インターコネクト"]
        PCIE["4x 独立 CPU ルートポート: PCIe Gen4 x4<br/>ダイ当たり ~6.0 GB/s (計 ~24 GB/s) · BAR0 512M / BAR4 32G"]
    end

    subgraph L4["Layer 4: 2x Blackhole P300c カード & 400G Ethernet リング"]
        B0["P300c ボード 0 (~550-600 W TBP)<br/>BH0 + BH1 (非対称ミラー デュアル ASIC)"]
        B1["P300c ボード 1 (~550-600 W TBP)<br/>BH2 + BH3 (非対称ミラー デュアル ASIC)"]
        ETH["8-リンク / 16-ポート 400G Ethernet リング (0-1-2-3-0)<br/>オンボード + Samtec ARP6 · 0.62 us · 計 787 GB/s"]
    end

    subgraph L5["Layer 5-6: Blackhole TSMC 6nm ASIC (x4) & Tensix コア (x480)"]
        NOC["17x12 (204 タイル) Dual 2D Torus NoC<br/>有効 120 Tensix (140 中) · 16x SiFive X280 · ARC"]
        GDDR["ダイ当たり 8-Ch GDDR6 (実効 31.875 GiB, 512 GB/s)<br/>システム計 127.50 GiB 実効 / 2,048 GB/s"]
        CORE["Tensix コア: 5 Baby RISC-V + 1,464 KB L1 SRAM<br/>HW アンパッカ (BFP2/4/8) -> 32x32 FPU -> 32-レーン SFPU"]
    end

    PSU --> B0
    PSU --> B1
    COOL -.-> B0
    COOL -.-> B1
    CPU <--> RAM
    CPU <--> NVME
    CPU <--> PCIE
    PCIE <--> B0
    PCIE <--> B1
    B0 <--> ETH <--> B1
    B0 --> NOC
    NOC <--> GDDR
    NOC --> CORE
```

---

## Layer 1 — シャーシ・密閉液冷・電源設計

| 項目 | 仕様・実測値 | 工学上の意味 |
|---|---|---|
| **フォームファクタ・質量** | デスクサイド強化ガラスタワー、`23 × 45 × 40 cm`、`~20 kg` `[公式仕様]` | ラック空調なしでデスク横に設置可能 |
| **冷却システム** | デュアル P300c 専用密閉**液冷**コールドプレート + VRM 強制空冷 `[公式仕様]` | 4 ダイ計 `1,100–1,200 W` の発熱を静音（`~38 dBA`）で放熱 |
| **実測温度範囲** | アイドル: **`37–44°C`** · 450 問 KMMLU CoT / 1M プリフィル持続: **`46–51°C`** · 上限: `--max-temp 85` `[実測]` | 十分な熱マージンにより `1,300–1,325 MHz` でサーマルスロットリング 0 |
| **電源ユニット（PSU）** | **Cooler Master V Platinum 1600 V2**（`1,600 W`、IEC C19） `[公式仕様]` | 4 ASIC VRM の瞬間電流スパイクを吸収 |
| **消費電力** | アイドル `~320 W` · 4 ダイ高負荷持続 `1,300–1,500 W`（P300c 1 枚 `550–600 W` TBP） `[公式仕様]` | 100V/120V 地域の 15A 連続上限（`1,440 W`）を超えるため 20A 専用回線または 200V 電源を推奨 |
| **DVFS 安定屈曲点** | `1,100–1,325 MHz`: 完全安定（`49.8°C`、ハング 0） · 無制限 `1,350 MHz`: **P300c 電力ドロップによるハング** `[実測]` | 動的 CMOS 電力 $P_{\text{dyn}} \propto C V^2 f$ が熱限界より先に VRM ドロップ限界に到達 |

---

## Layer 2 — ホスト CPU・DDR5 メモリ・NVMe ストレージ

| コンポーネント | 検証済み仕様 | 実測上限・ベアメタル役割 |
|---|---|---|
| **ホスト CPU** | **AMD Ryzen 7 9700X**（Zen 5, 8C/16T, `3.8 / 5.58 GHz`, `65 W` TDP, `32 MiB` L3, 512-bit **AVX-512** `bf16/vnni/vbmi2`, 単一 NUMA） `[公式仕様/実測]` | OpenMP（`CPUs 0–7`）と非同期ワーカー（`11–15`）を完全分離ピニングし 98.2% BH オーバーラップ時の SMT 競合を排除。`27.2×` `i_wproj`、`19.1×` `compress_win`、`85–186×` 1M トークナイザ（`4–21 ms`）、`SmartQueue`、0-VRAM ViT を実行。 |
| **マザーボード・I/O** | **ASRock B850M-C**（mATX）、Realtek 8111H 1GbE、Wi-Fi 6 + BT 5.3、HDMI + USB 3.2 Gen2 `[公式仕様]` | 4 基の Blackhole ASIC それぞれへ独立スイッチレス PCIe ルートポートを供給。 |
| **ホスト DDR5 RAM** | **256 GB**（`4 × 64 GB`）DDR5-5600 UDIMM CL46（OS 実効 **`249.3 GiB`**） `[公式仕様/実測]` | 理論 `89.6 GB/s` に対し **8 スレッド STREAM 実測読出上限 `45.3 GB/s`** `[実測]`（純 CPU 748.5B デコード `3.49 tok/s` の壁）。本番では `Engram-IQ4_NL 103.00 GiB` mmap、`494 MiB` ViT、`64–80 GiB` `FastSlotBuf`（`22.1 GB/s` AVX-512 NT、`0.98 GB` 1M スロット保存 `69.3 ms`／復元 `44.3 ms`）を収容し `94–98 GiB` 余剰。 |
| **NVMe ストレージ** | **4 TB WD Blue SN5000**（PCIe Gen4 ×4 M.2） `[公式仕様]` | `123 GiB` 統合 TP=4 キャッシュ（`~25 s` ウォームリロード）と永続 NVMe Prefix キャッシュ（再起動後 1M 復元 `6.35 s`）を保持。 |

---

## Layer 3 — スイッチレス PCIe トポロジと BAR メモリマップ

- **シリコン仕様 対 QB2 実測リンク**: Blackhole シリコンは PCIe Gen5 対応 `[公式仕様]` ですが、QB2 の B850M-C 基盤では 4 ダイ（`BH0..BH3`, PCI ID `0xb140`）が **4 基の独立スイッチレス CPU ルートポートに PCIe Gen4 ×4（`16.0 GT/s ×4`）** で直結されます `[実測]`。
- **実測スループット**: デバイス主導ピン留め DMA で **ダイ当たり `~6.0 GB/s`（4 ダイ計 `~24 GB/s`）** `[実測]`。
- **ASIC 毎の BAR ウィンドウ** `[実測]`: `BAR0 = 512 MiB`（制御・TLB・ドアベル）、`BAR2 = 1 MiB`、`BAR4 = 32 GiB`（GDDR6 全体ウィンドウ）。

### QB2 実シリコンで実証された PCIe 3 原則
1. **ホスト CPU からの BAR4 MMIO 読出を全面禁止**: BAR4 直接読出は **`50–150 MB/s`** へ崩壊（`18 ms` コールドミス → 初期 DeepSeek ハイブリッド `0.92 tok/s`）。デバイス → ホスト転送は **`noc_write_wide_bulk` デバイス主導 DMA** のみ使用。
2. **層毎の PCIe 往復をゼロ化（Zero-PCIe）**:
   - Muse-Glimmer-1.5（`bh-muse-1k`）: `~130 MB/die`（`~22 ms`, 78%）を 52L+5L 単一ドアベル化により **`0.45 MB/die`（`< 0.12 ms`, `289×` 削減）**。
   - DeepSeek-V4.1-Flash（`M12 v4.2`）: `wq_b → SPARSE_ATTN → wo_chain` インプレース融合（`2.43 MiB/ch`）により 1M 全体で **`2.75 TB`** の PCIe `Q`/`O` 転送を削減（`41.4 → 13.56 ms/L`, `3.05×`）。
3. **PCIe + AVX-512 が Ethernet より優位な境界**: DeepSeek `B=1` デコード All-Reduce のような極小ペイロード（`11.3 ms = 0.2%`）では 4× PCIe DMA + AVX-512 により Ethernet OCP 過渡電流を回避しつつ全 480 Tensix を MoE 演算へ集中。

---

## Layer 4 — デュアル Blackhole P300c カードと 400G Ethernet リング

| 構成要素 | 検証済み詳細 |
|---|---|
| **デュアル ASIC ボード** | 1 枚の P300c に **独立 Blackhole ASIC 2 基**（`Board 0: BH0+BH1`, `Board 1: BH2+BH3`）を**非対称ミラー配線**で並列実装 `[公式仕様/実測]`。 |
| **非コヒーレント分散メモリ** | 4 ダイはハードウェア統合メモリを持たず、ソフトウェアが **Virtual 1-GPU 対称 `TP=4`**（`p300x2`）または `DP=4` に抽象化 `[公式仕様/実測]`。 |
| **オンボード + Samtec ARP6** | 同一カード内は PCB 直結、カード間は内部 **Samtec ARP6** 高速ケーブルアセンブリで連結 `[公式仕様]`。 |
| **8 リンク / 16 ポート 400G リング** | 隣接対ごとに 400G×2 本で双方向リング **`0 – 1 – 2 – 3 – 0`** を構成。`2.8 KB` `ERISC1` リレー実測 **`0.62 µs @ 1 KB`**, **`49 GB/s/link`**, **計 `787 GB/s`** `[実測]`。 |
| **`BFP8_b` 圧縮リング AR** | `bh-muse-1k` / `tt-lab` で稼働：`d=6656` 4 分割 + `BF16 → BFP8_b`（`-47%` 削減、`cos >= 0.9999`）により **`<= 27 µs/AR`**（104 回計 `<= 2.8 ms`） `[実測]`。 |

---

## Layer 5 — 単一 Blackhole TSMC 6nm ASIC（`17×12` NoC フロアプラン）

各 Blackhole ASIC は **TSMC 6nm** `[公式仕様]` で製造され、**`17×12`（204 タイル）Dual 2D Torus NoC（`NoC0` + `NoC1`）** を形成します `[公式仕様/実測]`：

| ダイブロック | ダイ単体 | QB2 合計 (×4) | 運用・カーネル特性 |
|---|---:|---:|---|
| **Tensix 演算タイル** | 物理 `140` 中 **有効 `120` ハーベスティング**（`12×10`） `[公式仕様/実測]` | **`480` 有効 Tensix** | レジスタ `0x108` の動的読取＋ハンガリアン最小ホップ割当（`tt-metal` 110 タイル上限比 `+9%`）。 |
| **GDDR6 コントローラ** | **`8` チャネル** × `4,080 MiB` = **`31.875 GiB`** 実効（`32 GB`）、**`512 GB/s`**（持続 `~430 GB/s`） `[公式仕様/実測]` | **`127.50 GiB` 実効**（`128 GB`）、**`2,048 GB/s`**（`BFP2_b` 実効 `9.87 TB/s`） | **64 バイト境界整列**と **`>= 4 KiB` バースト**（SYS-1419）が必須。 |
| **大型 RISC-V 制御コア** | **`16` SiFive X280** ベクトル RISC-V（`RVV`） `[公式仕様]` | `64` SiFive X280 | オンダイ Linux および制御プレーン実行に対応。 |
| **ARC 管理プロセッサ** | `1` ARC サブシステム（`ARCCLK = 800 MHz`） `[実測]` | `4` ARC コントローラ | テレメトリ・DVFS・熱制御を統括。`[0x10, 0x20)` と `CSR 0x7c0` を `ARC_SCRATCH_ZERO_CHECK` で保護。 |
| **クロックドメイン** | `AICLK = 1,350 MHz`（1M 持続 `1,300–1,325 MHz`）、`AXICLK = 960 MHz`、`ARCCLK = 800 MHz` `[実測]` | 4 ダイ同期運用 | `--pf-aiclk` によるフェーズ別制御。 |
| **二重 2D トーラス NoC** | `NoC0` + `NoC1` 独立双方向トーラス `[公式仕様]` | 8 独立 NoC プレーン | `NoC0` 2D マルチキャスト DRAM 読出と `NoC1` 書戻し／`DIRECT_DMA` を並列重畳。 |

---

## Layer 6 — 単一 Tensix コア内部（`×480` コア = `2,400` Baby RISC-V）

| サブユニット | ハードウェア仕様 | QB2 ベアメタルカーネル活用 |
|---|---|---|
| **5 Baby RISC-V コア** | `BRISC`, `NCRISC`, `TRISC0/1/2` — RV32IM（スカラ FP なし） `[公式仕様/実測]` | 5 コア並列 1 サイクル TCM-LUT（`2,932 B`）で `1.75 bpw` `BH-TQ1_75` 展開；`FORBIDDEN_FP_INSN=0`、スタック制限 `BRISC < 7,168 B` / `TRISC < 1,024 B`、カナリア異常 `0/480`。 |
| **L1 スクラッチパッド SRAM** | **タイル毎 `1,464 KB` 実効**（`180 MiB/die`, **計 `720 MiB`**）+ Write-Through L1D `[公式仕様/実測]` | `3 × 64 KiB` 3 重バッファ（`MG_STAGE_ADDR`）、`896 KiB` ピンポン（`M8d-v2`）、永続 L1 重みキャッシュ（`M12`）、タイル常駐 `Y_L1` を実装。 |
| **ハードウェアアンパッカ（`UNP0/1`）** | **`Bfp8_b` (`8.50`) / `Bfp4_b` (`4.50`) / `Bfp2_b` (`2.50 bpw`)** を **0 サイクル** ハードウェア復号 `[公式仕様/実測]` | 16 行ストリップ境界毎の動的混合精度をソフトウェアオーバーヘッド 0 で実行（`BFP2_b` 実効 `9.87 TB/s`）。 |
| **行列エンジン（FPU）** | `32×32` タイル @ `1.35 GHz`: コア毎 **`5.4`(`LoFi`) / `2.7`(`HiFi2`) / `1.35`(`HiFi4`) TFLOPS`**（ピーク `2,592 / 1,296 / 648 TFLOPS`） `[公式仕様/実測]` | `LoFi` で `QSA` Flash・`M10c` インデクサ・`MiniMax` DiT 線形を高速化；`HiFi2` で `MiniMax` SDPA（`PSNR 34.23 dB`）と `Qwen4 BF16-F3` 精度を保持。 |
| **ベクトルエンジン（SFPU）** | **32 レーン SIMD/タイル**（計 `15,360` レーン）：`SFPLUTFP32`, `SFPSHFT`, `SFPAND`, `SFPEXP`, `SFPMUL` `[公式仕様/実測]` | `BH-IQ3` 3 ビット展開（`~0.15 ms/L`）、`trisc_qsa_hmax8()` `strip_max`（`89.6%+` 枝刈り）、`sfpu_exp_neg_64` / `sfpu_recip_16` / `O_ACC`（`5.7×`）、SwiGLU を実行。 |
| **パッカ & `DIRECT_DMA`** | Dst レジスタを L1 または `NoC1` 経由ホスト PCIe DMA へ直転送 `[実測]` | `BH_PF_MOE_FLAG_DIRECT_DMA` により全 120 タイル並列転送（`burst_t=144`）、Tile-0 単一 `3 GB/s` 律速を解消。 |

---

## モデル別シリコン活用マトリクス

| QB2 モデル | 主要物理ボトルネック | 動員ハードウェア・サブシステム | 検証済みシリコン成果 |
|---|---|---|---|
| **Muse-Glimmer-1.5-30B**（`bh-muse-1k`） | 層毎の PCIe 往復（`~130 MB/die`, 78%） | 単一ドアベル 52L+5L オンチップループ（`0.45 MB/die`）+ 8 リンク `BFP8_b` ETH リング + 直接 BF16→RCO アンパッカ | **KMMLU `77.78%`**, **`809.5` / `1,078.4 tok/s`**, 0-VRAM Vision `1.27 s` |
| **DeepSeek-V4.1-Flash 748.5B**（`bh-gsq-tp4` v6.2） | `1.5 TB` BF16 容量 + `O(T²)` CPU インデクサ + `2.75 TB` PCIe Q/O | `127.40/127.50 GiB` GDDR6（`2,828 BFP2 + 12,916 TQ1_75`）+ `103 GiB` DDR5 Engram + `M10c 73.1 TFLOP/s` + Zero-PCIe `wq_b→SA→wo_chain` + `FastSlotBuf` | **`116.2 avg / 150.9 peak tok/s`**, `1M` Cold `18m42s`（`98.2%` BH 稼働）/ Warm **`129 ms`**, CPU Expert `0` |
| **Qwen4-35B-A3B**（`tt-lab` `SC117`） | 480 スレッド `sync_bar` 滞留（`43.85 s`）+ 120 コア偏り | SFPU `trisc_qsa_hmax8` + 512 最小ヒープ（`2.57 s`）+ `7,680` 均等チャンク + `1,325 MHz` DVFS + RAM/NVMe DMA キャッシュ | **`448.2 avg / 668.8 peak tok/s`**, `1M` Cold **`58.35 s`** / Warm **`1.83 s`**, GSM8K **98–99%** |
| **MiniMax-H3**（`tt-dit` Arm I） | `115 GB` 複数モデル VRAM 圧迫 + HiFi4 DiT 計算量 | 選択的 `LoFi` Linear + `HiFi2` SDPA + `11×10` グリッド調整 + 4 モデル常駐 & スマート VAE 退避 | Warm **`48.89 s`（`1.58×`）**, Cold **`48.98 s`（`2.15×`）**, `75.7 GB` キャッシュ, `PSNR 34.23 dB` |
