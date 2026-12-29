[English (Default)](../../hardware/qb2-complete-hardware-analysis.md) | [한국어](../ko/qb2-complete-hardware-analysis.md) | [日本語](../ja/qb2-complete-hardware-analysis.md) | **中文**

[← 返回中文主页](./README.md) · [数学基础与工程指南](./math_and_engineering_guide.md)

# Tenstorrent QuietBox Blackhole (QB2) 全栈 6 层硬件深度解剖

> **范围**：从墙插供电与闭环液冷热设计，逐层下钻至 `17×12` NoC 芯片平面布局与 5-RISC-V Tensix 核心流水线，完整剖析 **Tenstorrent TT-QuietBox 2（`TW-04003`, 2× Blackhole P300c）** 的全部物理与微架构子系统。
> **数据标注规范**：所有数值均严格区分 **`[实测]`**（QB2 真实芯片/主机直接测量）、**`[官方规格]`**（Tenstorrent 及元器件厂商公布值）与 **`[推导]`**（基于已验证几何与字节公式计算值）。

---

## 系统架构总览（墙插电源 → Tensix 计算门）

```mermaid
flowchart TB
    subgraph L1["Layer 1: 机箱、供电与闭环液冷热包络"]
        PSU["1,600 W Cooler Master V Platinum V2 (C19)<br/>空载 ~320 W / 峰值 1,300-1,500 W"]
        COOL["定制闭环液冷 + VRM 强制风冷<br/>~38 dBA · 空载 37-44°C · 持续 46-51°C"]
    end

    subgraph L2["Layer 2: x86-64 主机平台 (ASRock B850M-C)"]
        CPU["AMD Ryzen 7 9700X (Zen 5, 8C/16T, 5.58 GHz)<br/>32 MiB L3 · 512-bit AVX-512 (bf16/vnni)"]
        RAM["256 GB DDR5-5600 (可用 249.3 GiB)<br/>理论 89.6 GB/s / 实测读上限 45.3 GB/s"]
        NVME["4 TB WD Blue SN5000 PCIe Gen4 x4 NVMe<br/>123 GiB 统一缓存 (~25 s 热重载)"]
    end

    subgraph L3["Layer 3: 无交换机主机-设备 PCIe 互联"]
        PCIE["4x 独立 CPU 根端口: PCIe Gen4 x4<br/>单芯片 ~6.0 GB/s (聚合 ~24 GB/s) · BAR0 512M / BAR4 32G"]
    end

    subgraph L4["Layer 4: 2x Blackhole P300c 板卡与 400G Ethernet 环网"]
        B0["P300c 板卡 0 (~550-600 W TBP)<br/>BH0 + BH1 (非对称镜像双芯片)"]
        B1["P300c 板卡 1 (~550-600 W TBP)<br/>BH2 + BH3 (非对称镜像双芯片)"]
        ETH["8 链路 / 16 端口 400G Ethernet 环 (0-1-2-3-0)<br/>PCB 直连 + Samtec ARP6 · 0.62 us · 聚合 787 GB/s"]
    end

    subgraph L5["Layer 5-6: Blackhole TSMC 6nm ASIC (x4) 与 Tensix 核心 (x480)"]
        NOC["17x12 (204 Tile) 双 2D 环形 NoC<br/>120 启用 Tensix (140 物理) · 16x SiFive X280 · ARC"]
        GDDR["单芯片 8 通道 GDDR6 (可用 31.875 GiB, 512 GB/s)<br/>系统总计 127.50 GiB 可用 / 2,048 GB/s"]
        CORE["Tensix 核心: 5 Baby RISC-V + 1,464 KB L1 SRAM<br/>硬件解包器 (BFP2/4/8) -> 32x32 FPU -> 32 通道 SFPU"]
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

## Layer 1 — 机箱、闭环液冷与供电热设计

| 参数项 | 规格与实测值 | 工程意义 |
|---|---|---|
| **外形与重量** | 桌旁钢化玻璃塔式机箱，`23 × 45 × 40 cm`，`~20 kg` `[官方规格]` | 无需机房风道即可部署于研发桌旁 |
| **散热体系** | 双 P300c 定制闭环**液冷**冷头 + VRM/机箱强制风道 `[官方规格]` | 低噪（`~38 dBA`）导出 4 芯片 `1,100–1,200 W` 热量 |
| **实测温控包络** | 空载 **`37–44°C`** · 450 题 KMMLU CoT / 1M 预填充持续 **`46–51°C`** · 保护阈值 `--max-temp 85` `[实测]` | 充足散热余量保证 `1,300–1,325 MHz` 零降频 |
| **电源单元（PSU）** | **Cooler Master V Platinum 1600 V2**（`1,600 W`, IEC C19） `[官方规格]` | 吸收 4 颗 ASIC VRM 的瞬态电流尖峰 |
| **整机功耗** | 空载 `~320 W` · 4 芯片持续满载 `1,300–1,500 W`（单卡 `550–600 W` TBP） `[官方规格]` | 120V 地区 15A 持续上限为 `1,440 W`，需 20A 专线或 220V 供电 |
| **DVFS 稳定拐点** | `1,100–1,325 MHz` 零异常（`49.8°C`） · 无上限 `1,350 MHz` 触发 **P300c 电源跌落挂起** `[实测]` | 动态功耗 $P_{\text{dyn}} \propto C V^2 f$ 先于热极限触及 VRM 压降边界 |

---

## Layer 2 — 主机 CPU、DDR5 内存与 NVMe 子系统

| 组件 | 已验证规格 | 实测瓶颈与裸机职责 |
|---|---|---|
| **主机 CPU** | **AMD Ryzen 7 9700X**（Zen 5, 8C/16T, `3.8 / 5.58 GHz`, `65 W` TDP, `32 MiB` L3, 全宽 512-bit **AVX-512** `bf16/vnni/vbmi2`, 单 NUMA） `[官方规格/实测]` | 严格绑核隔离 OpenMP（`CPU 0–7`）与异步流水/芯片线程（`11–15`），在 98.2% BH 重叠下消除 SMT 抢占。执行 `27.2×` `i_wproj`、`19.1×` `compress_win`、`85–186×` 1M 分词器（`4–21 ms`）、`SmartQueue` 及 0-VRAM ViT。 |
| **主板与 I/O** | **ASRock B850M-C**（mATX）、Realtek 8111H 1GbE、Wi-Fi 6 + BT 5.3、HDMI + USB 3.2 Gen2 `[官方规格]` | 为 4 颗 Blackhole ASIC 提供 4 路无交换机独立 PCIe 根端口。 |
| **主机 DDR5 内存** | **256 GB**（`4 × 64 GB`）DDR5-5600 UDIMM CL46（OS 可用 **`249.3 GiB`**） `[官方规格/实测]` | 理论 `89.6 GB/s` 对比 **8 线程 STREAM 实测读上限 `45.3 GB/s`** `[实测]`（纯 CPU 748.5B 解码 `3.49 tok/s` 天花板）。生产环境承载 `103.00 GiB` `Engram-IQ4_NL` mmap、`494 MiB` ViT 与 `64–80 GiB` `FastSlotBuf`（`22.1 GB/s` AVX-512 NT，`0.98 GB` 1M 槽位保存 `69.3 ms`/恢复 `44.3 ms`），仍余 `94–98 GiB`。 |
| **NVMe 存储** | **4 TB WD Blue SN5000**（PCIe Gen4 ×4 M.2） `[官方规格]` | 存放 `123 GiB` 统一 TP=4 缓存（`~25 s` 热重载）及持久化 NVMe Prefix 缓存（重启后 1M 恢复 `6.35 s`）。 |

---

## Layer 3 — 无交换机 PCIe 拓扑与 BAR 地址映射

- **芯片规格 vs QB2 实测链路**：Blackhole 芯片原生支持 PCIe Gen5 `[官方规格]`，但在 QB2 的 B850M-C 平台上 4 颗芯片（`BH0..BH3`, PCI ID `0xb140`）通过 **4 路无交换机独立 CPU 根端口运行于 PCIe Gen4 ×4（`16.0 GT/s ×4`）** `[实测]`。
- **实测吞吐**：设备主导固定页 DMA 下 **单芯片 `~6.0 GB/s`（4 芯片聚合 `~24 GB/s`）** `[实测]`。
- **单芯片 BAR 窗口** `[实测]`：`BAR0 = 512 MiB`（控制/TLB/门铃）、`BAR2 = 1 MiB`、`BAR4 = 32 GiB`（全显存窗口）。

### QB2 硅片验证的 PCIe 三条铁律
1. **严禁主机 CPU BAR4 MMIO 读取**：CPU 经 BAR4 直读 GDDR6 会跌至 **`50–150 MB/s`**（`18 ms` 冷未命中卡顿，早期 DeepSeek 混合模式退化至 `0.92 tok/s`）。设备到主机传输必须仅用 **`noc_write_wide_bulk` 设备主导 DMA**。
2. **消除逐层 PCIe 往返（Zero-PCIe）**：
   - Muse-Glimmer-1.5（`bh-muse-1k`）：将逐层往返（`~130 MB/die`, `~22 ms`, 占步长 78%）合并为 52L+5L 单门铃片上闭环，降至 **`0.45 MB/die`（`< 0.12 ms`, 缩减 `289×`）**。
   - DeepSeek-V4.1-Flash（`M12 v4.2`）：原地融合 `wq_b → SPARSE_ATTN → wo_chain`（`2.43 MiB/ch`），1M 全程省去 **`2.75 TB`** 冗余 PCIe `Q`/`O` 流量（`41.4 → 13.56 ms/L`, `3.05×`）。
3. **PCIe + AVX-512 优于网口的边界**：DeepSeek `B=1` 解码 All-Reduce 载荷极小（`11.3 ms = 0.2%`），走 4× PCIe DMA + AVX-512 可避免全阵列 MoE 叠加网口触发 OCP 瞬态保护。

---

## Layer 4 — 双 Blackhole P300c 板卡与 400G Ethernet 集合环

| 特性 | 已验证细节 |
|---|---|
| **双 ASIC 板卡设计** | 单张 P300c 并列安装 **2 颗独立 Blackhole ASIC**（`Board 0: BH0+BH1`, `Board 1: BH2+BH3`），采用**非对称镜像 PCB 布线** `[官方规格/实测]`。 |
| **非一致分布式显存** | 4 颗芯片无硬件统一显存池，由软件抽象为 **Virtual 1-GPU 对称 `TP=4`**（`p300x2`）或 `DP=4` `[官方规格/实测]`。 |
| **PCB 直连 + Samtec ARP6 桥接** | 同卡双芯通过 PCB 走线直连，双卡之间经内部 **Samtec ARP6** 高速线缆互连 `[官方规格]`。 |
| **8 链路 / 16 端口 400G 环网** | 相邻双芯间各 2 条 400G 链路组成双向环 **`0 – 1 – 2 – 3 – 0`**。定制 `2.8 KB` `ERISC1` 中继实测 **`0.62 µs @ 1 KB`**, **`49 GB/s/link`**, **聚合 `787 GB/s`** `[实测]`。 |
| **`BFP8_b` 压缩环形 AR** | 实装于 `bh-muse-1k` 与 `tt-lab`：`d=6656` 四分片 + `BF16 → BFP8_b` 压缩（`-47%` 载荷、`cos >= 0.9999`），实现 **`<= 27 µs/AR`**（每步 104 次总计 `<= 2.8 ms`） `[实测]`。 |

---

## Layer 5 — 单颗 Blackhole TSMC 6nm ASIC（`17×12` NoC 布局）

单颗 Blackhole ASIC 采用 **TSMC 6nm** 工艺 `[官方规格]`，片内组织为 **`17×12`（204 Tile）双 2D 环形 NoC（`NoC0` + `NoC1`）** `[官方规格/实测]`：

| 片内模块 | 单芯片规格 | QB2 总计 (×4) | 运行与内核特征 |
|---|---|---:|---|
| **Tensix 计算阵列** | 物理 `140` / **启用 `120` 良率屏蔽**（`12×10`） `[官方规格/实测]` | **`480` 启用 Tensix** | 动态读取 `0x108` 屏蔽寄存器 + 匈牙利最小跳数映射（较 `tt-metal` 110-Tile 上限多 `+9%`）。 |
| **GDDR6 显存控制器** | **`8` 通道** × `4,080 MiB` = **`31.875 GiB`** 可用（`32 GB`），**`512 GB/s`**（持续 `~430 GB/s`） `[官方规格/实测]` | **`127.50 GiB` 可用**（`128 GB`），**`2,048 GB/s`**（`BFP2_b` 有效 `9.87 TB/s`） | 严格要求 **64 字节对齐** NoC 读取与 **`>= 4 KiB` 突发**（SYS-1419）。 |
| **大核 RISC-V 控制集群** | **`16` 颗 SiFive X280** 向量 RISC-V（`RVV`） `[官方规格]` | `64` 颗 SiFive X280 | 支持片上运行 Linux 及控制平面编排。 |
| **ARC 管理处理器** | `1` 套 ARC 子系统（`ARCCLK = 800 MHz`） `[实测]` | `4` 套 ARC 控制器 | 负责遥测、DVFS 与热节流；`[0x10, 0x20)` 与 `CSR 0x7c0` 由 `ARC_SCRATCH_ZERO_CHECK` 严格保护。 |
| **时钟域** | `AICLK = 1,350 MHz`（1M 持续 `1,300–1,325 MHz`）、`AXICLK = 960 MHz`、`ARCCLK = 800 MHz` `[实测]` | 4 芯片协同 | 支持 `--pf-aiclk` 按阶段精细调频。 |
| **双 2D 环形 NoC** | `NoC0` + `NoC1` 独立双向网状环 `[官方规格]` | 8 条独立 NoC 平面 | `NoC0` 2D 组播读 DRAM 与 `NoC1` 写回 / `DIRECT_DMA` 并行重叠。 |

---

## Layer 6 — 单个 Tensix 核心微架构（`×480` 核 = `2,400` 颗 Baby RISC-V）

| 子单元 | 硬件规格 | QB2 裸机内核运用 |
|---|---|---|
| **5 颗 Baby RISC-V 核心** | `BRISC`, `NCRISC`, `TRISC0/1/2` — RV32IM（无标量 FP） `[官方规格/实测]` | 5 核并行单周期 TCM-LUT（`2,932 B`）解包 `1.75 bpw` `BH-TQ1_75`；`FORBIDDEN_FP_INSN=0`，栈上限 `BRISC < 7,168 B` / `TRISC < 1,024 B`，金丝雀异常 `0/480`。 |
| **L1 暂存 SRAM** | **每核 `1,464 KB` 可用**（`180 MiB/die`, **聚合 `720 MiB`**）+ 写通 L1D `[官方规格/实测]` | 纯软件管理无缓存一致性停顿；承载 `3 × 64 KiB` 三缓冲（`MG_STAGE_ADDR`）、`896 KiB` 乒乓（`M8d-v2`）、常驻 L1 权重缓存（`M12`）与核内 `Y_L1` 输出。 |
| **硬件解包器（`UNP0/1`）** | **`Bfp8_b` (`8.50`) / `Bfp4_b` (`4.50`) / `Bfp2_b` (`2.50 bpw`)** **0 周期**硬件解码 `[官方规格/实测]` | 每 16 行条带边界动态切换混合精度而无需软件反量化指令（`BFP2_b` 有效 BF16 带宽 `9.87 TB/s`）。 |
| **矩阵引擎（FPU）** | `32×32` Tile @ `1.35 GHz`：单核 **`5.4`(`LoFi`) / `2.7`(`HiFi2`) / `1.35`(`HiFi4`) TFLOPS`**（峰值 `2,592 / 1,296 / 648 TFLOPS`） `[官方规格/实测]` | `LoFi` 加速 `QSA` Flash、`M10c` 索引器与 `MiniMax` DiT 线性层；`HiFi2` 保障 `MiniMax` SDPA（`PSNR 34.23 dB`）与 `Qwen4 BF16-F3` 精度。 |
| **向量引擎（SFPU）** | **每核 32 通道 SIMD**（共 `15,360` 通道）：`SFPLUTFP32`, `SFPSHFT`, `SFPAND`, `SFPEXP`, `SFPMUL` `[官方规格/实测]` | 执行 `BH-IQ3` 3 位查表（`~0.15 ms/L`）、`trisc_qsa_hmax8()` `strip_max`（剪枝 `89.6%+`）、`sfpu_exp_neg_64` / `sfpu_recip_16` / `O_ACC`（`5.7×`）、SwiGLU。 |
| **打包器与 `DIRECT_DMA`** | 将 Dst 寄存器写回 L1 或经 `NoC1` 直传主机 PCIe DMA `[实测]` | `BH_PF_MOE_FLAG_DIRECT_DMA` 实现 120 核并行直传（`burst_t=144`），消除 Tile-0 单核 `3 GB/s` 瓶颈。 |

---

## 模型与硬件子系统协同矩阵

| QB2 模型 | 核心物理瓶颈 | 调度的关键硬件子系统 | 实测硅片成果 |
|---|---|---|---|
| **Muse-Glimmer-1.5-30B**（`bh-muse-1k`） | 逐层 PCIe 往返（`~130 MB/die`, 78%） | 单门铃 52L+5L 片上闭环（`0.45 MB/die`）+ 8 链路 `BFP8_b` ETH 环 + 原始 BF16→RCO 硬件解包 | **KMMLU `77.78%`**, **`809.5` / `1,078.4 tok/s`**, 0-VRAM 视觉 `1.27 s` |
| **DeepSeek-V4.1-Flash 748.5B**（`bh-gsq-tp4` v6.2） | `1.5 TB` BF16 体积 + `O(T²)` CPU 索引 + `2.75 TB` PCIe Q/O | `127.40/127.50 GiB` GDDR6（`2,828 BFP2 + 12,916 TQ1_75`）+ `103 GiB` DDR5 Engram + `M10c 73.1 TFLOP/s` + Zero-PCIe `wq_b→SA→wo_chain` + `FastSlotBuf` | **`116.2 avg / 150.9 peak tok/s`**, `1M` Cold `18m42s`（`98.2%` BH 利用率）/ Warm **`129 ms`**, `0` CPU 专家 |
| **Qwen4-35B-A3B**（`tt-lab` `SC117`） | 480 线程 `sync_bar` 长尾串行（`43.85 s`）+ 120 核负载不均 | SFPU `trisc_qsa_hmax8` + 512 最小堆（`2.57 s`）+ `7,680` 均衡分块 + `1,325 MHz` DVFS + RAM/NVMe DMA 缓存 | **`448.2 avg / 668.8 peak tok/s`**, `1M` Cold **`58.35 s`** / Warm **`1.83 s`**, GSM8K **98–99%** |
| **MiniMax-H3**（`tt-dit` Arm I） | `115 GB` 多模型显存压力 + HiFi4 DiT 计算开销 | 选择性 `LoFi` Linear + `HiFi2` SDPA + `11×10` 网格调优 + 4 模型共驻与智能 VAE 淘汰 | Warm **`48.89 s`（`1.58×`）**, Cold **`48.98 s`（`2.15×`）**, `75.7 GB` 缓存, `PSNR 34.23 dB` |
