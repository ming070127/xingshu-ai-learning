(() => {
 'use strict';
 const sources={
  mr:['Modern Robotics · Lynch 与 Park','https://modernrobotics.northwestern.edu/nu-gm-book-resource/'],
  mit:['MIT Underactuated Robotics · Russ Tedrake','https://underactuated.mit.edu/'],
  tf:['ROS 2 · tf2 概念','https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Tf2.html'],
  nav:['ROS Navigation2 · 导航系统与文档入口','https://github.com/ros-navigation/navigation2'],
  slam:['Past, Present, and Future of SLAM · Cadena 等','https://arxiv.org/abs/1606.05830'],
  moveit:['MoveIt · 运动学、规划场景与轨迹处理','https://moveit.picknik.ai/main/doc/concepts/concepts.html'],
  lerobot:['Hugging Face · LeRobot','https://huggingface.co/docs/lerobot/main/index'],
  diffusion:['Diffusion Policy · Chi 等','https://arxiv.org/abs/2303.04137'],
  vla:['OpenVLA · Kim 等','https://arxiv.org/abs/2406.09246'],
  clip:['CLIP · Radford 等','https://arxiv.org/abs/2103.00020'],
  blip:['BLIP-2 · Li 等','https://arxiv.org/abs/2301.12597'],
  nerf:['NeRF · Mildenhall 等','https://arxiv.org/abs/2003.08934'],
  gs:['3D Gaussian Splatting · Kerbl 等','https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/'],
  video:['Video Diffusion Models · Ho 等','https://arxiv.org/abs/2204.03458'],
  colmap:['Structure-from-Motion Revisited · Schönberger 与 Frahm','https://demuc.de/papers/schoenberger2016sfm.pdf'],
  audio:['TorchAudio · 音频特征提取','https://docs.pytorch.org/audio/2.8/tutorials/audio_feature_extractions_tutorial.html'],
  whisper:['Whisper · Radford 等','https://arxiv.org/abs/2212.04356'],
  tts:['FastSpeech 2 · Ren 等','https://arxiv.org/abs/2006.04558'],
  speechLanguage:['Speech and Language Processing · Jurafsky 与 Martin','https://web.stanford.edu/~jurafsky/slp3/'],
  rec:['TensorFlow Recommenders · 推荐教程','https://www.tensorflow.org/recommenders'],
  graphs:['Stanford CS224W · Machine Learning with Graphs','https://web.stanford.edu/class/cs224w/'],
  fpp:['Forecasting: Principles and Practice · Hyndman 与 Athanasopoulos','https://otexts.com/fpp3/'],
  causal:['Causal Inference: What If · Hernán 与 Robins','https://miguelhernan.org/whatifbook'],
  plan:['Planning Algorithms · Steven M. LaValle','https://lavalle.pl/planning/'],
  or:['Google OR-Tools · 组合优化','https://developers.google.com/optimization'],
  agent:['Multi-Agent Actor-Critic · Lowe 等','https://arxiv.org/abs/1706.02275'],
  onnx:['ONNX Runtime · 模型量化','https://onnxruntime.ai/docs/performance/model-optimizations/quantization.html'],
  mlops:['Google Cloud · MLOps 技术流程','https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning'],
  distributed:['PyTorch · 分布式通信与训练','https://docs.pytorch.org/docs/stable/distributed.html'],
  fedavg:['Federated Averaging · McMahan 等','https://proceedings.mlr.press/v54/mcmahan17a.html'],
  nist:['NIST · AI Risk Management Framework','https://www.nist.gov/itl/ai-risk-management-framework'],
  pinn:['Physics-informed neural networks · Raissi 等','https://doi.org/10.1016/j.jcp.2018.10.045'],
  fno:['Fourier Neural Operator · Li 等','https://arxiv.org/abs/2010.08895'],
  mujoco:['MuJoCo · 建模与仿真文档','https://mujoco.readthedocs.io/en/stable/overview.html']
 };
 const groups=[
  ['robot-control','机器人控制','#82dccc','闭环反馈、动力学与状态空间。'],
  ['robot-nav','定位与导航','#9ac4ff','把传感观测转成位姿、地图与可行路线。'],
  ['robot-arm','机械臂与操作','#ffc39d','从关节几何到抓取、接触和执行。'],
  ['embodied','具身智能','#d6b2ff','从示范学策略，在仿真和环境中检验。'],
  ['perception','空间与多模态感知','#8bdac5','三维重建、图文对齐和语音理解。'],
  ['language','自然语言处理','#f1adbf','从分词与文本表示到抽取、匹配与翻译。'],
  ['structured','结构化数据与因果','#c7d68b','从序列、交互、图结构与干预中提取证据。'],
  ['planning','搜索与规划','#f1cd8b','用状态、动作、约束和目标组织决策。'],
  ['scientific','科学机器学习','#9bc8e9','结合物理方程、数值求解与学习模型。']
 ];
 // 每条路线包含学习目标。每站依次记录问题、原理、公式、练习和适用边界。
 const curriculum=[
  ['robot-control','robot-control','机器人控制','从建模到闭环，比较 PID、LQR 和 MPC，再理解约束与步态。','motor-control',[
   ['state-space','状态空间与系统辨识','State-space Models','怎样从状态与输入判断下一时刻？','状态保留预测所需的内部信息。系统辨识用记录的输入、状态或输出估计模型参数。','xₖ₊₁ = Axₖ + Buₖ，yₖ = Cxₖ','取 A=0.8、B=0.1、xₖ=2、uₖ=3，算出下一状态 1.9。','只测位置时速度可能需要估计。训练输入缺乏变化时，参数可能无法可靠辨识。','vector linreg','mit'],
   ['feedback-pid','闭环反馈与 PID','Feedback & PID','负载变化时，电机怎样回到目标位置？','比例项响应当前误差，积分项积累偏差，微分项响应误差变化。输出再作用于系统，形成闭环。','uₖ = Kₚeₖ + Kᵢ∑eⱼΔt + K_d(eₖ−eₖ₋₁)/Δt','电机受到持续扰动时，提高积分增益，记录稳态偏差与超调。','积分可能在输出饱和时累积，差分可能放大测量噪声。','state-space','mr'],
   ['lqr-control','LQR 与稳定性','Linear Quadratic Regulator','怎样在跟踪误差和用力之间取舍？','LQR 在给定线性模型及二次代价下求最优状态反馈。离散闭环的特征值应落在单位圆内以实现渐近稳定。','uₖ = −Kxₖ，J = ∑(xₖᵀQxₖ + uₖᵀRuₖ)','令标量 A=1.1、B=1、K=0.4，闭环系数降到 0.7。','LQR 的标准推导没有显式处理执行器饱和；线性化结论通常只保证局部。','state-space eigen','mit'],
   ['mpc-control','模型预测控制','Model Predictive Control','电机有速度和推力上限时，怎样提前减速？','每周期根据模型预测一段状态，求解带约束的控制序列，只执行第一步并重算。','最小化 ∑ℓ(xₖ,uₖ)，约束 xₖ₊₁=f(xₖ,uₖ)，xₖ∈X，uₖ∈U','把速度上限和终点误差一起写进三步模型，比较刹车与继续加速两种候选。','短预测时域可能看不到后续冲突，实时求解还需要处理不可行与超时。','lqr-control convex','mit'],
   ['robot-safety','约束、停止与回退','Safety Constraints & Fallbacks','跟踪目标和避免越界冲突时先做什么？','独立检查速度、位置和观测新鲜度。越界或失联时进入预定义停止状态，用故障注入核对回退。','使 xₖ∈安全集合，且 uₖ 落在执行器允许区间','给仿真传感器注入延迟，检查从识别故障到停机之间的状态。','教学限幅只保护模拟变量。真实停止距离取决于速度、时延和制动能力。','mpc-control','mit'],
   ['locomotion','足式与全身控制','Legged Locomotion & Whole-body Control','支撑脚换到另一侧时，控制任务发生了什么变化？','接触切换改变可施加的力和动力学。全身控制在关节、摩擦和接触约束下分配多项运动目标。','M(q)q̈ + h(q,q̇) = Sᵀτ + Jᶜᵀfᶜ','整理单脚支撑和双脚支撑各自可用的接触力，并比较保持质心运动的约束。','打滑或接触判断错误会破坏既有模型，单次仿真成功不足以推断稳定。','lqr-control robot-safety','mit']
  ]],
  ['robot-navigation','robot-nav','机器人定位、SLAM 与导航','用坐标、传感器融合和规划串起室内移动机器人的闭环。','grid-navigation',[
   ['robot-frames','坐标系与位姿变换','SE(2) / SE(3) & tf2','相机里的点怎样写到地图坐标系？','给变换标清源、目标和时间戳，在相邻参考系间依次复合。','p_map = T_map←base T_base←camera p_camera','平面小车转 90° 后，车前 1 m 的点在地图中如何变化？先画出两套坐标轴。','变换方向、旋转次序或时间不匹配会让静物看起来移动。','vector','tf'],
   ['robot-odometry','里程计与传感器标定','Odometry & Calibration','轮速积分为什么越走越偏？','把轮速或惯性观测积分得到相对运动，标定内参、外参和时间偏移能减少可解释的系统误差。','差速小车 v=(vᵣ+vₗ)/2，ω=(vᵣ−vₗ)/轮距','把两个轮速都设为 1 m/s，再把左轮减为 0.8 m/s，比较前进速度和转向。','打滑和轮径误差会累积。标定只在其观测条件和时间对齐成立时有效。','robot-frames','mr'],
   ['robot-kalman','卡尔曼滤波与传感器融合','Kalman Filter & Sensor Fusion','预测位置和观测冲突时，该信谁？','预测传播状态的不确定性，更新用残差和卡尔曼增益修正状态。EKF 用局部雅可比近似非线性。','K=P⁻/(P⁻+R)，x=x⁻+K(z−x⁻)（标量直接观测）','预测为 2 m，测量为 3 m，取 P⁻=1、R=3。计算融合位置 2.25 m。','过程和观测噪声估计失真会让滤波器过度自信。强非线性时要检查近似。','robot-odometry bayes expect','slam'],
   ['robot-slam','SLAM、数据关联与回环','SLAM & Loop Closure','再次经过同一扇门，怎样修正全局地图？','前端提取并关联观测，后端联合估计位姿与地图。检测到可靠回环后加入远距离约束，优化位姿图。','min ∑‖rᵢⱼ(xᵢ,xⱼ,zᵢⱼ)‖²_Ω','给四段里程计画出漂移的方形轨迹，再加入起点与终点重合的测量。','相似走廊可能导致错误回环，局部定位精度与全局图一致性应分别评估。','robot-kalman','slam'],
   ['robot-local-plan','代价地图与局部避障','Costmaps & Local Planning','全局路线经过突然出现的人时怎么办？','全局规划找可行通路，局部控制按实时占据、足迹与运动约束跟踪或减速；上层可请求重规划。','全局 A* 常用 f=g+h；局部轨迹应满足速度与碰撞约束','切换栅格实验的墙体缺口，比较路径长度和展开节点数。','网格通路只说明简化地图中的可行性。真实底盘还受转弯半径、延迟和足迹约束。','robot-slam astar','nav'],
   ['robot-middleware','ROS 2 导航与仿真验证','ROS 2, Nav2 & Simulation','地图、定位、规划和控制的数据怎样接起来？','用带时间戳的话题传递观测，用 tf2 描述参考系，用 action 回传导航进度和取消结果。仿真中录制场景便于重放。','传感器 → 估计与地图 → 规划 → 跟踪 → 底盘 → 新观测','画出地图、里程计和机体三个坐标系，列出其中一条中断后的诊断顺序。','消息连通不足以验证时钟、坐标、控制频率和故障回退。','robot-frames robot-local-plan robot-safety','nav']
  ]],
  ['robot-manipulation','robot-arm','机械臂运动学与操作','从关节到末端，再把抓取候选变成可执行且可核查的轨迹。','arm-reach',[
   ['robot-fk','正运动学','Forward Kinematics','知道两个关节角时，机械臂末端在哪里？','逐段叠加关节变换。平面两杆的第二段绝对方向是两个关节角之和。','x=L₁cos q₁+L₂cos(q₁+q₂)，y=L₁sin q₁+L₂sin(q₁+q₂)','令两杆长度都为 1，角度为 0° 与 90°，末端落在 (1,1)。','末端位置会漏掉朝向，也不会告诉你连杆是否碰到障碍物。','robot-frames','mr'],
   ['robot-ik','逆运动学、雅可比与奇异位形','Inverse Kinematics & Jacobian','同一个目标点能用几种肘姿到达？','逆运动学从末端目标反求关节。雅可比把关节速度映射到末端速度，也能暴露局部运动能力的丢失。','ẋ=J(q)q̇；平面两杆 det J=L₁L₂sin q₂','切成肘上与肘下两支，再把目标移到机械臂最远边界，观察两解合并。','不可达、关节限位、碰撞与奇异都是不同的失败原因。','robot-fk eigen','mr'],
   ['robot-motion','构型空间、RRT 与轨迹时间','Motion Planning & Trajectory Timing','末端没有碰撞时，肘部一定安全吗？','在关节构型空间检查整条机械臂。RRT 在自由空间扩展分支。几何路径随后再加入速度和加速度约束。','q:[0,T]→构型空间，且 q(t)∈C_free','画出能伸向同一目标的两种关节配置，找出哪种会让肘部撞到桌边。','有限次采样没找到路径不代表路线不存在。时间参数化也不能跳过碰撞检查。','robot-ik','moveit'],
   ['robot-grasp','抓取、视觉伺服与力控制','Grasping, Visual Servo & Force Control','夹爪接触杯子之后，控制目标怎样变？','深度与位姿产生抓取候选，视觉伺服持续消除观测误差。接触时可调节力或阻抗，减少挤压和滑落。','线性阻抗例：F=KΔx+DΔẋ','为仿真杯子写出接近、轻触、合拢和抬起的状态与每步观测。','外观识别置信度不等于抓取成功率。摩擦、材质和遮挡会改变结果。','robot-motion robot-safety','mr']
  ]],
  ['embodied-learning','embodied','具身智能与机器人学习','用仿真和示范学会感知—行动闭环，理解 VLA、世界模型与迁移。','robot-imitation',[
   ['embodied-loop','感知—决策—行动闭环','Embodied Loop & Partial Observability','指令相同，环境改变后为何要重新观察？','策略从图像、机器人状态或历史观测生成动作，动作改变世界，下一帧再提供反馈。','oₜ → π(aₜ|o₁:ₜ) → aₜ → oₜ₊₁','把仿真中的目标移动到新位置，指出需要重新估计、重规划与执行检查的环节。','模拟观测常比真实传感干净；看不到的状态不能当作已知输入。','mdp robot-frames','lerobot'],
   ['robot-demo-data','遥操作示范与轨迹数据','Demonstration & Trajectory Data','动作和相机帧相差一帧会怎样？','把任务指令、带时间戳的观测、动作、重置和结果保存成回合。留出完整回合与新场景评估。','D={τᵢ}，τᵢ=(o₀,a₀,…,o_T)','对齐同一次抓取的开合记录和画面。用完整回合划分训练集与测试集。','相邻帧随机拆分会泄漏。全是成功示范时，恢复动作可能没有被记录。','embodied-loop split','lerobot'],
   ['behavior-clone','行为克隆与分布偏移','Behavior Cloning','单步拟合得很好，闭环怎么还会偏离？','监督学习模仿示范中的观测到动作映射。执行偏差会改变后续状态，误差因此可能累积。','min_θ ∑‖πθ(oₜ)−aₜ‖²（连续动作示例）','切换窄范围和多样化示范，再改变初始偏差，比较训练误差与闭环结果。','同一观测若有向左或向右两种合理动作，平均动作可能两边都做不好。','robot-demo-data supervised','lerobot'],
   ['action-diffusion','动作分块与扩散策略','Action Chunking & Diffusion Policy','为什么一次预测多个动作？','动作分块联合预测一段未来动作。扩散策略用观测条件和多次去噪产生动作序列，适合表达多个可行模式。','(aₜ,…,aₜ₊H₋₁) ∼ p(动作段|观测)','比较一次执行整段与每执行两步重新观测，分析障碍变化的影响。','频繁重预测会增加计算负担，执行过长的动作段会降低反应速度。','behavior-clone diffusion','diffusion'],
   ['robot-vla','视觉语言动作模型','Vision-Language-Action Models','怎样把“收好蓝色积木”接到机器人控制接口？','VLA 用视觉、语言与机器人状态产生动作。动作可能是离散词元、连续控制量或动作段，还需经过执行边界检查。','π(aₜ:ₜ₊H|图像、指令、状态)','保持指令，改变颜色线索和桌面布局，分别评价目标选择和抓取。','语言理解正确也可能发生位姿或接触错误。不同机器人的动作定义不能直接混用。','action-diffusion multimodal robot-safety','vla'],
   ['robot-world-model','世界模型与强化学习','World Models & Robot Reinforcement Learning','策略怎样预估还没执行的动作后果？','学习条件动力学，预测状态或潜在表示的变化。规划可在预测轨迹上比较动作，强化学习也可利用模拟经验。','p(zₜ₊₁|zₜ,aₜ)，比较 ∑γᵗrₜ','对同一虚拟起点比较两种动作序列，回到真实仿真动力学检查预测误差。','长期滚动会积累模型误差。奖励设计不当时，策略可能绕开预期目标。','behavior-clone modelrl','lerobot'],
   ['robot-transfer','仿真到现实与成功率评估','Sim-to-Real & Policy Evaluation','仿真成功率怎样转成一次可信测试？','随机化摩擦、质量、传感噪声和延迟；留出组合并记录成功、失败类别与恢复行为。','成功率=成功回合数/有效评估回合数','分别改变摩擦和观测延迟，找出最易失效的条件，再做组合测试。','域随机化仅覆盖设定范围。真实部署应重新校准并逐步扩大测试。','robot-vla robot-world-model robot-safety','mujoco']
  ]],
  ['spatial-vision','perception','视觉感知与三维重建','从相机成像、立体深度和多视角几何走到三维场景表示。','camera-depth',[
   ['camera-model','相机投影与标定','Camera Projection & Calibration','为什么同一个物体远了就显得更小？','针孔模型先把三维点变到相机坐标，再除以深度并应用像素内参。镜头畸变需要另外校正。','u=fₓX/Z+cₓ，v=fᵧY/Z+cᵧ','保持相机和物体的真实大小，把距离翻倍，计算像素高度如何变化。','单个像素只给出一条视线。从单张照片恢复绝对深度需要额外信息。','vision vector','colmap'],
   ['stereo-depth','立体深度与点云','Stereo Depth & Point Clouds','两台相机之间的距离怎样影响测距？','经过校正的双目图像用匹配点横向位移计算深度。深度与内参给出三维点坐标。','Z=fB/d（焦距 f，基线 B，视差 d）','把小视差改变 1 像素，对比大视差和小视差对应的距离误差。','无纹理、重复纹理、反光、遮挡都会使匹配不可靠。视差为零时不能求有限深度。','camera-model','colmap'],
   ['sfm','多视角几何与 SfM','Structure from Motion','一组从不同位置拍摄的照片怎样还原相机轨迹？','匹配多张图的特征点，估计相机位姿并三角化，再联合优化位姿与三维点。','min ∑‖投影(Tᵢ,Xⱼ)−观测像素ᵢⱼ‖²','比较两张几乎同位置的照片与两张有明显位移的照片，分析可用视差。','单目重建通常只确定到相似变换。缺少尺度参考时不能直接得到米制尺寸。','stereo-depth','colmap'],
   ['neural-scene','神经辐射场与三维高斯','NeRF & 3D Gaussian Splatting','已知相机位姿后，如何合成新的观看角度？','NeRF 用位置与视向查询密度和颜色并沿光线累积；3DGS 将可学习的椭球高斯投影并按深度混合。','离散体渲染例 C=∑Tᵢαᵢcᵢ','用两层半透明颜色验证顺序改变后像素值可以不同。','新视角逼真不保证几何准确。强反射、动态场景与视角覆盖不足需要专项验证。','sfm','nerf gs']
  ]],
  ['multimodal-ai','perception','多模态理解与生成','沿图文对齐、视觉问答、条件生成和视频评估推进。','image-text-alignment',[
   ['multimodal-alignment','图文对齐与零样本迁移','Vision-Language Alignment','为什么可以用文本找没标过类别的图片？','图像和文本编码器把配对样本映射到相近位置。推理时用候选文本向量比较图像。','分数=cos(f_image(I),f_text(T))','为同一张图片写颜色描述和类别描述，预测两种提示的排序是否一致。','图文相似度不能直接给像素坐标，也不能证明模型能精确计数。','clip contrast','clip'],
   ['vision-language','视觉语言模型与定位','VLM & Grounding','模型回答“左边的杯子”时，怎么核对它看对了？','把图像特征接入语言模型，并要求输出可检查的区域、引用或定位。将识别错误和推理错误分开评估。','图像特征 → 投影/查询模块 → 语言解码','把两只杯子的位置对调，比较文本答案和框坐标有没有一起改变。','描述可能符合常见语境但没有对应图像证据。','multimodal-alignment decoder','blip'],
   ['conditioned-media','条件生成与视频一致性','Conditional Image & Video Generation','单帧看起来正确，视频为何还会闪烁？','生成过程受文本、图像或运动条件约束。视频模型还需建模帧间联系，评估身份、遮挡和运动一致性。','去噪模型 εθ(zₜ,t,条件)；视频潜变量包含时间维','对照逐帧生成和共享时序条件，检查物体颜色与位置是否稳定。','图像相似度可以忽略时间顺序和物理错误，需单独核对时序。','vision-language diffusion','video']
  ]],
  ['speech-audio','perception','语音与音频智能','从波形、时频特征到识别、说话人区分和语音合成。','audio-spectrum',[
   ['audio-stft','频谱、STFT 与梅尔特征','STFT & Mel Spectrogram','窗变长后为什么更容易分开相近频率？','把声音按时间窗取出进行傅里叶变换。梅尔滤波器组汇总一段频带的能量。','FFT 栅格间距 Δf=fₛ/N_FFT','改变实验中的窗长，对比两个接近频率能否分辨。','零填充加密频率刻度。真实分辨能力主要取决于观察窗及窗函数。','speech vector','audio'],
   ['speech-asr','自动语音识别与对齐','Automatic Speech Recognition','一秒声音怎样对应到长度不定的文本？','声学编码器读取时频特征，CTC 可在不显式标注每帧字符时汇总合法对齐；编码器—解码器也能按条件生成文本。','WER=(替换+删除+插入)/参考词数','把同一条参考句改成少一个词和多一个词的版本，分别计算 WER。','讲者、口音、背景噪声和领域术语需分组评估。','audio-stft ctc seq2seq','whisper'],
   ['speaker-turns','语音活动检测与说话人分段','VAD & Speaker Diarization','会议录音中，怎样区分什么时候有人说话、谁在说？','先分辨语音区间，再按嵌入相似性或序列模型分配说话人；重叠说话需单独处理。','DER=(漏检时长+误报时长+说话人混淆时长)/参考说话人时长','在包含静音和两人重叠的时间轴上标注活动区和说话人。','分段通常输出匿名标签。把标签对应到身份属于另一项任务。','audio-stft embed','audio'],
   ['speech-synthesis','语音合成与声码器','Text-to-Speech & Vocoders','同一句话为什么可以读出不同时长和语调？','文本处理给出符号或音素，声学模型预测时长、音高和声谱，声码器将声谱变成波形。','文本 → 音素与韵律 → 声谱 → 波形','保持文本，调整停顿或重音，描述自然度和可懂度会如何变化。','低频谱误差不能替代主观听评和对未见文本的检查。','audio-stft speech-asr','tts']
  ]],
  ['text-nlp','language','自然语言处理与信息抽取','从字符和词的表示开始，学习分类、结构化抽取与翻译评估。','notice-extraction',[
   ['text-features','文本切分与词袋特征','Text Segmentation & Bag of Words','“人工智能课程”怎样变成模型的特征？','文本可按字符、词或子词切分。词袋用计数表示文档，也可用 TF-IDF 降低常见词的权重。','TF-IDF 示例：词频×log(N/文档频次)','分别用“人工/智能/课程”和“人工智能/课程”构造词袋，比较它们与“智能课程”的共享特征。','词袋忽略长距离顺序。用测试文档拟合词表和 IDF 会造成泄漏。','nlp token','speechLanguage'],
   ['text-classification','文本分类与意图识别','Text Classification & Intent Recognition','“取消预约”与“怎么预约”如何分到不同意图？','用词或字 n-gram 建线性基线，再和编码器分类对比。按来源留出，检查同模板重复给评估带来的偏差。','p(y|x)=softmax(Wx+b)','给两种意图写含有相同关键词的句子，再加入词序特征，比较可区分性。','多意图、未知意图和领域变化会使固定类别体系失效，需明确拒答和复核条件。','text-features logreg bert','speechLanguage'],
   ['text-extraction','实体识别与信息抽取','Named Entity Recognition & Information Extraction','抽出“周三”时，为什么“周三下午”仍可能被判错？','识别实体类型和文字范围，再构造事件或实体关系。BIO 序列标注或跨度模型都可输出范围。','严格匹配需类型、起点和终点一致；F1=2PR/(P+R)','对照短跨度和完整跨度，检查同一句通知上的严格匹配 F1。','部分重叠可能对下游有用，但不能算作严格匹配。还要检查嵌套实体和跨句依赖。','text-classification metrics','speechLanguage'],
   ['translation-evaluation','机器翻译与序列评估','Machine Translation & Sequence Evaluation','两个译句措辞不同，怎样判断意思是否保留？','序列到序列模型根据源句和已输出词生成译文。自动指标可作回归线索，人工可核对术语、数字和语义。','p(y|x)=∏ₜ p(yₜ|y₁:ₜ₋₁,x)','用同一句时间地点通知比较直译和改写，再核对数字与否定词。','单一参考会漏掉有效表达。分数高也可能漏译关键约束。','text-extraction seq2seq','speechLanguage']
  ]],
  ['recommenders','structured','推荐、搜索与排序','用候选召回、排序和离线评估搭成可比较的推荐流程。','course-ranking',[
   ['rec-retrieval','双塔召回与向量近邻','Two-tower Retrieval','怎样从十万门课中先挑出少量候选？','两塔分别编码用户和物品，物品向量可预先索引。查询时近邻搜索获得候选，再交给排序阶段。','score(u,i)=f(u)ᵀg(i)','比较热门召回和个性化召回，把漏掉的真正相关课程记下来。','后续排序无法找回召回阶段已经遗漏的候选。','recommend matrixfactor retrieval','rec'],
   ['rec-ranking','排序学习与多目标','Learning to Rank','点击概率越高，推荐就越合适吗？','排序可以合并相关性、完成率、长尾覆盖等目标；样本权重和排序损失需与业务目标对齐。','示例得分=0.7×相关性+0.3×质量','切换召回与排序权重，对比前两名中各自命中了哪些物品。','曝光位置和历史策略会改变点击概率，点击未必等于真实偏好。','rec-retrieval rerank','rec'],
   ['rec-evaluation','Recall@K、NDCG 与反馈偏差','Top-K Evaluation & Feedback Bias','两套推荐都命中两条时，排在第几有区别吗？','Recall@K 看相关物品覆盖，NDCG 按位置折扣相关度，再对理想排序归一化。','DCG@K=∑(2^relᵢ−1)/log₂(i+1)；NDCG=DCG/IDCG','保持候选不变，把最相关项目从第二位挪到第一位，比较指标。','应按时间留出后续交互。离线指标变化还需线上受控检验。','rec-ranking metrics','rec']
  ]],
  ['graph-learning','structured','图学习与知识图谱','从图结构到消息传递、链接预测和关系推理。','neighbor-aggregation',[
   ['graph-messages','图消息传递与邻居采样','Graph Message Passing','新增一条边，哪些节点的表示会变化？','每层从邻居收集消息并聚合，之后和自身表示更新。邻居采样可以控制大图计算量。','hᵥ′=UPDATE(hᵥ, AGG({hᵤ:u∈N(v)}))','切换邻居边并增加传播层数，观察信息传到第几跳。','多层传播可能让表征趋同。邻居语义不同的图中，简单平均可能损失信息。','graph gcn','graphs'],
   ['graph-links','链路预测与图划分','Link Prediction & Graph Splits','用图结构预测一条边时，怎样避免提前看见答案？','从训练图中去掉目标边，用端点表示或结构特征打分；评估按真实时间或留出边构造。','score(u,v)=hᵤᵀhᵥ；比较正边与候选负边的排序','去掉一条待预测边，再检查它的反向边或未来邻居是否泄漏。','未观测边可能其实存在，负样本构造会显著影响评估。','graph-messages split','graphs'],
   ['knowledge-relations','知识图谱与关系检索','Knowledge Graphs & Relation Reasoning','怎样找到“同属一个项目但职责不同”的成员？','用实体和带类型的关系表示结构事实，查询可沿多跳关系返回路径。图嵌入可以补全候选事实。','三元组 (头实体, 关系, 尾实体)','列出“成员→参与项目→涉及技术”的两跳路径，保留关系方向。','近似相似度不会自动生成可证事实，补全结果还需要来源核对。','graph-links retrieval','graphs']
  ]],
  ['time-series','structured','时间序列预测与异常检测','用按时间回测比较基线，处理季节性和异常。','seasonal-forecast',[
   ['rolling-eval','滚动回测与时间泄漏','Rolling-origin Evaluation','能否用周末的真实值调整周五发布的预测？','每个预测起点只能用当时已知信息。扩展或移动训练窗口，按预测步长汇总不同起点结果。','训练 y₁:ₜ，预测 yₜ₊ₕ，滚动移动 t','保持季节长度 7，增加预测步长，比较两个基线的 MAE。','填补缺失、缩放、选模型都需按当时的信息集执行。','timeseries split leakage','fpp'],
   ['forecast-baseline','季节性朴素法与预测区间','Seasonal Naive & Prediction Intervals','预测周一用上周一，还是用前一天？','季节性朴素法复制最近一个相同季节位置的观测。预测区间还需估计未来观测误差的分布。','一步季节基线 ŷₜ₊₁=yₜ₊₁₋ₘ；误差 e=y−ŷ','用前一天与上周同日各做一轮回测，按相同步长比较误差。','节假日、结构突变和长步长下应重新检查区间覆盖。','rolling-eval arima','fpp'],
   ['ts-residual','时序残差与异常告警','Residual Anomaly Detection','同样一个高峰，在周末和工作日都算异常吗？','先用基线解释趋势和季节，之后按残差的大小、持续时间和分布发出告警。','rₜ=yₜ−ŷₜ；告警如 |rₜ| > 阈值','在正常周末高峰与突然跳变两种场景中比较原值阈值和残差阈值。','季节模式变化也会触发残差告警。告警本身不能定位故障原因。','forecast-baseline anomaly shift','fpp']
  ]],
  ['causal-inference','structured','因果推断与实验','从混杂调整到随机实验和反事实假设。','causal-strata',[
   ['causal-dag','因果图与混杂','Causal DAG & Confounding','参加辅导的人平均分更高，辅导使人进步了吗？','同时影响是否参加和最终分数的变量会打开偏差路径。先画假设，再决定哪些前置变量可用于调整。','混杂路径 X ← Z → Y','让高基础学生更常参加辅导，比较汇总均值、分层均值和标准化均值。','控制中介或碰撞点会改变估计含义或引入新的偏差。','prob bayes','causal'],
   ['causal-effect','潜在结果与标准化','Potential Outcomes & Standardization','同一个学生能同时观察参加与未参加的成绩吗？','用潜在结果定义处理与对照两种可能结果。给定可交换性、正值性和一致性，可按组算差并加权。','ATE=E[Y(1)−Y(0)]；调整例 ∑ₓP(x)(E[Y|A=1,x]−E[Y|A=0,x])','给两个基础组使用统一的总体权重，比较调整前后的差异方向。','存在未测混杂或某组缺乏对照时，不能仅凭分层差当作因果效应。','causal-dag expect','causal'],
   ['ab-design','随机实验与准实验','A/B Tests & Quasi-experiments','随机分组后，怎样判断观测差有多大不确定性？','实验先定义分配单位、结局、时段和干扰规则。无法随机时，准实验依赖额外设计假设，例如双重差分的平行趋势。','处理效应估计例 Δ=平均(Y|A=1)−平均(Y|A=0)','给辅导课程设计按班级随机的试验，列出主要结果、退出和跨班共享的影响。','重复窥视和改变主要指标会破坏预先设定的推断。','causal-effect split','causal']
  ]],
  ['decision-planning','planning','经典 AI、组合优化与多智能体','从状态搜索、逻辑约束到任务分配和协作学习。','constraint-schedule',[
   ['planning-state','状态空间与启发式搜索','State-space & Heuristic Search','怎样把“整理教室”写成可搜索的问题？','定义状态、动作、代价和目标。A* 用已付代价与估计剩余代价选择展开顺序。','f(n)=g(n)+h(n)','替换同一栅格的启发函数为零，比较展开次数，同时检查路径长度。','最优性依赖启发函数和搜索条件。状态编码省略关键信息会让解不可执行。','astar','plan'],
   ['symbolic-planning','符号规划与逻辑约束','Symbolic Planning & Logic Constraints','动作的前置条件不满足，系统怎么解释？','规则用显式前置条件和效果定义动作。约束满足问题用变量、域和约束裁剪合法组合。','动作：pre(s) 为真 ⇒ s′=effects(s)','把“先拿钥匙再开柜子”写成状态谓词与动作，检查反序为什么失败。','系统只能使用已建模的谓词和动作。符号规则的正确性依赖观测接口。','planning-state','plan'],
   ['combinatorial-opt','约束求解与排程','Constraint Solving & Scheduling','怎样分配任务才能省工时或更早完工？','把人员分配或时间槽写成变量，区分硬约束和优化目标。小规模可枚举，大规模可用 CP-SAT 等求解器。','三人同时开工、各做一项时，总工时 = Σtᵢ，并行完工时间 = max(tᵢ)','切换优化目标，比较两个首选方案。','并行完工时间取最大值的前提是同时开工且任务互不依赖。','symbolic-planning convex','or'],
   ['multiagent-coordination','多智能体协作与博弈','Multi-agent Coordination & Games','每个机器人都选最短路线，会不会一起堵在门口？','联合动作影响各方状态和回报。集中训练分散执行可用全局信息训练，但部署策略只接受各自可获得的观测。','联合策略例 π(a₁,…,aₙ|o)=∏ᵢπᵢ(aᵢ|oᵢ)','用两个智能体和一个窄门画出双方同时通行、依次通行的回报表。','其他策略不断变化时，单个智能体面对的训练环境可能不稳定。','combinatorial-opt mdp pg','agent']
  ]],
  ['ai-engineering','trust','AI 工程、边缘部署与可信评估','把模型做成可复现、可监控和可回退的运行系统。','edge-quantization',[
   ['ml-pipeline','数据契约与训练流水线','Data Contracts & ML Pipelines','重训同一个模型为什么得到了另一组结果？','记录数据和特征版本、随机种子、训练配置和指标。把训练、验证、注册和发布串成有门槛的流水线。','可追溯产物 = 数据版本 + 代码版本 + 配置 + 模型版本','假设训练时温度单位是摄氏度、线上是华氏度，设计一条校验规则。','固定随机种子也可能受硬件和算子影响。应记录容许误差与环境。','reproduce leakage','mlops'],
   ['distributed-training','分布式训练与模型切分','Distributed Training & Sharding','显存不足时，增加设备怎样改变训练？','数据并行让各设备处理不同批次并同步梯度；分片可以分散参数、梯度和优化器状态。','等批量数据并行示例 g=∑gᵢ/m','给两台设备各安排 16 个样本，算每次更新的有效批量与平均梯度。','设备变多时，通信和最慢进程可能主导时间。改变有效批量也会改变优化行为。','ml-pipeline sgd','distributed'],
   ['federated-learning','联邦学习与隐私边界','Federated Learning & Privacy','数据留在本地时，怎样训练共享模型？','客户端按本地样本更新模型，协调端汇总更新。FedAvg 的基本做法按样本量加权。','w′=∑ₖ(nₖ/∑ⱼnⱼ)wₖ','两个客户端的样本数为 10 和 90，比较等权平均与按样本数平均。','本地保存原始数据仍可能从更新中泄漏信息。需要单独评估安全聚合、差分隐私和客户端分布差异。','distributed-training privacy','fedavg'],
   ['edge-inference','量化、延迟与端侧推理','Quantization & Edge Inference','模型变小后一定会推理更快吗？','量化将浮点值映射到较低精度表示。部署要在目标硬件实测延迟、内存和准确度。','对称量化例 q=clip(round(x/s),−7,7)，x̂=qs','切换范围校准策略，比较典型值和离群值的重建误差。','浏览器的数值量化示例只说明舍入误差，速度收益依赖实际运行时和硬件。','ml-pipeline quant serve','onnx'],
   ['deployment-drift','漂移监控、灰度与回退','Monitoring, Canary & Rollback','模型上线后一周开始失准，怎么查？','从输入、性能、群体差异和人工反馈定位变化。用有限灰度比较版本，并保留可执行的回退路径。','跟踪 P95 延迟、缺失率，以及有标签窗口内的任务指标','模拟输入特征分布变化，列出即时可观察信号与需等标签的指标。','输入漂移不一定意味着性能下降。标签延迟也可能遮蔽真实问题。','ml-pipeline shift','mlops'],
   ['trust-evals','可信评估与人类监督','Responsible AI Evaluation & Oversight','一个高总分如何掩盖某个群体的错误？','定义适用场景、失败成本和分群指标，测试鲁棒、隐私与公平性，再按风险设置告警和人工复核。','选择与任务匹配的指标，按群体报告估计值与样本量','构造总准确率相同但少数群体错误率不同的两个模型，比较部署判断。','公平准则可能互相冲突，分组样本不足时估计不稳定。','deployment-drift fair privacy robust','nist']
  ]],
  ['scientific-ai','scientific','科学机器学习与物理仿真','以热扩散为例，比较数值模拟、物理约束训练和算子学习。','heat-grid',[
   ['physics-baselines','物理建模与数值基线','Physical Models & Numerical Baselines','只有初始温度时，怎样预测几步之后的温度？','先明确状态、初值、边界和守恒关系，用数值方法生成可重复比较的基线。','一维热方程 uₜ=αuₓₓ，显式差分 uᵢ′=uᵢ+r(uᵢ₋₁−2uᵢ+uᵢ₊₁)','改变差分系数 r，比较温度峰值随步数的变化。','时间步与空间步的比例影响稳定性。数值解的误差不能当作传感真值。','derivative state-space','pinn'],
   ['physics-informed','物理信息神经网络','Physics-informed Neural Networks','数据很少时，方程可以怎么约束学习？','用神经网络表示场函数，自动微分求偏导。训练同时惩罚观测误差、方程残差和边界偏差。','L=L_data+λᵣ‖uₜ−αuₓₓ‖²+λ_b L_boundary','把边界损失权重减为零，预测哪些位置可能得到小残差却违反条件。','小训练残差不能保证得到准确解。多尺度、刚性和复杂边界可能增加难度。','physics-baselines backprop','pinn'],
   ['operator-learning','代理模型与神经算子','Surrogate Models & Neural Operators','怎样用一个模型处理很多种初始温度分布？','神经算子从函数输入映射到函数输出。FNO 在频域学习部分全局模态上的变换。','G: 初始场 u₀(x) ↦ 末时刻场 u_T(x)','按初始场形态和扩散系数留出测试组，比较相同误差标准下的成本。','改变分辨率、几何或边界形式都要重新检验，输入分布外不保证物理可靠。','physics-informed eigen','fno']
  ]]
 ];
 window.DirectionCurriculum={sources,groups,curriculum};
})();
