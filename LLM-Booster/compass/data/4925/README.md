# jgong5/ATOM#4925：论文三张图背后的评分数据

六个 CSV：前三个对应 issue 的三项，第 4、5 个回答 jgong5 的追问，第 6 个是看板 2026-12-24 起显示的 DSv4.1 P/D 数字。误差一律为 仿真 / 真跑 − 1（百分数）。每行写明真跑、仿真运行和仿真所在的 jgong5/ATOM commit。

| 文件 | 内容 |
|---|---|
| `item1_dsv41_1p1d_c256_6draw.csv` | DeepSeek-V4.1-Flash 1P1D c256，IRSW4-R 的 6 次抽样：TTFT P90、TPOT P90、每卡吞吐，及均值、SD、范围 |
| `item2_dsv41_8p16d_c1228.csv` | DeepSeek-V4.1-Flash 8P16D C1228（24 卡）：`one_real.py` 打印的 12 项指标，真跑值、仿真值、带符号误差 |
| `item3_per_seed_errors.csv` | 看板上每个评分格的逐 seed 误差，共 344 行（2026-12-21 补 Kimi-K3 c128、修正 c72；2026-12-23 DSv4.1 的 1P1D、2P1D、2P2D 换成当天的配置，论文用这一版） |
| `item5_trace_files.csv` | 每个评分格回放的 trace 文件（路径、sha256、大小）、真跑与仿真是否同一份字节、实际发出请求的输入长度 p50 / p90 |
| `item4_calibration_and_choice.csv` | jgong5 的追问：每个评分格的校准方式（生成设计还是记录清单，设计的 max G、VIF）、拟合输入里有没有被评分的真跑，以及「final / candidate 3 / adopted」配置是怎么选出来的、真跑有没有参与选择 |
| `item6_dsv41_pd_without_first_calls.csv` | DSv4.1 七个 P/D 点去掉 kernel 首次调用一项后的逐 seed 误差，共 43 行，列与第 3 项相同，多一列 `first_call_term`（看板 2026-12-24 起的数字） |

## 第 1 项：DSv4.1 1P1D c256，6 次抽样

- 仿真树 `7df2238af`（`wip/752-irsw4`，经 jgong5/ATOM#4480 合入为 `4ff46b140`），定律 `v2gA_h0bsq_r3kpsC`（IRSW4）。1P 点打开 `COMPASS_ROUTER_SEED_FROM_ORDER=1`（VSW），发送顺序 seed 0–5 各一次；第 0 次就是看板上的单次结果。2026-12-08 起作为 #823 Cell B 表的口径。
- 真跑 `hi c256:900`（g08，2026-11-25 04:18:54–04:53:54 UTC，录制树 `0510b4492`）。
- 6 次均值：TTFT P90 +3.2%（SD 5.7），TPOT P90 −2.6%（SD 2.6，−7.2 ~ +0.2），每卡吞吐 +0.3%（SD 0.4，−0.1 ~ +1.0）。
- 2P1D 只在 c128 评过分（3 次 VSW 抽样），见第 3 项。
- 仿真运行目录在 2026-12-11 清理 g08 磁盘时删除；评分文件仍在 g08 `/var/tmp/perzhang_cellb2/views/i4r_/`。逐次的 TTFT P90 / TPOT P90 / 吞吐误差取自 #823 所用的全精度表，与评分文件里取整后的误差列最多差 0.1 个点。

## 第 2 项：DSv4.1 8P16D C1228

- 真跑 `x8_c1228_r8`（2026-11-24；P 为 4 个 `-tp 2` 实例，在 pit2-p03-g48；D 为 4 个 `-tp 4` 实例，在 g53、g52；共 24 卡；ROCm/ATOM `5effb67d4` recipe，录制树 `9dc0ae90e`；无 ingress；Store 1574 GiB，压测前清空；c=1228，900 s）。
- 布局：P 每个实例 `-tp 2 --enable-dp-attention --enable-expert-parallel`（attention DP2，MoE EP2），max-num-seqs 64，max-num-batched-tokens 32768，`--dp-load-balance share_cache`；D 每个实例 `-tp 4 --enable-dp-attention`、不开 EP（attention DP4，MoE TP4），max-num-seqs 128，max-num-batched-tokens 1024，`least_requests`。两侧都是 fp8 KV、block 16、DSpark 5 个草稿（接受长度固定 3.51）。router 为 atomesh `--pd-disaggregation --dp-aware --prefill-policy cache_aware`。
- 定律集 `laws_r8`：P step `6ab163e889e0`、P host `73d86163b51a`、D step `35b6ec8306d3`、D host `468d72598857`，加上 r8 自己的 Store 条目、KV 链路和 P 空闲周期 0.0538 s。
- 仿真在 `f67c4e4d2`，定律只用 r8 拟合，**样本内**。
- 按 10% 线，12 项中 10 项在内；TTFT P50 −10.2%、TTFT P99 −24.6% 在外。TTFT P99 落在真跑自身的 95% 区间（−64.6% ~ +11.0%）内，尾部按这个区间评判时才是 11 / 12。
- 12 项中 concurrency 是输入，median TPOT 与 TPOT P50 是同一个量。
- 在评分 commit 上重跑这一 recipe 的 `x_c1228`（2026-12-11）在第 19 分钟因 Store 读取失败而崩溃，未评分；cell X 之后改为 12 卡的 4P8D c614（jgong5/ATOM#4311）。

## 第 3 项：逐 seed 误差

- 来源：看板 `internal.html` 的 CURVES 数据，含每格每个 seed 的仿真值和每次有效真跑的值。误差 = 该 seed 仿真值 / 该格有效真跑均值 − 1，与看板口径相同；逐格的 seed 均值与看板发布的误差全部一致（174 项，差值都在 0.05 个点以内）。
- DSv4.1 的七个 P/D 点（2026-12-23 起）用当天的配置：IRSW4 加三处修正，即 eager prefill 单独一组系数的 law `v2gA_h0bsq_r3kpsCE`、客户端发送顺序、kernel 首次调用时长表（c256 和 w1 c16 不开这张表）。1P1D 5 个点各 6 次，2P1D c128 3 次，2P2D c600 10 次（每次另抽一次 Store 摆放），共 43 行，替换原来的 39 行；IRSW4 和 i3xC 的旧行见本文件的历史版本。w1 c16 仍按用户 2026-12-08 的裁定，对 w1、w1r2、cal c16 三次真跑的均值评分；2P2D 对 c2_r3、c2_r4 两次真跑的均值评分。仿真树 `8037ae76b`（1P1D、2P1D）和 `dd787ee24`（2P2D）是本地提交，没有推送；同样的改动在 jgong5/ATOM#5478（已合入 `a1b74013f`）、#5479（已合入 `d7c0db86c`）和 #5480（按裁定关闭，不加首次调用这一项）。
- 首次调用表的大小：计时窗口里每个 P 组多算的时间，c307 平均 3.36 s（录制里是 3.91 s），r240 3.46 s（3.44 s），w1 c64 0.78 s（1.08 s）。
- 看板从 2026-12-24 起改为不计首次调用的数字（见第 6 项）；本项不变，论文用的仍是这一版。`source` 列里的两个页面已改名为 `cellB_firstcall_dashboard.html`（blob `b17764422`）和 `cellC_2p2d_firstcall_dashboard.html`（blob `edfb83385`）。
- 另加 Cell A 并行策略的 7 个配置（cellA_par），各 6 个 seed，取自 crusoe 上的 `one_real.py` 评分文件。
- `status` 列：`graded`；`work in progress`（M3.1 1P1D、Kimi-K3）；`graded; validation only`（DSv4.1 2P2D：计入评分，但从不参与拟合）；`validation only`（M3.1 1P2D）；`not accepted`（GLM-5.3 TP2）。
- commit 取自每次仿真 `summary.json` / `run.json` 的 `source_root`。以下几格没有完全对应的已推送 commit，`commit_note` 列写明：DPA4（`4b9c9f229` 加未提交的 tail_peers 补丁）、M3.1 TP4（`d8275e336` 加 host 标签修复补丁）、M3.1 TP4 + indexer CP4（本地 `b1aea52c3`，比 `d8275e336` 只多两个评分文件）、DSv4.1 1P1D、2P1D（本地 `8037ae76b`）和 2P2D（本地 `dd787ee24`）、Kimi-K3（本地 `c2ee1db10`）。看板 README 为 DPA4、DEPA2、M3.1 TP4 写的代码树不是这些仿真实际所用的树。

## 第 4 项：校准方式与配置选择（jgong5 追问）

- 没有一个格子直接用 `scripts/compass/calib/` 里的配置文件。DPA4、DEPA2、M3.1 TP4、GLM-5.3 TP4、Qwen3.8 TP1、Kimi-K3 和 cellA_par 用的是 `gen_v1.py` 生成的设计，配置是从 `calib/` 派生的本地文件；DSv4.1 1P1D / 2P1D（IRSW4）、M3.1 1P1D（K2）和 GLM-5.3 1P1D 的 P/D 部分用的是旧式记录清单；8P16D 直接用被评分的真跑拟合。
- max G 与 VIF 取自设计的 `plan.md`（录制前的干跑）和 `check_v1.py`（录制后对记录的复查），门槛为 VIF ≤ 10、decode G ≤ 1%、prefill G ≤ 2%。DPA4、M3.1 TP4、Qwen3.8 TP1、Kimi-K3、cellA_par 的 DSv4.1 TP4 和 M3.1 DEP4 都有一项没过，按例外冻结或改按 G 判定，表中逐格写明。
- 被评分的真跑作为拟合输入的：DSv4.1 P/D 当前配置的 hi c307、hi c256（首次调用表的时长还取自 r240、w1、w1r2），K2 的 4 个校准点，8P16D。
- DSv4.1 1P1D 当前配置用到的校准录制（6 卡，从 P 端服务就绪到停止）共 **323.3 分钟**。其中耗时模型 242.3 分钟：cal 91.2、hi 85.8、P 端争用补录 caladdps 52.7、P 端突发补录 addp 12.6（用于 HTTP 接收和 P 端唤醒两组参数）。另外 81.0 分钟是 2026-11-20 的两份录制：prof3802 32.0，定 Store 读写价格；w1 48.9，定 KV 链路的速率和延迟（g08 上 c64、c16 负载的较早一次录制，不是打分用的 11-25 那次 w1）。连服务启动合计约 360 分钟。三处修正没有新增录制，争用录制仍在用：law 的拷贝争用一项由 cal、hi、caladdps 的 2,248、6,149、2,655 步拟合。没有计入的是硬件微基准：网络 b12（2026-11-30，租约 36 分钟，两台机器）和单卡测量 18.3 分钟。看板写 242.3，与 M3.1 的口径一致（都不含 Store 条目和链路）。原来的 229.7 漏了 addp；内部页的 189 是 12-08 之前的旧数（cal 97 + hi 92，从启动算到退出，没有计入争用录制）。
- `graded_reals_in_choice` 列：(a) 作为拟合输入；(b) 误差用于在候选之间选择或作为验收门槛；(c) 误差只决定了要做哪些候选，选择规则只用校准数据；(d) 没有参与。只有 GLM-5.3 1P1D（candidate 3）事先登记并做到了目标真跑不参与采用；K2 直接按 12 个评分点的超线数选出。
- `confidence` 列：`files` 指已在运行目录或日志里核对；`notes` 指只来自工作笔记。

## 第 5 项：trace 文件（jgong5 追问，2026-12-21）

- 共三份文件。**F1**：`semianalysisai/cc-traces-weka-062126` 修订 23f152f6，完整长度，sha256 `29b6a19e751f…`，1,847,151,435 B，393 条 trace。**F2**：同一数据集的 256k 截断版 `cc-traces-weka-062126-256k` 修订 8fecd2fc，sha256 `e39cd2ff3eba…`，568,864,747 B。**F3**：F1 的轮换版（第 219–392 行接第 0–218 行），只用于 M3.1 K2 的校准点 calhi1。
- 只有 Qwen3.8（TP1 和 cellA_par 的 TP2 + EP2）回放 F2；其余所有评分格（含 Kimi-K3、8P16D、cellA_par 其余 6 个配置）都回放 F1。每格的真跑与仿真用同一份字节（`artifacts/workload.json` 的 `dataset_sha256` 与 393 个逐 trace 哈希一致）。
- 每次运行都拿到全部 393 条 trace（seed 42，轨迹起点 0.25–0.75），各 lane 按行序取 trace，所以实际发出的是文件开头的一段：c1 约第 0–3 行，c64 约 0–130，c256 约 0–360，c512 和高并发 P/D 点为全部。
- 设计文档的 88,768 / 204,288 正是 F2 全部 68,266 个模型请求（28,444 个顶层轮次加 39,822 个子代理内部请求）的 p50 / p90。只看 30,141 个顶层 `requests`、把 1,697 个子代理包装条目记为 0 时，p50 为 129,664。F1 全部 98,827 个请求的 p50 / p90 为 142,016 / 549,504。各格计时窗口内实际发出请求的 p50 / p90 见表。

## 第 6 项：DSv4.1 P/D 不计 kernel 首次调用（2026-12-24）

- 按 jgong5 对 jgong5/ATOM#5480 的裁定，Compass 不给 kernel 首次调用计价，看板换成去掉这一项的结果。其余与第 3 项的七个 P/D 点相同：law、发送顺序、seed、真跑、仿真树都不变，只是不打开首次调用表。
- c307、r240、w1 c64、2P1D c128、2P2D c600 重跑，共 31 次，0 次拒绝；c256 和 w1 c16 从来没有这一项，12 行与第 3 项是同一批仿真（`first_call_term` 列写明）。
- TTFT P90 的 seed 均值（括号里是第 3 项的值）：c307 +1.0（−1.3）、r240 −0.7（+2.4）、w1 c64 +4.2（+1.6）、2P1D c128 +0.8（+3.1）、2P2D c600 −5.5（−4.4）；c256 +1.2、w1 c16 +5.8 不变。差别都不超过 1.4 个标准误。
- 去掉首次调用表以后，r240、w1、w1r2 三次真跑不再给任何参数提供数值（第 4 项里括号内的说明只适用于第 3 项的配置）。
- 重跑在 mi308-21 上。仿真目录：g08 `/var/tmp/perzhang_cellb2/c2int/sims/`，名字见 `sim_run` 列。

## 第 3 项的修正（2026-12-21）

- Kimi-K3 c72：评分口径是 TTFT1（首个带 choice 的 SSE 块，LLM-Booster#835 §5）。c72（CI agg，不开 DSpark）的真跑里 TTFT1 比 aiperf 的 TTFT 短约 6%（两次真跑均值 8,236 对 8,776 ms），仿真里两者相同；原表取了 aiperf TTFT（6 个 seed 均值 −9.44%），现改为 TTFT1（−3.50%，与看板一致）。其余 Kimi 点两种定义相同。
- 补上 Kimi-K3 c128 的 6 个 seed（real2、real3，定律 `kmergeD-WL-mad8main-pw`）：TTFT1 P90 −1.57%、TPOT P90 −8.77%、每卡吞吐 +3.67%（均值）。评分文件不含 p50 与交互性指标，这几列留空。
- Kimi-K3 的校准录制：单机 8 卡，评分定律背后的录制共 411.5 分钟（含启动 512.8 分钟）；只算 step 定律的录制为 330.0 分钟。
