# Compass 仿真与实测对比

Compass 是 ATOM 推理引擎的虚拟时钟仿真器。这里放各 Cell 实测与仿真的 Prometheus 对比图，任务跟踪见 [#791](https://github.com/wuhuikx/LLM-Booster/issues/791)（按 Cell 的总计划与进度，父 issue [#592](https://github.com/wuhuikx/LLM-Booster/issues/592)）。

## 页面一览

- **Compass 产品页（对外介绍，草稿，12-30 起，12-31 改成四页，01-01 加到 18 个案例、「如何使用」改简单）：<https://wuhuikx.github.io/LLM-Booster/compass/landing/>**，默认英文，[中文版](https://wuhuikx.github.io/LLM-Booster/compass/landing/?lang=zh)。①「介绍」：首屏是三条帕累托曲线（真机实测、仿真优化、roofline）加其他仿真实验的散点，下面依次是一台 CPU 服务器同时能跑多少组、完整时间线、74 个评分点的误差和原理；②[「性能」](https://wuhuikx.github.io/LLM-Booster/compass/landing/performance.html)：五个模型的全部公开结果和配置寻优；③[「案例」](https://wuhuikx.github.io/LLM-Booster/compass/landing/cases.html)：18 个仿真寻优案例，写明收益、代价和有没有上过真机；④[「如何使用」](https://wuhuikx.github.io/LLM-Booster/compass/landing/start.html)：三步就能开始（加入 agent-ant 群组、发 recipe 和目标、收方案），旁边是一段示例对话，不写具体细节。草稿期间设了 `noindex`，看板里没有入口。**维护：** 数据是 12-27 的 `5b47d06f` 的快照，不会自动更新；看板更新后在 `landing/` 目录里按 `build_data.pl`、`build_search.pl`、`build_timeline.pl` 文件头的用法重新生成 `data.js`、`search.js`、`timeline.js`，再把四个页面里的 `?v=` 换成新编号。手写、要一起核对的有：「71 / 74」和三个未达标点的说明、「同时 10 组、112 核」和真机与仿真的时间对比（取自本文件的 2P2D 一节和校准时间表）、案例正文、页脚日期，以及两个不在公开看板上的案例（`cases.html` 的 `OWN_RUNS`）：「prefill 排队」是同样两台服务器上各一小时的真机和 4 次仿真的平均；「decode 拆分」的「原来」是 InferenceX 公开的 64 会话结果，「改成」是我们自己的一小时真机，预测来自快速规划模型，这种布局还没有用完整的 Compass 仿真跑过。**roofline 里的估计值：** DeepSeek-V4.1-Flash 没有算过 prefill 用 2 张卡的 roofline，`base.js` 的 `C.limits` 按 4 张卡的结果折算了 64 个会话以内的点，图例写明「部分是估计值」，算出来以后换掉；MiniMax-M3.1-Flash 的 roofline 只算到 128 个会话，更高负载在图上留白。「decode 拆分」的真机结果（每个用户 605、每卡 55.3k token/秒）落在首页 roofline 之外，因为 roofline 没有算过这种布局，所以图上写的是「这些布局的硬件上限」。
- **Compass 看板（给用户看，InferenceX 格式）：<https://wuhuikx.github.io/LLM-Booster/compass/index.html>**（12-07 起分成用户页和内部参考页两个文件，圣诞版外观）。四个标签页：①「推理性能」（默认）：MI355X 上同一部署、同一负载的真跑（实线）、Compass 仿真（虚线）和 step roofline（点线）的吞吐–延迟曲线；横轴、纵轴只用 InferenceX 也有的指标（横轴：P90 / 中位交互性、P90 首 token 延迟、中位端到端延迟；纵轴：每卡 Token 吞吐，MiniMax-M3.1 1P1D / 1P2D 另有每卡输出 Token 吞吐），可用开关切换对数坐标（12-08 起这一页不再有勾选框，「对数」「帕累托前沿」都是开关）；默认只突出两条帕累托前沿（12-10 起：Compass 仿真一条虚线，在全部仿真点里算；step roofline 一条点线，在全部 roofline 点里算，roofline 打开时才有；真跑不再单独画前沿，和其它曲线一样变淡；同一个配置和并发只标一次，先仿真、再 roofline。12-08 起：所有配置的曲线变淡到 20%，前沿线上的点保留各自配置的颜色和点型，不加圆圈；12-09 起每个前沿点旁标出它的配置和并发，如「3P1D（DEP2+DEP8） · c=1280」，标签先找不压任何内容的位置，找不到时可以压在变淡的曲线上（字带底色描边），离点较远时加一条细引线，实在放不下只写「c=…」；关掉「帕累托前沿」开关可显示全部曲线，链接加 `par=0`）；悬停看数值（与 InferenceX 的悬停框同一布局），点击看这个点的完整信息。图右侧是部署配置图例兼筛选栏（12-08 起取代「部署配置」下拉框和图下的数据表；12-08 晚起去掉勾选框，交互和「配置寻优」的图例一样）：默认画出全部部署配置；点击某个配置，它的曲线（真跑、仿真、roofline）不再变淡，其余曲线变淡；和「配置寻优」一样一次只突出一个（点另一个就换过去，再点取消，链接加 `hi=…`），色块为圆点，隐藏的配置是空心圆；Alt/⌘+点击隐藏或显示，隐藏的排到列表最后；「重置筛选」恢复默认（全部显示、不突出；没有改动时灰显）；悬停配置临时突出它的曲线；每行只写配置主名（如 DPA4、DEPA2、1P1D（DEP2+DEP8）、TP4），不写详细说明，也不分组（12-08 起；DeepSeek-V4.1-Flash 15 行），step roofline 只用图上方的总开关整体显示或隐藏（12-08 起去掉每行的 roofline 勾选）。图上方有 step roofline 总开关（显示或隐藏所有已选配置的 roofline，DeepSeek-V4.1-Flash 默认 5 条），以及导出 CSV、复制链接。MiniMax-M3.1-Flash 默认纵轴是每卡输出 Token 吞吐（1P1D / 1P2D 的真跑只发布了这一项；TP4 的输出吞吐由同一批记录重算，12-08）。②「精度和效率」（原「更多细节」）：精度一览、仿真效率和校准与拟合时间。校准与拟合时间（12-08 按各记录的实际时间重算）只列 GPU 上的校准录制和 CPU 上的拟合，不含录前准备、JIT 预热和重录；DSv4.1 1P1D / 2P1D 改按服务运行时间计并补上 P 端争用补录（当时记为 229.7 分钟；12-23 再补上 P 端突发补录，更正为 242.3 分钟，定 Store 价格和 KV 链路的两份更早录制共 81.0 分钟未计入），P、D 两端的模型都用这组录制拟合（原注「复用单机 DPA4」有误）；新增 M3.1 1P1D（基础校准 69.3 + 为修高并发误差补录的 5 段 165.7；拟合 20.0 分钟，12-08 补：模型由多步拟合叠加，原日志只有结束时间，按原命令、原输入在 g08 CPU 上逐步重跑计时，结果与所用模型一致——P、D 两端 step / host 5.9、KV 调用模型 13.3（含基础模型选择 12.1）、Store 写入相关 0.9，Store 条目和链路两项未计入）。时间是墙钟分钟，不乘卡数；内部参考页的「校准开销」里，DSv4.1 1P1D 已在 12-23 改成同一个数，其余还是旧数。③「配置寻优」（12-08 新增）：「P/D部署+并行策略寻优」，即 step roofline 布局搜索看板（每种 P/D 部署和并行布局一条并发曲线，标出帕累托前沿），用和「推理性能」一样的模型切换；DeepSeek-V4.1-Flash（R1–R8，c1–c1024）；12-10 起加上 MiniMax-M3.1-Flash（M1–M5，c1–c256）、GLM-5.3-Flash（G1–G3、G6，c1–c512）、Qwen3.8-Flash-Next（Q0–Q5，c1–c512）和 Kimi-K3（K1–K4，c1–c256）的布局搜索，图上和图例里用各自的布局简称，每个模型附 4 条结论（数字由生成脚本逐条对数据核对）。④「成功案例」（原「场景落地」，12-08 改名；12-09 起排在「配置寻优」右边）（12-08 新增，原「推理性能」图下的 P/D 配比寻优卡片）：「DeepSeek-V4.1-Flash 使用仿真推荐配置，吞吐提升 20%」（原题「DeepSeek-V4.1-Flash · P/D 分离仿真配置寻优」）（c32 / c64 换并行形状和 P/D 配比；c512 / c768 / c1280 形状不变，只改 P/D 个数）先放各并发的图，再统一列出寻优结果表；以 ATOM 公开的部署配置为 baseline（页面不再写 recipe）。图上所有点（仿真和真跑）都按相对仿真 baseline 的百分比画（12-08 起；仿真 baseline 在原点，真跑 baseline 落在它的实际偏差处，空心 = 仿真、实心 = 真跑），一张图同时看两件事：寻优提升是 baseline 到推荐配置的箭头（虚线 = 仿真预测、实线 = 真跑实测，两支箭头方向和长度一致 = 仿真找对了配置）；仿真准确性是同一配置仿真点和真跑点之间的点线（长度 = 仿真误差）。c32 / c64（换形状，提升约 20%）两张图一个刻度，c512 / c768 / c1280（只改配比，提升几个百分点）三张图一个刻度。图上方两块指标：各并发仿真和真跑的每卡吞吐提升、8 对有真跑的配置里仿真误差的最大值（吞吐 6.1%、交互性 7.2%，都在 10% 以内）。图下两张表：「寻优提升：仿真预测 vs 真跑实测」和「仿真准确性：同一配置的仿真相对真跑」（✓ / ! / ✕ 标误差档；c768 / c1280 的真跑有 Mooncake Store 读取失败，TTFT 误差标 * 不计入精度）。绝对值在悬停和「全部数据点」表里；TTFT 变化到 2 倍以上时写成倍数。另有「MiniMax-M3.1-Flash · 1P1D仿真推荐不同并发下的最佳配置」（advice；原题「MiniMax-M3.1-Flash · 1P1D decode 仿真配置寻优」，12-10 改名）。12-09 起另有「MiniMax-M3.1-Flash 1P2D · 仿真找到系统瓶颈」卡片（`PD.cards.m31cap`）：三张图依次是当前系统的仿真与真跑对齐、系统解决 Store 加载争用与 P→D 发送瓶颈后的 Store 容量 × 并发、每池 1152 GiB 时再加速 Store 加载链路与 prefill 计算；数据和推导见 wuhuikx/LLM-Booster#841。全部候选形状、初筛点和 step roofline 布局搜索演示在内部参考页链接的「用户页完整版」快照 index_full.html 里。旧链接（`#v=…`、`#t=acc`、`#t=cal`、`#t=pages`）会自动转到内部参考页的同一位置。
  - **语言（12-25 起）：默认英文，页头的「EN | 中文」可以切换。** 浏览器会记住选择；中文视图的链接带 `lang=zh`，链接里写了 `lang=zh` 或 `lang=en` 时以链接为准。中文视图的文字没有变，只是点击后的详情框加宽到能放下全部五列。**维护：** 页面代码里的文字写成 `tr('中文', 'English')`；数据行（`DATA`、`CURVES`、`META`、`PD`、`ROOF_LAYOUTS`）仍然只写中文，对应的英文放在 `EN` 这一行，按中文原文查找。只改数字时，英文会自动换上新数字（日期、「万」这类两种语言写法不同的句子除外）；新写或改了措辞的中文要在 `EN` 里补一条英文，否则英文视图在那一处显示中文原文。
- **Compass 看板 · 内部参考（给团队看）：<https://wuhuikx.github.io/LLM-Booster/compass/internal.html>**：原总入口的全部内容——推理性能（含 seed 范围、真跑依据和评分表误差）、精度表（#823 全表）、校准开销、详细页面（每个配置的说明和交互看板）——同样的圣诞版外观；页头列出内部分析页：用户页完整版（12-08 快照）、step roofline 对比、M3.1 1P1D kernel 优化到位对比、DSv4.1 PD c32 / c64 配置寻优与留出点 Prometheus 对比、M3.1 1P1D advice 并行寻优与 HP Prometheus 对比。
- **统一看板（所有配置，可切换）：<https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html>**，见下一节。
- 详细页（每个配置单独一页，含旧定律的对照曲线）：[DSv4.1 DPA4](https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_dpa4_dashboard.html) · [DSv4.1 DEPA2](https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_depa2_dashboard.html) · [DSv4.1 1P1D / 2P1D](https://wuhuikx.github.io/LLM-Booster/compass/cellB_dashboard.html)（12-23 计入 kernel 首次调用的一版，论文用：[cellB_firstcall_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellB_firstcall_dashboard.html)；旧配置 IRSW4：[cellB_irsw4_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellB_irsw4_dashboard.html)；r3k：[cellB_r3k_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellB_r3k_dashboard.html)） · [M3.1 TP4](https://wuhuikx.github.io/LLM-Booster/compass/m31_cellA_dashboard.html)
- DSv4.1 两机 2P2D 检验页（只做检验，不参与拟合）：[2P2D c600，当前配置，对两次真跑](https://wuhuikx.github.io/LLM-Booster/compass/cellC_2p2d_test_dashboard.html)（12-23 计入首次调用的一版，论文用：[cellC_2p2d_firstcall_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellC_2p2d_firstcall_dashboard.html)；更早的 i3xC：[cellC_2p2d_i3xc_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellC_2p2d_i3xc_dashboard.html)），见「DSv4.1 两机 2P2D 检验」一节。
- GLM-5.3-Flash 与 qwen3.8 flash（每个配置单独一页，没有并进统一看板）：[GLM-5.3-Flash Cell A](https://wuhuikx.github.io/LLM-Booster/compass/glm53_cellA_dashboard.html) · [GLM-5.3-Flash Cell B（1P1D）](https://wuhuikx.github.io/LLM-Booster/compass/glm53_cellB_dashboard.html) · [qwen3.8 flash Cell A](https://wuhuikx.github.io/LLM-Booster/compass/qwen38_cellA_dashboard.html) · [qwen3.8 flash Cell B（1P1D，仅仿真）](https://wuhuikx.github.io/LLM-Booster/compass/qwen38_cellB_simonly_dashboard.html)，见「GLM-5.3-Flash 与 qwen3.8 flash」一节。
- Kimi-K3 TP8 + DCP8（单机，单独一页，不是 Kimi-K3.1）：[Kimi-K3 TP8 + DCP8](https://wuhuikx.github.io/LLM-Booster/compass/kimik3_cellA_dashboard.html)，各并发的状态见「Kimi-K3 TP8 + DCP8」一节。
- Cell A 并行策略（cellA_par，12-04 起）：7 个已有结果的配置（DSv4.1 TP4 / DEP4、M3.1 TP4 + indexer CP4 / DEP4、GLM-5.3 TP8 / TP2、qwen3.8 TP2 + EP2）在用户页「推理性能」右侧图例里（12-08 起不分组、默认显示）和内部参考页的精度表里，见「Cell A 并行策略（cellA_par，12-04 起）」一节。
- advice 并行寻优结果页：[MiniMax-M3.1-Flash 1P1D，decode A（TP4 + indexer CP）对 B（DEP4）](https://wuhuikx.github.io/LLM-Booster/compass/m31_1p1d_advice_dashboard.html)，见「MiniMax-M3.1-Flash 1P1D：advice 并行寻优」一节。
- kernel 优化到位对比页：[MiniMax-M3.1-Flash 1P1D，step roofline 对 step-linear 和真跑](https://wuhuikx.github.io/LLM-Booster/compass/m31_1p1d_roofline_compare.html)，见「MiniMax-M3.1-Flash 1P1D：kernel 优化到位后的并行配置选择」一节。
- MiniMax-M3.1-Flash 1P1D 采用配置 HP（12-27）的 Prometheus 真跑 / 仿真对比页：[12 个评分点（8 个目标点、4 个校准点）](https://wuhuikx.github.io/LLM-Booster/compass/m31_1p1d_hp_prom.html)，真跑为录制时的 CI 采集，其中 calhi1、c120、c128、c140、c160 是 2026-12-24、12-25 用修好的录制工具重录的（旧录制让 P 的进程停顿，见 jgong5/ATOM#5477、jgong5/ATOM#5523），c160 有 5 次；仿真按仿真时钟重新渲染，c120 的仿真和真跑一样接在 c160 之后；两机 1P2D c240 无 Prometheus 采集。精度表（HP 与旧配置 K2、COMBO4D 对照）在总入口的「精度表」标签页。旧配置 K2 的对比页（对旧真跑）仍在 [m31_1p1d_k2_prom.html](https://wuhuikx.github.io/LLM-Booster/compass/m31_1p1d_k2_prom.html)。
- step roofline 对比页（#791 配置只换 step 定价，5 个模型）：[DeepSeek-V4.1-Flash、MiniMax-M3.1-Flash、GLM-5.3-Flash、Qwen3.8-Flash-Next、Kimi-K3](https://wuhuikx.github.io/LLM-Booster/compass/roofline_791.html)，见「Step roofline：#791 配置只换 step 定价」一节。结论：只用 roofline 时 TPOT P90 在大多数点偏快 20–85%，三项都在 10% 内的点从 55 / 61 降到 5 / 61。
- DSv4.1 PD c32 / c64 配置寻优页（最终报告，含同节点对真机验证）：[DeepSeek-V4.1-Flash PD，c32 与 c64 换并行形状与 P/D 配比](https://wuhuikx.github.io/LLM-Booster/compass/dsv41_pd_c32c64_search.html)。结论：两个并发下 recipe 都不是最优，P 从 DEP4 缩到 DEP2（12 → 10 GPU）总吞吐不变，每 GPU 吞吐约 +20%；真机同节点对确认两个并发 y 约 +20%（c32 +20.1%，c64 +19.8%），x 与 recipe 持平（实测波动内），总吞吐与 E2E P90 不变，代价是 TTFT P90 高 4–11%。页面里有全部配置的 TTFT / ITL / E2E P90、总吞吐、输出吞吐与前缀命中率。4 个留出点的 Prometheus 实测对仿真：[对比页](https://wuhuikx.github.io/LLM-Booster/compass/dsv41_pd_c32c64_prom.html)。
- 旧的多配置页（样本内定律）：[dashboard_v0_insample.html](https://wuhuikx.github.io/LLM-Booster/compass/dashboard_v0_insample.html)，见「旧多配置看板」一节。

## 统一看板（所有配置，按模型 / 部署方式 / 配置 / 并发切换）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html>**

直接打开即可，不需要登录。

- **页面结构：** 顶部依次选模型、部署方式（PD 分离 / aggregated 即单机 PD 混合）、配置、并发。最上面的总览给出所有配置 × 并发的误差热力图；下面是选中配置的误差矩阵、逐请求表和面板曲线（实线实测，虚线仿真）。误差 = 仿真 / 实测 − 1。地址栏 `#` 后面记录当前的选择，复制链接即可直接打开同一个配置和并发。
- **收录的配置：** 每个配置只放最终定律的仿真；旧定律的对照曲线在各自的详细页里。

  | 模型 | 配置（直达链接） | 定律与仿真 | 并发 | 详细页 |
  |---|---|---|---|---|
  | DeepSeek-V4.1-Flash | [DPA4（attention DP4，MoE TP4）](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=DeepSeek-V4.1-Flash&dep=aggregated&par=DPA4%EF%BC%88attention+DP4%EF%BC%8CMoE+TP4%EF%BC%89+%C2%B7+law+hcT6PF_hkbc&c=128) | `hcT6PF_hkbc`，6 个 seed（c=1、8 为 3 个）；只用有效实测，c=8、64、512 对 real2 | 1 / 8 / 32 / 64 / 128 / 256 / 512 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_dpa4_dashboard.html) |
  | DeepSeek-V4.1-Flash | [DPA4（attention DP4，MoE TP4）· 其余有效实测（c32、c128、c256 对 real2，c64、c512 对 real3）](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=DeepSeek-V4.1-Flash&dep=aggregated&par=DPA4%EF%BC%88attention+DP4%EF%BC%8CMoE+TP4%EF%BC%89%EF%BC%88c32%E3%80%81c128%E3%80%81c256+%E5%AF%B9+real2%EF%BC%8Cc64%E3%80%81c512+%E5%AF%B9+real3%EF%BC%89%C2%B7+law+hcT6PF_hkbc&c=256) | `hcT6PF_hkbc`，6 个 seed；c=32、128、256 对 real2，c=64、512 对 real3 | 32 / 64 / 128 / 256 / 512 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_dpa4_dashboard.html) |
  | DeepSeek-V4.1-Flash | [DEPA2（attention DP2 + EP2，MoRI）](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=DeepSeek-V4.1-Flash&dep=aggregated&par=DEPA2%EF%BC%88attention+DP2+%2B+EP2%EF%BC%8CMoRI%EF%BC%89+%C2%B7+law+de2PbPMf1PLFBL_hkb&c=128) | `de2PbPMf1PLFBL_hkb`，最终配置 PLF+BL，6 个 seed（c=1 确定性，1 个）；只用有效实测 | 1 / 8 / 32 / 64 / 128 / 256 / 512 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_depa2_dashboard.html) |
  | DeepSeek-V4.1-Flash | [DEPA2（attention DP2 + EP2，MoRI）· real2 组（c1、c32、c64、c128、c512）](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=DeepSeek-V4.1-Flash&dep=aggregated&par=DEPA2%EF%BC%88attention+DP2+%2B+EP2%EF%BC%8CMoRI%EF%BC%89%EF%BC%88c1%E3%80%81c32%E3%80%81c64%E3%80%81c128%E3%80%81c512+%E5%AF%B9+real2%EF%BC%89%C2%B7+law+de2PbPMf1PLFBL_hkb&c=128) | `de2PbPMf1PLFBL_hkb`，最终配置 PLF+BL，6 个 seed（c=1 确定性，1 个）；c=1、32、64、128、512 对 real2 | 1 / 32 / 64 / 128 / 512 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_depa2_dashboard.html) |
  | DeepSeek-V4.1-Flash | [DEPA2（attention DP2 + EP2，MoRI）· real3 组（c32、c64、c512）](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=DeepSeek-V4.1-Flash&dep=aggregated&par=DEPA2%EF%BC%88attention+DP2+%2B+EP2%EF%BC%8CMoRI%EF%BC%89%EF%BC%88c32%E3%80%81c64%E3%80%81c512+%E5%AF%B9+real3%EF%BC%89%C2%B7+law+de2PbPMf1PLFBL_hkb&c=512) | `de2PbPMf1PLFBL_hkb`，最终配置 PLF+BL，6 个 seed；c=32、64、512 对 real3 | 32 / 64 / 512 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_depa2_dashboard.html) |
  | DeepSeek-V4.1-Flash | [1P1D（P DEPA2 + D DPA4）](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=DeepSeek-V4.1-Flash&dep=pd&par=1P1D%EF%BC%88P+DEPA2+%2B+D+DPA4%EF%BC%89%C2%B7+law+v2gA_h0bsq_r3k&c=240) | `v2gA_h0bsq_r3k`，标准顺序 + seed 1–5 | 16 / 64 / 240 / 256 / 307 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/cellB_dashboard.html) |
  | DeepSeek-V4.1-Flash | [1P1D（P DEPA2 + D DPA4）· c16 对 w1r2](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=DeepSeek-V4.1-Flash&dep=pd&par=1P1D%EF%BC%88P+DEPA2+%2B+D+DPA4%EF%BC%89%EF%BC%88c16+%E5%AF%B9+w1r2%EF%BC%89%C2%B7+law+v2gA_h0bsq_r3k&c=16) | `v2gA_h0bsq_r3k`，标准顺序 + seed 1–5；c=16 对第二条目标真跑 w1r2 | 16 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/cellB_dashboard.html) |
  | DeepSeek-V4.1-Flash | [2P1D（2 × P DEPA2 + D DPA4）](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=DeepSeek-V4.1-Flash&dep=pd&par=2P1D%EF%BC%882+%C3%97+P+DEPA2+%2B+D+DPA4%EF%BC%89%C2%B7+law+v2gA_h0bsq_r3k&c=128) | `v2gA_h0bsq_r3k`，标准顺序 + seed 1–5；对重录的 r2p1d2 | 128 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/cellB_dashboard.html) |
  | MiniMax-M3.1-Flash | [TP4（NVFP4 KV，AK-MoE，06d AgentX 的 D 配置）](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=MiniMax-M3.1-Flash&dep=aggregated&par=TP4%EF%BC%88NVFP4+KV%EF%BC%8CAK-MoE%EF%BC%8C06d+AgentX+%E7%9A%84+D+%E9%85%8D%E7%BD%AE%EF%BC%89%C2%B7+law+v2MFS_hkbx&c=128) | `v2MFS_hkbx`，定稿；c=1、8 为 3 个 seed，c=32–128 为 6 个，c=256 为 4 个慢 basin seed；c=512 取消 | 1 / 8 / 32 / 64 / 128 / 256 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/m31_cellA_dashboard.html) |
  | MiniMax-M3.1-Flash | [TP4（06d D）· 其余有效实测：c128 对 real2.jit1，c256 对 real2](https://wuhuikx.github.io/LLM-Booster/compass/dashboard.html#model=MiniMax-M3.1-Flash&dep=aggregated&par=TP4%EF%BC%88NVFP4+KV%EF%BC%8CAK-MoE%EF%BC%8C06d+D%EF%BC%89%C2%B7+%E5%85%B6%E4%BD%99%E6%9C%89%E6%95%88%E5%AE%9E%E6%B5%8B%EF%BC%9Ac128+%E5%AF%B9+real2.jit1%EF%BC%8Cc256+%E5%AF%B9+real2+%C2%B7+law+v2MFS_hkbx&c=256) | `v2MFS_hkbx`，c=128 为 6 个 seed，c=256 为 4 个慢 basin seed | 128 / 256 | [详细页](https://wuhuikx.github.io/LLM-Booster/compass/m31_cellA_dashboard.html) |

- **没有收录：**
  - Cell C（4P4D C1228）：旧结果的仿真用的是这次实测自己拟合的定律（样本内）。Cell C 只用来检验多 P 多 D 的精度，真实数据不参与拟合，所以没有放进来；旧页面保留在下一节。DSv4.1 2P2D 的检验单独成页，见「Cell C：DSv4.1 2P2D 检验」一节。
  - MiniMax-M3.1-Flash 的 Cell B（单机 1P1D，配置 HP，用户 12-27 采用）和 Cell C（两机 1P2D）已有目标点和评分，暂不放进本页；精度表和状态见总入口页，Prometheus 对比见上面的 HP 对比页，进度见 [#868](https://github.com/wuhuikx/LLM-Booster/issues/868)。GLM-5.3-Flash、qwen3.8 flash 每个配置单独一页（见「GLM-5.3-Flash 与 qwen3.8 flash」一节），没有并进本页，因为本页已有 45 MB。Kimi-K3.1 已移交其它集群（[#835](https://github.com/wuhuikx/LLM-Booster/issues/835)）；Kimi-K3 按 ROCm/ATOM CI 与 recipe 的配置重做，Cell A 单独一页（见「Kimi-K3 TP8 + DCP8」一节）。进度见 [#791](https://github.com/wuhuikx/LLM-Booster/issues/791)。
- **生成方式：** g08 上建一个只放符号链接的扫描目录 `/var/tmp/perzhang_compass/dash_unified/`（布局同下），再用 jgong5/ATOM `752/dev` 的 `scripts/compass/compare_dashboard.py --scan` 生成本页；脚本为 g08 上的 `~perzhang/pz_snap/i791_task_1126/unified_dash.sh`，在 `perzhang_cellb2_cpu` 容器里运行（需要 Python 3.11+，且要同时挂载 Cell A 和 Cell B 的数据目录）。新配置按目录约定放进扫描目录、重跑脚本，就会出现在页面上： 2026-11-30 起脚本为 `~/agent_scratch/dash1130/unified_dash_1130.sh`（DEPA2 换成 PLF+BL、Cell B 换成 `v2gA_h0bsq_r3k`、DPA4 补上 c=128 的 real2）。

  ```
  ROOT/<模型>/<pd|aggregated>/<配置>/c<并发>/
      real/  prom/report-data.json  sims/<label>/prometheus.json  [one_real.txt]  [cell.json]
  ```

## 旧多配置看板（样本内定律，11-25 之前）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/dashboard_v0_insample.html>**

直接打开即可，不需要登录。

- **页面结构：** 顶部依次选模型（下拉）、部署方式（PD 分离 / aggregated）、并行配置（下拉）、并发。最上面的总览给出所有配置 × 并发的误差热力图，选一个指标（逐请求的 TTFT / TPOT / 吞吐，或任一 Prometheus 面板）即可横向比较；下面是选中配置的误差矩阵、逐请求表和面板曲线（实线实测，虚线仿真）。误差 = 仿真 / 实测 − 1。
- **当前数据：** 两个并行配置，都是 DeepSeek-V4.1-Flash PD 分离、Mooncake Store 开。每档只展示一条仿真，记作 sim：标准发送顺序（不设发送顺序种子）的那次运行；仿真都用该档自身记录拟合的定律（in-sample）。

  **1P1D（P TP2 EP2，D TP4）**：pit2-p03-g27，c = 1 / 8 / 32 / 64 / 128，每档 1800 s agentic 实跑。

  | 指标（sim） | c=1 | c=8 | c=32 | c=64 | c=128 |
  |---|--:|--:|--:|--:|--:|
  | TTFT P50 | −7.0% | −1.7% | −2.8% | −3.7% | −6.2% |
  | TPOT P50 | 0.0% | −0.5% | −0.7% | −1.0% | −1.1% |
  | 吞吐/卡 | +0.6% | +0.1% | +0.6% | 0.0% | +0.5% |

  **4P4D，即 8P16D（P TP2 DPA2 EP2，D TP4 DPA4 NoEP）**：按 ROCm/ATOM recipe `5effb67d` 的 C1228 配置（P、D 各 4 个实例，D 的 MoE 不开 EP），代码为该 recipe 合入 `dsv41/dev`。P 在 pit2-p03-g48，D 在 g53 和 g52；不经 ingress；Mooncake Store 挂满 1574 GiB，压测前清空。c = 1228，900 s agentic 实跑，所以这一格按 0–900 s 计分（`cell.json` 的 `window_s`）。

  | 指标（sim） | TTFT P50 | TTFT P90 | TPOT P50 | TPOT P90 | E2E P50 | 吞吐/卡 |
  |---|--:|--:|--:|--:|--:|--:|
  | c=1228 | −10.2% | +1.7% | −6.1% | −2.9% | −4.6% | +2.4% |

  这一格偏差最大的面板是 D 接收 KV 的等待（P90 −72%）、Decode TTFT P90（−38%）和 D 排队时间 P90（−33%）：P→D 的 KV 传输尾延迟被低估。分析和用 1P1D 定律外推的对照见 [#745](https://github.com/wuhuikx/LLM-Booster/issues/745#issuecomment-7140337948)。

  PD 部署的仿真报告不含 mesh 入口的 Overall TTFT 面板，所以总览里该面板指标为空；端到端 TTFT 请看逐请求的 TTFT 指标。
- **生成方式：** jgong5/ATOM `scripts/compass/compare_dashboard.py` 的多配置版本，见 [jgong5/ATOM#3939](https://github.com/jgong5/ATOM/pull/3939)（尚未合入；合入前请用该 PR 的分支 `compass/dashboard-multi-config` 生成，`dsv41/dev` 上的旧版不支持 `--scan` 和多配置）。新结果按目录约定放好即可自动出现在页面上，不用手写清单：

  ```
  ROOT/<模型>/<pd|aggregated>/<并行配置>/c<并发>/
      real/  prom/report-data.json  sims/<label>/prometheus.json  [one_real.txt]  [cell.json]
  ```

  `python3 scripts/compass/compare_dashboard.py --scan ROOT --out dashboard.html`（这一页 11-26 起改名为 `dashboard_v0_insample.html`，`dashboard.html` 现在是上面的统一看板）。每个 cell 只放一个仿真目录 `sims/sim/`（标准发送顺序）。计分时长和页面窗口（默认 1800 s）不同的 cell，在 `cell.json` 里写 `window_s`。

  该页面由 `python3 scripts/compass/compare_dashboard.py /share_nfs/xingjche/compass_dashboard/1p1d_sweep_sim/manifest.json --scan /share_nfs/xingjche/x8p16d/dash_pub --title 'Compass · DeepSeek-V4.1-Flash 真实 vs 仿真' --out dashboard.html` 生成（jgong5/ATOM#3939 的分支，`27eade350`）。

## 使用仿真前的一次性工作（校准 + 拟合）

每个配置要先录校准、拟合出 law，之后每个新的并发点只需仿真。下表单位为分钟，GPU 部分的口径与各表的"真跑耗时"相同。

| 配置（用卡） | 录前准备（GPU） | 校准录制（GPU） | 拟合（CPU） | **合计** | 选 law（CPU，另计） | 全部并发真跑合计 | 全部并发仿真合计（每点 1 个 seed） |
|---|--:|--:|--:|--:|--:|--:|--:|
| DSv4.1 DPA4 `hcT6PF_hkbc`（4 卡） | 48.8 | 45.1（6 段） | 16.1 | **110.0** | 69 | 315.7（7 点） | 165.0 |
| DSv4.1 DEPA2 `de2PbPMf1PLFBL_hkb`（PLF+BL，参数即 `de2PbPMf1_hkb`；2 卡） | 35.0 | 52.4（2 段） | 5.7 | **93.1** | 64 | 536.5（7 点） | 66.9 |
| M3.1 `v2MFS_hkbx`（4 卡） | 57.5 | 28.6（1 段） | 0.9 | **87.0** | 10 | 562.4（6 点） | 52.6 |

- DEPA2 的最终配置 PLF+BL 不重拟合，一次性工作不变；表中「全部并发仿真合计」是原 law 的耗时，PLF+BL 的逐点耗时见 DEPA2 一节。
- **录前准备**：内存读数、c8 冒烟、设备测量。DSv4.1 两个配置共用 11-18 的同一次设备测量（18.3 分钟），两边都计入；去掉它，两者合计分别为 91.7 和 74.8 分钟。
- **校准录制**：DPA4 为 cal 17.5、add1 6.9、add2 3.9、add3 5.2、addPM 5.6、addHit 6.0；DEPA2 为 cal 36.8、add1 15.6；M3.1 为 cal 28.6。
- **拟合**：最终 law 的 step law 与 host law 拟合，含重拟合（DEPA2 的 PM 重拟合、M3.1 的 hkbx 重拟合）。DPA4 的 step law 拟合最慢，为 938 s。
- **选 law**：按 [#739](https://github.com/wuhuikx/LLM-Booster/issues/739) 比较候选 law 的拟合与留一段打分，记为并行作业的实际经过时间，只算最后一轮。DPA4 算上所有轮次为 193 分钟。
- **未计入**：
  - 作废重录的校准：DPA4 47、M3.1 79 GPU 分钟。
  - 排查用的租约。
  - 校准设计与空跑：2–6 分钟 CPU。
  - 服务启动时间：加上后三者合计分别为 156、110、96 分钟。
- 拟合和选 law 都在共享的 g08 上做，负载没有记录。
- 明细与来源：`~/agent_scratch/752/fix1126/prework/PREWORK.md`。

## Cell A v1：单机 DPA4-EP4（DeepSeek-V4.1-Flash）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/cellA_dashboard.html>**

直接打开即可，不需要登录。

- **对象：** DeepSeek-V4.1-Flash，MI355X 单机 4 卡，DPA4-EP4（4 个 DP attention rank + 专家并行），MTP 投机解码（5 个 draft，强制接受长度 3.51），bf16 KV，decode CUDA graph 档位 1–64，max-num-seqs 64。
- **实测：** 每个并发（c = 1 / 8 / 32 / 64 / 128 / 256 / 512）一次预热后的 30 min agentic 多轮真跑，aiperf 窗口相同。c=512 超过容量（64 条 × 4 rank），以吞吐和 P90 为主看。
- **仿真：** Compass 用同一负载、同一请求序列（发送顺序 seed 0）。实线是实测，虚线是仿真，横轴是从第一个正式请求开始的分钟数，取 1800 s 计分窗口。仿真代码为上游 jgong5/ATOM `dsv41/dev` 2fdaae22（含 #3742 突发接收顺序修复）加本地校准提交，digest 与实测一致。
- **定律，即当前最优方案：理论构造的校准负载 + PG2 定律。**
  - 在真机上录一份校准记录，共 11 段客户端，32 GPU min；只用这份记录拟合，拟合 0.8 min。
  - decode 为 F1：高档位按全组真实 MoE token 计价。
  - prefill 为 PG2：增加 token graph 分桶的 `gather_rows` 列。
  - host law 用平稳段和 decode drain 窗口拟合。
  - 校准方法详解：[#739](https://github.com/wuhuikx/LLM-Booster/issues/739)；优化全过程：[#666 评论](https://github.com/wuhuikx/LLM-Booster/issues/666#issuecomment-7093204062)。

主要看 P90、吞吐和前缀命中率；P50、P99 是次要指标，在汇总表里排在后面并淡化显示。误差 = 仿真 / 实测 − 1（发送顺序 seed 0）。

| 指标 | c=1 | c=8 | c=32 | c=64 | c=128 | c=256 | c=512 |
|---|--:|--:|--:|--:|--:|--:|--:|
| TTFT P90 | +0.4% | −2.5% | −4.7% | +1.2% | +12.5% | −3.3% | −0.0% |
| TPOT P90 | −1.8% | −4.8% | +1.0% | −12.2% | +0.4% | −1.9% | −7.6% |
| 交互度 P90 | +1.8% | +5.1% | −1.0% | +13.9% | −0.4% | +2.0% | +8.3% |
| 吞吐/卡 | +0.5% | +2.0% | +1.3% | +1.2% | −0.3% | −1.6% | +4.3% |
| GPU 前缀命中率 | −0.1% | +1.5% | −0.0% | +0.0% | −0.4% | −1.6% | +1.0% |

- 三种发送顺序取平均后，各项尾部指标都在实测自身的 95% 区间内；唯一系统性的偏差是 c=64 的 TPOT P90（三种顺序平均 −9.6% ± 2.8%），原因是多 rank 同时 decode 时每步定价略低，下一次校准会补上这类负载。
- c=128 的 TTFT P90 受突发时请求落到哪个 rank 的随机性影响大：同一并发的两次实测之间就差 23%。

### 各指标误差一览

前五列是主要指标，带 (2nd) 的是次要指标。

![overview](png/dsv41_cellA_overview.png)

### 各并发的时间曲线（静态截图，交互版见上面的链接）

| c | 图 |
|---|---|
| 1 | [dsv41_cellA_c1.png](png/dsv41_cellA_c1.png) |
| 8 | [dsv41_cellA_c8.png](png/dsv41_cellA_c8.png) |
| 32 | [dsv41_cellA_c32.png](png/dsv41_cellA_c32.png) |
| 64 | [dsv41_cellA_c64.png](png/dsv41_cellA_c64.png) |
| 128 | [dsv41_cellA_c128.png](png/dsv41_cellA_c128.png) |
| 256 | [dsv41_cellA_c256.png](png/dsv41_cellA_c256.png) |
| 512 | [dsv41_cellA_c512.png](png/dsv41_cellA_c512.png) |

### 数据来源

- 实测记录 `real_pw_c*` 与 Prometheus 报告 `prom_real_pw_c*`，校准记录 `cal_theory1`，定律 `store_cal_theory1_pg2`，都在 MI355X 节点 005 的 `~xingjche/perzhang/data/dsv41-mi355/` 下。
- 对比图由 `build_dash.py` 生成：实测与仿真都取同一 Prometheus 导出器的面板，按第一个正式请求对齐时间。

## Cell A v2：单机 DPA4 + MoE TP4（DeepSeek-V4.1-Flash，对应 Cell B 的 D）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_dpa4_dashboard.html>**

直接打开即可，不需要登录。

- **对象：** DeepSeek-V4.1-Flash，MI355X 单机 4 卡，一个聚合实例（prefill 与 decode 在同一实例）：TP4 + DPA4，MoE 走 TP4、不开 EP；fp8 KV，block 16；MTP 5 个 draft（接受长度强制为 3.51）；max-num-seqs 64。配置取自 ROCm/ATOM recipe `DeepSeek-V4.1-6P16D-C1228-Share-Cache.md`（main `5effb67d4`）的 D 实例。
- **实测（只用有效记录）：** pit2 上每个并发 1800 s agentic 真跑。按 owner 的规则，被卡顿影响的实测判为无效，不参与比较；一个并发有多份有效实测时，误差取对它们的平均。c=1 用 real1；c=128 用 real1 和 real2（real2 为 11-27 补录）；c=8 的 real1 无效，用 real2；c=64 的 real1 无效，用 real2 和 real3；c=32、c=256 用 real1 和 real2；c=512 的 real1 有 30 次 KFD 换出卡顿，用 real2 和 real3。页面里主配置每个并发放一份实测（c=8 / 64 / 512 为 real2），其余有效实测单列一组「c32、c128、c256 对 real2，c64、c512 对 real3」（c=128 的 real2 只在统一看板里，本页仍只对 real1）。
- **仿真：** 最终定律 `hcT6PF_hkbc`（owner 11-26 约 15:00 UTC 决定，按 [#739](https://github.com/wuhuikx/LLM-Booster/issues/739) 只用校准数据做留一段交叉验证选出）：在 `hcT_hkbc` 的基础上加 PM 规则（拟合 `COMPASS_FIT_PREFILL_PHASE_MAX=1`，仿真 `COMPASS_PREFILL_PHASE_MAX=1`），用原校准、三段补充校准和 addPM、addHit 两段补充校准合并拟合。发送顺序 seed 0–5（c=1、c=8 为 0–2）；本页另画上一版 `hcT_hkbc`（seed 0–2）作对照（统一看板里只放 `hcT6PF_hkbc`）。
- **使用前一次性工作：** 110 分钟（GPU 93.9 + 拟合 16.1），见「使用仿真前的一次性工作（校准 + 拟合）」一节。
- **误差（仿真 / 实测 − 1，seed 平均；对该并发全部有效实测的平均）：**

  | 指标 | c=1 | c=8 | c=32 | c=64 | c=128 | c=256 | c=512 |
  |---|--:|--:|--:|--:|--:|--:|--:|
  | 对比的有效实测 | real1 | real2 | real1、real2 | real2、real3 | real1、real2 | real1、real2 | real2、real3 |
  | TTFT P90 | −1.6% | −3.8% | −2.8% | +3.7% | +4.2% | +0.8% | −3.5% |
  | TPOT P90 | −1.1% | +2.5% | −2.7% | **+5.01%** | −1.6% | **−5.7%** | −4.9% |
  | 每卡吞吐 | +0.8% | +0.4% | +1.3% | −0.1% | +0.8% | +2.5% | +4.2% |
  | 命中率 真跑 / 仿真（%） | 87.9 / 87.9 | 87.7 / 87.4 | 88.2 / 88.2 | 87.7 / 87.3 | 84.0 / 84.1 | 75.6 / 75.7 | 49.3 / 49.3 |
  | 命中率误差（pt） | 0.0 | −0.3 | 0.0 | −0.4 | +0.1 | +0.1 | 0.0 |
  | 真跑 / 仿真（分钟） | 32.4 / 7.0 | 35.2 / 11.2 | 36.1 / 22.6 | 40.3 / 23.2 | 42.3 / 25.5 | 54.3 / 33.5 | 75.1 / 42.0 |

  超过 5% 的有两处，都是 TPOT P90，方向相反：c=64 偏高 5.01%，c=256 偏低 5.7%。两处都在 10% 以内，按 owner 11-28 的 DSv4.1 闭环标准记录原因、不再修（c=64 不补录）。随机慢 tick 开关、分词锁进队都没让超线格回到线内；PLF（连接池 + aiperf 发放顺序）能修回这两格，但会让 c=128、c=8 新增超线，owner 11-28 决定 DPA4 不采用。代码 11-29 经 jgong5/ATOM#4292 合入 compass 主线。逐点数字见 [#823](https://github.com/wuhuikx/LLM-Booster/issues/823)。

## Cell A v2：单机 DEPA2（DeepSeek-V4.1-Flash，对应 Cell B 的 P）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/cellA_v2_depa2_dashboard.html>**

直接打开即可，不需要登录。

- **对象：** DeepSeek-V4.1-Flash，MI355X 单机 2 卡，一个聚合实例：TP2 + DPA2 + EP2（MoRI）；fp8 KV；MTP 5 个 draft（接受长度强制为 3.51）。配置取自同一 recipe 的 P 实例。
- **实测（只用有效记录）：** c = 1 / 8 / 32 / 64 / 128 / 256 / 512，各 1800 s agentic 真跑。有效性按 owner 11-27 的规则：超过 1 s、且 GPU 确实停下的停顿才算（前后 3 个 forward 的设备空档加超出同类中位数的忙时 ≥ 停顿的 0.5 倍），变动检查只看 TTFT P90、TPOT P90 和吞吐；KFD 换出不算作废。c=1、c=128 有 real1、real2；c=32、c=64、c=512 有 real1、real2、real3；c=8、c=256 只有 real1。页面里主配置都对 real1，其余有效实测单列两组「c1、c32、c64、c128、c512 对 real2」「c32、c64、c512 对 real3」；误差取对全部有效实测的平均。
- **仿真：** 最终配置 PLF+BL（owner 11-28）：law `de2PbPMf1PLFBL_hkb`，与 `de2PbPMf1_hkb` 同一组参数、不重拟合（prefill 向量在 PM 规则下拟合，仿真开 `COMPASS_PREFILL_PHASE_MAX=1`），再开两个不拟合参数的仿真开关：PLF（`COMPASS_HARNESS_CONN_POOL=1 COMPASS_HARNESS_SEND_ORDER=aiperf`，按 aiperf 的配置模拟 HTTP 长连接池和请求发放顺序，修 c=512 的突发）和 BL（`COMPASS_TOKENIZER_BATCH_LONGEST=1`，分词器多段批量编码按最长一段定价，修 c=1 冷请求进队）。代码在 jgong5/ATOM `752/dev` ce8c29f13，11-29 经 jgong5/ATOM#4292 合入 compass 主线（09121af34）。发送顺序 seed 0–5（c=1 的仿真是确定性的，1 个）。本页另画原 law `de2PbPMf1_hkb`（不开 PLF+BL）作对照，统一看板里只放最终配置。
- **使用前一次性工作：** 93.1 分钟（GPU 87.4 + 拟合 5.7）；PLF+BL 不重拟合，不增加。见「使用仿真前的一次性工作（校准 + 拟合）」一节。
- **误差（仿真 / 实测 − 1，seed 平均，对有效实测取平均；命中率为百分点差）：**

  | 指标 | c=1 | c=8 | c=32 | c=64 | c=128 | c=256 | c=512 |
  |---|--:|--:|--:|--:|--:|--:|--:|
  | 对比的有效实测 | real1、real2 | real1 | real1、real2、real3 | real1、real2、real3 | real1、real2 | real1 | real1、real2、real3 |
  | TTFT P90 | +3.5% | +3.1% | −2.2% | +0.6% | **−8.5%** | −1.8% | −1.4% |
  | TPOT P90 | −1.6% | −3.5% | −2.5% | +2.0% | **−9.3%** | +1.1% | **+6.5%** |
  | 每卡吞吐 | +0.6% | −0.6% | +0.8% | +0.6% | **+5.5%** | +0.5% | +2.4% |
  | 命中率 真跑 / 仿真（%） | 94.1 / 94.3 | 94.1 / 93.9 | 93.8 / 93.6 | 92.8 / 92.7 | 71.4 / 71.8 | 35.9 / 36.8 | 15.2 / 16.4 |
  | 命中率误差（pt） | +0.2 | −0.2 | −0.2 | −0.2 | +0.5 | +0.9 | +1.2 |
  | 真跑 / 仿真（分钟） | 33.8 / 4.9 | 33.5 / 7.1 | 37.6 / 8.2 | 39.7 / 10.9 | 47.5 / 9.1 | 112.8 / 12.0 | 231.6 / 23.3 |

  所有格子都在 10% 以内，满足 owner 的 DSv4.1 闭环标准（DEPA2 的 c=512、c=1 修到 10% 以内）。对比原 law（TTFT P90 / TPOT P90）：c=1 +11.7% / −2.0%，c=32 −5.3% / −4.9%，c=128 +0.5% / −5.0%，c=512 −35.3% / −1.4%；代价是 c=128 三项超过 5%、c=512 的 TPOT P90 +6.5%，都在 10% 以内。
  - 已知问题：c=8 的 6 个 seed 有多个结果完全相同（PLF 在低并发下按 credit 号排序，seed 之间失去差异）；c=256、c=512 每个 seed 有 1 个请求体比校准上限大 2.9%，按 owner 决定按线性定价并标记，评分保留。
  - 表中的仿真由合入前的 a69594a94 跑出；合入时另修了一个连接保活的边界 bug（只影响空闲正好 300 s 的重发），11-28 已在 ce8c29f13 上核对，结果同样成立。仿真耗时测于 g08 负载 55–245、最低优先级时。
  - 逐点说明见 [#823](https://github.com/wuhuikx/LLM-Booster/issues/823)、[#824](https://github.com/wuhuikx/LLM-Booster/issues/824)。

## MiniMax-M3.1-Flash Cell A：单机 PD 混合（定稿，c=1…256）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/m31_cellA_dashboard.html>**

直接打开即可，不需要登录。

- **对象：** MiniMax-M3.1-Flash，MI355X 单机 4 卡，一个聚合实例，用 06d AgentX recipe 的 D 配置（ROCm/ATOM `Jasen/m31-agentx-repro` e1561f3d5，`recipes/m31_agentx_1p2d`）：TP4，C17 decode kernel，AK MoE，lm_head AK + ring，NVFP4 KV 与 index cache，DSpark k=7（接受长度强制为 4.04）。唯一偏离：单机聚合时 D 配置也要做 16k prefill，AK MoE 的 prefill 路径会让 GPU 空转，所以 AK MoE 只用于 ≤2048 行（`ATOM_M3_AK_MOE_MAX=2048`），decode 与 recipe 相同。
- **实测（只用有效记录）：** c = 1 / 8 / 32 / 64 / 128 / 256，各 1800 s agentic 真跑；按 1.0 s 停顿规则只用有效记录。c=128、c=256 各有两条有效真跑，误差取两者平均。c=512 按 owner 要求取消。
- **仿真：** 定律 `v2MFS_hkbx` 定稿，在 host 标签修复（jgong5/ATOM `752/dev` 29f78cfc8）后拟合。发送顺序 seed：c=1、8 为 3 个，c=32 / 64 / 128 为 6 个。
- **使用前一次性工作：** 87.0 分钟（GPU 86.1 + 拟合 0.9），见「使用仿真前的一次性工作（校准 + 拟合）」一节。
- **c=256 按 t0 basin 分层评分（owner 11-27 决定）：** profiling 开始时，一个 765k token 会话的前缀是否还在 KV cache 里，决定整段运行走「快」还是「慢」。两条真跑都是慢 basin；18 个仿真 seed 里有 4 个是慢 basin，评分只用这 4 个。其余 14 个快 basin 的 seed 只放在详细页的参考配置里，不计分。
- **误差（仿真 / 实测 − 1，seed 平均，对有效真跑取平均；命中率为百分点差）：**

  | 指标 | c=1 | c=8 | c=32 | c=64 | c=128 | c=256 |
  |---|--:|--:|--:|--:|--:|--:|
  | TTFT P90 | −1.8% | −0.2% | 0.0% | +2.3% | +0.4% | −1.1% |
  | TPOT P90 | −0.2% | +0.5% | −1.5% | +4.7% | −4.9% | −1.3% |
  | 每卡吞吐 | +0.9% | +0.4% | +0.2% | −0.1% | −2.1% | 0.0% |
  | 命中率 真跑 / 仿真（%） | 97.0 / 97.0 | 97.0 / 97.0 | 96.9 / 96.9 | 47.6 / 47.3 | 43.2 / 42.2 | 5.9 / 5.6 |
  | 命中率误差（pt） | +0.02 | +0.01 | +0.04 | −0.30 | −1.01 | −0.23 |
  | TTFT P50 | −4.8% | +1.6% | +0.5% | **+27.2%** | +4.4% | **−24.4%** |

  命中率按计时窗口内全部请求的 token 命中率（缓存 token ÷ 输入 token，各真跑、各 seed 分别算后取平均），不配对；DeepSeek-V4.1-Flash 两张表按真跑与仿真都完成的同一批请求配对计算。改用配对口径时 c=64 为 −0.62 pt、c=128 为 −1.34 pt，仍在 ±2 pt 内。c≥64 命中率骤降（c=32 96.9% → c=64 47.6%）是因为 KV 池较小（967 万 token），仿真同样复现了这一点。

  P90、吞吐和命中率全部在 5% 以内。TTFT P50 在 c=64、c=256 超过 5%，都是中位数落在 TTFT 分布的陡坡上，不是定律的误差。c=256 慢 basin 的面板 ITL P50 按分钟取均值，开头约 230 s decode 几乎停顿、样本很少，数值不稳，请以逐请求表为准。

- **运行时间（真跑服务时长 / 每个 seed 的仿真时长，分钟）：** c=1 32 / 5.4，c=8 33 / 8.0，c=32 37 / 14，c=64 88 / 6.5，c=128 137 / 8.5，c=256 236 / 约 10。仿真只用 CPU。详见 [#767](https://github.com/wuhuikx/LLM-Booster/issues/767)。

## Cell B v2：1P1D 分离（DeepSeek-V4.1-Flash，compass 主分支重做，当前配置 = IRSW4 加两处修正）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/cellB_dashboard.html>**

本页为当前配置（2026-12-24）：IRSW4 加两处修正，P 的 prefill 计价（jgong5/ATOM#5479）和客户端发送顺序（jgong5/ATOM#5478），都在 12-23 合入，开关默认关闭。kernel 的首次调用不计价：jgong5 裁定这是引擎缺陷，应由 ATOM 的预热修（jgong5/ATOM#3743），Compass 不模拟，jgong5/ATOM#5480 已关闭。计入这一项的 12-23 版页面保留在 <https://wuhuikx.github.io/LLM-Booster/compass/cellB_firstcall_dashboard.html>，论文（jgong5/ATOM#4925）用的是那一版。旧配置 IRSW4 的页面保留在 <https://wuhuikx.github.io/LLM-Booster/compass/cellB_irsw4_dashboard.html>，更早的 r3k 在 <https://wuhuikx.github.io/LLM-Booster/compass/cellB_r3k_dashboard.html>（见下文「旧配置」各条）。

直接打开即可，不需要登录。

- **对象：** DeepSeek-V4.1-Flash，MI355X 单机 1P1D。P 为 TP2（DPA2 + EP2，MoRI），D 为 TP4（DPA4，不开 EP）；fp8 KV，MTP 5 个 draft（接受长度强制为 3.51），开 Mooncake Store。2P1D 为两个同样的 P 加一个 D。
- **实测：** compass 主分支（录制树 0510b4492，digest `7d7bd41e`）上录制。c307、c256 也参与了 P 的 host law 拟合（校准内的点），r240（c=240）、w1（c=64、c=16）、2P1D c=128 是样本外点；aiperf 窗口 900 s（w1 为 600 s）。11-28 补录两条：w1 c16 的第二条目标真跑 w1r2（单列一组「c16 对 w1r2」），以及 2P1D c128 的重录 r2p1d2（第一次录制按设备空闲规则判无效）。c=16 的评分用三次有效真跑的平均：w1、w1r2 和校准录制里同一负载的 c16 段 CAL c16（user 12-08 定），页面上各画一组。
- **仿真（当前配置，2026-12-24）：** IRSW4 加两处修正，law `v2gA_h0bsq_r3kpsCE`：prefill 一次前向超过 7168 个 token 时按阶段单独计价（jgong5/ATOM#5479），客户端按 aiperf 的顺序发送同一时刻的请求（jgong5/ATOM#5478）。参数只来自代码或 1P1D 校准录制，没有用 2P2D 数据。两处都在 12-23 合入（`d7c0db86c4`、`a1b74013fc`），开关默认关闭；同日合入的 jgong5/ATOM#5477（`b2def5a363`）只修录制工具，不改仿真结果。kernel 的首次调用不计价：jgong5 裁定这是引擎缺陷，应由 ATOM 的预热修（jgong5/ATOM#3743），Compass 不模拟，jgong5/ATOM#5480 已关闭。表中数字由原来的树加这两处修正跑出（`8037ae76b`，不打开首次调用的开关）；合入的是移植到 `feature/atomcompass_new` 的同一改动，跑过测试，没有跑过整机仿真。1P1D 每点 6 个 seed（canon 加 seed 1–5），2P1D 3 个 seed，全部 0 次拒绝。
- **误差（当前配置，仿真 / 实测 − 1，各 seed 平均，对有效实测平均；括号里是各 seed 的范围；最后一列是 12-23 计入首次调用时的 TTFT P90）：**

  | 点 | TTFT P90 | TPOT P90 | 每卡吞吐 | 命中率误差（pt） | 真跑 / 仿真（分钟） | 12-23 |
  |---|--:|--:|--:|--:|--:|--:|
  | c307（校准内） | +1.0%（−2.8 ~ +7.7） | −1.6% | 0.0% | 0.00 | 40.7 / 105.2 | −1.3% |
  | c256（校准内） | +1.2%（−2.8 ~ +6.3） | +0.3% | +0.1% | 0.00 | 35.0 / 53.9 | 没有这一项 |
  | r240 | −0.7%（−7.9 ~ +12.1） | +0.8% | −0.3% | 0.00 | 34.6 / 65.8 | +2.4% |
  | w1 c16（对 w1、w1r2、CAL c16 三次平均） | **+5.8%**（−9.9 ~ +18.0） | −0.4% | 0.0% | 0.00 | 13.7 / 11.4 | 没有这一项 |
  | w1 c64 | +4.2%（−3.3 ~ +8.2） | −1.5% | 0.0% | 0.00 | 16.3 / 21.8 | +1.6% |
  | 2P1D c128（对 r2p1d2，3 个 seed） | +0.8%（−2.2 ~ +4.1） | −0.6% | +0.2% | 0.00 | 26.5 / 56.0 | +3.1% |

  五个 1P1D 点的平均绝对误差：TTFT P90 2.6%、TPOT P90 0.9%、吞吐 0.1%。全部点都在 10% 以内，超过 5% 的格子加粗。w1 c16 离散最大：三次真跑的 TTFT P90 为 1.149、1.053、1.299 s，相差 23%。去掉首次调用后，每个点的变化都不超过 1.4 个标准误，测不出影响。和 IRSW4 的 6 个 seed 平均相比，1P1D 的变化都在一个标准误以内：两处修正针对的是两机 2P2D。仿真都是多个同时跑（c256、w1 c16 在共用的 g08 上，其余在 mi308-21 上），耗时只供参考。逐点说明见 [#823](https://github.com/wuhuikx/LLM-Booster/issues/823) 的 Cell B 节。
- **生成方式：** g08 上 `~perzhang/agent_scratch/752/dash/1224/build/build_dash_1224.sh`（compare_dashboard.py 取自 compass 主线 09121af34），由 DSv4.1 线维护。
- **旧配置 IRSW4 的仿真（owner 12-06 定，页面 [cellB_irsw4_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellB_irsw4_dashboard.html)）：** jgong5/ATOM `7df2238af`（`wip/752-irsw4`），经 jgong5/ATOM#4480 合入 `feature/atomcompass_new`（`4ff46b140`）。law `v2gA_h0bsq_r3kpsC`（r3k 加 Store 加载停放、保存轮询和 F2′ 拷贝争用列），另加 F10 突发接收、xPyD 网卡与 Store 分摊项、aiperf 启动顺序模型、P 前端准入模型、P 唤醒和确定性放置 `COMPASS_LP_PLACE=2`；参数都来自代码、配置或 CAL 记录（[#799](https://github.com/wuhuikx/LLM-Booster/issues/799)）。1P 点是确定性的（6 个发送顺序 seed 的步表逐字节相同），只画 canon 一次；2P1D 用多 P 开关组 VSW（`COMPASS_ROUTER_SEED_FROM_ORDER=1`），3 个 seed。全部仿真 0 次拒绝。
- **旧配置 IRSW4 的误差（仿真 / 实测 − 1，对有效实测平均；1P 点为 canon 一次）：**

  | 点 | TTFT P90 | TPOT P90 | 每卡吞吐 | 命中率误差（pt） | 真跑 / 仿真（分钟） |
  |---|--:|--:|--:|--:|--:|
  | c307（校准内） | **−7.1%** | −1.8% | 0.0% | +0.01 | 40.7 / 86.5 |
  | c256（校准内） | **+10.3%** | **−7.2%** | +1.0% | 0.00 | 35.0 / 44.9 |
  | r240 | −3.1% | +0.5% | −0.7% | 0.00 | 34.6 / 48.2 |
  | w1 c16（对 w1、w1r2 平均） | **−6.3%** | −0.3% | −0.4% | 0.00 | 13.7 / 11.8† |
  | w1 c64 | −1.2% | −0.8% | +0.3% | −0.01 | 16.3 / 18.9† |
  | 2P1D c128（对 r2p1d2，3 个 seed） | +4.1% | −0.9% | −0.7% | 0.00 | 26.5 / 39.8 |

  6 个点的平均绝对误差：TTFT P90 5.3%、TPOT P90 1.9%、吞吐 0.5%。超过 5% 的 4 格加粗，超过 10% 的只有 c256 TTFT P90（校准内的点，单次确定性结果）。w1 c16 单比 w1 为 −10.2%、单比 w1r2 为 −2.0%（r3k 为 +13.2%）。† 仿真在 mi308-18 上跑，其余在 g08（共用机器）。逐点说明见 [#823](https://github.com/wuhuikx/LLM-Booster/issues/823) 的 Cell B 节。
- **旧配置 r3k 的仿真（jgong5/ATOM#4292，页面 [cellB_r3k_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellB_r3k_dashboard.html)）：** 配置 `v2gA_h0bsq_r3k` = R3（`v2gA_h0bsq_r3`，owner 11-27，按 [#739](https://github.com/wuhuikx/LLM-Booster/issues/739) 只用校准数据选出：http 接收按忙期定固定价、P 的 prefill seqs hinge、DP 唤醒、P 的 host law 按排队深度定价、cal 与 hi 等权；D law 与 Cell A v2 共用）+ P 端 DP 空闲步、空跑步的完整定价（75d98a6d5），请求体超出接收校准上限 1.10 倍以内的按线性外推并标记。仿真树 75d98a6d5，11-29 经 jgong5/ATOM#4292 合入 compass 主线（09121af34）。每个点 6 次仿真（标准发送顺序 + seed 1–5），36 次全部 0 次拒绝。r3k 页面另画原最终 law v2g A+h0（标准顺序 + seed 1；它的仿真带拒绝）作对照；统一看板 dashboard.html 里的 1P1D / 2P1D 仍是 r3k。
- **旧配置 r3k 的误差（仿真 / 实测 − 1，6 个 seed 平均，对有效实测平均）：**

  | 点 | TTFT P90 | TPOT P90 | 每卡吞吐 | 命中率误差（pt） | 真跑 / 仿真（分钟） |
  |---|--:|--:|--:|--:|--:|
  | c307（校准内） | −1.3% | −1.1% | +0.1% | +0.02 | 40.7 / 59.8 |
  | c256（校准内） | +0.8% | +0.6% | +0.2% | −0.01 | 35.0 / 38.5 |
  | r240 | +3.4% | +1.3% | −0.6% | 0.00 | 34.6 / 34.7 |
  | w1 c16（对 w1、w1r2 平均） | **+13.2%** | −0.2% | −0.1% | 0.00 | 13.7 / 6.9 |
  | w1 c64 | +3.4% | −1.7% | −0.1% | 0.00 | 16.3 / 10.7 |
  | 2P1D c128（对 r2p1d2） | −1.9% | −0.7% | +0.1% | +0.01 | 26.5 / 29.3 |

  6 个点的平均绝对误差：TTFT P90 4.0%（w1 c16 只比 w1 时为 3.2%）、TPOT P90 1.0%、吞吐 0.2%。w1 c16 单比 w1 为 +8.5%、单比 w1r2 为 +18.3%：同一负载三次有效真跑（w1r2 1055 ms、w1 1150 ms、校准真跑 1299 ms）相差 23%，差在 D 的调度器对少数请求的长时间等待，仿真跟的是校准真跑的长尾；只用校准数据找不到修法，owner 11-28 裁定为真跑波动，不影响 DSv4.1 闭环。逐点说明见 [#823](https://github.com/wuhuikx/LLM-Booster/issues/823)。
- **已知空面板：** 实测的 GPU per-step 面板为空（录制时未开设备计时）；仿真的 Overall TTFT 为空；Store 只体现在 Prefill cache hit 里的 Store hit 曲线中。

## DSv4.1 两机 2P2D 检验（只做检验）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/cellC_2p2d_test_dashboard.html>**

直接打开即可，不需要登录。

- **规则：** Cell C 只做检验。真实数据只用来验证仿真、定位模型错误，不参与拟合，也不用来选 law（owner 11-26，11-30 重申）。DSv4.1 要闭环，Cell C 必须达标（owner 11-28）。
- **对象：** 两台 MI355X 上的 2P2D：2 个 P（TP2，DPA2 + EP2）、2 个 D（TP4，DPA4），Mooncake P/D，两台机器上都有 Store。负载 c600:900，seed 118。两次有效真跑：c2_r3（11-28，g24 + g27）和 c2_r4（12-10，g37 + g52），引擎代码和负载都相同。**两次真跑的 TTFT P90 自己就相差 10%**（7.141 s 和 6.493 s），所以评分用两次的平均（owner 2026-12-23 定）。更早的 c2_r2（旧引擎 aff81d67，未开 OFFLOAD_PROFILE，P0 在共享的 g08 上）只作参考。页面上两次真跑各画一组，仿真是同样 10 个。
- **当前配置（2026-12-24）：** 与 1P1D 的当前配置相同（IRSW4 加两处修正，首次调用不计价，见上一节），仿真树 `dd787ee24`。10 个 seed，每个 seed 另抽一次 Store 数据摆放，全部 0 次拒绝。
- **结果（10 个 seed 的平均，括号里是 95% 置信区间）：**

  | 对比基准 | 真跑 TTFT P90 | TTFT P90 误差 | TPOT P90 | 每卡吞吐 | 命中率误差（pt） | 未命中量 |
  |---|--:|--:|--:|--:|--:|--:|
  | **两次真跑平均（评分）** | 6.817 s | **−5.5%**（−9.4 ~ −1.7） | +0.6% | −0.1% | 0.0 | −0.2% |
  | 只比 c2_r3 | 7.141 s | −9.8%（−13.5 ~ −6.1） | +1.0% | +0.2% | 0.0 | −0.1% |
  | 只比 c2_r4 | 6.493 s | −0.8%（−4.9 ~ +3.2） | +0.2% | −0.4% | 0.0 | −0.3% |

  两次真跑平均的标准误约 4.8%，仿真的约 1.7%，合起来约 5 个点。偏差是它的 1.1 倍，不到两倍：只有两次真跑，还不能断定仿真偏低，也不能说偏差就是 −5.5%。耗时：真跑 42.9 和 41.5 分钟；仿真每次 223 分钟（mi308-21 上 10 个同时跑），比真跑慢约 5 倍。逐项说明见 [#823](https://github.com/wuhuikx/LLM-Booster/issues/823) 的 Cell C 节。
- **旧结果：** 12-23 的一版计入了 kernel 首次调用，对两次平均为 −4.4%（[cellC_2p2d_firstcall_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellC_2p2d_firstcall_dashboard.html)，论文用）；同样 10 个 seed 逐个相比，去掉这一项后 TTFT P90 变化 −0.9%（标准误 1.9），测不出影响。IRSW4 对两次平均为 −7.9%（14 次仿真）。更早的配置 i3xC（6 个 seed，只比 c2_r3）为 −9.4%（[cellC_2p2d_i3xc_dashboard.html](https://wuhuikx.github.io/LLM-Booster/compass/cellC_2p2d_i3xc_dashboard.html)）。
- **生成方式：** g08 上 `~perzhang/agent_scratch/752/dash/1224/build/build_dash_1224.sh render_2p2d c600`，由 DSv4.1 线维护。

## GLM-5.3-Flash 与 qwen3.8 flash（单独页面）

四个页面：[GLM-5.3-Flash Cell A](https://wuhuikx.github.io/LLM-Booster/compass/glm53_cellA_dashboard.html) · [GLM-5.3-Flash Cell B（1P1D）](https://wuhuikx.github.io/LLM-Booster/compass/glm53_cellB_dashboard.html) · [qwen3.8 flash Cell A](https://wuhuikx.github.io/LLM-Booster/compass/qwen38_cellA_dashboard.html) · [qwen3.8 flash Cell B（1P1D，仅仿真）](https://wuhuikx.github.io/LLM-Booster/compass/qwen38_cellB_simonly_dashboard.html)。直接打开即可，不需要登录。

- **页面规则（owner 11-30）：** 一个并发只有在有有效真跑、而且 TTFT P90、TPOT P90、每卡吞吐都在 10% 以内时，才叠加真跑曲线和误差；其余并发只画仿真，页头写明原因。每页页头给出 law、开关、代码树、逐点误差、真跑 / 仿真耗时和偏离项，下面是 compare_dashboard.py 的对比图。
- **验收标准：** owner 11-29 定，GLM、qwen3.8 flash 的方法由负责会话自行决定，最终结果按 10% 验收。误差 = 仿真 / 真跑 − 1，对有效真跑平均、seed 平均；下表依次为 TTFT P90 / TPOT P90 / 每卡吞吐（%），超过 10% 的加粗。
- **生成方式：** g08 上 `~perzhang/agent_scratch/752/dash/1130_glm_qwen/build/build_dash_gq.sh`（扫描目录 `/var/tmp/perzhang_compass/p752/dash1130_gq/scan/`），由 GLM / qwen3.8 flash 的负责会话维护。

**GLM-5.3-Flash Cell A**：单机 TP4 + MTP3，fp8 KV。law `calv2a12345_dmM0tqS2k`（6 份校准记录 cal.v2 + cal.add1…add5 直接重拟合，owner 11-30 接受）。7 个并发中 6 个在 10% 以内。

| c | 1 | 8 | 32 | 64 | 128 | 256 | 512 |
|---|--:|--:|--:|--:|--:|--:|--:|
| 有效真跑 | 3 | 2 | 3 | 6 | 2 | 2 | 2 |
| 误差 | +0.6 / −3.9 / +0.5 | +1.8 / −1.2 / −0.6 | −6.6 / −5.3 / +0.6 | **−11.6** / −4.8 / +1.1（只画仿真） | +3.8 / −6.7 / −0.5 | −0.6 / +5.9 / −0.7 | +9.1 / −1.9 / +7.9 |

c=64：6 条真跑之间的标准差约 3.9 s，约一半是真跑噪声，另一半是 15–20 分钟积压期里等待与 KV 淘汰的闭环放大；只用校准数据找不到有明确收益的修法，是否就此收尾由 owner 决定。c=256、c=512 按减少的预热量录制，仿真用同样的预热。

**GLM-5.3-Flash Cell B（1P1D）**：单机，P TP4（eager）+ D TP4，Mooncake RDMA，按 InferenceX 1P1D 的批量与显存设置（GLM-5.3 不支持 PP、DCP 和 DRAM 层）。配置 `glmBcal2`：step law 用 Cell A 的 `calv2a12345_dmM0tqS2k`，按 P/D 校准记录 cal1 采用 D 的 host law 和实测的 KV 链路（每次写 0.708 ms，块 6.998 GB/s，KDA 槽 19.06 GB/s），P 的 host law 用 Cell A 的；目标真跑不参与采用。7 个并发中 6 个在 10% 以内。

| c | 1 | 8 | 32 | 64 | 128（预热 5） | 256 | 512 |
|---|--:|--:|--:|--:|--:|--:|--:|
| 有效真跑 | real1 | real1 | real1 | real2 | real1 | real1、real2 | real1 |
| 误差 | −3.1 / +0.6 / +0.5 | −6.0 / +1.0 / +0.3 | −4.7 / +2.5 / −1.9 | +2.0 / −0.2 / −2.3 | −2.4 / −2.8 / +1.7 | −6.6 / **−12.9** / −1.8（只画仿真） | +0.1 / +7.8 / −0.1 |

**已知缺陷（12-01 发现，本页数字待修正后重评）：** 采用的 D 端 http 接收定价只用 cal1 拟合，覆盖的请求体只到约 1.18 MB，更大的请求体在仿真里被拒绝定价、按 0 计（c=256 约 43% 的请求）。补录校准 cal3（覆盖到约 9 MB 的请求体，采用规则录制前登记）已排队，修正后重评并重建本页。只放宽范围的推演里 c=256 TPOT P90 为 −10.6%，剩下的偏差查到在 D 端的工作聚集（起始突发里仿真的 P 按从小到大接收）。c=128 按每 lane 预热 5 次录制（预热 10 次没有录）。

**qwen3.8 flash Cell A**：单机 TP1，MTP 2，fp8 KV，max-num-seqs 256。law `q38a1r_sldsrpt`。7 个并发全部在 10% 以内，c=1…256 在 5% 以内。代码正在合入 compass 主线（jgong5/ATOM#4353）。

| c | 1 | 8 | 32 | 64 | 128 | 256 | 512 |
|---|--:|--:|--:|--:|--:|--:|--:|
| 误差 | −3.1 / +1.7 / +2.4 | −3.7 / −3.8 / −0.7 | −2.7 / −3.9 / +2.5 | −0.6 / +1.2 / −0.1 | −0.2 / +2.3 / +0.4 | −0.5 / −4.7 / +0.5 | −3.5 / −8.8 / +0.2 |

c=512 按每 lane 预热 2 次加 3600 s 的 agentic 预热宽限录制，仿真用同样的预热。

**qwen3.8 flash Cell B（1P1D）：只有仿真。** ATOM 不支持 Qwen3.8 的 P/D 分离（KV 传输需要 QSA 侧缓存和 PLE 状态），所以没有、也不可能有真跑。仿真按 InferenceX 风格单机 1P1D（P、D 各一个 TP1 实例，参数与 Cell A 相同，不开 Store），用默认关闭的开关 `COMPASS_SIM_STATE_PD=qwen4_exp` 给每次 P→D 写入按请求的 QSA 页和 PLE 状态定价，c=1…512 共 7 个并发。页面顶部有红色的「仅仿真」标识。

<!-- k3-cellA:begin -->
## Kimi-K3 TP8 + DCP8（单独页面）

**交互式对比图：<https://wuhuikx.github.io/LLM-Booster/compass/kimik3_cellA_dashboard.html>**（总入口里选「Kimi」→「Kimi-K3 · 单机 PD 混合」）。不是 Kimi-K3.1：K3.1 的工作已移交其它集群（[#835](https://github.com/wuhuikx/LLM-Booster/issues/835)、[#768](https://github.com/wuhuikx/LLM-Booster/issues/768)），本站不放它的页面。

- **配置：** 单机 8 卡 TP8 + DCP8（#791 的 Kimi-K3 Cell A），Kimi-K3 MXFP4 + online ptpc_fp8，fp8 KV。c=72 为 ROCm/ATOM CI 的 agg cell（不开 DSpark，LMCache 192 GiB）；c=1、8、16、32、64、128 按 recipe Agentic-Kimi-K3.md 的逐档表（见 #791 的 Kimi-K3 行）。
- **页面规则（owner 11-30）：** 同 GLM-5.3-Flash 与 qwen3.8 flash：有有效真跑、且 TTFT P90、TPOT P90、每卡吞吐都在 10% 以内才叠加真跑；否则只画仿真，页头写明原因。K3 的真跑录制时没有开 CI 的 collector，没有 Prometheus 序列，所以即使达标也只能给逐请求指标和误差，面板只有仿真。
- **评分：** `k3/sim/grade.py C --tag TAG --line 10`，误差 = 仿真 / 有效真跑平均 − 1，seed 平均；TTFT P90 按第一个 token（TTFT1，#835 §5）。依次为 TTFT P90 / TPOT P90 / 每卡吞吐（%），超过 10% 的加粗。

| c | 有效真跑 | seed | 误差 |
|---|---|--:|---|
| 1 | real1、real2 | 3 | +3.7 / +1.1 / +0.1；命中率 +0.00 pt |
| 8 | real1、real2 | 3 | +3.5 / −2.7 / +0.3；命中率 +0.00 pt |
| 16 | real1、real2 | 3 | −4.1 / +0.0 / −0.7；命中率 +0.07 pt |
| 32 | real2、real3 | 6 | −1.0 / +4.4 / −3.2；命中率 −0.07 pt |
| 64 | real1、real2、real4 | 6 | −1.6 / −1.6 / −0.6；命中率 +0.04 pt |
| 72（CI agg） | real1、real2 | 6 | −3.5 / +1.2 / −1.6；命中率 +0.09 pt |
| 128 | real2、real3 | 6 | −1.6 / −8.8 / +3.7；命中率 −0.08 pt |

- **生成方式：** 登录节点 `bash /shared_nfs/perzhang/kimi/k3/dashboard_add.sh C`（新并发的真跑和仿真落到 `data/k3-cellA` 之后），重建本页、总入口的 Kimi 部分和本节；说明见 `/shared_nfs/perzhang/kimi/notes/K3_DASHBOARD.md`。本节 2026-12-05 02:40 UTC 生成。
<!-- k3-cellA:end -->

<!-- cellA-par:begin -->
## Cell A 并行策略（cellA_par，12-04 起）

用户 12-04 要求：#791 Cell A 的每个模型再加 2 组并行策略，共 10 组，对应 #592 H1.8（#778）的并行策略轴。每组的流程是：
- 校准录制 → 拟合 → c=1…512 仿真。
- 在一个中档并发录 **1 次真跑**，用来对账。

各组的部署、负载、代码树和镜像都与该模型现有的 Cell A 相同，只改并行方式，例外见下表。GPU 只用 crusoe 的 MI355X，拟合和仿真在 MI308 主机的 CPU 容器里跑。结果和决定见 #791、#823。

- **看板上的位置**
  - 用户页「推理性能」：右侧图例里（12-08 起不分组，默认显示）。
  - 内部参考页「精度表」和「精度一览」：每组一张表。
- **画法**
  - 每个配置画 c=1…512 的仿真曲线，每个点是 6 个 seed 的平均，c1、c8 为 3 个 seed，GLM 的 c1 为 1 个。
  - 只有验证档有真跑：只有在 TTFT P90、TPOT P90、每卡吞吐都在 10% 以内时才叠加真跑点（同 GLM、qwen3.8、Kimi 页面的规则，owner 11-30）。否则这一点只画仿真，并在点的说明里写明原因。
  - 未覆盖的并发不画。
- **评分**：误差 = 仿真 / 真跑 − 1，对 1 次真跑，取 6 个 seed 的平均（`one_real.py`）。下表依次为 TTFT P90 / TPOT P90 / 每卡吞吐（%），以及命中率误差（pt）。
- **线**：DSv4.1、qwen3.8 为 5%，GLM、M3.1 为 10%。
- **暂无 roofline**：DSv4.1 的两组正在移植，其它模型暂不做（用户决定）。

| 模型 | 配置 | 代码树 / 栈 | law | 验证档 | 误差 | 命中率 | 结论 |
|---|---|---|---|---|---|--:|---|
| DeepSeek-V4.1-Flash | TP4：`-tp 4`，MoE TP4，不开 DP attention（4 卡） | Cell A v2 栈：752/dev `ce8c29f13` + `nightly_202611151511` | `tp4_PF_hkb` | c64 | −4.7 / −2.8 / +0.5 | +0.01 | 5% 以内 |
| DeepSeek-V4.1-Flash | DEP4：DP attention 4 + EP4，标准 MoE + MoRI（4 卡） | 同上；不是 MegaMoE（该栈不支持） | `dep4_PF_hkb` | c64 | −2.4 / −3.2 / +0.4 | −0.10 | 5% 以内 |
| MiniMax-M3.1-Flash | TP4 + indexer CP4（#781 A，`ATOM_M3_INDEXER_CP=1`，4 卡） | Cell A 树 `b1aea52c3` + Cell A 镜像 | `icp4_MFS_hkb` | c32 | −3.1 / +1.0 / −0.5 | −0.02 | 5% 以内；c512 未覆盖 |
| MiniMax-M3.1-Flash | DEP4（#781 B，4 卡） | #781 的树 `bcf943928`，main 的 kernel 栈 | `dep4_MFS_hkb` | c32 | −3.6 / −7.5 / +0.4 | +1.80 | 10% 以内 |
| GLM-5.3-Flash | TP8 + MTP3（8 卡） | `45d500256` + `nightly_202611151511` | `tp8_dmM0tqS2k` | c32（013 真跑） | −1.0 / −1.4 / +0.7 | +0.18 | 10% 以内 |
| GLM-5.3-Flash | TP2 + MTP3（2 卡） | 同上 | `tp2_dmM0tqS2k` | c32 | **+29.1** / −5.3 / −0.4 | −0.10 | **未通过**（只画仿真）；c256、c512 未覆盖 |
| qwen3.8 flash | TP2 + EP2（2 卡） | `b3f2bedf` + `nightly_202611151511` | `tp2ep2_sldsrpt` | c64（热重录） | −1.7 / −2.9 / +3.4 | +0.47 | 5% 以内 |
| qwen3.8 flash | DP2：2 × TP1（2 卡） | 修复树 `615311928`（本地分支） | — | c64 | — | — | 进行中，没上看板 |
| Kimi-K3 | TP8 + DCP1（c≥8 各档，8 卡） | K3 Cell A 栈 `a2c97e96f` | — | — | — | — | 未覆盖：引擎挂死 |
| Kimi-K3 | PP2 × TP4（eager，8 卡） | 同上 | — | — | — | — | 未覆盖：Compass 不能给 PP 定价 |

**说明**

- **GLM TP2 未通过**（用户 12-08 不接受）
  - c32 的 TTFT P90 为 +29.1%（各 seed +16 ~ +40），其余项在线内。
  - law 对真跑自己的步定价准确：prefill −0.09%、decode −0.33%。差在突发时的入场顺序：真跑里，小请求能越过还在分词、读请求体的大冷 prompt 先进引擎，仿真里少，所以中等请求更常排在 TP2 的长 prefill 后面。
  - 修正在查。看板上这一点只画仿真。
  - c256、c512 未覆盖：TP2 的 KV 池约 960 万 token，客户端预热排不空（12 个仿真都停在预热排空，结果确定性）。
- **M3.1 TP4 + indexer CP4**
  - c512 未覆盖：预热排空要 1949 s，超过客户端 1800 s 的宽限；Cell A TP4 为 1747 s。同 Cell A M3.1 的 c512（owner 取消）。
  - c64–c256 与 Cell A TP4 自己的真跑一样处在 KV 崩溃区（命中率 24 / 13 / 2%），这里慢约 11–12%：开 CP 后 C17 的四条快路径会自己关掉。
- **M3.1 DEP4**
  - Cell A 树上 ATOM 拒绝：DSpark draft 在 DP 下拿到 TP 1。所以改用 #781 的树，和 Cell A TP4 比时混进了 kernel 栈的差别。
  - TPOT P90 −7.5%，在 10% 线内。
- **GLM TP8**（用户 12-07 定：对校准所在节点 crusoe 013 的真跑评分）
  - 被评分的是 `real1.jit1_gemm`，带 1 个约 0.3 s 的现场 JIT。
  - 035 上的热重录慢约 8%：decode 慢 13–14%，prefill 慢 6–8%，主机、镜像、树、env 和 KV 池都相同，原因未查清。它只作参考，对它评分为 −8.8 / −10.7 / +9.5。
  - 仿真曲线代表 013 速度的机器。
- **qwen3.8 TP2 + EP2**
  - 纯 TP2 被 ATOM 拒绝：640 / 2 = 320，不是 128 的倍数。
  - 第一次 c64 是冷启动，有 2 个现场 qsa JIT，评分为 −12.5 / −8.8 / +6.7。采用的是预热后同容器热重录的那次（0 JIT）。
- **DSv4.1 TP4**：`--max-num-seqs 64` 按整机算（DPA4 / DEP4 是每个 rank 64），所以 c128 起排队。
- **qwen3.8 DP2**
  - 12-04 的校准在 ATOM 里崩溃（PLE `ngram_context` 的 ValueError）。一行修复在本地分支 `cpar/qwen-dp2-ple-fix`，12-07 已在 GPU 上按规模验证。
  - 校准已接受，c64 真跑在录。出结果后再上看板。
- **Kimi-K3 TP8 + DCP1**：c128 档配置在 crusoe 035 上起服务后挂死。CPU 定位最可能（约 60%）是 035 NUMA1 的主机内存耗尽，触发 KFD 逐出；只录到内存读数，带防护的复现方案待批。
- **Kimi-K3 PP2 × TP4**：引擎能跑（内存读数、600 s 冒烟都通过）。但 Compass 的 step-linear law 不给 PP 的各 stage 定价，另有 5 处拒绝，所以没有校准和真跑。
- **拟合耗时**（CPU，308）：

  | 配置 | 拟合耗时 |
  |---|--:|
  | DSv4.1 TP4 | 25 s |
  | DSv4.1 DEP4 | 143 s |
  | M3.1 icp4 | 81 s |
  | M3.1 dep4 | 84 s |
  | GLM TP8 | 111 s |
  | GLM TP2 | 100 s |
  | qwen3.8 TP2 + EP2 | 41 s |

  校准录制的 GPU 分钟还没有按 #823 的口径统计，所以「校准与拟合时间」图里暂不列这 7 组。

- **生成方式**
  - **指标**：在每个模型的 MI308 仿真容器里，用该配置自己代码树的 `scripts/compass/one_real.py` 的 `run_metrics` 计算，口径同 validate.curves。每个点取 seed 平均，交互性 = 1000 / TPOT。
    - 仿真：读 `s308/sims/c*_<law>_s*.done` 指向的输出。
    - 真跑：读 `a_c<VC>/real1`；GLM TP8 读 013 那次真跑。
  - **写入**：把结果手工并进 `index.html`（`CURVES.configs` 的 `group: "cpar"`、`META.cfg`、`GRP_NAME`）和 `internal.html`（`DATA.tables`、`DATA.strips`、`DATA.models` 的卡片项、`ACC_IDS`）。
  - **数据来源**：crusoe `/shared_nfs/perzhang/cellA_par/<model>/RESULTS_<cfg>.md`，以及各模型仿真容器里的 `$KC/hub/hub_<cfg>.json`。
  - 这两个总入口页由 `rl791/xmas/make_xmas.py` 等不在本仓库的脚本生成，重新生成时需要把本节的配置带上，否则会被覆盖。本节 2026-12-08 生成。
<!-- cellA-par:end -->

## MiniMax-M3.1-Flash 1P1D：advice 并行寻优

**交互式结果页：<https://wuhuikx.github.io/LLM-Booster/compass/m31_1p1d_advice_dashboard.html>**

`compass advice` 对 ROCm/ATOM `0368ec741` 单机 1P1D recipe 两个 decode 配置的寻优结果：吞吐/GPU 对 p90 交互性的曲线（每个配置一条线，每个点一个并发）、前沿、推荐，以及每点的指标和状态。agentx 负载，每点 900 s，无 SLO，吞吐按 8 卡计。

- 配置：A = prefill PP4×TP1 + Mooncake Store，decode TP4 + indexer CP；B = 同一 prefill，decode DEP4。并发 c = 8 / 16 / 32 / 64 / 140 / 256，12 个点全部仿真完成。
- 结论：正式推荐 B c=32（26,060 tok/s/GPU）。较高并发的点都被 `http_intake` 判为 coverage report 而排除（少数请求体略超出拟合范围，影响约 1 微秒）。真跑验证的实际最优是 A c=64（41,081 tok/s/GPU）。
- 准确度：8 个保留点（A、B 各 c = 16 / 32 / 64 / 140）的真跑对比，吞吐/GPU 误差在 ±2.3% 以内，TPOT 在 ±3.8% 以内，p90 TTFT 误差都在真跑自身的 95% 区间内。
- 页面：在 advice 生成的看板上按配置着色（A 蓝、B 紫），去掉 laws 列，refusal 原因缩为一行。原先仿真卡死的 5 个点用修复后的代码重跑（jgong5/ATOM#4256）。
- 数据来源：`/share_nfs/xingjche/m31pd/search_fixed`（`results.json`、`dashboard.html`），定律在 `/share_nfs/xingjche/m31pd/store`。误差表和 H1 三种发送顺序的结果见 LLM-Booster #781。
- 复现：jgong5/ATOM `pit2/m31pd` 上的 compass-advice skill（`.claude/skills/compass-advice/SKILL.md`）。

## MiniMax-M3.1-Flash 1P1D：kernel 优化到位后的并行配置选择

**交互式对比页：<https://wuhuikx.github.io/LLM-Booster/compass/m31_1p1d_roofline_compare.html>**

![M3.1 1P1D 吞吐对交互性：kernel 优化到位对当前 kernel](png/m31_1p1d_roofline_curve.png)

同一组 A / B 配置、同一份 agentx 负载，GPU step 时间改用 step roofline 定价：每个模块取 kernel 启动下限、FLOPs / 峰值算力、访存量 / 带宽、通信时间中的最大值，平台读数在 MI355X 上实测。主机侧开销模型不变。结果表示每个 kernel 都跑到硬件上限时的情形，与按当前 kernel 校准的 step-linear 仿真和真跑并排。

- 结论：c8–c32 选 A，吞吐、p90 交互性和 TTFT 都领先；c64 各有所长（A 吞吐高 5%、TTFT 低一半，B 的 p90 交互性高 4%）；c140、c256 两者 TTFT 都超过 100 s，单机 1P1D 已过载。与当前 kernel 的结论一致。
- 优化空间：p90 交互性约 1.8–2.3 倍，吞吐约 1.1–1.6 倍。
- 敏感性：算力峰值和访存带宽打 8 折、6 折（kernel 只优化到七八成、六成）时，c8–c64 每档都是 A 的吞吐和交互性同时领先，c64 的“各有所长”只在满分 roofline 下出现。低并发时当前 kernel 的交互性约相当于 roofline 的六成。
- 数据来源：`/share_nfs/xingjche/m31pd/roofline/full`（12 个点，每点 900 s、一个发送顺序）和 `roofline/compare/data.json`。step roofline 对 M3.1 的支持（稀疏注意力、NVFP4 cache、DSpark drafter、仅 roofline 定价）还在本地分支 `pit2/m31-roofline` 上，尚未推送到 jgong5/ATOM。说明见 LLM-Booster #596。

## Step roofline：#791 配置只换 step 定价（5 个模型）

**对比页：<https://wuhuikx.github.io/LLM-Booster/compass/roofline_791.html>**

把 #791 各已评分配置的仿真重跑一遍，只把 step law 换成 step roofline（`--step-roofline`：每个模块取 kernel 下限、FLOPs / 峰值算力、访存量 / 带宽和通信时间中的最大值，不拟合任何参数），host law、KV 链路和 Store law、负载、部署参数都不变，用各线自己的评分工具对比 #823 的同一批有效真跑，每点 1 个 seed。下表为平均绝对误差（%，正式 law → roofline）和三项（TTFT P90、TPOT P90、吞吐）都在 10% 以内的点数：

| 模型 | 点数 | TTFT P90 | TPOT P90 | 吞吐/GPU | 三项都在 10% 内 |
|---|--:|--:|--:|--:|--:|
| DeepSeek-V4.1-Flash | 21 | 3.6 → **14.0** | 2.7 → **23.8** | 1.1 → **9.1** | 20 → **5** |
| MiniMax-M3.1-Flash | 15 | 6.9 → **44.5** | 2.5 → **24.1** | 1.4 → **20.5** | 10 → **0** |
| GLM-5.3-Flash | 14 | 3.3 → **43.6** | 3.4 → **60.4** | 1.4 → **112.0** | 14 → **0** |
| Qwen3.8-Flash-Next（Cell A） | 7 | 2.0 → **62.0** | 3.8 → **64.5** | 1.0 → **148.0** | 7 → **0** |
| Kimi-K3 | 4 | 2.6 → **43.8** | 3.2 → **37.1** | 1.5 → **49.5** | 4 → **0** |

- 结论：只用 roofline，step 普遍被算快，decode 尤其明显，TPOT P90 在大多数点偏快 20–85%；闭环客户端因此多发请求：GLM、Qwen 在高并发下仿真吞吐是真跑的 2–5.5 倍，M3.1 +2% ~ +92%，DSv4.1 −12% ~ +21%，Kimi +32% ~ +51%。roofline 给的是每个 kernel 都跑到硬件上限时的下界，不能代替按当前 kernel 校准的 law 预测真跑。
- 原因：把真跑的 step 用 roofline 重新定价，decode 只有实测的约 0.3–0.95（DSv4.1 单条序列 0.37，M3.1 0.70–0.99，GLM 0.29–0.49，Qwen 约 0.5–0.7，Kimi 约 0.6），roofline 几乎只算了读权重；prefill 在 DSv4.1 的大 chunk 上基本准（1.00–1.06），M3.1 0.56–0.64（PP 的 P 端 0.26–0.42），GLM、Kimi 约 0.5，Qwen 约 0.25。排队饱和的点（GLM / Qwen c512、DSv4.1 高负载 P/D）TTFT 反而偏高 10–31%。
- Qwen3.8-Flash-Next Cell B 只做仿真（没有真跑），页面上列的是 roofline 相对 law 仿真的差异。没有跑的点：Kimi-K3 c8 / c16 / c32（host law 只在 Crusoe 上）和 Cell B。MiniMax-M3.1-Flash Cell C 1P2D（c240）12-07 在单独的启动窗口里补跑完成，已列入表格。
- 代码：主线的 roofline 对这 5 个模型都会拒绝定价，补齐的代码在 g08 本地分支（未 push）：`rl791/dsv41-ab`、`rl791/dsv41-c`、`rl791/m31-cellA`、`rl791/m31-combo2`、`rl791/dspark`、`rl791-glm`、`rl791/qwen-roofline`、`rl791/kimi`，各有手算单元测试；同一代码树上换回 law 定价时结果与正式运行逐字节一致。
- 数据来源：`~/agent_scratch/rl791/{dsv41,m31,glm,qwen,kimi}/`（results.tsv、LOG.md），页面由 `~/agent_scratch/rl791/page/gen_page.py` 生成。
