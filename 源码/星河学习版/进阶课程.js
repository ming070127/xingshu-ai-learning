(() => {
 'use strict';
 const {sources,groups,curriculum}=window.DirectionCurriculum;
 Object.assign(sources,{
  probml:['Probabilistic Machine Learning: Advanced Topics · Kevin Murphy','https://mitpress.mit.edu/9780262048439/probabilistic-machine-learning/'],
  conformal:['Conformal Prediction · Angelopoulos 与 Bates','https://arxiv.org/abs/2107.07511'],
  active:['From Theories to Queries · Burr Settles','https://proceedings.mlr.press/v16/settles11a.html'],
  ewc:['Overcoming Catastrophic Forgetting · Kirkpatrick 等','https://doi.org/10.1073/pnas.1611835114'],
  adapt:['Domain-Adversarial Training · Ganin 等','https://www.jmlr.org/papers/v17/15-239.html'],
  meta:['Model-Agnostic Meta-Learning · Finn 等','https://proceedings.mlr.press/v70/finn17a.html'],
  hyperband:['Hyperband · Li 等','https://www.jmlr.org/papers/v18/16-558.html'],
  dataCards:['Data Cards · Pushkarna 等','https://arxiv.org/abs/2204.01075'],
  nas:['Neural Architecture Search · Zoph 与 Le','https://arxiv.org/abs/1611.01578'],
  bayesopt:['Practical Bayesian Optimization · Snoek 等','https://arxiv.org/abs/1206.2944'],
  cma:['The CMA Evolution Strategy · Nikolaus Hansen','https://cma-es.github.io/'],
  pareto:['NSGA-II · Deb 等','https://doi.org/10.1109/4235.996017'],
  lean:['Theorem Proving in Lean 4','https://lean-lang.org/theorem_proving_in_lean4/'],
  z3:['Programming Z3 · de Moura 与 Bjørner 等','https://theory.stanford.edu/~nikolaj/programmingz3.html'],
  mcts:['A Survey of Monte Carlo Tree Search Methods · Browne 等','https://doi.org/10.1109/TCIAIG.2012.2186810'],
  bandit:['Bandit Algorithms · Lattimore 与 Szepesvári','https://tor-lattimore.com/downloads/book/book.pdf'],
  dr:['Doubly Robust Off-policy Value Evaluation · Jiang 与 Li','https://proceedings.mlr.press/v48/jiang16.html'],
  options:['Between MDPs and Semi-MDPs · Sutton 等','https://www.cs.ualberta.ca/~sutton/papers/SPS-aij.pdf'],
  visionCourse:['Stanford CS231n · Deep Learning for Computer Vision','https://cs231n.stanford.edu/'],
  coco:['Microsoft COCO · Lin 等','https://arxiv.org/abs/1405.0312'],
  track:['ByteTrack · Zhang 等','https://arxiv.org/abs/2110.06864'],
  pose:['Human Pose Estimation With Part Affinity Fields · Cao 等','https://arxiv.org/abs/1611.08050'],
  separation:['DCASE · Spatial Semantic Segmentation of Sound Scenes','https://dcase.community/challenge2026/task-spatial-semantic-segmentation-of-sound-scenes'],
  mir:['Fundamentals of Music Processing · Meinard Müller','https://www.audiolabs-erlangen.de/resources/MIR/FMP/C0/C0.html'],
  faiss:['Faiss · 向量搜索文档','https://faiss.ai/'],
  ir:['Introduction to Information Retrieval · Manning 等','https://nlp.stanford.edu/IR-book/'],
  spatiotemporal:['DCRNN · Li 等','https://arxiv.org/abs/1707.01926'],
  landsat:['USGS · Landsat Missions','https://www.usgs.gov/landsat-missions'],
  weather:['ECMWF · AIFS Machine Learning Data','https://www.ecmwf.int/en/forecasts/dataset/aifs-machine-learning-data'],
  flowmatch:['Flow Matching · Lipman 等','https://arxiv.org/abs/2210.02747'],
  cfg:['Classifier-Free Diffusion Guidance · Ho 与 Salimans','https://arxiv.org/abs/2207.12598'],
  hri:['Human–Robot Interaction · Bartneck 等','https://www.human-robot-interaction.org/'],
  ras:['IEEE RAS · 机器人研究方向','https://www.ieee-ras.org/technical-committees/list-of-technical-committees/'],
  cards:['Model Cards for Model Reporting · Mitchell 等','https://arxiv.org/abs/1810.03993'],
  dpSGD:['Deep Learning with Differential Privacy · Abadi 等','https://arxiv.org/abs/1607.00133'],
  energy:['Green AI · Schwartz 等','https://arxiv.org/abs/1907.10597'],
  inverse:['The Elements of Statistical Learning · Hastie 等','https://hastie.su.domains/ElemStatLearn/'],
  materials:['Materials Project · 计算材料数据库文档','https://docs.materialsproject.org/'],
  phillips:['Differentiable Physics with ΦFlow · Holl 等','https://arxiv.org/abs/2001.07420'],
  nengo:['Nengo · 神经计算建模文档','https://www.nengo.ai/nengo/'],
  qml:['Quantum Machine Learning · Schuld 等','https://arxiv.org/abs/1409.3097'],
  kt:['Deep Knowledge Tracing · Piech 等','https://arxiv.org/abs/1506.05908']
 });
 groups.push(
  ['probabilistic','概率与不确定性','#b1d5fa','从观测更新、图模型到可信区间。'],
  ['adaptive-learning','数据与持续学习','#a9d5a9','样本、任务和部署环境变化时如何学习。'],
  ['robot-interaction','机器人交互与协作','#f5b9d4','人与机器人、机器人之间的共享空间和协作。'],
  ['applications','行业与科学应用','#e6cb99','把通用方法带入领域数据和实际评价。'],
  ['cognitive','认知与新型计算','#b7acf2','行为建模、神经信号与新型计算表达。']
 );
 // 与现有课程使用同一数据结构。最后两列为直接先修和参考资料。
 curriculum.push(
  ['uncertainty','probabilistic','概率推断与不确定性','用先验、观测、推断和校准解释预测的可信范围。','prediction-coverage',[
   ['prob-graphs','概率图模型与消息传递','Probabilistic Graphical Models','节点相连时，怎样把联合分布拆成小因子？','概率图用条件独立结构组织联合分布。贝叶斯网络按每个节点给定其父节点的条件分布分解。','p(x₁,…,xₙ)=∏ᵢp(xᵢ|Pa(xᵢ))','给出气源、房间温度和温度计三项变量，画出条件依赖并写下分解式。','连接表示建模假设。统计依赖本身不足以确认干预关系。','bayes graph','probml'],
   ['monte-carlo-inference','MCMC 与采样诊断','MCMC and Diagnostics','后验的归一化常数难算时，怎样近似求期望？','构造以目标后验为平稳分布的马尔可夫链。样本通常相关，因此要检查混合、多个链与有效样本量。','Metropolis–Hastings 接受率 α=min(1, [π(y)q(x|y)]/[π(x)q(y|x)])','用对称提议在两个峰之间采样，比较不同步长访问两个峰的频率。','链停留在单个峰时，增加少量迭代仍可能得不到可靠近似。','sampling prob-graphs','probml'],
   ['variational-inference','变分推断与 ELBO','Variational Inference','能否把求后验变成优化问题？','选一个容易计算的分布族 q，用证据下界逼近后验。VAE 将这个近似推断步骤做成可共享的编码器。','ELBO=E_q[log p(x,z)−log q(z)]','比较单峰正态近似与双峰目标，找出单峰近似可能丢失的概率质量。','结果依赖近似族和优化。ELBO 改善不能单独证明所有后验统计量准确。','prob-graphs kl','probml'],
   ['particle-filter','粒子滤波与非线性状态估计','Particle Filtering','对称走廊让机器人有两个可能位置时，怎样同时保留？','粒子从状态模型向前传播，再按观测似然加权。有效样本量下降时可以重采样。','有效样本量 ESS=1/∑ᵢwᵢ²（权重归一化）','比较权重均匀的四个粒子与一个粒子占全部权重时的 ESS。','重采样可能过早丢掉低权重假设。需检查粒子数量、提议和传感噪声。','robot-kalman monte-carlo-inference','probml'],
   ['conformal-interval','保形预测与覆盖率','Conformal Prediction','同样的 MAE 对应的预测区间会一样宽吗？','在独立校准集上计算误差分数，用有限样本秩分位数构建区间。常用保证是交换性下的新样本边际覆盖。','k=⌈(n+1)(1−α)⌉；k≤n 时取第 k 小残差','切换目标覆盖率并改变测试数据范围，同时观察区间宽度与经验覆盖率。','总体覆盖不保证每个群体或每个输入的覆盖。时间依赖和分布变化需要专门处理。','calibration metrics forecast-baseline','conformal']
  ]],
  ['adaptive-methods','adaptive-learning','主动、迁移与持续学习','用标注预算、跨域留出和旧任务回测检查学习策略。','label-budget',[
   ['weak-labels','弱监督与标签冲突','Weak Supervision','规则自动给出的标签发生冲突时怎么办？','把词典、规则、旧模型等当作可能弃权的噪声来源。用人工复核的小型集合检查准确率、冲突与覆盖。','标签函数 λⱼ(x)∈{空标, 类别 1,…,类别 K}','为同一短句写两条可能冲突的标注规则，并记录何时交给人工。','高度相关的规则重复投票会夸大一致性。规则输出不能直接当作独立真值。','semisup text-classification','dataCards'],
   ['active-query','主动学习与标注预算','Active Learning','只允许标注四个样本时，哪些样本最值得问？','模型可以优先查询不确定位置，也可考虑样本多样性或标注成本。选样、标注、训练在同一轮迭代串联。','二分类不确定度示例 1−|2p−1|','在一维实验中比较均匀位置和边界附近的查询，用同一留出样本打分。','不确定的样本也可能是噪声或离群点。评估集需独立于查询循环。','weak-labels calibration','active'],
   ['domain-adaptation','域适应与分布外泛化','Domain Adaptation & Generalization','白天学到的分类器到夜间还可靠吗？','对齐源域与目标域的表示可以减小某些输入分布差异。域泛化在训练时不依赖目标域样本，需用独立新域检验。','用源域任务损失和域差异约束共同训练','分别留出一台相机与一种天气，比较随机拆分和按域拆分的准确率。','输入相近不确保标签规律相同。强行对齐可能发生负迁移。','transfer shift generalize','adapt'],
   ['few-shot-meta','少样本、多任务与元学习','Few-shot and Meta-learning','每类只给几个样本时，怎样复用旧任务的经验？','少样本分类可从支撑集估计类原型。元学习在许多任务上练习适应，并用独立查询集衡量适应结果。','原型 cₖ=mean(f(x):y=k)，按距离匹配查询','把新类的支撑样本由 1 个增到 5 个，检查原型移动和错误样本。','支撑集与查询集泄漏会高估效果。多任务共享也可能引入任务冲突。','domain-adaptation embed','meta'],
   ['online-learning','在线学习与概念漂移','Online Learning & Concept Drift','数据依次到达，何时该更新模型？','每步先做预测，再用届时可获得的标签更新。滑动窗口和遗忘系数控制旧数据的影响。','先预测 ŷₜ，再观测 yₜ，最后更新 θₜ₊₁','用滚动回测模拟每周更新，比较长期窗口和短窗口对模式改变的反应。','滞后标签不能提前用来训练，短窗口在平稳阶段也会更不稳定。','rolling-eval shift sgd','fpp'],
   ['continual-learning','持续学习与灾难性遗忘','Continual Learning','模型学会任务 B 后，怎样确认仍然会任务 A？','每次学习新任务后回测旧任务。回放保留代表样本，EWC 对旧任务重要参数的移动施加惩罚。','EWC 罚项示例 (λ/2)∑ᵢFᵢ(θᵢ−θᵢ* )²','制作任务×训练阶段矩阵，记录第二阶段学习前后的旧任务得分。','持续学习需明确是否给任务身份、可保留多少数据，以及推理时要区分哪些类。','online-learning regularize','ewc']
  ]],
  ['data-automl','adaptive-learning','数据质量、基准与 AutoML','从数据来源和有效划分走到预算受限的自动搜索。','validation-audit',[
   ['data-audit','数据审计、数据卡与弱标签复核','Data Quality and Data Cards','样本数量扩大后，为什么测试得分可能被虚增？','审计粒度、重复、来源、标签版本和缺失模式。按主体、时间或来源划分数据，并记录适用范围。','同一主体的数据应在同一个划分内（分组评估）','用验证实验比较随机划分与按主体划分，追查哪条重复记录跨越了边界。','移除重复需要判断任务语义。周期观测与重复复制应区别处理。','leakage reproduce weak-labels','dataCards'],
   ['budget-search','多保真调参与 Hyperband','Resource-aware Hyperparameter Search','训练预算很少时，怎样先淘汰明显较差的候选？','以步骤、样本或分辨率作为保真度，先给很多候选小预算，再让部分候选获得更多资源。','比较同一总资源下的候选数、每轮预算和最终误差','用三轮假想验证分数执行逐次减半，并检查学习慢的候选是否被太早淘汰。','低预算排名未必保留高预算排序。测试集应保留给最终固定方案。','hyper data-audit','hyperband'],
   ['arch-search','神经架构搜索与训练预算','Neural Architecture Search','搜索结构比换一个训练配方更有效吗？','先定义可选层、连接、宽度等搜索空间，再固定训练配方和资源预算评估候选。','目标可同时含验证误差、延迟与参数量','固定输入尺寸和训练预算，比较宽浅与窄深结构的收敛及耗时。','共享权重或早停能节省成本，也会改变候选排序。最终候选需重新验证。','budget-search mlp','nas']
  ]],
  ['blackbox','planning','黑箱优化与进化计算','从随机基线走向代理搜索、种群更新和多目标折中。','tradeoff-front',[
   ['bayes-optimization','贝叶斯优化与采集函数','Bayesian Optimization','一次仿真很贵时，下一次应试哪个参数？','用代理模型估计试验结果及不确定性。采集函数同时考虑已知好区域和未知区域。','最小化示例 EI(x)=E[max(f_best−f(x),0)]','对照随机选电机增益与按预期改进选增益，记录相同预算的最好误差。','代理拟合、噪声估计和搜索空间很重要。高维搜索须重新比较随机基线。','gp active-query hyper','bayesopt'],
   ['evolutionary-search','进化搜索与 CMA-ES','Evolutionary Search & CMA-ES','没有可用梯度时，怎样更新候选群体？','遗传算法可以选择、交叉和变异。CMA-ES 用表现较好的样本更新连续采样分布的均值和协方差。','采样 xᵢ∼N(m,σ²C)，按适应度选优后更新','在一个倾斜椭圆损失面上比较独立随机搜索与协方差沿长轴调整后的采样。','两类方法的搜索空间和预算应对齐，种群结果需多个随机种子。','bayes-optimization sampling eigen','cma'],
   ['pareto-front','多目标优化与帕累托前沿','Pareto Optimization','误差小但耗电多的方案，应该直接淘汰吗？','同时最小化多个目标时，若一个方案各项都不差且至少一项更好，它支配另一个方案。非支配解展示取舍。','a 支配 b 当且仅当 ∀j:aⱼ≤bⱼ，且 ∃j:aⱼ<bⱼ','改变允许的功耗，重新找出可行集合的非支配方案。','指标方向必须统一。凸形以外的前沿可能无法用单次线性加权找到。','evolutionary-search combinatorial-opt','pareto']
  ]],
  ['formal-reasoning','planning','神经符号、约束求解与定理证明','把自然语言条件写成显式假设和可检查的结论。','rule-check',[
   ['knowledge-rules','知识规则、谓词与约束','Knowledge Rules and Constraints','“同一老师同一时段只有一节课”怎样表示？','谓词描述对象和关系，逻辑规则表达从前提到结果的推导。也可以定义不可违反的约束。','同一时段的课程 A、B 若不同，则教师标识不能相同','把一条排课限制写成条件、变量与允许取值，找一个恰好违反它的例子。','前提错误或缺漏时，形式化推导也可能无法反映真实需求。','symbolic-planning knowledge-relations','z3'],
   ['sat-smt','SAT、SMT 与程序约束','SAT, SMT and Program Constraints','排不出时，怎样找出发生矛盾的规则？','SAT 求布尔公式可满足性，SMT 在整数、位向量等背景理论下判断约束。求解器可在支持时报告冲突约束集合。','求满足 C₁ ∧ C₂ ∧ … ∧ Cₙ 的可行赋值','逐条启用教室、教师、时段约束，观察可行解数量如何变化。','约束集合可满足只证明存在满足当前形式化条件的解，原始需求仍需核对。','knowledge-rules combinatorial-opt','z3'],
   ['verified-reasoning','候选生成、程序合成与形式验证','Candidate Generation & Verification','语言模型提出的证明或程序怎样独立核查？','模型可生成候选，规则检查器、测试或证明内核提供不同强度的核验。证明内核检查形式化定理的推导。','候选 → 检查器 → 通过，或返回反例/错误','先用样例检查排序程序，再写“输出保留输入元素且有序”作为需要证明的性质。','测试覆盖有限输入。形式证明依赖已写出的规格与可信检查器。','sat-smt agent-eval','lean']
  ]],
  ['sequential-decision','rl','序贯决策、部分可观测与离线评估','从探索、信念更新和树搜索走向执行与评估。','bandit-regret',[
   ['contextual-bandits','上下文老虎机与探索代价','Contextual Bandits','推荐系统每次只看到被选择内容的反馈时，怎样试新选项？','按当前上下文选动作并得到即时回报。ε-贪心、UCB 和 Thompson 采样以不同方式分配尝试。','遗憾示例 Rₜ=∑ₜ(μ*−μ(aₜ))','固定同一随机回报序列，调探索概率并比较累积遗憾。','即时反馈无法表达动作的长期状态后果。离线日志还受旧策略覆盖范围约束。','explore rec-ranking','bandit'],
   ['belief-state','POMDP 与信念状态','POMDPs and Belief States','只能看到传感读数时，规划器该拿什么当状态？','用隐藏状态的后验分布作为信念。预测传播动作影响，新的观测用似然重加权。','b′(s′)∝p(o′|s′)∑ₛp(s′|s,a)b(s)','让机器人面对外观相同的两扇门，比较单点位姿与两个位置假设的计划。','精确表示和规划在大空间很昂贵，近似质量会影响动作选择。','mdp particle-filter','plan'],
   ['tree-planning','蒙特卡洛树搜索与博弈搜索','Monte Carlo Tree Search','很深的决策树应先展开哪条分支？','MCTS 重复选择、扩展、模拟或估值、回传。树策略把高估值分支与少访问分支一起考虑。','UCT 示例 Q(s,a)+c√(log N(s)/N(s,a))','给根节点两条分支不同访问次数与均值，比较改变探索常数后的选择。','模拟或价值估计偏差会影响搜索。随机、对抗、部分可观测场景需不同设定。','planning-state value contextual-bandits','mcts'],
   ['off-policy-eval','离线策略评估与覆盖','Off-policy Evaluation','只有旧策略日志，能评估新策略吗？','重要性加权用新旧动作概率比重加权历史回报。双重稳健估计合用权重与回报模型。','一步权重 w=π_new(a|s)/π_log(a|s)','列出日志策略从未选过的动作，说明为什么不能从现有回报直接估计它。','覆盖不足或权重极端时估计不稳定。按任务风险设置最小数据要求。','offline contextual-bandits','dr'],
   ['hierarchical-safe','分层策略与安全执行','Hierarchical Policy & Safe Execution','策略如何使用“走到门前”这类多步技能？','将高层任务选择与低层策略拆开。选项包括启动条件、内部策略和停止条件，执行时仍可检查外部约束。','option=(启动集合 I，策略 π，终止概率 β)','为仿真导航定义“跟踪路径”和“等待通行”，明确何时结束、何时回退。','奖励与停止条件若遗漏安全约束，任务高分仍可能产生不可接受的动作。','belief-state robot-safety pg','options mit']
  ]],
  ['video-vision','perception','二维视觉、检测与视频跟踪','用同一目标解释框、像素、关键点、轨迹与失效指标。','detection-choice',[
   ['detection-eval','检测框、NMS 与 AP','Detection Boxes, NMS & AP','两个框盖住同一对象时，如何减少重复预测？','检测器给出候选框和置信度。NMS 抑制与已选高分框重叠较大的同类框。AP 按置信度与匹配规则汇总查准查全。','IoU=交集面积/并集面积','改变 NMS 阈值，比较重复框与漏掉相邻目标的情形。','NMS 阈值与评估 IoU 阈值作用不同。拥挤场景会让重叠抑制更难。','detection metrics','coco'],
   ['pixel-vision','像素分割、图像恢复与缺陷检测','Segmentation & Image Restoration','图像看起来干净后，缺陷会更容易检测吗？','恢复解决噪声、模糊或低分辨率，分割输出像素级类别或实例。两者应同时核对细节和任务指标。','Dice=2|预测∩标注|/(|预测|+|标注|)','在同一张带细小裂纹的合成图上比较去噪前后的掩码。','过强去噪会抹掉小物体。画质评分与下游识别效果可能变化不同。','segmentation detection-eval','visionCourse'],
   ['motion-track','多目标跟踪与身份关联','Multi-object Tracking','遮挡几帧后，系统怎样认出还是同一个目标？','用预测运动、框重叠或外观相似度把当前检测关联到轨迹。低分检测可在合适规则下延续被遮挡目标。','关联代价示例 c=λ(1−IoU)+(1−λ)×外观距离','画两条交叉轨迹，比较只用框距离与加入外观特征的匹配。','检测漏检和关联错误都会损坏轨迹。应单独检查身份切换。','detection-eval robot-kalman','track'],
   ['pose-action','关键点、动作识别与视频定位','Pose and Action Recognition','一帧里手抬起来，是否足以判断完整动作？','姿态估计输出带置信度的关键点。动作识别使用运动序列，时序定位要预测动作开始与结束。','关节点轨迹：(xₜ,yₜ,cₜ)，t 从起点到终点','打乱同一动作的帧序，检查单帧视觉线索与时序线索各自保留什么。','遮挡、镜头变化和关键点抖动会影响下游，应与活动边界误差分开检查。','motion-track rnn','pose']
  ]],
  ['spatial-audio','perception','音频分离、空间听觉与音乐计算','从多通道波形走到声源、事件和音乐结构。','audio-arrival',[
   ['audio-separation','音源分离与语音增强','Source Separation & Enhancement','两个人同时说话时，能从混合信号分离出各自声音吗？','用频谱掩码、时域模型或空间信息估计目标波形。语音增强常把目标语音与其余成分分开。','教学混合 x(t)=s₁(t)+s₂(t)','把两个接近频率的信号相加，改变窗长并观察频域掩码可否分开它们。','同频重叠时简单频率掩码不足。应同时评估失真、残留及后续识别。','audio-stft speech-asr','separation'],
   ['audio-position','声源方向与到达时间差','Sound Localization & TDOA','两只麦克风为什么可以估计声音从哪侧来？','在短时间内比较两路信号的相对延迟。近似平面波下，延迟与麦克风间距、传播速度及入射角有关。','远场例 Δt=(d/c)sinθ（角度相对阵列法线）','用相关峰估计已知合成时移，再改变阵列间距看估计角度。','双麦克风不能确定完整三维位置。混响、多声源与周期信号会造成多解。','audio-stft robot-frames','separation'],
   ['audio-events','环境声事件与音乐结构','Sound Events & Music Information Retrieval','如何区分“检测到铃声”和“知道铃声何时开始”？','音频事件检测输出类别与起止。音乐检索还利用节拍、音高类别等特征，对齐片段和结构。','时间 IoU=区间交集时长/区间并集时长','把同一铃声加到三个不同背景，分别检查识别、起止边界和噪声干扰。','短事件对边界误差敏感。必须说明按事件还是按时间片计分。','audio-separation audio-position','separation mir']
  ]],
  ['retrieval-systems','structured','检索系统与个性化进阶','在统一候选集上验证索引、混合排序、引用和推荐覆盖。','hybrid-ranking',[
   ['approximate-neighbors','近似向量搜索与索引评估','Approximate Nearest Neighbors','向量库加速后，会漏掉多少真实近邻？','索引以减少计算为目标，只搜索部分空间或通过图路径找到近似邻居。精确搜索可作离线参照。','邻居 Recall@K=|近似结果∩精确结果|/K','固定向量和距离，对比扫描范围缩小后的查询代价与邻居召回。','邻居召回与任务相关性不同。构建、更新、内存和查询延迟应分别记录。','knn rec-retrieval','faiss'],
   ['hybrid-retrieval','词项匹配、混合召回与重排','Hybrid Retrieval','关键词和语义检索各漏掉的资料，如何合在一起？','稀疏检索能保留罕见词和编号，稠密检索提供语义候选。可用排名融合减少原始尺度差异。','RRF(d)=∑ⱼ1/(k+rⱼ(d))','切换“术语精确查询”和“同义改写”，比较两路召回与融合排序。','候选池决定后续上限。融合参数和重排应使用独立查询评估。','approximate-neighbors rerank text-features','ir'],
   ['grounded-rag','证据覆盖、图检索与引用核验','Evidence Retrieval & Citation Verification','回答引用了一段原文，原文真的支持结论吗？','查证时分别判断证据是否被检索到、是否被正确使用，以及每个断言能否定位到具体段落或关系。','流程：召回证据 → 推理与引用 → 逐断言核查','给一个跨两份课程通知的问题，先列出所需证据，再分别移除其中一份。','语义相似的文段可能过期或与主体不一致。路径本身也需要可验证来源。','hybrid-retrieval knowledge-relations rag','ir'],
   ['rec-cold-start','冷启动、多样性与个性化评估','Cold Start and Diversity','新课程没有点击记录时，怎样进入候选？','用内容或类别特征做冷启动基线。排序后可用覆盖或相似度约束平衡个性化与多样性。','重排例：相关性 − λ×与已选项的最大相似度','在推荐列表中加入一门只有文本的新课程，对照相关性、类目覆盖与前排位置。','多样性不是任意增加生僻内容。要区分新用户、新物品和老用户新兴趣。','hybrid-retrieval rec-evaluation contextual-bandits','rec']
  ]],
  ['spatiotemporal-ai','structured','时空预测、遥感与地理智能','把邻接、轨迹、遥感和环境基线纳入同一验证框架。','nearby-forecast',[
   ['spatiotemporal-graphs','时空图与邻站预测','Spatiotemporal Graphs','预测本站客流时，邻站历史能提供什么信息？','图描述地点间连接，时序模型描述历史到未来的演化。空间聚合应使用预测时可获得的数据。','教学融合：ŷᵢ=w×本站历史+(1−w)×邻站历史','改变邻站权重，比较稳定日和流量传播日的回测误差。','物理距离不总等于传播关系。空间留出对新区域外推尤为重要。','graph-messages rolling-eval','spatiotemporal'],
   ['trajectory-forecast','轨迹预测与多模态误差','Trajectory Forecasting','路口有多个合法方向时，预测平均路线会怎样？','预测未来位置序列或多个候选。用平均、终点和场景约束等指标分别核验。','ADE=(1/H)∑ₕ‖ŷₕ−yₕ‖₂','把“左转”和“右转”两条路径取平均，画出它可能经过的不可通行区域。','单一轨迹误差不能衡量多个合理未来的概率，也不代表规划安全。','spatiotemporal-graphs motion-track','spatiotemporal'],
   ['remote-change','遥感配准与变化检测','Remote Sensing & Change Detection','两张卫星影像相减，变化全是地物变化吗？','先核对投影、配准、分辨率和云掩码，再比较时间上的光谱或语义变化。','双时相示例 ΔI=对齐后影像₂−影像₁','对同一棋盘图平移一格再相减，区分配准误差和真实目标变化。','季节、传感器和大气不同也会产生变化信号。跨地点测试更能检验泛化。','pixel-vision domain-adaptation camera-model','landsat'],
   ['environment-forecast','天气、能源与环境预测','Weather and Energy Forecasting','模型下一小时很准，是否也能预测罕见极端事件？','比较持续性、季节性、数值模型或集合预测等基线，按区域、步长和事件强度分别评估。','报告整体误差、分位数损失和极端事件召回','用城市用电教学序列模拟热浪，把平日 MAE 与极端日误差分开。','平均指标会掩盖极端事件。训练与评估需避免用事后修订信息预测过去。','spatiotemporal-graphs forecast-baseline conformal-interval','weather fpp']
  ]],
  ['generation-in-depth','gen','生成模型与多媒体生成进阶','理解向量场、条件控制与逐项验证。','media-adherence',[
   ['flow-matching','流匹配与连续生成','Flow Matching','训练向量场怎样把噪声样本送到数据分布？','先约定连接起始与目标分布的概率路径，再回归随时间变化的速度场。生成时积分常微分方程。','dx/dt=vθ(x,t)，训练可回归条件路径速度','先对照一维常速度路径与弯曲路径，再观察步长改变时的终点误差。','与扩散的联系取决于路径和参数化。步数和质量需要在同一模型上实测。','flow diffusion derivative','flowmatch'],
   ['generation-conditioning','条件控制、局部编辑与一致性','Conditional Generation & Editing','修改一处图像时，怎样单独检查其余内容是否被改动？','通过文本条件、遮罩或结构条件控制生成。沿编辑范围、保持区域和跨帧一致性分别核查。','引导例：ε_guided=ε_uncond+w(ε_cond−ε_uncond)','改变控制强度，用同一原图比较指令遵循与非目标区域的保留情况。','控制更强也可能牺牲多样性或产生伪影。要报告保持失败的位置。','flow-matching conditioned-media','cfg'],
   ['media-evaluation','图像、音频与视频生成评估','Generative Media Evaluation','一个平均相似分数能覆盖所有生成失败吗？','将条件符合、保真、多样性和人类偏好分开记录。音频检查节奏与可懂度，视频检查运动与身份稳定。','报告失败项及样本数，而非只报一个均分','对同一组教学结果切换评估权重，找出高平均分却违反关键要求的样本。','自动指标与人评可能不一致，提示与评估样本应可追溯。','generation-conditioning vision-language audio-events','clip']
  ]],
  ['robot-collaboration','robot-interaction','人机交互、协作与专用机器人','把可观测意图、共享控制和单机导航扩展到多人多机。','aisle-coordination',[
   ['shared-autonomy','人机交互、共享控制与触觉反馈','Human–Robot Interaction & Shared Autonomy','人操纵机械臂时，何时应由系统辅助而非接管？','融合操作者指令、任务候选和安全约束。用可撤销的辅助和明确状态反馈确认控制权。','教学融合指令 u=(1−λ)u_human+λu_assist','在模拟杯子抓取中改变辅助强度，记录用时、纠错次数和操作者干预。','意图推断可能出错。真实装置的力、速度和停止机制须独立评估。','robot-grasp robot-safety','hri'],
   ['robot-fleets','多机器人调度与通行冲突','Multi-robot Scheduling','两台机器人各走最短路，为什么仍可能互相等待？','任务层分配目标，交通层给狭窄通道分配时段，再由各自控制器跟踪。','调度约束：同一通道同一时段至多分配一台','比较同时进入和预约放行的通行记录，检查最大等待时间。','一台设备延迟可能让整张计划失效。需考虑重排、通信和等待上限。','robot-local-plan multiagent-coordination combinatorial-opt','ras'],
   ['robot-morphologies','软体、仿生与专用机器人','Soft, Bio-inspired & Field Robotics','田间、水下和室内环境怎样改变机器人设计？','操作环境改变传感可用性、接触与动力学。软体结构可顺应接触，也带来更难估计的形状和控制。','输入 u、隐状态 x、观测 y 的含义随机构和环境变化','为室内配送与水下巡检分别列出可用定位观测、控制目标和失效模式。','单一模拟环境的验证不足以外推到其他机构、介质或载荷。','state-space locomotion robot-transfer','ras']
  ]],
  ['trust-in-practice','trust','安全、隐私与模型评估进阶','用分群证据、拒答与成本指标核对部署判断。','selective-risk',[
   ['ood-abstention','分布外检测与选择性预测','OOD Detection & Selective Prediction','模型可以拒答时，怎样比较准确率才公平？','按信心或异常分数设拒答阈值，同时记录覆盖和已接受预测的错误率。','覆盖率=已接受数/总数；选择风险=已接受错误数/已接受数','调节置信阈值，找出一个低错误率但覆盖很差的设定。','置信度可能在分布外异常升高。应在不同来源和群体上验证。','conformal-interval shift calibration','nist'],
   ['mechanistic-interpretation','机制解释与可复现评估','Mechanistic Interpretability & Evaluation','内部组件看起来与某现象相关，怎样测试它是否有作用？','先定义行为和对照，再用消融、激活干预或归因检查影响。记录数据、版本和实验条件。','比较原行为与单一受控干预后的行为差异','对注意力实验屏蔽一个头或位置，区分对某样本的影响与跨样本结论。','相关特征不等同因果机制。模型可能通过其他路径补偿。','interpret multihead reproduce','cards'],
   ['private-learning','差分隐私、聚合与数据治理','Differential Privacy & Secure Aggregation','训练更新汇总后，如何衡量样本级隐私保护？','差分隐私约束相邻数据集输出分布的变化。安全聚合保护各参与方更新的可见性，治理记录数据用途与流向。','(ε,δ)-DP：P(M(D)∈S)≤e^εP(M(D′)∈S)+δ','比较裁剪、增加噪声和联邦汇总分别作用于流程哪一步。','不同保护机制解决不同问题。隐私预算需要累计记录，并观察对小群体的影响。','federated-learning privacy trust-evals','dpSGD nist'],
   ['efficiency-benchmark','绿色 AI 与成本基准','Green AI & Efficiency Benchmarks','精度相同的两个模型，哪一个更适合端侧？','固定设备、批量、任务和测量窗口，报告性能、延迟、内存和能耗。画非支配前沿比较取舍。','同时记录质量、P95 延迟、峰值内存与测量边界','给不同延迟预算各找一个可用模型，再检查是否存在各项都更好的替代。','离线脚本耗时不能代替长期峰值服务。能耗与硬件和工作负载有关。','edge-inference pareto-front distributed-training','energy onnx']
  ]],
  ['science-methods','scientific','科学计算、逆问题与材料建模','沿观测、物理模型、反演和领域外验证组织科学任务。','heat-grid',[
   ['inverse-problems','逆问题、正则化与参数反演','Inverse Problems & Regularization','只看终点温度，能唯一还原初始温度场吗？','逆问题从带噪观测估计参数或初值。先定义正向模拟及观测算子，再用先验或正则化限制可行解。','minₓ ‖F(x)−y‖²+λR(x)','观察热扩散前后高频细节变化，推断为什么小观测误差会影响反演。','多组初值可能产生相近观测。应报告不可辨识性和对先验的依赖。','physics-baselines ridge prob-graphs','inverse'],
   ['differentiable-sim','可微仿真与模型反演','Differentiable Simulation','怎样让一次模拟的误差参与调整物理参数？','在可微模拟器中对输出误差求参数梯度。也可以用采样或黑箱方法比较不可微参数。','θ 新=θ−η∇θ‖simulate(θ)−观测‖²','取两个可能热扩散系数，比较同一传感点的模拟曲线和观测误差。','离散化、有接触的事件和求解误差会影响梯度。还需独立复核物理合理性。','inverse-problems backprop bayes-optimization','phillips'],
   ['materials-models','材料表示与属性预测','Materials Representation & Property Prediction','怎样用结构数据判断新材料的某个属性？','将组成、晶体结构或原子邻接编码。用独立材料家族或计算条件做外推评估，并报告预测区间。','结构 → 特征或图 → 性质估计与不确定性','对照组成随机拆分与材料家族拆分，解释为什么得分可能不同。','数据来自计算时，模型误差和模拟近似都应计入。稳定性和可制造性需独立证据。','graph-messages conformal-interval inverse-problems','materials']
  ]],
  ['industry-cases','applications','工业、交通与业务专题','围绕未来窗口、误报成本和干预证据设计任务。','maintenance-alert',[
   ['maintenance-learning','工业检测与预测性维护','Industrial Inspection & Predictive Maintenance','故障很少时，怎样知道告警是否值得处理？','周期传感用时序残差、变化点或分类器输出告警。像素缺陷检测另需定位和严重度复核。','告警代价示例 C=C_FP×FP+C_FN×FN','改变漏检与误报成本，观察合成设备告警的最优阈值。','设备、班次与传感器差异需分组留出，报警时间还要早于故障。','ts-residual pixel-vision ood-abstention','nist'],
   ['logistics-ai','交通、物流与资源优化','Transportation & Logistics Analytics','预测需求完成以后，怎样形成可执行的配送计划？','把需求分布转成容量与时间窗的输入，再用路径、排程或仿真评估交付成本和稳健性。','流程：需求预测 → 容量约束与排程 → 服务水平评估','把需求从点预测换成上下界，检查原排程在高需求情况下是否可行。','优化结果依赖约束、成本和预测。历史平均需求不能覆盖突发拥堵。','forecast-baseline combinatorial-opt robot-fleets','or'],
   ['business-risk','需求预测、风控与反欺诈评估','Business Forecasting & Risk Evaluation','准确率很高的告警模型仍可能漏掉大多数异常吗？','用稀有事件的召回、精确率、校准和人工复核成本评估。按时间回测并检查政策变化。','Precision=TP/(TP+FP)，Recall=TP/(TP+FN)','在相同告警预算下比较两条精确率—召回率曲线，记录需要复核的样本数。','数据标注可能受历史策略影响。风险分数需要独立验证与人工复核。','imbalance calibration deployment-drift','nist'],
   ['policy-learning','社会科学与干预评估','Social Data & Intervention Evaluation','一项政策实施前后的变化，能直接解释成政策效果吗？','先界定研究对象、干预与反事实对照。观察性研究可用分层、加权或准实验设计核查识别假设。','双重差分示例：(干预后−干预前)−(对照后−对照前)','画两组干预前趋势，讨论平行趋势假设的适用性以及同期变化。','参与选择、测量变化和外溢效应可能改变估计含义。','ab-design causal-effect','causal']
  ]],
  ['human-centered-ai','applications','健康、教育与创意应用','用领域标签、评价对象与人的反馈检验模型。',null,[
   ['health-data','医学影像与健康数据建模','Medical Image & Health Data Analysis','同一受试者的两次检查能分到训练与测试吗？','影像任务可包含分割、分类或测量。应按受试者、采集机构或时间验证，核对数据来源和使用范围。','评估粒度：像素、单张影像、受试者或机构','用虚拟受试者编号模拟按图拆分和按人拆分，比较重复检查的影响。','教学验证不等于临床有效性。使用环境、误判成本和代表性需要专项研究。','pixel-vision data-audit trust-evals','nist'],
   ['knowledge-tracing','知识追踪与自适应教育','Knowledge Tracing & Adaptive Learning','连续做对几道题，能确认学生掌握了知识点吗？','用答题历史估计技能状态或下题正确率。题目难度、猜测和提示使用也会影响观测。','用历史回答预测 p(下一题答对|历史)','将同一知识点的简单题和迁移题分开回测，检查正确率能否跨题型外推。','预测下题得分不等于测得真实掌握。自适应推荐本身也会改变练习分布。','rnn calibration causal-dag','kt'],
   ['creative-ai','计算创意、游戏智能与文化资料','Creative AI, Games & Archives','生成结果很新颖时，如何知道它符合任务？','创作任务可用条件生成结合人工反馈，档案任务可用视觉文本检索。游戏 AI 常用搜索或策略来决策。','按约束符合、原创性、可读性与任务完成分别评分','为文化图片检索设计人物、时代和地点三个可核对维度，记录不确定标签。','人评协议和素材来源应可追踪。单个综合分数会掩盖冲突。','media-evaluation hybrid-retrieval tree-planning','clip plan']
  ]],
  ['cognitive-computing','cognitive','认知建模、神经信号与新型计算','从可检验行为模型延伸到事件编码与专门计算表示。','spike-response',[
   ['cognitive-models','认知建模与决策行为','Cognitive Models of Decision-making','同样的答对率能对应不同的决策过程吗？','认知模型同时解释选择、反应时或学习轨迹。可将证据积累与任务难度联系，并比较不同假设的预测。','观测对象可以是选择概率和反应时间分布','对照两种虚拟决策策略的正确率与反应时间，找出单指标不可区分的条件。','拟合行为曲线并不证明模型就是大脑机制。','prob-graphs contextual-bandits','probml'],
   ['neural-signals','脑机接口与神经信号解码','Brain–Computer Interfaces & Signal Decoding','怎样从受噪声影响的时间信号中读出可复现模式？','从授权记录中提取时频特征，用跨人或跨会话留出评估解码器。先检查设备噪声和伪迹。','波形 → 分窗特征 → 解码 → 按主体回测','在合成双频信号中注入干扰，检查频带特征、噪声与分类错误的关系。','主体、设备和会话间的变化会影响泛化。教学信号不用于健康判断。','audio-stft domain-adaptation','audio'],
   ['spiking-networks','脉冲神经网络与类脑计算','Spiking Neural Networks','相同的输入次数，时序不同为什么放电不同？','泄漏积分发放模型累积带时间的输入。膜电位到达阈值后发放并重置。','离散示例 Vₜ=λVₜ₋₁+Iₜ，达到阈值时发放','保持输入脉冲数一致，对比集中到达和间隔到达的输出脉冲。','离散仿真只展示编码机制，硬件能效还需按任务和设备实际测量。','neural-signals activation','nengo'],
   ['quantum-learning','量子机器学习入门','Quantum Machine Learning','换一种计算表示后，怎样判断是否提升了学习能力？','把数据映射到量子态，用测量或参数化电路获得特征，再与经典模型按同任务预算比较。','比较基线、输入编码成本、测量次数与误差','列出一个小型分类任务的经典与量子核两种协议，明确哪些成本要计入。','小规模模拟结果不足以证明量子优势。编码、噪声和测量开销需单独报告。','kernel efficiency-benchmark','qml']
  ]]
 );
})();
