[English (Default)](../../docs/math_and_engineering_guide.md) | [한국어](../ko/math_and_engineering_guide.md) | **日本語** | [中文](../zh/math_and_engineering_guide.md)

[← 日本語メインへ戻る](./README.md) · [English Root](../../README.md)

# Tenstorrent QuietBox Blackhole (QB2) 数学的基礎およびベアメタル工学実装ガイド

> **対象範囲**: **Tenstorrent QuietBox Blackhole（`2× P300c`、4 Blackhole ダイ、480 Tensix コア、128 GB GDDR6）** 実シリコン上で検証された数式導出、ハードウェアルーフライン境界、量子化理論、ロスレス投機的デコードの厳密証明、1M コンテキスト疎／ハイブリッド Attention アルゴリズム、およびベアメタル C++20 / RISC-V ファームウェア工学実装を体系化したリファレンスです。

---

## 構成

1. Blackhole シリコンアーキテクチャとルーフライン物理モデル
2. ブロック浮動小数点（BFP）と非一様 GSQ-RCO 量子化
3. Zero-PCIe 永続実行と Ethernet リング集合通信
4. ロスレス投機的デコード、Tree-DFlash-2 および Prompt Lookup（PLD）
5. 1M コンテキスト Attention と $O(T^2)$ インデクサ壁の突破
6. システム工学：階層型 Prefix キャッシュ、プリエンプティブ SmartQueue、0-VRAM Vision および DiT
7. ベアメタルシリコン安全および検証不変条件

---

## 1. Blackhole シリコンアーキテクチャとルーフライン物理モデル

### 1.1 物理ハードウェア仕様（QB2 `p300x2`）

Tenstorrent QuietBox Blackhole（QB2）は **2 枚の Blackhole P300c PCIe カード** を搭載し、隣接ダイ間に 400G リンクを 2 本ずつ配した 8 リンク Ethernet 集合リング（`0–1–2–3–0`）で結合された **4 基の独立 Blackhole ASIC ダイ**（$N_{\text{dies}} = 4$）を提供します。

| ハードウェア仕様 | Blackhole ダイ単体 | QB2 合計（`4` ダイ） | 工学上の意味 |
|---|---:|---:|---|
| **利用可能 Tensix グリッド** | `120` コア（`12×10`） | **`480` Tensix コア**（`2,400` RISC-V） | `tt-metal` の 110 タイル上限に対しタイル・L1 を `+9%` 拡張 |
| **コア当たり L1 SRAM** | `1,464 KB` / タイル | **`702.7 MB`** 総 SRAM | タイル常駐 `Y_L1` 出力と 3 重バッファストリーミングを実現 |
| **FPU ピーク演算性能（`1.35 GHz`）** | `648 / 324 / 162 TFLOPS` | **`2,592 / 1,296 / 648 TFLOPS`**（`LoFi/HiFi2/HiFi4`） | 高いリッジポイントにより大規模融合検証バッチを吸収 |
| **GDDR6 容量・チャネル** | `32.64 GiB`（`8 × 4,080 MiB`） | **`130.56 GiB`**（公称 `~128 GB`） | 748.5B MoE（`123 GiB`）を CPU Expert `0` で 100% 常駐 |
| **GDDR6 メモリ帯域幅** | `~512 GB/s`（実測持続 `~430 GB/s`） | **`~2.0 TB/s`**（持続 `~1.72 TB/s`） | 自己回帰デコードと重みストリーミングの遅延下限を規定 |
| **ダイ間 Ethernet ファブリック** | 隣接当たり `2 × 50 GB/s` | **8 リンク・リング**（`ERISC1` `2.8 KB` リレー） | 全ての `TP=4` All-Reduce でホスト PCIe を完全迂回 |
| **ホストシステム** | Ryzen 7 9700X（8C Zen 5 AVX-512） | 実効 `249 GiB` DDR5 + NVMe | 0-VRAM ViT サイドカーおよび `64–80 GiB` Prefix キャッシュを処理 |

各 Tensix コアは **5 基の RISC-V プロセッサ**（`BRISC`, `NCRISC`, `TRISC0`, `TRISC1`, `TRISC2`）、`32×32` タイル行列エンジン（**FPU**）、32 レーン SIMD ベクトルエンジン（**SFPU**：`SFPLUT`/`SFPLUTFP32`, `SFPSHFT`, `SFPEXP` 内蔵）、二重 NoC ルータ（`NoC0`/`NoC1`）、`1,464 KB` のローカル L1 SRAM を統合しています。

```mermaid
flowchart LR
    subgraph DRAM["8-Ch GDDR6 (ダイ当たり 32.64 GiB, ~512 GB/s)"]
        W["タイル化重みストリップ<br/>BFP2 / BFP4 / BFP8 / BH-IQ3 / TQ1_75"]
    end

    subgraph Tensix["単一 Tensix コア (ダイ当たり 120 基, 1,464 KB L1 SRAM)"]
        NOC["NoC0/NoC1 非同期 DMA<br/>(>= 4 KiB バースト)"]
        L1["3 重バッファ L1 ステージ<br/>(3 x 64 KiB 循環バッファ)"]
        UNP["HW アンパッカ (TRISC0)<br/>0-サイクル BFP2/4/8 -> FPU"]
        FPU["行列 FPU (TRISC1)<br/>32x32 LoFi / HiFi2 / HiFi4"]
        SFPU["32-レーン SFPU (TRISC2)<br/>SFPLUTFP32 / Exp / Recip / SwiGLU"]
        PACK["HW パッカ -> L1 / NoC"]
    end

    subgraph ETH["8 リンク Ethernet リング"]
        ER["ERISC1 リレー<br/>BFP8 圧縮 All-Reduce"]
    end

    W --> NOC --> L1
    L1 --> UNP --> FPU --> SFPU --> PACK
    L1 -.->|"非一様 IQ3/TQ1"| SFPU
    PACK --> ER
```

### 1.2 ルーフライン境界と並列トポロジ証明（`TP=4` 対 `DP=4`）

トークンバッチサイズ $M$（$X \in \mathbb{R}^{M \times K}$ の行数）および平均ビット幅 $b_{\text{eff}}$ で格納された重み行列 $W \in \mathbb{R}^{N \times K}$ に対する行列積 $Y = X W^\top$ では、演算量と重み転送量は次式で与えられます。

$$\text{FLOPs} = 2 M N K, \qquad \text{Bytes}_{\text{weight}} = \frac{b_{\text{eff}}}{8} N K$$

活性値が L1 SRAM に常駐するとき、算術強度（Arithmetic Intensity）$I(M)$ は行列次元 $N, K$ に依存せず $M$ と $b_{\text{eff}}$ のみで決まります。

$$I(M) = \frac{2 M N K}{\frac{b_{\text{eff}}}{8} N K} = \frac{16 M}{b_{\text{eff}}}$$

達成可能な実効演算性能とリッジポイント $M_{\text{ridge}}$ は以下となります。

$$P(M) = \min\!\left(P_{\text{peak}},\; I(M) \cdot \text{BW}_{\text{eff}}\right), \qquad M_{\text{ridge}} = \frac{b_{\text{eff}} \cdot P_{\text{peak}}}{16 \cdot \text{BW}_{\text{eff}}}$$

Blackhole 4 ダイ（`480` タイル、`LoFi`/`HiFi2`）の実効リッジポイントは **$M_{\text{ridge}} \approx 80\text{–}96$ トークン行** に位置します。ここから次の設計法則が導かれます。

1. **メモリ帯域律速デコード（$M = 1$）**: 1 ステップの遅延はダイ毎のアクティブ重み読出量によって下限が決まります。
   $$T_{\text{DRAM}} = \frac{B_{\text{active}} / N_{\text{TP}}}{\text{BW}_{\text{eff,die}}}, \qquad \text{TPS}_{\max} \le \frac{1}{T_{\text{DRAM}} + T_{\text{comm}} + T_{\text{attn}}}$$
2. **なぜ `TP=4` 融合 `Batch=2` が `DP=2 × TP=2` を上回るのか**: Muse-Glimmer-1.5-30B（非埋め込み `26.51B` @ `3.0 bpw` $\approx 9.94\text{ GB}$）の場合:
   - `DP=2 × TP=2`（ユーザー当たり 2 ダイ）: 1 ダイ当たり $4.97\text{ GB}$ を読み出すため DRAM だけで $T_{\text{DRAM}} \ge \frac{4.97}{430} \approx 11.6\text{ ms}$ となり、`1,000 tok/s/user` は物理的に達成不可能です。
   - **`TP=4` 融合 `Batch=2`**: 1 ダイ当たりの重みが $2.485\text{ GB}$（$T_{\text{DRAM}} \approx 5.8\text{ ms}$）へ半減し、$B = 2$ ユーザー各 $K = 24\text{–}32$ トークンの投機検証を一括 GEMM で処理しても $M = B \cdot K = 48\text{–}64 \le M_{\text{ridge}}$ に収まり、両ユーザーが合計 $\sim 1.72\text{ TB/s}$ の GDDR6 帯域を共有できます。

---

## 2. ブロック浮動小数点（BFP）と非一様 GSQ-RCO 量子化

### 2.1 Tenstorrent ハードウェアネイティブ BFP（`BFP2_b`, `BFP4_b`, `BFP8_b`）

Tenstorrent Tensix コアはテンソルを 4 つの `16×16` フェイスからなる `32×32` タイルで構成し、16 要素行 $g = (x_0, \dots, x_{15})$ ごとに単一の 8 ビット IEEE/BF16 指数 $e_g$ を共有します。

$$e_g = \max_{0 \le i < 16} \left\lfloor \log_2 \lvert x_i \rvert \right\rfloor$$

各要素は符号 1 ビット $s_i \in \{0, 1\}$ と共有指数 $e_g$ で正規化された $(k - 1)$ ビット仮数 $m_i \in \{0, \dots, 2^{k-1}-1\}$ を保持します。

$$\hat{x}_i = (-1)^{s_i} \cdot \frac{m_i}{2^{k-1}} \cdot 2^{e_g + 1}, \qquad m_i = \operatorname{clip}\!\left(\operatorname{round}\!\left(\frac{\lvert x_i \rvert}{2^{e_g + 1}} \cdot 2^{k-1}\right),\; 0,\; 2^{k-1} - 1\right)$$

8 ビット共有指数が 16 要素で償却される（`+0.50 bit/要素`）ため、正確な実効ビット幅は次式となります。

$$b_{\text{eff}}(k) = k + \frac{8}{16} = k + 0.50\text{ bpw}$$

| フォーマット | HW ID (`fmt`) | 符号+仮数 ($k$) | 共有指数 | 実効ビット幅 (`bpw`) | 逆量子化コスト | QB2 での検証済み役割 |
|---|---:|---:|---:|---:|---|---|
| **`BF16`** | Native | 1 + 7 (+8 exp) | 要素毎 | `16.00` | `0` サイクル | 基準（`orig_bf16`, `Qwen4 BF16-F3`）、活性値 |
| **`Bfp8_b`** | `6` | 1 + 7 | 8b / 16 | **`8.50`** | **`0` サイクル（HW アンパッカ）** | 高感度層（`K/V`, RCO 上位 159、`ETH AR`, `BFP8_K`） |
| **`Bfp4_b`** | `7` | 1 + 3 | 8b / 16 | **`4.50`** | **`0` サイクル（HW アンパッカ）** | 標準射影（`orig_bfp4`, `orig_rco_hq` 中間層） |
| **`Bfp2_b`** | `15` | 1 + 1 | 8b / 16 | **`2.50`** | **`0` サイクル（HW アンパッカ）** | DeepSeek HOT Expert `2,828` 基および低感度 FFN |
| **`BH-IQ3`** | Custom | 3b 非一様 | BF16 / 32 | **`3.50`** | 隠蔽（`SFPLUTFP32`） | 高精度 3 ビット Lloyd-Max FFN ストリップ |
| **`TQ1_75`** | Custom | 三値パック | ブロック毎 | **`1.75`** | 隠蔽（SFPU/L1） | DeepSeek 748.5B COLD Expert `12,916` 基（計 `123 GiB`） |

**決定的なシリコン特性**: `Bfp8_b`, `Bfp4_b`, `Bfp2_b` は Tensix **ハードウェアアンパッカ（`UNP0/UNP1`）** が FPU 供給と同時に **0 サイクル** で展開します。各 `TileRun` 記述子に `uint8_t fmt ∈ {6, 7, 15}` を持たせることで、単一の永続 MatVec カーネルが 16 行ストリップ境界ごとにソフトウェア逆量子化命令ゼロで精度を動的切替できます。

### 2.2 GSQ-RCO 感度誘導型混合精度割り当て

$L$ 個の重みテンソル（またはストリップラン）$\{W_\ell\}_{\ell=1}^L$ とキャリブレーション入力活性 $X_\ell$ に対し、**GSQ-RCO**（Group-wise Sensitivity Quantization with Rate-Constrained Optimization）は GDDR6 メモリ制約 $M_{\text{GDDR6}}$ の下で総出力再構成誤差を最小化します。

$$\min_{\{b_\ell \in \mathcal{B}\}} \sum_{\ell=1}^{L} \omega_\ell \left\lVert W_\ell X_\ell - \hat{W}_\ell(b_\ell) X_\ell \right\rVert_F^2 \qquad \text{subject to} \qquad \sum_{\ell=1}^{L} \frac{N_\ell \cdot b_\ell}{8} \le M_{\text{GDDR6}}$$

経験ヘシアン $H_\ell = X_\ell X_\ell^\top$ を用いると、ラン $\ell$ に精度 $b_\ell$ を割り当てた際の二次感度ペナルティは次式で表されます。

$$\mathcal{L}_\ell(b_\ell) = \operatorname{tr}\!\left(\Delta W_\ell H_\ell \Delta W_\ell^\top\right), \qquad \Delta W_\ell = W_\ell - \hat{W}_\ell(b_\ell)$$

ラグランジュ乗数 $\lambda > 0$ より、`Bfp4_b → Bfp8_b`（あるいは `TQ1_75 → Bfp2_b`）へ昇格すべきランを選定するバイト当たり感度利得基準が得られます。

$$\text{Upgrade Priority}(\ell;\; b_1 \to b_2) = \frac{\mathcal{L}_\ell(b_1) - \mathcal{L}_\ell(b_2)}{N_\ell (b_2 - b_1) / 8} > \lambda$$

### 2.3 ゼロ二重量子化（Zero Double-Quantization）の原則と実シリコン A/B

すでに 4 ビット量子化されたチェックポイント（$\tilde{W} = Q_1(W)$）を再びハードウェア BFP へ再量子化（$\hat{W} = Q_2(\tilde{W})$）すると量子化雑音が重畳します。

$$\varepsilon_{\text{double}} = \hat{W} - W = \underbrace{\left(Q_1(W) - W\right)}_{\varepsilon_1} + \underbrace{\left(Q_2(Q_1(W)) - Q_1(W)\right)}_{\varepsilon_2}, \qquad \mathbb{E}[\lVert \varepsilon_{\text{double}} \rVert^2] \approx \sigma_1^2 + \sigma_2^2$$

`bh-muse-1k` は `rco-allocation.txt` から **感度順位のみを参照** し、**オリジナル BF16 チェックポイントから直接パック**（`src/muse_hf_pack.cpp`）することで $\varepsilon_1$ を完全排除しました。4× Blackhole 実測（`Muse-Glimmer-1.5-30B`、KMMLU CoT 450 問）:

| 直接 BF16 プリセット | 精度配分 | ダイ毎メモリ | 平均コサイン | KMMLU CoT (450q) | B2-KO-3 (B=2 PLD) |
|---|---|---:|---:|---:|---:|
| **`orig_bf16`**（基準） | 312/312 `BF16` | `14.15 GB` | `0.999998` | `76.00%`（`342/450`） | `565.1 tok/s` |
| **`orig_rco_hq`** *(稼働中)* | RCO 上位 159 `BFP8_b` + 215 `BFP4_b` | **`5.51 GB`** | `0.9964` | **`77.78%`（`350/450`）** | **`809.5 tok/s`** |
| **`orig_rco_hq_lmbfp8`**（A/B） | `orig_rco_hq` + `lm_head` 10 シャード `BFP8_b` | `5.68 GB` | `lm_head 0.99997` | `77.56%`（`349/450`） | `801.4 tok/s` |
| **`orig_bfp4`**（最速） | 52L `BFP4_b` + K/V `BFP8_b` | **`4.20 GB`** | `0.9947` | `73.11%`（`329/450`） | **`888.9`（ピーク `1,078.4`）** |

### 2.4 3 重バッファ `BH-IQ3` SFPU 32 レーン・コードブックパイプライン

非一様 3 ビット重み（`BH-IQ3`：8 レベル Lloyd-Max コードブック $\mathcal{C} = \{c_0, \dots, c_7\}$ + 32 要素毎 BF16 スケール $s_g$）に対し、`bh-gsq` は `64 KiB` の L1 バッファを 3 面確保（`MG_STAGE_ADDR`）し、3 つの非同期ハードウェアエンジンを重ね合わせます。

- **ステージ $k+2$（`NoC0`）**: 非同期 GDDR6 $\to$ L1 プリフェッチ（`>= 4 KiB` バースト）。
- **ステージ $k+1$（`TRISC2` SFPU）**: `SFPSHFT` + `SFPAND` + **`SFPLUTFP32`** + `SFPMUL` による 32 レーン並列展開（ダイ当たり `3,840` SIMD レーンで `~0.15 ms/層`、DRAM 読出の背後に完全隠蔽）。
- **ステージ $k$（`TRISC1` FPU）**: 展開済み BF16 タイルに対する行列積和演算。

---

## 3. Zero-PCIe 永続実行と Ethernet リング集合通信

### 3.1 PCIe の壁と単一ドアベル・オンチップループ

層ごとにホストが介在していた旧構成（`bh-muse-1k` Turbo V2）では、1 ステップ当たり `~130 MB/die` の中間活性値（`QKV`, `O`, `FFN`）が PCIe を往復し、`~22.0 ms`（全 `52.94 ms` ステップの **78%**）を消費していました。

ターゲット 52 層すべて（`BH_CMD_MUSE_STEP52`）と 5 層 DFlash-2 ドラフタ（`BH_CMD_MUSE_DFLASH5`）をオンチップ永続ファームウェアへ統合することで、$B=32$ トークン時のホスト $\leftrightarrow$ デバイス PCIe 転送量は次式まで激減します。

$$V_{\text{PCIe,Zero}} = \underbrace{32 \times 6656 \times 2\text{ B}}_{\text{BF16 埋め込み } (416\text{ KiB})} + \underbrace{32 \times 4\text{ B}}_{\text{Argmax } (128\text{ B})} + \underbrace{2 \times 17\text{ KiB}}_{\text{DFlash セレクタ } (34\text{ KiB})} \approx 0.45\text{ MB/die}$$

これは **$289\times$ の PCIe トラフィック削減**（`130 MB → 0.45 MB/die`, `< 0.12 ms`）に相当し、`T_step` を `52.94 ms` からハードウェア下限の `11.8–13.1 ms` へ短縮しました。

### 3.2 8 リンク Ethernet リング `BFP8_b` 圧縮 All-Reduce

$p = 4$ ダイ双方向リングにおける 1 ホップ起動遅延 $\alpha$、実効双方向リンク帯域 $B_{\text{link}}$、ペイロードサイズ $M_{\text{bytes}}$ に対するリング All-Reduce 遅延は次式です。

$$T_{\text{AR}}(M_{\text{bytes}}) = 2(p - 1)\alpha + 2\frac{p - 1}{p}\frac{M_{\text{bytes}}}{B_{\text{link}}}$$

QB2（`p = 4`、隣接当たり 400G リンク 2 本）で `eth_coll_fw.cpp` は次の 3 最適化を同時実行します。
1. **4 チャンク・ストライプリング**: 隠れ次元 $d = 6656$ を `1,664` 列の 4 スライスに分割し二重リンクで並列転送。
2. **`BFP8_b` ペイロード圧縮**: Ethernet 送出直前に `BF16`（`16 bpw`）を `BFP8_b`（`8.5 bpw`）へ圧縮し、転送量を **$47\%$** 削減（$B=32$ で `416 KiB → 221 KiB`）しつつコサイン類似度 $\ge 0.9999$ を維持。
3. **オンチップ・エピローグ融合**: 全 120 タイル上で `All-Reduce + PostNorm(ε=1e-8) + Residual Add + NextNorm(ε=1e-5)` を即時融合し、`<= 27 µs/AR`（1 ステップ 104 回計 `<= 2.8 ms`）を達成。

---

## 4. ロスレス投機的デコード、Tree-DFlash-2 および Prompt Lookup（PLD）

### 4.1 ロスレス棄却サンプリング定理

ターゲットモデルの厳密分布を $p(\cdot \mid x_{<t})$、オンチップ 5L DFlash-2 または Prompt Lookup のドラフト分布を $q(\cdot \mid x_{<t})$ とします。単一のターゲット順伝播で並列検証される各ドラフトトークン $\tilde{x}_k \sim q(\cdot)$ を次式の確率で受理します。

$$\alpha_k = \min\!\left(1,\; \frac{p(\tilde{x}_k)}{q(\tilde{x}_k)}\right)$$

最初に棄却された位置 $k^*$ では正規化残差分布から置換トークンをサンプリングします。

$$p'(x) = \frac{\max\!\left(0,\; p(x) - q(x)\right)}{\sum_{y} \max\!\left(0,\; p(y) - q(y)\right)}$$

**厳密性の証明**: 任意の語彙トークン $x$ が生成される総確率はターゲット分布 $p(x)$ と完全に一致します。

$$\begin{aligned}
\Pr(\text{emit } x) &= q(x)\min\!\left(1, \frac{p(x)}{q(x)}\right) + \left(1 - \sum_y \min(q(y), p(y))\right) \frac{\max(0, p(x) - q(x))}{\sum_y \max(0, p(y) - q(y))} \\
&= \min(q(x), p(x)) + \max(0, p(x) - q(x)) = p(x)
\end{aligned}$$

グリーディデコード（$T = 0$）では厳密な argmax 一致 $\tilde{x}_k = \arg\max_y p(y \mid x_{<t+k})$ に帰着し、**100% ビット同一出力**（シリコン上で `64/64` 検証済み）が数学的に保証されます。

### 4.2 期待受理長と融合 Batch-2 高速化方程式

長さ $K$ の線形ドラフトブロックにおける平均トークン受理率を $\gamma \in (0, 1)$ とすると、ターゲットのボーナストークンを含む 1 ステップ当たり期待受理トークン数は次式となります。

$$\mathbb{E}[\tau] = \frac{1 - \gamma^{K+1}}{1 - \gamma}$$

単一の融合 `TP=4` パス（$M = B \cdot K \le M_{\text{ridge}}$）で $B$ 人の並列ユーザーを検証する場合、ユーザー当たりおよび合計スループットは以下に従います。

$$\text{TPS}_{\text{user}} = \frac{1000 \cdot \bar{\tau}}{T_{\text{step}}(B \cdot K)}, \qquad \text{TPS}_{\text{agg}} = B \cdot \text{TPS}_{\text{user}}$$

したがって $B=2$ で `500 tok/s/user`（合計 `1,000 tok/s`）を超える条件は $T_{\text{step}}(\text{ms}) \le 2.0 \cdot \bar{\tau}$、`1,000 tok/s/user` を超える条件は $\bar{\tau} > T_{\text{step}}(\text{ms})$ です。

### 4.3 オンチップ Tree-DFlash-2 + ハイブリッド Suffix/PLD アーキテクチャ

Blackhole の $M \le 64$ 演算余剰の範囲内で線形 16 トークン上限を超えて $\bar{\tau}$ を伸長するため、3 手法を統合します。

1. **直接 GDDR6 特徴タップ**: ターゲット層 $l \in \{1, 13, 25, 37, 49\}$ が隠れ状態を GDDR6 へ直接書き出し、5 層双方向 SWA DFlash-2 カーネルが PCIe 往復ゼロでオンチップ取り込み（`df_fc → enc_norm → df_kv_ctx`）を行い、ホスト AVX-512 セレクタ（`< 0.15 ms`）へ `17 KiB/user`（`Top-16` ロジット + `selector_hidden(256)`）のみを返します。
2. **因果ツリー・ビットマスク Attention**: オンチップ `8Q / 1KV` SDPA が 32 ノード任意投機ツリーを `uint32_t tree_mask[32]`（ノード $j$ がノード $i$ の祖先のとき `bit j = 1`）により 1 パスで並列検証します。
3. **ハイブリッド Suffix / Prompt Lookup（PLD）**: ツリー分岐の一部をプロンプト・履歴に対する $O(1)$ N-gram 接尾辞一致（`glimmer_suffix.hpp`）に割り当てます。コード編集・JSON ワークロード（`B2-KO-3`）では $\bar{\tau} \ge 8\text{–}15+$ に達し、QB2 実シリコンで **`809.5 tok/s`**（`orig_rco_hq`）および **`888.9–1,078.4 tok/s`**（`orig_bfp4`）を達成しました。

---

## 5. 1M コンテキスト Attention と $O(T^2)$ インデクサ壁の突破

### 5.1 Online Softmax（FlashAttention）、Half-Split RoPE およびハイブリッド KV 圧縮

クエリブロック $Q$ とストリーム供給されるキー・値ブロック $(K^{(j)}, V^{(j)})$ に対し、$N \times N$ スコア行列を実体化せず L1 SRAM 上で厳密な Attention を求める Online Softmax 漸化式は次式です。

$$m^{(j)} = \max\!\left(m^{(j-1)},\; \operatorname{rowmax}(S^{(j)})\right), \qquad \tilde{P}^{(j)} = \exp\!\left(S^{(j)} - m^{(j)}\right)$$

$$\ell^{(j)} = e^{m^{(j-1)} - m^{(j)}} \ell^{(j-1)} + \operatorname{rowsum}(\tilde{P}^{(j)}), \qquad O^{(j)} = \frac{e^{m^{(j-1)} - m^{(j)}} \ell^{(j-1)} O^{(j-1)} + \tilde{P}^{(j)} V^{(j)}}{\ell^{(j)}}$$

Blackhole では `exp` と `1/\ell` を 32 レーン SFPU（`sfpu_exp_neg_64`, `sfpu_recip_16`）でネイティブ実行し、Half-Split RoPE が YaRN `16×` 周波数補間とともにペア $(x_d, x_{d+D/2})$ を回転します。

$$\begin{pmatrix} x'_d \\ x'_{d + D/2} \end{pmatrix} = \begin{pmatrix} \cos(m \theta_d) & -\sin(m \theta_d) \\ \sin(m \theta_d) & \cos(m \theta_d) \end{pmatrix} \begin{pmatrix} x_d \\ x_{d + D/2} \end{pmatrix}$$

`1,048,576` トークン時のメモリ消費はモデル固有の KV 圧縮構造により抑えられます。
- **Muse-Glimmer-1.5-30B**: `39` 層スライディングウィンドウ（`SWA-2048` 固定リングバッファ）+ `13` 層グローバル NoPE（`n_kv = 2`）。
- **DeepSeek-V4.1-Flash（748.5B）**: YOCO KV 共有（`kv_source_layers = [2, 8, 14, 20]`, `head_count_kv = 1`）+ `FP4` 圧縮 KV（`288 B/row` $\implies$ フル 1M スロット約 `0.98 GB`）。
- **Qwen4-35B-A3B**: `30` 層 Gated Delta Net（GDN）線形再帰（$O(N)$ 計算量・定数状態サイズ）:
  $$S_t = \alpha_t S_{t-1}\left(I - \beta_t k_t k_t^\top\right) + \beta_t v_t k_t^\top, \qquad o_t = S_t^\top q_t$$
  と、Top-512 の 4 トークンブロック（`2,048` トークン）を参照する `10` 層疎 Attention（`QSA`）の組み合わせ。

### 5.2 $O(T^2)$ 壁の突破 — 事例 A: Qwen4-35B-A3B（`tt-lab`, `229s → 58.35s`）

1M トークンで二次計算量（$O(N^2)$）を持つのは 10 層の QSA インデクサのみです。`PfStatus` シリコン・サイクル X 線プロファイリングにより、DRAM 読出（`2.68 s`）や FPU 行列積（`10.63 s`）はボトルネックではなく、480 本の RISC-V スレッドが候補バッファ 1,024 件到達時にランダムに `quickselect(1024)`（`~90 µs`）を発火し 32 ストリップ毎に同期する **イェンセンの不等式テール直列化**（$\mathbb{E}[\max_i X_i] \gg \max_i \mathbb{E}[X_i]$）により、**`43.85 s` が純粋なバリア待ち（`sync_bar`）に消えていた** ことが判明しました。

4 つの直交最適化によってこれを解消しました。

1. **SFPU `strip_max` 枝刈り + 512 二分最小ヒープ（`src/trisc_qsa.h`, `src/q4_pf_qsa_idx.h`）**:
   - Dst レジスタ上で 16 ブロックスコアストリップを `trisc_qsa_hmax8()` により即時縮約し `sc_max_l1` を出力。
   - 3 命令の閾値ガードにより 1M コンテキストで **$89.6\%+$** のストリップを一括スキップ:
     $$\max_{b \in \text{strip}} s(q, b) < h_{\min} \implies \text{16 ブロックストリップ全体をスキップ}$$
   - 残存候補のみ 512 要素二分最小ヒープ（`sift_down`、最大 $\log_2 512 = 9$ 比較）を更新し、ReLU 後の `0.0f` ブロックは終了時のみ補填することで **100% ビット同一 Top-512** を保証。バリア待ちを **`43.85 s → 2.57 s`（`17.1×`）** へ削減。
2. **120 コア完全均等チャンク拡張（`4,096 → 7,680` トークン）**:
   - `4,096` トークンでは 120 コアに対し `256` グループが割り当てられ、`28.9%` の負荷偏りが発生。
   - `TT_PF_MAX_TOKENS = 7,680`（`30 × 256`）へ拡張し **全 120 コアへ厳密に `4` バッチずつ均等配分**、1M カーネル起動回数を `256 → 137`（`-46.5%`）へ削減。
3. **Block-4 統合 + F7 LoFi + 熱検証済み DVFS**:
   - CMOS 動的電力は $P_{\text{dyn}} \propto C V^2 f$ に比例します。`--pf-aiclk` スイープにより **`1,300–1,325 MHz`** が最適安定点（ピーク `49.8°C`、1M 3 連続実行でスロットリング 0；無制限 `1,350 MHz` は P300c 電力ドロップによるハングを確認）と特定。
   - 最終実測: **1M Cold TTFT `58.35 s`（`17,960 tok/s`）**、**1M Needle 3/3** および **GSM8K 98–99%** 合格。

### 5.3 $O(T^2)$ 壁の突破 — 事例 B: DeepSeek-V4.1-Flash 748.5B MoE（`M9 → M12 v4.2`）

`256K` 対 `512K` 単独計測で CPU `index_score` は `170.3 s → 673.7 s`（`3.96×`、厳密な $O(T^2)$）と増大し、1M では `L2, L8, L14`（$R = 2, K \le 524,288$）が全インデクシング演算の **`99.7%`（`6,755 TFLOPs`）** を占めるため `~2,695 s`（`45 分`）に達する見込みでした。

```mermaid
flowchart LR
    subgraph M12["M12 v4.2 デュアルシリコン L2_PIPE (C=32,768, BH 稼働率 98.2%)"]
        direction TB
        IDX["M9a/M10c: BH_CMD_INDEX_TOPK<br/>厳密 BFP8_K (1M 時 4.25 MiB/ch)<br/>SFPU ReLU+重み和 + 2-パス 6b 基数整列<br/>73.1 TFLOP/s (Zen 5 比 26.3x)"]
        SA["M12b: Zero-PCIe wq_b -> SA -> wo_chain<br/>インプレース Q/O (2.43 MiB/ch, PCIe -2.75 TB)<br/>Baked-s0 FP4->BFP8 LUT + SFPU O_ACC<br/>13.56 ms/L (3.05x, cos=1.0000000)"]
        MOE["M10a/M12a: BH_CMD_PREFILL_MOE<br/>SUB_B=64 + タイル常駐 Y_L1 + WCACHE<br/>120-タイル DIRECT_DMA (burst_t=144)<br/>59,983 tok/s/L"]
        IDX --> SA --> MOE
    end

    subgraph CPU["Zen 5 ホスト AVX-512 (CPU 0-7 固定)"]
        HC["Zero-RFO hc_fused + 27.2x i_wproj<br/>+ 19.1x compress_win (完全オーバーラップ)"]
    end

    M12 <-->|"キャッシュ再パック 0 回 (123 GiB NVMe)<br/>CPU Routed Expert 0 基"| CPU
```

既存の `123 GiB` NVMe キャッシュを一切再パックせず（`8 MiB/ch` `pf_scratch` 不変条件を維持）、1M Cold プリフィルを予測 `~4,600 s` から **`1,121.67 s`（`934.1 tok/s`）ロスレス** および **`953.70 s`（`1,099.3 tok/s`）M11 Fast** へ短縮した 4 つのブレークスルーです。

1. **`M9a/M10c` `BH_CMD_INDEX_TOPK`（`73.1 TFLOP/s` = Zen 5 比 `26.3×`）**: `E2M1 × pow2` キーをハードウェア `BFP8_K`（`136 B/key`、1M で `4.25 MiB/ch`）へビット厳密パックし 480 タイルへ分散、`@sfpu()` ReLU+重み和と 2 パス 6 ビット基数 Top-512（`90–99%` ストリップ枝刈り、`17,936/17,936` ビット同一再現率）を実行。
2. **`M10a/M12a` `BH_CMD_PREFILL_MOE`（`59,983 tok/s/L`）**: 120 タイル各々が `<= 48` 出力次元（`96–192 B/tok`）のみ担当する特性を活かし、**100% L1 常駐 `Y_L1`**（GDDR6 ゼロ初期化・RMW 累積・再読出を全廃）、重みキャッシュ（`WCACHE`）、120 タイル並列 `DIRECT_DMA`（`burst_t=144`）を実装。
3. **`M10b/M12b` Zero-PCIe オンチップ `wq_b → SPARSE_ATTN → wo_chain`（`13.56 ms/L`, `3.05×`, `cos=1.0000000`）**:
   - `H = 64` ヘッドをチップ当たり `16` ヘッド（`HD = 512`）として `wq_b`/`wo_chain` と 1:1 整合。
   - Zero-`0x80` baked-`s0` `13×128` TCM `FP4 → BFP8_KV` LUT、オンチップ Q RoPE（`+0.016 ms`）、O 逆 RoPE + E4M3 ブロック 32、ハードウェア SFPU `O_ACC`（`2.90 → 0.51 ms`, `5.7×`）を融合。
   - インプレース再利用（`o_dram_off == q_dram_off`、`T=1024` で `2.43 MiB/ch`）により 1M 全体で **`2.75 TB` の冗長な PCIe `Q`/`O` 転送を完全削減**。
4. **`L2_PIPE` オーバーラップ + `C=32,768` + コア固定**: チャンクサイズを `16K → 32K` へ倍増してパイプラインバブル比を `4/12 → 4/20` に縮小し、OpenMP（`0–7`）と `BhPipeWorker`（`11`）、`Tp4AsyncReducer`（`12`）、`Tp4WorkerPool`（`13–15`）を厳密分離することで **Blackhole 稼働率 `98.2%`** を達成。

---

## 6. システム工学：階層型 Prefix キャッシュ、プリエンプティブ SmartQueue、0-VRAM Vision および DiT

### 6.1 階層型 Prefix KV キャッシュ（GDDR6 → ホスト DDR5 → NVMe）

プレフィックス再利用長 $T_{\text{hit}}$ と未キャッシュ差分 $\Delta T = T_{\text{prompt}} - T_{\text{hit}}$ に対する実効 Warm TTFT は次式で表されます。

$$\text{TTFT}_{\text{warm}} = T_{\text{encode}}(T_{\text{prompt}}) + T_{\text{restore}}(T_{\text{hit}}) + T_{\text{prefill}}(\Delta T)$$

- **`FastSlotBuf`（`mmap` + THP + 8 スレッド AVX-512 Non-Temporal ストア）**: `22.1 GB/s` の DDR5 スループットで `0.98 GB` の 1M DeepSeek KV スロットを **`69.3 ms`** で保存、**`44.3 ms`** で復元（Cold `1,121.67 s` との対比）。
- **増分 `PromptEncoder`（`85×–186×`）**: 1M プロンプトの全文字列再トークン化と 1,288 分岐正規表現再コンパイルを排除し `681–3,901 ms → 4.4–21.0 ms` へ短縮。
- **実測 1M Warm TTFT**:
  - **DeepSeek-V4.1-Flash（748.5B）**: アクティブ KV **`129.2 ms`**（`ΔT=4`）／`0.98 GB` RAM スロット復元込み **`598.6 ms`**（`ΔT=31`）。
  - **Qwen4-35B-A3B（`tt-lab`）**: ホスト RAM **`1.83 s`–`3.39 s`**／再起動後 NVMe 復元 **`6.35 s`**。

### 6.2 キャッシュ認識型プリエンプティブ `SmartScheduler` と無浪費 `kv_only=1` スライシング

単純 FIFO キューでは 256K–1M のコールドプロンプトが数十分間アクセラレータを占有し対話ユーザーを閉塞させます。`smart_queue.py` + `ds4_main.cpp` は精度劣化ゼロでこれを解消します。

1. **数学的に厳密な倍増チャンク LCP**: 64 スロットすべてに対し連続倍増チャンク（`step: 64 → 256 → 1024 → 4096 → 16384`）と初回不一致チャンク内の二分探索で最長共通プレフィックス $T_{\text{hit}}$ を算出（**$O(\log L)$ 不一致特定、全範囲 `[0..1,048,576)` 偽陽性ゼロ**）。
2. **4 レーン優先度 + ユーザー別 DRR・エイジング**:
   - **P0 Express**（$\Delta T \le 64$、アクティブスロット親和性）$\succ$ **P1 Interactive**（$64 < \Delta T \le 8,192$、ユーザー別 Deficit Round Robin + `20 s` で P0 昇格）$\succ$ **P2 Sliced Bulk Cold**（$\Delta T > 8,192$、`60 s` 飢餓防止保証スライス）$\succ$ **P3 Idle Prewarm**（即時譲歩）。
3. **無浪費 `kv_only=1` YOCO スライシング**: P2 バルクの中間スライスは `GEN 0 kv_only=1 after=<N>` で実行し、**YOCO `L21..L39` とドラフタ初期化を 100% 省略**（追加計算 `0.0%`、一括処理比 `max_diff = 0.00e+00` ビット同一）。`8K`/`16K` スライス境界ごとに `FastSlotBuf` 経由で P0/P1 待機者へ譲歩。
4. **輻輳時限定の適応型 M11 プリフィル**: 単独利用時は 100% ロスレス（`exact`）を維持し、P0/P1 待機者が競合する場合のみ RAII `ScopedPrefillOverride` が `T >= 256` コールドスライスに `--prefill-mode fast`（`e=4, topk=256`、デコードは常に `e=6, topk=512` 不変）を適用。
5. **シリコン検証（S3 負荷試験）**: 5 名の並列対話ユーザーが `256K` バルク（`379.67 s`）をプリエンプトし **`17.10–19.37 s`（`19.3×–21.8×` 高速化）** で完了、全 6 ストリームで Needle 100% 合格。

### 6.3 0-VRAM CPU Vision サイドカー構成

Muse-Glimmer（`:8019`）、DeepSeek（`mmproj-Q8_0`）、Qwen4（`SC117-BF16-F3`）は ViT 重みと画像活性を GDDR6 に置かず、**ホスト Zen 5 AVX-512 CPU** で正規化済み BF16 パッチ埋め込みを生成し 4 ダイのテキストエンジンへ直接ストリームします。
- **GDDR6 追加消費**: 全 4 ダイで **`0 B`**。
- **実測レイテンシ**: `1.27 s`（Muse-Glimmer）、`1.70–1.80 s`（DeepSeek-V4.1-Flash）、OCR・図形・複数画像 4/4–5/5 合格。

### 6.4 動画＋音声 Diffusion Transformer（DiT）精度・メモリ最適化（`MiniMax-H3`）

`1344×768` 4 ステップ Video+Audio DiT（`tt-dit` Arm I、`1×4` `TP=4` メッシュ）:
- **選択的混合精度計算**: 演算比重の高い DiT 線形射影を **`LoFi`** へ落とす一方 Flash SDPA を **`HiFi2`** に維持することで、Warm E2E を **`37%`**（`76.9s → 48.89s`, `1.58×`）、Cold E2E を **`53.6%`**（`105.49s → 48.98s`, `2.15×`）短縮しつつ画質（**`PSNR 34.23 dB` / `PCC 0.9975`** vs 基準 `34.0 dB / 0.9955`）を維持・向上。
- **`11×10` Matmul グリッド調整 + 4 モデル常駐 + スマート VAE 退避**: キャッシュ容量を `115 GB → 75.7 GB`（`-39.3 GB`、`+4.14 GB` OOM 余剰）へ圧縮し、連結 `fl2va`（`370f`）および最大 `739f`（`30.8 s`）の `ref2va` をゼロ OOM で完走。

---

## 7. ベアメタルシリコン安全および検証不変条件

QB2 上の全ファームウェアビルド（`bh-muse-1k`, `bh-gsq-tp4`, `tt-lab`）および本番デプロイでは、以下 7 つのハードウェア不変条件を必須ゲートとして強制しています。

| 不変条件 / ゲート | 厳密基準・機構 | 防止する障害モード |
|---|---|---|
| **`FORBIDDEN_FP_INSN_CHECK`** | ファームウェア ELF 内のスカラ RV32F 命令 `0` 件 | ベアメタル RV32IM Tensix コアでの未処理 FPU トラップ |
| **`ARC_SCRATCH_ZERO_CHECK`** | `[0x10, 0x20)` ARC スロットル領域と `CSR 0x7c0` の保護 | 熱スロットル破壊または ARC ファームウェアロックアップ |
| **スタック境界（`check_stack.py`）** | `BRISC < 7,168 B`, `TRISC < 1,024 B`, カナリア異常 `0/480` | 深い呼び出しスタックによる L1 スクラッチ破壊 |
| **NoC・DRAM バースト則** | 全 NoC 読出に `noc_reads_landed` バリア、`>= 4 KiB` バースト（SYS-1419） | 競合状態および Blackhole GDDR6 小バースト帯域崩壊 |
| **熱・電力フェイルストップ** | `--max-temp 85`、持続 `46–51°C`、AICLK `<= 1,325 MHz` | P300c 電力ドロップによるハング（無制限 `1,350 MHz` で確認） |
| **ランタイム切替リセット** | ベアメタル ↔ `tt-metal` 切替時の `tt-smi -r 0,1,2,3 && sleep 2` | 異種ランタイム間の残留 ERISC/Tensix 状態ハング |
| **ロスレス整合と JSON レシート** | Ethernet 再訓練 `0` 回、`64/64` グリーディ一致検証、JSON レシート保存 | 未検出の精度劣化および根拠なきベンチマーク記録 |
