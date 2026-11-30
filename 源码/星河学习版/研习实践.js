/* 星淑原创小算例：借鉴上游教学方法，不复制教材段落或实现。纯本地计算。 */
(() => {
  'use strict';
  const round = n => Number(n.toFixed(5));
  const softmax = a => { const m = Math.max(...a), e = a.map(x => Math.exp(x - m)); return e.map(x => x / e.reduce((s, v) => s + v, 0)); };
  const entropy = p => p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
  const ex = (title, parameter, min, max, step, initial, task, calc) => ({title, parameter, min, max, step, initial, task, calc});
  const courses = [
    { id:'ml-beginners', title:'从生活问题到可检验模型', repo:'microsoft/ML-For-Beginners', path:'main/README.md',
      strengths:['上游采用课前、课后测验；本站转化为先预测误差、再核对数值。','上游采用项目式教学；本站用原创配送小数据练习模型与基线比较。','上游将挑战、作业与现实应用讨论相连；本站原创报警代价练习承接这一方法，数据与成本设定并非微软原例。'],
      exercises:[
        ex('先预测，再看误差','每公里预测分钟数',1,5,0.5,2,'自制配送数据：距离 [1,2,3] km，真实耗时 [3,5,7] min；模型 ŷ=w×距离。预测平均绝对误差 MAE。',w=>{const errors=[1,2,3].map(x=>Math.abs(w*x-(2*x+1)));return {answer:errors.reduce((a,b)=>a+b,0)/3,values:errors,labels:['1 km误差','2 km误差','3 km误差'],detail:'逐点取绝对值后求均值；距离与耗时为本课自制数据。'};}),
        ex('和朴素基线比赛','线性模型截距 b',0,4,0.5,0,'测试距离 [4,5]，实际耗时 [9,11]；常数基线预测5，模型预测2x+b。求模型 MAE 比基线少多少。',b=>{const baseline=5,mae=(Math.abs(8+b-9)+Math.abs(10+b-11))/2;return {answer:baseline-mae,values:[baseline,mae],labels:['基线MAE','模型MAE'],detail:'基线MAE=(4+6)/2=5。差值为负表示模型比基线更差；测试集不能拿来调参后再宣称独立评估。'};}),
        ex('阈值与业务代价','报警阈值',0.1,0.9,0.1,0.5,'风险概率 [0.2,0.4,0.6,0.8]，实际标签 [0,1,0,1]；概率≥阈值报警。漏报成本5，误报成本1。求总成本。',t=>{let fp=0,fn=0;[0.2,0.4,0.6,0.8].forEach((p,i)=>{const y=i%2;if(p>=t&&!y)fp++;if(p<t&&y)fn++;});return {answer:fp+5*fn,values:[fp,fn,fp+5*fn],labels:['误报数','漏报数','总成本'],detail:'准确率相同也可能有不同业务代价。这里只比较固定小样本，不代表实际风控效果。'};}) ]},
    { id:'d2l-scratch', title:'亲手连接数据、损失与更新', repo:'d2l-ai/d2l-zh',path:'master/chapter_linear-networks/linear-regression-scratch.md',
      strengths:['已知真值的合成数据：先恢复简单参数，排查训练管线。','模型、损失、优化器分开实现：逐项观察数值。','小批量损失与梯度归一化：用两条样本检验求和与平均的关系。'],exercises:[
        ex('已知答案的数据','权重 w',-1,4,0.5,0,'x=[1,2]，真实 y=2x，b=0；采用 L=Σ(ŷ−y)²/(2n)。求 L。',w=>({answer:1.25*(w-2)**2,values:[w,2,1.25*(w-2)**2],labels:['当前w','真值w','平均半平方损失'],detail:'n=2；两个残差为 w−2 与 2w−4。先确认损失定义，再与其他实现比较。'})),
        ex('一次真实梯度下降','学习率 η',0,1,0.05,0.1,'仍用 x=[1,2], y=[2,4]，初始w=0。梯度 g=Σ(ŷ−y)x/n。求更新后 w。',lr=>({answer:5*lr,values:[0,-5,5*lr],labels:['旧w','梯度g','新w'],detail:'g=(-2×1−4×2)/2=−5；w新=w旧−ηg。η超过0.8时该二次函数迭代会发散。'})),
        ex('批量平均别除两次','重复同一批次数',1,5,1,2,'将 x=[1,2], y=[2,4] 整批重复 r 次，w=0。求正确的平均梯度；观察样本数量改变是否导致梯度翻倍。',r=>({answer:-5,values:[2*r,-10*r,-5],labels:['样本数','梯度总和','平均梯度'],detail:'平均梯度=−10r/(2r)=−5。数据重复不会改变平均损失的梯度；总和损失则会改变。'})) ]},
    {id:'toy-code',title:'让公式、算例和代码对上号',repo:'datawhalechina/machine-learning-toy-code',path:'master/README.md',
      strengths:['强调数码结合：把公式中的每一项对应到可核算数值。','按算法组织小实现：同一数据逐步验证线性、逻辑与聚类计算。','提供可视化入口：用误差和距离数值解释结果，不只展示标签。'],exercises:[
        ex('线性模型逐项代入','权重 w',-2,4,0.5,2,'单个样本 x=3，截距b=1，真实y=7。求平方误差 (wx+b−y)²。',w=>({answer:(3*w-6)**2,values:[3*w,1,3*w+1,7],labels:['wx','b','预测','真实'],detail:'先算乘法，再加截距；最后对残差平方。本题不含1/2系数。'})),
        ex('逻辑回归看概率','分数 z',-4,4,0.5,0,'正类概率 σ(z)=1/(1+exp(−z))。求当前正类概率。',z=>{const p=1/(1+Math.exp(-z));return {answer:p,values:[1-p,p],labels:['负类概率','正类概率'],detail:'分数不是概率；sigmoid将实数映射到(0,1)，z=0时两类概率均为0.5。'};}),
        ex('聚类先分配后移动','第一个中心 c₁',0,5,0.5,1,'一维点 [0,1,4,5]，另一中心c₂=5；按最近中心分配，等距归c₁。求一次更新后的c₁。',c=>{const group=[0,1,4,5].filter(x=>Math.abs(x-c)<=Math.abs(x-5));const mean=group.reduce((a,b)=>a+b,0)/group.length;return {answer:mean,values:[c,mean,5],labels:['旧c₁','新c₁','c₂'],detail:'分配给c₁的点：'+group.join('、')+'。更新中心取簇内均值；这是一次Lloyd更新，不是已收敛结果。'};}) ]},
    {id:'ml-from-scratch',title:'拆开最近邻的三个计算环节',repo:'eriklindernoren/ML-From-Scratch',path:'master/mlfromscratch/supervised_learning/k_nearest_neighbors.py',
      strengths:['距离计算清楚可查：从坐标算出欧氏距离。','排序和邻居截取显式分离：改变k看到参与投票的样本。','计数投票实现简单：明确票数与平票时的约定。'],exercises:[
        ex('先核对距离','查询点横坐标 x',0,5,0.5,0,'查询点 (x,0)，训练点 (0,3)。求欧氏距离。',x=>({answer:Math.hypot(x,3),values:[x,3,Math.hypot(x,3)],labels:['横差','纵差','距离'],detail:'d=√(x²+3²)。平方距离可用于排序，但不能直接当作真实距离。'})),
        ex('按距离截取邻居','邻居数 k',1,5,1,3,'查询点0；已按距离升序的训练点为 [0.2,0.5,1,2,3]，标签 [1,0,0,1,1]。求前k个邻居中正类票数。',k=>{const ys=[1,0,0,1,1].slice(0,k),v=ys.reduce((a,b)=>a+b,0);return {answer:v,values:[k-v,v],labels:['负类票','正类票'],detail:'选中标签：'+ys.join('、')+'。先选邻居再投票，不能按类别先选样本。'};}),
        ex('追问平票如何处理','邻居数 k',1,5,1,2,'仍用距离排序标签 [1,0,0,1,1]。返回多数类；沿上游 bincount().argmax() 规则，平票选较小标签0。求预测标签。',k=>{const v=[1,0,0,1,1].slice(0,k).reduce((a,b)=>a+b,0);return {answer:v>k-v?1:0,values:[k-v,v],labels:['标签0票数','标签1票数'],detail:'平票策略是实现约定，不是普遍定理。本练习没有距离并列，因此只考察类别投票平票。'};}) ]},
    {id:'micrograd',title:'从一张小图理解反向传播',repo:'karpathy/micrograd',path:'master/micrograd/engine.py',
      strengths:['标量节点记录计算关系：先观察前向图上的每个值。','局部反传与逆拓扑遍历：沿链式法则核算导数。','共享节点用+=累积梯度：用重复路径检验常见错误。'],exercises:[
        ex('前向图逐点算','输入 x',-3,3,0.5,2,'计算图 a=x×x，b=a+2，L=3b。求L。',x=>({answer:3*(x*x+2),values:[x,x*x,x*x+2,3*(x*x+2)],labels:['x','a=x²','b=a+2','L=3b'],detail:'先完成前向数值，再谈梯度。节点保存值与依赖关系是自动微分的基础。'})),
        ex('链式法则反向走','输入 x',-3,3,0.5,2,'沿上一张图 L=3(x²+2)。求 dL/dx；同时观察有限差分验证。',x=>{const h=1e-4,fd=(3*((x+h)**2+2)-3*((x-h)**2+2))/(2*h);return {answer:6*x,values:[3,2*x,6*x,fd],labels:['dL/db','da/dx','链式梯度','中心差分'],detail:'dL/dx=3×1×2x。有限差分仅用于数值核验，此处解析导数与差分应接近。'};}),
        ex('共享路径必须累加','输入 x',-3,3,0.5,2,'同一个x被重复使用：L=x×x+x。求 dL/dx。',x=>({answer:2*x+1,values:[x,x,1,2*x+1],labels:['乘法左路径','乘法右路径','加法路径','累加梯度'],detail:'三条路径贡献分别为x、x、1；若用赋值覆盖梯度，会丢失共享节点的贡献。'})) ]},
    {id:'llm-scratch',title:'把注意力展开成可核算的步骤',repo:'rasbt/LLMs-from-scratch',path:'main/ch03/01_main-chapter-code/ch03.ipynb',
      strengths:['从简化注意力到完整模块逐步推进：先亲算点积。','分数、归一化和上下文分开观察：每个中间量都能核验。','因果遮罩单独讲解：用未来位置权重验证信息边界。'],exercises:[
        ex('先算查询与键的分数','查询 q 的首坐标',0,3,0.5,1,'q=[a,1]，三个键为[1,0]、[0,1]、[1,1]；本题暂不缩放。求第三个点积分数。',a=>({answer:a+1,values:[a,1,a+1],labels:['键1得分','键2得分','键3得分'],detail:'点积按对应坐标相乘再求和。正式缩放点积注意力还会除以√dₖ，本题刻意先拆出未缩放步骤。'})),
        ex('从权重到上下文','第三个注意力分数',0,4,0.5,2,'三个分数 [1,1,s]；softmax归一化，值向量简化为标量 [0,2,4]。求加权上下文值。',s=>{const p=softmax([1,1,s]);return {answer:2*p[1]+4*p[2],values:p,labels:['权重1','权重2','权重3'],detail:'权重和为1；上下文=0×权重1+2×权重2+4×权重3。这是机制算例，不包含语言模型训练。'};}),
        ex('遮罩必须先于归一化','未来位置原始分数',0,10,1,5,'当前在第2个词，分数 [1,2,s]。第3个位置属于未来，设为−∞再做softmax。求未来位置的权重。',s=>{const p=softmax([1,2]);return {answer:0,values:[p[0],p[1],0],labels:['过去','当前','未来'],detail:'未来分数即使从0改成'+s+'也必须完全被遮住。直接在softmax后置零而不重新归一化会使权重和小于1。'};}) ]},
    {id:'easy-rl',title:'从即时奖励走到价值更新',repo:'datawhalechina/easy-rl',path:'master/docs/README.md',
      strengths:['按MDP、表格方法逐级推进：用确定性小轨迹理解回报。','算法配套习题和实战：手算一次时序差分目标。','Q-learning与Sarsa并列：在相同转移中比较目标差异。'],exercises:[
        ex('折扣后未来值多少','折扣因子 γ',0,1,0.1,0.9,'固定三步奖励 [0,0,10]，从第一步算 G=0+γ×0+γ²×10。求G。',g=>({answer:10*g*g,values:[0,0,10*g*g],labels:['第1步贡献','第2步贡献','第3步折扣贡献'],detail:'γ越小越偏向即时奖励。有限三步轨迹允许γ=1，本题不是无限时域收敛结论。'})),
        ex('Q-learning更新一次','学习率 α',0,1,0.1,0.5,'Q旧=2，r=1，γ=0.9，下一状态max Q=4，转移未终止。求 Q新=Q旧+α(r+γmaxQ−Q旧)。',a=>({answer:2+a*2.6,values:[2,4.6,2+a*2.6],labels:['旧Q','TD目标','新Q'],detail:'目标=1+0.9×4=4.6，TD误差=2.6。若转移已终止，则目标只剩即时奖励。'})),
        ex('同一转移比较两种目标','实际下一动作Q值',0,4,0.5,1,'r=1，γ=0.9，下一状态最大Q=4，实际选择动作的Q=q。求 Q-learning目标 减 Sarsa目标。',q=>({answer:0.9*(4-q),values:[4.6,1+0.9*q],labels:['Q-learning目标','Sarsa目标'],detail:'Q-learning用最大动作价值，Sarsa用实际下一动作价值。本题比较单次目标，不能据此断定谁总是更优。'})) ]},
    {id:'deep-ml',title:'把知识点变成有规格的小挑战',repo:'Open-Deep-ML/DML-OpenProblem',path:'main/README.md',
      strengths:['题面、输入输出与示例分离：先明确函数规格。','参考答案与测试用例配套：用可重复小样本检查结果。','题库带结构校验：主动检验退化情况与边界值。'],exercises:[
        ex('按输入输出规格算点积','向量首元素 a',-3,3,1,1,'函数规格：输入等长向量u=[a,2,3]、v=[4,0,−1]；输出点积标量。求输出。',a=>({answer:4*a-3,values:[4*a,0,-3],labels:['第1项积','第2项积','第3项积'],detail:'点积输出标量，不是逐元素乘法得到的向量。此题为星淑原创，不冒充上游原题。'})),
        ex('用一个反例检查转置','矩阵右上元素 a',-3,5,1,2,'矩阵A=[[1,a],[3,4]]。转置B=Aᵀ。求B第2行第1列元素（行列从1开始）。',a=>({answer:a,values:[1,a,3,4],labels:['B₁₁','B₂₁','B₁₂','B₂₂'],detail:'转置交换行列：B=[[1,3],[a,4]]；方阵形状不变不代表内容不变。'})),
        ex('测试退化分布','第1个logit a',-5,5,1,0,'输入logits=[a,a,a]，计算softmax。求第1项概率；改变a，测试是否仍满足平移不变性。',a=>({answer:1/3,values:softmax([a,a,a]),labels:['概率1','概率2','概率3'],detail:'三项相等时每项都是1/3。稳定实现先减去最大值；同加常数不应改变输出。'})) ]},
    {id:'pumpkin-book',title:'把省略的公式步骤补回来',repo:'datawhalechina/pumpkin-book',path:'master/README.md',
      strengths:['作为西瓜书的公式伴读：先明确公式的定义和条件。','按本科数学拆解推导：把展开、求导与最优点连接起来。','鼓励勘误与回查：用代入和边界检查验证推导。'],exercises:[
        ex('展开平方损失','参数 w',-2,4,0.5,0,'两条样本x=[1,2]、y=[2,4]。L=Σ(wx−y)²/2=2.5(w−2)²。求当前L。',w=>({answer:2.5*(w-2)**2,values:[0.5*(w-2)**2,2*(w-2)**2],labels:['第1条损失','第2条损失'],detail:'这是求和半平方损失，与前面D2L课的平均半平方损失差一个n。比较公式前先核对约定。'})),
        ex('从求导找到驻点','候选参数 w',-2,4,0.5,0,'对 L=2.5(w−2)² 求导。求当前 dL/dw，并判断何时为零。',w=>({answer:5*(w-2),values:[w,5*(w-2)],labels:['候选w','导数'],detail:'导数=5(w−2)，w=2时为0；二阶导数为5>0，所以该驻点是唯一极小点。'})),
        ex('熵的边界检验','正类比例 p',0,1,0.1,0.5,'二分类熵 H=−p log₂p−(1−p)log₂(1−p)，约定0log0=0。求H（bit）。',p=>({answer:entropy(p),values:[entropy(p),1],labels:['当前熵','最大熵'],detail:'p=0或1时完全纯净，熵为0；p=0.5时熵为1 bit。用边界值检查实现是否出现NaN。'})) ]}
  ];

  function mount(host, course) {
    const root = document.createElement('section');
    root.className = 'studio-course curriculum-studio';
    const uid = 'curriculum-' + course.id + '-' + (++mount.serial);
    root.innerHTML = `<fieldset class="studio-methods"><legend>选择练习</legend>${course.exercises.map((e,i)=>`<label><input type="radio" name="${uid}-mode" value="${i}" ${i===0?'checked':''}> ${i+1}. ${e.title}</label>`).join('')}</fieldset><div class="studio-exercise"></div>`;
    host.append(root);
    const content = root.querySelector('.studio-exercise');
    function render(index) {
      const e = course.exercises[index];
      content.innerHTML = `<h4>${e.title}</h4><p>${e.task}</p><label for="${uid}-param">${e.parameter}：<output class="studio-param-value">${e.initial}</output></label><input id="${uid}-param" name="parameter" type="range" min="${e.min}" max="${e.max}" step="${e.step}" value="${e.initial}"><p>先心算或在纸上写下预测，再点击核对；数值允许误差 0.01。</p><label for="${uid}-answer">我的数值预测</label><input id="${uid}-answer" name="prediction" type="number" step="any" inputmode="decimal"><div class="studio-actions"><button type="button" class="studio-check">核对我的预测</button><button type="button" class="studio-reveal">展开计算</button><button type="button" class="studio-reset">恢复初始值</button></div><p class="studio-feedback" role="status"></p><div class="studio-result" hidden></div>`;
      const slider=content.querySelector('[type=range]'), answer=content.querySelector('[name=prediction]'), result=content.querySelector('.studio-result'), feedback=content.querySelector('.studio-feedback');
      function clear() { result.hidden=true; result.replaceChildren(); feedback.textContent='参数已更新，请重新预测。'; answer.value=''; answer.removeAttribute('aria-invalid');content.querySelector('.studio-param-value').value=slider.value; }
      function reveal() {
        const r=e.calc(Number(slider.value));
        result.hidden=false;result.replaceChildren();
        const caption=document.createElement('p');caption.textContent='计算结果：'+round(r.answer);result.append(caption);
        const max=Math.max(1,...r.values.map(Math.abs));
        const list=document.createElement('dl');list.className='studio-bars';
        r.values.forEach((v,i)=>{const dt=document.createElement('dt'),dd=document.createElement('dd'),meter=document.createElement('meter');dt.textContent=r.labels[i];dd.textContent=String(round(v))+' ';meter.min=-max;meter.max=max;meter.value=v;meter.setAttribute('aria-label',r.labels[i]+' '+round(v));dd.append(meter);list.append(dt,dd);});result.append(list);
        const detail=document.createElement('p');detail.textContent=r.detail;result.append(detail);return r;
      }
      slider.addEventListener('input',clear);
      answer.addEventListener('input',()=>answer.removeAttribute('aria-invalid'));
      content.querySelector('.studio-check').addEventListener('click',()=>{
        if(answer.value.trim()===''||!Number.isFinite(answer.valueAsNumber)){feedback.textContent='请先输入一个有效数值。';answer.setAttribute('aria-invalid','true');answer.focus();return;}
        const r=reveal(),correct=Math.abs(answer.valueAsNumber-r.answer)<=0.01;
        answer.setAttribute('aria-invalid',String(!correct));feedback.textContent=correct?'✓ 预测正确。再改变参数，检查你的规律是否仍成立。':'再试一次：你的预测与计算结果相差 '+round(Math.abs(answer.valueAsNumber-r.answer))+'。请按下方中间量逐步复算。';
      });
      content.querySelector('.studio-reveal').addEventListener('click',()=>{reveal();feedback.textContent='已展开计算；查看结果不计作答题通过。';});
      content.querySelector('.studio-reset').addEventListener('click',()=>{slider.value=e.initial;clear();feedback.textContent='已恢复初始参数。';});
    }
    root.querySelectorAll('[type=radio]').forEach(r=>r.addEventListener('change',()=>render(Number(r.value))));render(0);
    return () => root.remove();
  }
  mount.serial=0;
  window.ZhixuStudios = (window.ZhixuStudios || []).concat(courses.map(c=>({
    id:c.id,title:c.title,repo:c.repo,evidence:`https://github.com/${c.repo}/blob/${c.path}`,
    strengths:c.strengths,exercises:c.exercises,mount(host){return mount(host,c);}
  })));
})();
