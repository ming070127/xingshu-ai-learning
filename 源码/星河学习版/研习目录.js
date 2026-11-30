(() => {
  'use strict';
  const sections = {
    '分类与评估': {
      'atlas-compass':'knn supervised', 'threshold-metrics':'metrics imbalance', 'kanaries-validation':'split knn hyper',
      'ml-beginners':'metrics linreg supervised', 'ml-from-scratch':'knn', 'research-neighbors':'knn metrics',
      'research-trees':'tree forest interpret', 'research-perceptron':'mlp supervised'
    },
    '数学与优化': {
      'pca-challenge':'pca eigen', 'optimizer-race':'gd sgd momentum', 'd2l-scratch':'linreg gd loss',
      'toy-code':'linreg logreg kmeans', 'deep-ml':'vector attention', 'pumpkin-book':'linreg derivative loss',
      'research-descent':'gd convex derivative', 'research-umap':'tsne graph unsupervised', 'research-tsne':'tsne kl'
    },
    '神经网络与生成': {
      'network-playground':'mlp activation features', 'cnn-window':'cnn pool vision', 'attention-temperature':'attention decoding',
      'diffusion-steps':'diffusion', 'micrograd':'backprop derivative mlp', 'llm-scratch':'attention transformer causal-mask',
      'research-neuron':'mlp activation backprop', 'research-gnn':'gcn graph'
    },
    '强化学习': {
      'easy-rl':'qlearn sarsa td mdp', 'research-bandit':'explore', 'research-bellman':'dp value'
    }
  };
  const catalog = window.ZhixuStudios;
  const observations = {
    'atlas-compass':'Atlas 把算法直觉、数学表达、交互实验和使用条件编排在同一页。这里用一次近邻投票把四者连起来。',
    'threshold-metrics':'DS/ML Interactive Demos 用可操作的浏览器演示讲解机器学习步骤和评估。星淑把这种操作方式用于分类阈值，并加入可调的漏报成本。',
    'pca-challenge':'Interactive ML Labs 让学习者在可视环境中按任务操作，再用反馈检验判断。星淑把这种组织方式用于手动寻找主轴。',
    'kanaries-validation':'Kanaries/ml 把训练、预测和模型评估放在一致的 JavaScript 工作流中。星淑用固定训练折与留出数据，让候选 K 的得分可以公平比较。',
    'network-playground':'Playground 把特征选择、网络训练和分类边界放在一起。星淑用异或数据把三者的关系缩小到一个可重复的实验。',
    'cnn-window':'CNN Explainer 允许从整层特征图深入观察局部运算。星淑把一个输出格、对应的输入窗口和九项乘积关联起来。',
    'attention-temperature':'Transformer Explainer 把输入词元、模型内部运算和输出分布连在一起。星淑使用可手算的固定向量和四词词表。',
    'diffusion-steps':'Diffusion Explainer 按提示、种子、引导强度和时间步对照中间图像。星淑保留可控对照，使用已知目标的收缩过程展示逐步变化。',
    'optimizer-race':'descent-visualisers 用损失曲面与轨迹表现优化过程。星淑让三个优化器使用同一曲率和起点，逐步比较。',
    'ml-beginners':'微软课程采用课前测验、项目活动、课后测验和作业。配送时间与报警成本是星淑为这套流程编写的练习。',
    'd2l-scratch':'《动手学深度学习》的线性回归章节从生成数据开始，分别实现模型、损失与更新。星淑把中间量缩小成两条样本可验算的规模。',
    'toy-code':'《西瓜书》代码实战按算法组织示例，并提供可视化内容。星淑用线性回归、逻辑回归和 K-Means 各一次运算连接公式和结果。',
    'ml-from-scratch':'上游 KNN 实现显式计算距离、选择近邻并按标签计票。星淑用三个问题分别检查这三步。',
    'micrograd':'micrograd 的标量运算记录依赖关系，在逆拓扑顺序中累加梯度。星淑用一个重复使用输入的计算图，让梯度漏加能被数值检验发现。',
    'llm-scratch':'上游注意力章节逐步引入注意力得分、权重、上下文与因果掩码。星淑把每个步骤变成可修改输入的预测题。',
    'easy-rl':'《蘑菇书》把强化学习概念、章节习题和表格算法实践配套呈现。星淑用同一条转移区分不同算法的更新目标。',
    'deep-ml':'开放题库把题面、参考解和测试数据组织在一起。星淑采用可手算的输入输出题，并加入边界用例。',
    'pumpkin-book':'《南瓜书》逐步补全《西瓜书》的公式推导，并提供勘误与回查入口。星淑在平方损失算例中逐步展开、求导，再用代入验证。'
  };
  for(const item of catalog){
    item.sourceNotes=item.sourceNotes||[observations[item.id]];
    const revision=window.StudyRevisions[item.repo];
    if(!/^[a-f0-9]{40}$/.test(revision))throw Error('缺少研习来源版本 '+item.repo);
    item.evidence=item.evidence.replace(/\/(blob|tree)\/[^/]+\//,'/$1/'+revision+'/');
  }
  const topics = new Map();
  for (const [group, mapping] of Object.entries(sections)) {
    for (const [id, nodes] of Object.entries(mapping)) topics.set(id,{group,nodes:nodes.split(' ')});
  }
  const reviewKey='zhixu.studios.review.v1';
  let reviewed = new Set();
  try {
    const saved=JSON.parse(localStorage.getItem(reviewKey)||'[]');
    if(Array.isArray(saved))reviewed=new Set(saved.filter(id=>topics.has(id)));
  } catch {}
  let section='全部', query='';
  function element(parent,tag,content,css) {
    const el=document.createElement(tag);
    if(content!==undefined)el.textContent=content;
    if(css)el.className=css;
    parent.append(el);
    return el;
  }
  function action(parent,label,css) {
    const btn=element(parent,'button',label,css);
    btn.type='button';
    return btn;
  }
  function mountIndex(host) {
    const root=element(host,'section',undefined,'studio-directory');
    const tools=element(root,'div',undefined,'studio-tools');
    const label=element(tools,'label','搜索实验');
    const search=element(label,'input');
    search.type='search';search.placeholder='输入主题、算法或来源项目';search.value=query;
    const groups=element(tools,'label','学习方向');
    const select=element(groups,'select');
    for(const k of ['全部',...Object.keys(sections)])element(select,'option',k);
    select.value=section;
    const count=element(root,'p',undefined,'studio-count');count.setAttribute('role','status');
    const list=element(root,'ul',undefined,'studio-list');
    function refresh(){
      query=search.value;section=select.value;
      const words=query.trim().toLowerCase().split(/\s+/);
      const items=catalog.filter(item=>{
        const topic=topics.get(item.id);
        const keywords=[item.title,item.repo,topic.group,...topic.nodes,...item.strengths].join(' ').toLowerCase();
        return (section==='全部'||section===topic.group)&&words.every(word=>keywords.includes(word));
      });
      list.replaceChildren();
      count.textContent=items.length?'显示 '+items.length+' 项实验 · 已复习 '+reviewed.size+' / '+catalog.length:'未找到实验，可换个关键词或切换学习方向。';
      for(const item of items){
        const btn=action(element(list,'li'),'', 'studio-card');
        btn.dataset.openStudio=item.id;
        element(btn,'small',topics.get(item.id).group+(reviewed.has(item.id)?' · 已复习':''));
        element(btn,'strong',item.title);element(btn,'span',item.repo);
      }
    }
    search.oninput=refresh;select.onchange=refresh;refresh();
  }
  function mountLesson(host,item) {
    const root=element(host,'section',undefined,'studio-lesson');
    const practice=element(root,'div',undefined,'studio-practice');
    const release=item.mount(practice);
    const details=element(root,'details',undefined,'studio-source');
    element(details,'summary','本课借鉴的 3 个优点');
    const ol=element(details,'ol');
    for(const strength of item.strengths)element(ol,'li',strength);
    for(const note of item.sourceNotes)element(details,'p',note);
    const link=element(details,'a',item.repo+' · 查看参考材料 ↗');
    link.href=item.evidence;link.target='_blank';link.rel='noopener noreferrer';
    const footer=element(root,'div',undefined,'studio-footer');
    const mark=action(footer,'','btn');
    function sync(){mark.textContent=reviewed.has(item.id)?'已复习 · 取消标记':'标记为已复习';mark.setAttribute('aria-pressed',String(reviewed.has(item.id)));}
    mark.onclick=()=>{
      if(reviewed.has(item.id))reviewed.delete(item.id);else reviewed.add(item.id);
      try{localStorage.setItem(reviewKey,JSON.stringify([...reviewed]));}catch{}
      sync();
    };
    sync();
    action(footer,'查看研习目录','btn').dataset.openStudios='';
    return release;
  }
  window.StudyLibrary={
    find:id=>catalog.find(item=>item.id===id), group:item=>topics.get(item.id).group,
    forNode:id=>catalog.filter(item=>topics.get(item.id).nodes.includes(id)), mountIndex,mountLesson
  };
})();
