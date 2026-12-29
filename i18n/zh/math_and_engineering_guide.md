[English (Default)](../../docs/math_and_engineering_guide.md) | [한국어](../ko/math_and_engineering_guide.md) | [日本語](../ja/math_and_engineering_guide.md) | **中文**

[← 返回中文主页](./README.md) · [English Root](../../README.md)

# Tenstorrent QuietBox Blackhole (QB2) 数学基础与裸机工程实现指南

> **范围**：系统梳理在真实 **Tenstorrent QuietBox Blackhole（`2× P300c`、4 颗 Blackhole 芯片、480 个 Tensix 核心、128 GB GDDR6）** 硅片上经过实测验证的数学推导、硬件 Roofline 物理边界、量化理论、无损投机解码证明、1M 上下文稀疏/混合注意力算法，以及裸机 C++20 / RISC-V 固件工程实现。

---

## 目录结构

1. Blackhole 硅片架构与 Roofline 物理边界
2. 块浮点（BFP）与非均匀 GSQ-RCO 量化
3. Zero-PCIe 常驻执行与 Ethernet 环形集合通信
4. 无损投机解码、Tree-DFlash-2 与 Prompt Lookup（PLD）
5. 1M 上下文注意力与突破 $O(T^2)$ 索引器瓶颈
6. 系统工程：分级 Prefix 缓存、抢占式 SmartQueue、0-VRAM 视觉与 DiT
7. 裸机硅片安全与验证不变量

---

## 1. Blackhole 硅片架构与 Roofline 物理边界

### 1.1 物理硬件规格（QB2 `p300x2`）

每台 Tenstorrent QuietBox Blackhole（QB2）配备 **2 张 Blackhole P300c PCIe 加速卡**，提供 **4 颗独立 Blackhole ASIC 芯片**（$N_{\text{dies}} = 4$），相邻芯片间通过双 400G 链路组成 8 链路 Ethernet 集合环（`0–1–2–3–0`）。

| 硬件参数 | 单颗 Blackhole 芯片 | QB2 总计（`4` 颗芯片） | 工程意义 |
|---|---:|---:|---|
| **可用 Tensix 阵列** | `120` 核心（`12×10`） | **`480` Tensix 核心**（`2,400` RISC-V） | 较 `tt-metal` 110-Tile 上限多出 `+9%` 算力与 L1 |
| **单核 L1 SRAM** | `1,464 KB` / Tile | **`702.7 MB`** 聚合 SRAM | 支持 Tile 常驻 `Y_L1` 输出与三缓冲流式流水线 |
| **FPU 峰值算力（`1.35 GHz`）** | `648 / 324 / 162 TFLOPS` | **`2,592 / 1,296 / 648 TFLOPS`**（`LoFi/HiFi2/HiFi4`） | 较高拐点支持大批量融合投机验证 |
| **GDDR6 容量与通道** | `32.64 GiB`（`8 × 4,080 MiB`） | **`130.56 GiB`**（标称 `~128 GB`） | 748.5B MoE（`123 GiB`）100% 常驻显存，`0` CPU 专家 |
| **GDDR6 显存带宽** | `~512 GB/s`（持续实测 `~430 GB/s`） | **`~2.0 TB/s`**（持续 `~1.72 TB/s`） | 决定自回归解码与权重流式读取延迟下限 |
| **芯片间 Ethernet 互联** | 每对邻接 `2 × 50 GB/s` | **8 链路环网**（`ERISC1` `2.8 KB` 中继） | 全部 `TP=4` All-Reduce 完全绕过主机 PCIe |
| **主机平台** | Ryzen 7 9700X（8C Zen 5 AVX-512） | 可用 `249 GiB` DDR5 + NVMe | 承担 0-VRAM ViT 视觉旁路与 `64–80 GiB` Prefix 缓存 |

每个 Tensix 核心集成 **5 颗 RISC-V 处理器**（`BRISC`, `NCRISC`, `TRISC0`, `TRISC1`, `TRISC2`）、`32×32` 矩阵引擎（**FPU**）、32 通道 SIMD 向量引擎（**SFPU**，内置 `SFPLUT`/`SFPLUTFP32`, `SFPSHFT`, `SFPEXP`）、双片上网络路由（`NoC0`/`NoC1`）及 `1,464 KB` 本地 L1 SRAM。

```mermaid
flowchart LR
    subgraph DRAM["8-Ch GDDR6 (单芯片 32.64 GiB, ~512 GB/s)"]
        W["分块化权重条带<br/>BFP2 / BFP4 / BFP8 / BH-IQ3 / TQ1_75"]
    end

    subgraph Tensix["单个 Tensix 核心 (单芯片 120 核, 1,464 KB L1 SRAM)"]
        NOC["NoC0/NoC1 异步 DMA<br/>(>= 4 KiB 突发传输)"]
        L1["三缓冲 L1 流水级<br/>(3 x 64 KiB 环形缓冲区)"]
        UNP["硬件解包器 (TRISC0)<br/>0 周期 BFP2/4/8 -> FPU"]
        FPU["矩阵 FPU (TRISC1)<br/>32x32 LoFi / HiFi2 / HiFi4"]
        SFPU["32 通道 SFPU (TRISC2)<br/>SFPLUTFP32 / Exp / Recip / SwiGLU"]
        PACK["硬件打包器 -> L1 / NoC"]
    end

    subgraph ETH["8 链路 Ethernet 环网"]
        ER["ERISC1 中继<br/>BFP8 压缩 All-Reduce"]
    end

    W --> NOC --> L1
    L1 --> UNP --> FPU --> SFPU --> PACK
    L1 -.->|"非均匀 IQ3/TQ1"| SFPU
    PACK --> ER
```

### 1.2 Roofline 边界与并行拓扑证明（`TP=4` 对比 `DP=4`）

对于 token 批大小为 $M$（$X \in \mathbb{R}^{M \times K}$ 的行数）、平均每权重比特数为 $b_{\text{eff}}$ 的权重矩阵 $W \in \mathbb{R}^{N \times K}$，矩阵乘法 $Y = X W^\top$ 的计算量与显存读取量为：

$$\text{FLOPs} = 2 M N K, \qquad \text{Bytes}_{\text{weight}} = \frac{b_{\text{eff}}}{8} N K$$

当激活值常驻 L1 SRAM 时，算术强度（Arithmetic Intensity）$I(M)$ 与 $N, K$ 无关，仅由 $M$ 与 $b_{\text{eff}}$ 决定：

$$I(M) = \frac{2 M N K}{\frac{b_{\text{eff}}}{8} N K} = \frac{16 M}{b_{\text{eff}}}$$

可达算力与 Roofline 拐点 $M_{\text{ridge}}$ 为：

$$P(M) = \min\!\left(P_{\text{peak}},\; I(M) \cdot \text{BW}_{\text{eff}}\right), \qquad M_{\text{ridge}} = \frac{b_{\text{eff}} \cdot P_{\text{peak}}}{16 \cdot \text{BW}_{\text{eff}}}$$

在 4 颗 Blackhole 芯片（`480` Tile，`LoFi`/`HiFi2`）上，有效拐点位于 **$M_{\text{ridge}} \approx 80\text{–}96$ token 行**。由此得出两条核心物理结论：

1. **显存带宽受限解码（$M = 1$）**：单步延迟下限由每颗芯片读取的活跃权重字节数严格决定：
   $$T_{\text{DRAM}} = \frac{B_{\text{active}} / N_{\text{TP}}}{\text{BW}_{\text{eff,die}}}, \qquad \text{TPS}_{\max} \le \frac{1}{T_{\text{DRAM}} + T_{\text{comm}} + T_{\text{attn}}}$$
2. **为何 `TP=4` 融合 `Batch=2` 必然优于 `DP=2 × TP=2`**：以 Muse-Glimmer-1.5-30B（非嵌入参数 `26.51B` @ `3.0 bpw` $\approx 9.94\text{ GB}$）为例：
   - `DP=2 × TP=2`（每用户 2 芯片）：每颗芯片需读取 $4.97\text{ GB}$，仅 DRAM 读取就需 $T_{\text{DRAM}} \ge \frac{4.97}{430} \approx 11.6\text{ ms}$，叠加上通信与草稿模型后在物理上不可能达到 `1,000 tok/s/user`。
   - **`TP=4` 融合 `Batch=2`**：单芯片权重减半至 $2.485\text{ GB}$（$T_{\text{DRAM}} \approx 5.8\text{ ms}$）；单次融合 GEMM 同时验证 $B = 2$ 名用户各 $K = 24\text{–}32$ 个草稿 token，总行数 $M = B \cdot K = 48\text{–}64 \le M_{\text{ridge}}$，仍处于带宽受限区内，两名用户共享完整 $\sim 1.72\text{ TB/s}$ 聚合 GDDR6 带宽。

---

## 2. 块浮点（BFP）与非均匀 GSQ-RCO 量化

### 2.1 Tenstorrent 硬件原生块浮点（`BFP2_b`, `BFP4_b`, `BFP8_b`）

Tenstorrent Tensix 核心将张量组织为由 4 个 `16×16` 面组成的 `32×32` Tile，每 16 个元素的行向量 $g = (x_0, \dots, x_{15})$ 共享一个 8 位 IEEE/BF16 指数 $e_g$：

$$e_g = \max_{0 \le i < 16} \left\lfloor \log_2 \lvert x_i \rvert \right\rfloor$$

每个元素仅保存 1 位符号 $s_i \in \{0, 1\}$ 与相对 $e_g$ 归一化的 $(k - 1)$ 位无符号尾数 $m_i \in \{0, \dots, 2^{k-1}-1\}$：

$$\hat{x}_i = (-1)^{s_i} \cdot \frac{m_i}{2^{k-1}} \cdot 2^{e_g + 1}, \qquad m_i = \operatorname{clip}\!\left(\operatorname{round}\!\left(\frac{\lvert x_i \rvert}{2^{e_g + 1}} \cdot 2^{k-1}\right),\; 0,\; 2^{k-1} - 1\right)$$

由于 8 位共享指数均摊至 16 个元素（`+0.50 bit/元素`），其精确有效位宽为：

$$b_{\text{eff}}(k) = k + \frac{8}{16} = k + 0.50\text{ bpw}$$

| 格式 | 硬件 ID (`fmt`) | 符号+尾数 ($k$) | 共享指数 | 有效位宽 (`bpw`) | 反量化开销 | QB2 实测职责 |
|---|---:|---:|---:|---:|---|---|
| **`BF16`** | Native | 1 + 7 (+8 exp) | 逐元素 | `16.00` | `0` 周期 | 基准精度（`orig_bf16`, `Qwen4 BF16-F3`）、激活值 |
| **`Bfp8_b`** | `6` | 1 + 7 | 8b / 16 | **`8.50`** | **`0` 周期（硬件解包器）** | 高敏感层（`K/V`、RCO Top-159、`ETH AR`、`BFP8_K`） |
| **`Bfp4_b`** | `7` | 1 + 3 | 8b / 16 | **`4.50`** | **`0` 周期（硬件解包器）** | 常规投影矩阵（`orig_bfp4`、`orig_rco_hq` 中层） |
| **`Bfp2_b`** | `15` | 1 + 1 | 8b / 16 | **`2.50`** | **`0` 周期（硬件解包器）** | DeepSeek `2,828` 个热专家与低敏感 FFN |
| **`BH-IQ3`** | Custom | 3b 非均匀 | BF16 / 32 | **`3.50`** | 隐藏（`SFPLUTFP32`） | 高精度 3 位 Lloyd-Max FFN 条带 |
| **`TQ1_75`** | Custom | 三值打包 | 逐块 | **`1.75`** | 隐藏（SFPU/L1） | DeepSeek 748.5B `12,916` 个冷专家（总计 `123 GiB`） |

**核心硬件特性**：`Bfp8_b`, `Bfp4_b`, `Bfp2_b` 由 Tensix **硬件解包器（`UNP0/UNP1`）** 在送入 FPU 时 **0 周期硬件解码**。每个 `TileRun` 描述符携带 `uint8_t fmt ∈ {6, 7, 15}`，使单个常驻 MatVec 内核可在 16 行条带边界处动态切换精度而无需任何软件反量化指令。

### 2.2 GSQ-RCO 敏感度引导混合精度分配

对于 $L$ 个权重张量（或条带）$\{W_\ell\}_{\ell=1}^L$ 及其校准输入激活 $X_\ell$，**GSQ-RCO**（Group-wise Sensitivity Quantization with Rate-Constrained Optimization）在 GDDR6 显存预算 $M_{\text{GDDR6}}$ 约束下最小化输出重构失真：

$$\min_{\{b_\ell \in \mathcal{B}\}} \sum_{\ell=1}^{L} \omega_\ell \left\lVert W_\ell X_\ell - \hat{W}_\ell(b_\ell) X_\ell \right\rVert_F^2 \qquad \text{subject to} \qquad \sum_{\ell=1}^{L} \frac{N_\ell \cdot b_\ell}{8} \le M_{\text{GDDR6}}$$

引入经验海森矩阵 $H_\ell = X_\ell X_\ell^\top$，为条带 $\ell$ 分配精度 $b_\ell$ 的二阶敏感度惩罚为：

$$\mathcal{L}_\ell(b_\ell) = \operatorname{tr}\!\left(\Delta W_\ell H_\ell \Delta W_\ell^\top\right), \qquad \Delta W_\ell = W_\ell - \hat{W}_\ell(b_\ell)$$

由拉格朗日乘子 $\lambda > 0$ 得到用于选择 `Bfp4_b → Bfp8_b`（或 `TQ1_75 → Bfp2_b`）提升顺序的单位字节敏感度收益准则：

$$\text{Upgrade Priority}(\ell;\; b_1 \to b_2) = \frac{\mathcal{L}_\ell(b_1) - \mathcal{L}_\ell(b_2)}{N_\ell (b_2 - b_1) / 8} > \lambda$$

### 2.3 零双重量化（Zero Double-Quantization）原则与实测 A/B

对已 4-bit 量化的权重（$\tilde{W} = Q_1(W)$）再次量化到硬件 BFP（$\hat{W} = Q_2(\tilde{W})$）会叠加两次量化误差：

$$\varepsilon_{\text{double}} = \hat{W} - W = \underbrace{\left(Q_1(W) - W\right)}_{\varepsilon_1} + \underbrace{\left(Q_2(Q_1(W)) - Q_1(W)\right)}_{\varepsilon_2}, \qquad \mathbb{E}[\lVert \varepsilon_{\text{double}} \rVert^2] \approx \sigma_1^2 + \sigma_2^2$$

`bh-muse-1k` 仅从 `rco-allocation.txt` 借鉴**敏感度排序**，直接从**原始 BF16 权重打包**（`src/muse_hf_pack.cpp`），彻底消除 $\varepsilon_1$。4× Blackhole 实测（`Muse-Glimmer-1.5-30B`，KMMLU CoT 450 题）：

| 原始 BF16 直打包预设 | 精度组合 | 单芯片显存 | 平均余弦 | KMMLU CoT (450q) | B2-KO-3 (B=2 PLD) |
|---|---|---:|---:|---:|---:|
| **`orig_bf16`**（基准） | 312/312 `BF16` | `14.15 GB` | `0.999998` | `76.00%`（`342/450`） | `565.1 tok/s` |
| **`orig_rco_hq`** *(在线)* | RCO Top-159 `BFP8_b` + 215 `BFP4_b` | **`5.51 GB`** | `0.9964` | **`77.78%`（`350/450`）** | **`809.5 tok/s`** |
| **`orig_rco_hq_lmbfp8`**（A/B） | `orig_rco_hq` + 10 片 `lm_head BFP8_b` | `5.68 GB` | `lm_head 0.99997` | `77.56%`（`349/450`） | `801.4 tok/s` |
| **`orig_bfp4`**（极速） | 52L `BFP4_b` + K/V `BFP8_b` | **`4.20 GB`** | `0.9947` | `73.11%`（`329/450`） | **`888.9`（峰值 `1,078.4`）** |

### 2.4 三缓冲 `BH-IQ3` SFPU 32 通道码本流水线

对于非均匀 3 位权重（`BH-IQ3`：8 级 Lloyd-Max 码本 $\mathcal{C} = \{c_0, \dots, c_7\}$ + 每 32 元素 BF16 缩放因子 $s_g$），`bh-gsq` 分配三块 `64 KiB` L1 缓冲区（`MG_STAGE_ADDR`），将三大异步硬件引擎完全重叠：

- **流水级 $k+2$（`NoC0`）**：异步 GDDR6 $\to$ L1 预取（`>= 4 KiB` 突发）。
- **流水级 $k+1$（`TRISC2` SFPU）**：通过 `SFPSHFT` + `SFPAND` + **`SFPLUTFP32`** + `SFPMUL` 执行 32 通道并行查表反量化（单芯片 `3,840` SIMD 通道仅耗时 `~0.15 ms/层`，完全隐藏于 DRAM 读取延迟之后）。
- **流水级 $k$（`TRISC1` FPU）**：对已解包的 BF16 Tile 执行矩阵乘加。

---

## 3. Zero-PCIe 常驻执行与 Ethernet 环形集合通信

### 3.1 PCIe 墙与单门铃片上闭环

逐层由主机调度的旧引擎（`bh-muse-1k` Turbo V2）每步需通过 PCIe 往返传输约 `130 MB/die` 的中间激活（`QKV`, `O`, `FFN`），耗时 `~22.0 ms`，占整个 `52.94 ms` 步长的 **78%**。

将全部 52 层目标模型（`BH_CMD_MUSE_STEP52`）与 5 层 DFlash-2 草稿模型（`BH_CMD_MUSE_DFLASH5`）移入片上常驻固件后，$B=32$ token 下主机 $\leftrightarrow$ 设备 PCIe 流量降至：

$$V_{\text{PCIe,Zero}} = \underbrace{32 \times 6656 \times 2\text{ B}}_{\text{BF16 嵌入 } (416\text{ KiB})} + \underbrace{32 \times 4\text{ B}}_{\text{Argmax } (128\text{ B})} + \underbrace{2 \times 17\text{ KiB}}_{\text{DFlash 选择器 } (34\text{ KiB})} \approx 0.45\text{ MB/die}$$

PCIe 流量缩减达 **$289\times$**（`130 MB → 0.45 MB/die`, `< 0.12 ms`），将 `T_step` 从 `52.94 ms` 压至硬件下限 `11.8–13.1 ms`。

### 3.2 8 链路 Ethernet 环形 `BFP8_b` 压缩 All-Reduce

对于 $p = 4$ 芯片双向环，单跳启动延迟为 $\alpha$、有效双向链路带宽为 $B_{\text{link}}$、载荷大小为 $M_{\text{bytes}}$ 时，Ring All-Reduce 延迟为：

$$T_{\text{AR}}(M_{\text{bytes}}) = 2(p - 1)\alpha + 2\frac{p - 1}{p}\frac{M_{\text{bytes}}}{B_{\text{link}}}$$

QB2（`p = 4`，相邻双 400G 链路）上的 `eth_coll_fw.cpp` 同时应用三项优化：
1. **4 分片条带环**：将隐藏维 $d = 6656$ 切分为 4 份 `1,664` 列沿双链路并行传输。
2. **`BFP8_b` 载荷压缩**：注入网口前将 `BF16`（`16 bpw`）压缩为 `BFP8_b`（`8.5 bpw`），线缆载荷减少 **$47\%$**（$B=32$ 时 `416 KiB → 221 KiB`），余弦相似度保持 $\ge 0.9999$。
3. **片上融合尾算子**：在全部 120 个 Tile 上直接融合 `All-Reduce + PostNorm(ε=1e-8) + Residual Add + NextNorm(ε=1e-5)`，实现 `<= 27 µs/AR`（每步 104 次总计 `<= 2.8 ms`）。

---

## 4. 无损投机解码、Tree-DFlash-2 与 Prompt Lookup（PLD）

### 4.1 无损拒绝采样定理

设目标模型精确分布为 $p(\cdot \mid x_{<t})$，片上 5L DFlash-2 或 Prompt Lookup 的草稿分布为 $q(\cdot \mid x_{<t})$。单次目标前向并行验证的每个草稿 token $\tilde{x}_k \sim q(\cdot)$ 的接受概率为：

$$\alpha_k = \min\!\left(1,\; \frac{p(\tilde{x}_k)}{q(\tilde{x}_k)}\right)$$

在首个被拒绝的位置 $k^*$，从归一化残差分布采样替代 token：

$$p'(x) = \frac{\max\!\left(0,\; p(x) - q(x)\right)}{\sum_{y} \max\!\left(0,\; p(y) - q(y)\right)}$$

**严格无损证明**：任意词表 token $x$ 的最终输出概率与目标分布 $p(x)$ 恒等：

$$\begin{aligned}
\Pr(\text{emit } x) &= q(x)\min\!\left(1, \frac{p(x)}{q(x)}\right) + \left(1 - \sum_y \min(q(y), p(y))\right) \frac{\max(0, p(x) - q(x))}{\sum_y \max(0, p(y) - q(y))} \\
&= \min(q(x), p(x)) + \max(0, p(x) - q(x)) = p(x)
\end{aligned}$$

在贪婪解码（$T = 0$）下退化为严格 argmax 一致 $\tilde{x}_k = \arg\max_y p(y \mid x_{<t+k})$，数学上保证 **100% 逐位一致输出**（硅片已通过 `64/64` 验证）。

### 4.2 期望接受长度与融合 Batch-2 加速方程

对于长度 $K$ 的线性草稿块，若平均 token 接受率为 $\gamma \in (0, 1)$，计入目标模型附加 token 后的每步期望接受长度 $\mathbb{E}[\tau]$ 为：

$$\mathbb{E}[\tau] = \frac{1 - \gamma^{K+1}}{1 - \gamma}$$

单次融合 `TP=4` 验证（$M = B \cdot K \le M_{\text{ridge}}$）同时服务 $B$ 名并发用户时，单用户与总吞吐满足：

$$\text{TPS}_{\text{user}} = \frac{1000 \cdot \bar{\tau}}{T_{\text{step}}(B \cdot K)}, \qquad \text{TPS}_{\text{agg}} = B \cdot \text{TPS}_{\text{user}}$$

因此，$B=2$ 下突破 `500 tok/s/user`（聚合 `1,000 tok/s`）要求 $T_{\text{step}}(\text{ms}) \le 2.0 \cdot \bar{\tau}$，突破 `1,000 tok/s/user` 则要求 $\bar{\tau} > T_{\text{step}}(\text{ms})$。

### 4.3 片上 Tree-DFlash-2 + 混合 Suffix/PLD 架构

为在 Blackhole $M \le 64$ 算力余量内突破线性 16-token 上限并进一步抬升 $\bar{\tau}$，综合采用三项技术：

1. **直连 GDDR6 特征抽取（Taps）**：目标层 $l \in \{1, 13, 25, 37, 49\}$ 直接将隐状态写入 GDDR6；5 层双向 SWA DFlash-2 内核片上摄取（`df_fc → enc_norm → df_kv_ctx`）零 PCIe 往返，仅回传 `17 KiB/user`（`Top-16` logits + `selector_hidden(256)`）供主机 AVX-512 选择器执行（`< 0.15 ms`）。
2. **因果树位掩码注意力**：片上 `8Q / 1KV` SDPA 使用紧凑的 `uint32_t tree_mask[32]` 位掩码（当且仅当节点 $j$ 为节点 $i$ 祖先时置位 `bit j`），单次前向即可并行验证任意 32 节点投机树。
3. **混合 Suffix / Prompt Lookup（PLD）**：将部分树分支分配给基于提示词/历史上下文的 $O(1)$ N-gram 后缀匹配（`glimmer_suffix.hpp`）。在代码编辑与 JSON 场景（`B2-KO-3`）中将 $\bar{\tau}$ 推升至 `8–15+`，在 QB2 上实测 **`809.5 tok/s`**（`orig_rco_hq`）与 **`888.9–1,078.4 tok/s`**（`orig_bfp4`）。

---

## 5. 1M 上下文注意力与突破 $O(T^2)$ 索引器瓶颈

### 5.1 Online Softmax（FlashAttention）、Half-Split RoPE 与混合 KV 压缩

对于查询块 $Q$ 与流式键值块 $(K^{(j)}, V^{(j)})$，Online Softmax 递推公式无需在内存中展开 $N \times N$ 得分矩阵即可在 L1 SRAM 内完成精确注意力计算：

$$m^{(j)} = \max\!\left(m^{(j-1)},\; \operatorname{rowmax}(S^{(j)})\right), \qquad \tilde{P}^{(j)} = \exp\!\left(S^{(j)} - m^{(j)}\right)$$

$$\ell^{(j)} = e^{m^{(j-1)} - m^{(j)}} \ell^{(j-1)} + \operatorname{rowsum}(\tilde{P}^{(j)}), \qquad O^{(j)} = \frac{e^{m^{(j-1)} - m^{(j)}} \ell^{(j-1)} O^{(j-1)} + \tilde{P}^{(j)} V^{(j)}}{\ell^{(j)}}$$

Blackhole 在 32 通道 SFPU 上原生执行 `exp` 与 `1/\ell`（`sfpu_exp_neg_64`, `sfpu_recip_16`），Half-Split RoPE 结合 YaRN `16×` 频率缩放旋转维度对 $(x_d, x_{d+D/2})$：

$$\begin{pmatrix} x'_d \\ x'_{d + D/2} \end{pmatrix} = \begin{pmatrix} \cos(m \theta_d) & -\sin(m \theta_d) \\ \sin(m \theta_d) & \cos(m \theta_d) \end{pmatrix} \begin{pmatrix} x_d \\ x_{d + D/2} \end{pmatrix}$$

`1,048,576` 上下文下的显存占用通过模型架构级 KV 压缩加以控制：
- **Muse-Glimmer-1.5-30B**：`39` 层滑动窗口（`SWA-2048` 固定环形缓冲区）+ `13` 层全局 NoPE（`n_kv = 2`）。
- **DeepSeek-V4.1-Flash（748.5B）**：YOCO KV 共享（`kv_source_layers = [2, 8, 14, 20]`, `head_count_kv = 1`）+ `FP4` 压缩 KV（`288 B/row` $\implies$ 完整 1M 槽位仅约 `0.98 GB`）。
- **Qwen4-35B-A3B**：`30` 层 Gated Delta Net（GDN）线性递推（$O(N)$ 计算、常数状态）：
  $$S_t = \alpha_t S_{t-1}\left(I - \beta_t k_t k_t^\top\right) + \beta_t v_t k_t^\top, \qquad o_t = S_t^\top q_t$$
  搭配仅关注 Top-512 个 4-token 块（`2,048` tokens）的 `10` 层稀疏注意力（`QSA`）。

### 5.2 突破 $O(T^2)$ 瓶颈 — 案例 A：Qwen4-35B-A3B（`tt-lab`, `229s → 58.35s`）

在 1M 长度下，仅 10 层 QSA 索引器呈平方复杂度（$O(N^2)$）。通过 `PfStatus` 硅片周期级 X 光剖析发现，DRAM 读取（`2.68 s`）与 FPU 矩阵乘（`10.63 s`）并非瓶颈——真正吞噬 **`43.85 s`** 的是 480 个 RISC-V 线程在候选缓冲满 1,024 项时随机触发 `quickselect(1024)`（`~90 µs`）并于每 32 条带处全局同步所导致的**琴生不等式长尾串行化**（$\mathbb{E}[\max_i X_i] \gg \max_i \mathbb{E}[X_i]$）。

四项正交优化彻底瓦解了该瓶颈：

1. **SFPU `strip_max` 剪枝 + 512 二叉最小堆（`src/trisc_qsa.h`, `src/q4_pf_qsa_idx.h`）**：
   - 在 Dst 寄存器内以 `trisc_qsa_hmax8()` 即时归约每组 16 块得分输出 `sc_max_l1`。
   - 仅 3 条指令的阈值守卫即可在 1M 长度下整段跳过 **$89.6\%+$** 的条带：
     $$\max_{b \in \text{strip}} s(q, b) < h_{\min} \implies \text{跳过整个 16 块条带}$$
   - 仅将通过阈值的候选更新至 512 元素二叉最小堆（`sift_down` 最多 $\log_2 512 = 9$ 次比较），并将 ReLU 后为 `0.0f` 的块延迟至结束时回填，保证 **100% 逐位一致 Top-512**，同步等待从 **`43.85 s → 2.57 s`（`17.1×`）**。
2. **120 核心完美负载均衡扩展（`4,096 → 7,680` tokens）**：
   - `4,096` token 产生 `256` 组 `qb4` 分配至 120 核，造成 `28.9%` 尾核负载不均。
   - 扩展 `TT_PF_MAX_TOKENS = 7,680`（`30 × 256`）后**全部 120 核均分精确 `4` 批次**，1M 启动次数由 `256 → 137`（`-46.5%`）。
3. **Block-4 合并 + F7 LoFi + 温控验证 DVFS**：
   - 动态 CMOS 功耗遵循 $P_{\text{dyn}} \propto C V^2 f$。`--pf-aiclk` 频率扫描确认 **`1,300–1,325 MHz`** 为最佳稳定拐点（峰值 `49.8°C`，连续 3 次 1M 零降频；无限制 `1,350 MHz` 会触发 P300c 电源跌落挂起）。
   - 最终实测：**1M Cold TTFT `58.35 s`（`17,960 tok/s`）**，通过 **3/3 1M Needle** 与 **GSM8K 98–99%**。

### 5.3 突破 $O(T^2)$ 瓶颈 — 案例 B：DeepSeek-V4.1-Flash 748.5B MoE（`M9 → M12 v4.2`）

独立 `256K` 与 `512K` 剖析证实 CPU `index_score` 呈精确二次增长（`170.3 s → 673.7 s`，倍率 `3.96×`），因 `L2, L8, L14`（$R = 2, K \le 524,288$）占全部索引计算量的 **`99.7%`（`6,755 TFLOPs`）**，1M 预计耗时 `~2,695 s`（`45 分钟`）。

```mermaid
flowchart LR
    subgraph M12["M12 v4.2 双硅片 L2_PIPE (C=32,768, BH 利用率 98.2%)"]
        direction TB
        IDX["M9a/M10c: BH_CMD_INDEX_TOPK<br/>精确 BFP8_K (1M 仅 4.25 MiB/ch)<br/>SFPU ReLU+加权和 + 2 趟 6b 基数排序<br/>73.1 TFLOP/s (Zen 5 的 26.3x)"]
        SA["M12b: Zero-PCIe wq_b -> SA -> wo_chain<br/>原地 Q/O (2.43 MiB/ch, 省 2.75 TB PCIe)<br/>Baked-s0 FP4->BFP8 LUT + SFPU O_ACC<br/>13.56 ms/L (3.05x, cos=1.0000000)"]
        MOE["M10a/M12a: BH_CMD_PREFILL_MOE<br/>SUB_B=64 + Tile 常驻 Y_L1 + WCACHE<br/>120-Tile DIRECT_DMA (burst_t=144)<br/>59,983 tok/s/L"]
        IDX --> SA --> MOE
    end

    subgraph CPU["Zen 5 主机 AVX-512 (绑定 CPU 0-7)"]
        HC["Zero-RFO hc_fused + 27.2x i_wproj<br/>+ 19.1x compress_win (完全重叠)"]
    end

    M12 <-->|"零缓存重打包 (123 GiB NVMe)<br/>0 个 CPU 路由专家"| CPU
```

在**完全不重打包 `123 GiB` NVMe 缓存**（严格保持 `8 MiB/ch` `pf_scratch` 不变量）的前提下，四项固件与流水线突破将 1M Cold 预填充由推算 `~4,600 s` 压低至 **`1,121.67 s`（`934.1 tok/s`）无损** 与 **`953.70 s`（`1,099.3 tok/s`）M11 Fast**：

1. **`M9a/M10c` `BH_CMD_INDEX_TOPK`（`73.1 TFLOP/s` = Zen 5 的 `26.3×`）**：将 `E2M1 × pow2` 键逐位精确打包至硬件 `BFP8_K`（`136 B/key`，1M 仅 `4.25 MiB/ch`），条带化分布至 480 个 Tile，融合 `@sfpu()` ReLU+加权和与 2 趟 6 位基数 Top-512（`90–99%` 条带剪枝，`17,936/17,936` 集合召回率 1.00000）。
2. **`M10a/M12a` `BH_CMD_PREFILL_MOE`（`59,983 tok/s/L`）**：利用 120 个 Tile 每核仅负责 `<= 48` 输出维（`96–192 B/tok`）的几何特性，实现 **100% L1 常驻 `Y_L1`**（消除 GDDR6 归零、RMW 散射累加与回读）、权重缓存（`WCACHE`）及 120-Tile 并行 `DIRECT_DMA`（`burst_t=144`）。
3. **`M10b/M12b` Zero-PCIe 片上 `wq_b → SPARSE_ATTN → wo_chain`（`13.56 ms/L`, `3.05×`, `cos=1.0000000`）**：
   - 将 `H = 64` 注意力头按单芯片 `16` 头（`HD = 512`）与 `wq_b`/`wo_chain` 1:1 对齐。
   - 采用零 `0x80` baked-`s0` `13×128` TCM `FP4 → BFP8_KV` 查表、片上融合 Q RoPE（`+0.016 ms`）与 O 逆 RoPE + E4M3 块-32，以及硬件 SFPU `O_ACC`（`2.90 → 0.51 ms`, `5.7×`）。
   - 原地复用 `o_dram_off == q_dram_off`（`T=1024` 仅占 `2.43 MiB/ch`），在 1M 全程省去 **`2.75 TB` 冗余 PCIe `Q`/`O` 传输**。
4. **`L2_PIPE` 双硅片重叠 + `C=32,768` + 绑核隔离**：将块长翻倍（`16K → 32K`）把流水线气泡比从 `4/12` 降至 `4/20`，并将 OpenMP（`0–7`）与 `BhPipeWorker`（`11`）、`Tp4AsyncReducer`（`12`）、`Tp4WorkerPool`（`13–15`）严格隔离，达成 **`98.2%` Blackhole 利用率**。

---

## 6. 系统工程：分级 Prefix 缓存、抢占式 SmartQueue、0-VRAM 视觉与 DiT

### 6.1 分级 Prefix KV 缓存（GDDR6 → 主机 DDR5 → NVMe）

设前缀命中长度为 $T_{\text{hit}}$、未命中增量为 $\Delta T = T_{\text{prompt}} - T_{\text{hit}}$，则实际热启动首字延迟为：

$$\text{TTFT}_{\text{warm}} = T_{\text{encode}}(T_{\text{prompt}}) + T_{\text{restore}}(T_{\text{hit}}) + T_{\text{prefill}}(\Delta T)$$

- **`FastSlotBuf`（`mmap` + THP + 8 线程 AVX-512 非临时存储）**：持续 DDR5 带宽达 `22.1 GB/s`，完整 `0.98 GB` 的 1M DeepSeek KV 槽位保存仅需 **`69.3 ms`**、恢复仅需 **`44.3 ms`**（对比冷启动 `1,121.67 s`）。
- **增量 `PromptEncoder`（`85×–186×`）**：消除 1M 提示词的全量重分词与 1,288 分支正则重编译（`681–3,901 ms → 4.4–21.0 ms`）。
- **实测 1M Warm TTFT**：
  - **DeepSeek-V4.1-Flash（748.5B）**：活跃 KV **`129.2 ms`**（`ΔT=4`）／完整 `0.98 GB` 内存槽位恢复 **`598.6 ms`**（`ΔT=31`）。
  - **Qwen4-35B-A3B（`tt-lab`）**：主机内存 **`1.83 s`–`3.39 s`**／重启后 NVMe 恢复 **`6.35 s`**。

### 6.2 缓存感知抢占式 `SmartScheduler` 与零浪费 `kv_only=1` 切片

普通 FIFO 队列下，单个 256K–1M 长文本冷请求会长时间阻塞所有交互用户。`smart_queue.py` + `ds4_main.cpp` 在零精度损失前提下彻底解决队头阻塞：

1. **数学精确倍增块 LCP**：针对 64 个槽位采用连续倍增步长（`step: 64 → 256 → 1024 → 4096 → 16384`）加首个失配块内二分查找计算精确最长公共前缀 $T_{\text{hit}}$（**$O(\log L)$ 失配定位，全区间 `[0..1,048,576)` 零误报**）。
2. **4 车道优先级 + 按用户 DRR 与防饥饿老化**：
   - **P0 Express**（$\Delta T \le 64$，活跃槽位亲和）$\succ$ **P1 Interactive**（$64 < \Delta T \le 8,192$，按用户赤字轮询 + `20 s` 老化晋升 P0）$\succ$ **P2 Sliced Bulk Cold**（$\Delta T > 8,192$，`60 s` 保底防饥饿切片）$\succ$ **P3 Idle Prewarm**（立即让行）。
3. **零浪费 `kv_only=1` YOCO 切片**：P2 长提示词的中间切片以 `GEN 0 kv_only=1 after=<N>` 执行，**100% 跳过 YOCO `L21..L39` 与草稿初始化**（`0.0%` 额外计算，相对整段预填充 `max_diff = 0.00e+00` 逐位一致），并在每个 `8K`/`16K` 切片边界借 `FastSlotBuf` 向 P0/P1 等待者让出芯片。
4. **仅拥塞触发的自适应 M11 预填充**：单用户独占时保持 100% 无损（`exact`）；仅当存在 P0/P1 竞争者时，RAII `ScopedPrefillOverride` 才对 `T >= 256` 冷切片启用 `--prefill-mode fast`（`e=4, topk=256`，解码始终锁定 `e=6, topk=512` 不可变）。
5. **硅片验证（S3 压力测试）**：5 名并发交互用户抢占 `256K` 长请求（`379.67 s`），仅 **`17.10–19.37 s`（提速 `19.3×–21.8×`）** 即全部完成，6 路大海捞针 100% 通过。

### 6.3 0-VRAM CPU 视觉旁路架构

Muse-Glimmer（`:8019`）、DeepSeek（`mmproj-Q8_0`）与 Qwen4（`SC117-BF16-F3`）均不在 GDDR6 中驻留 ViT 权重，而是由**主机 Zen 5 AVX-512 CPU** 提取预归一化 BF16 图像块嵌入并直接流式送入 4 芯片文本引擎：
- **GDDR6 额外占用**：4 颗芯片总计 **`0 B`**。
- **实测端到端时延**：`1.27 s`（Muse-Glimmer）、`1.70–1.80 s`（DeepSeek-V4.1-Flash），OCR、图形与多图问答 4/4–5/5 全部通过。

### 6.4 视频＋音频 Diffusion Transformer（DiT）精度与显存优化（`MiniMax-H3`）

在 `1344×768` 4 步 Video+Audio DiT（`tt-dit` Arm I、`1×4` `TP=4` 网格）上：
- **选择性混合精度计算**：将高算力占比的 DiT 线性投影降级为 **`LoFi`**，同时将 Flash SDPA 保留在 **`HiFi2`**，在画质持平略优（**`PSNR 34.23 dB` / `PCC 0.9975`** 对比基线 `34.0 dB / 0.9955`）前提下，将热生成提速 **`37%`**（`76.9s → 48.89s`, `1.58×`），冷生成提速 **`53.6%`**（`105.49s → 48.98s`, `2.15×`）。
- **`11×10` 矩阵网格调优 + 4 模型共驻 + 智能 VAE 淘汰**：缓存体积由 `115 GB` 压降至 `75.7 GB`（`-39.3 GB`，`+4.14 GB` 零 OOM 余量），稳定支持链式 `fl2va`（`370f`）与长达 `739f`（`30.8 s`）的 `ref2va`。

---

## 7. 裸机硅片安全与验证不变量

QB2 上所有固件构建（`bh-muse-1k`, `bh-gsq-tp4`, `tt-lab`）与生产发布均强制执行七项不可妥协的硬件安全门控：

| 不变量 / 门控 | 精确阈值与机制 | 防护的故障模式 |
|---|---|---|
| **`FORBIDDEN_FP_INSN_CHECK`** | 固件 ELF 中标量 RV32F 指令数为 `0` | 裸机 RV32IM Tensix 核心上未捕获的浮点异常陷阱 |
| **`ARC_SCRATCH_ZERO_CHECK`** | 保留 `[0x10, 0x20)` ARC 温控区及 `CSR 0x7c0` | 静默温控损坏或 ARC 固件死锁 |
| **栈边界守卫（`check_stack.py`）** | `BRISC < 7,168 B`, `TRISC < 1,024 B`, 栈金丝雀异常 `0/480` | 深调用栈导致的 L1 临时区静默踩踏 |
| **NoC 与 DRAM 突发律** | 每次 NoC 读取配 `noc_reads_landed` 屏障；`>= 4 KiB` 突发（SYS-1419） | 访存竞态及 Blackhole GDDR6 小突发带宽塌缩 |
| **温控与功耗保护** | `--max-temp 85`、持续 `46–51°C`、AICLK `<= 1,325 MHz` | P300c 电源跌落挂起（无上限 `1,350 MHz` 实测触发） |
| **运行时切换复位** | 裸机 ↔ `tt-metal` 切换时执行 `tt-smi -r 0,1,2,3 && sleep 2` | 异构运行时残留 ERISC/Tensix 状态引发挂起 |
| **无损一致与 JSON 凭据** | Ethernet 重训练 `0` 次、`64/64` 贪婪逐位一致验证、保留 JSON 凭据 | 未检出的精度回退或缺乏依据的性能宣称 |
