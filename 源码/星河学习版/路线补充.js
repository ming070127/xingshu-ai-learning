(() => {
 const C=window.CourseRoutes,base=C.mount,llm=C.routes[0],agent=C.routes[1];
 const docs={
  window:['Lost in the Middle: How Language Models Use Long Contexts · Liu 等，2024','https://aclanthology.org/2024.tacl-1.9/'],
  workflow:['Building effective agents · Anthropic，2024','https://www.anthropic.com/research/building-effective-agents'],
  retry:['Amazon Builders’ Library · Marc Brooker，Timeouts, retries, and backoff with jitter，2019','https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/'],
  choice:['Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks · Lewis 等，2020','https://arxiv.org/abs/2005.11401']
 };
 const insert=(r,anchor,id)=>r.stops.splice(r.stops.indexOf(anchor)+1,0,id);
 C.lessons['context-window']={title:'上下文窗口',question:'第六条消息到来时，助手还能看到第一条选课要求吗？',purpose:'检查本轮输入保留了哪些词元，据此判断回答能否引用最早的要求。',previous:'上一站已经能用缓存省去重复计算。不断追加消息时，每次真的还能读到全部历史吗？',task:'缩短本次可见窗口，再把单独保存的课程偏好加入本轮输入，核对可见词元。',next:'到资料问答项目，检验检索到的原文能否放进当前输入。',motive:'把整段历史一路拼接最直观，但单次输入有长度上限，长序列也有计算成本。保留末尾词元能控制长度，却可能删掉最早的约束。',trace:'教学序列按空格切成六个词元。窗口长 3 时仅保留位置 4、5、6；如果显式取回“离线”，还要为该词元腾出一格。',compare:'上下文窗口限定当前输入；外部记忆在输入之外保留信息，只有重新读入的内容能参与本次回答。KV 缓存保存已处理位置的键和值以复用计算。',challenge:'先预测窗口从 6 减到 3 后“离线”是否还在。即使词元仍可见，也不能仅凭可见性保证模型会正确使用它。',source:docs.window};
 C.lessons['workflow-agent']={title:'固定工作流与 Agent',question:'问截止日期也要调用计算器吗？',purpose:'给同一请求选择固定步骤或按观察决定下一步的控制方式。',previous:'有了检索与计算工具，下一步该由谁来决定？',task:'在资料问答中保持问题和预算，切换固定工作流与规则模拟 Agent。',next:'进入失败处理，用同一路径检查工具故障的后果。',motive:'固定步骤便于重复执行与测试。任务分支多时，按当前状态选择工具可以跳过不必要步骤，但必须检查参数、预算和终止条件。',trace:'检索课时 → 读到两个数字 → 计算合计；检索截止日 → 读到“尚未公布” → 可以带出处停止。',compare:'工作流可以有程序员明确写好的条件分支；Agent 由模型在运行时选择下一步。本页用可检查规则模拟决策，并把每次实际执行单列。',challenge:'对相同问题注入一次暂时失败，观察两种示范策略的重试决定。这个对照反映本页策略设置，不代表工作流无法重试。',source:docs.workflow};
 C.lessons['retry-stop']={title:'工具重试与终止',question:'资料检索第一次超时，要再试几次？',purpose:'辨认暂时失败、权限错误和预算耗尽，决定是否继续执行。',previous:'已选定工具与参数；一次调用仍可能在读取资料前失败。',task:'分别设置首次失败、零次和一次重试，再将调用预算减到 1。',next:'到 Agent 评估页，按执行轨迹定位失败发生的步骤。',motive:'无条件反复调用会耗尽预算，重复带副作用的动作还可能造成多次提交。先分类错误，再限定次数、预算及终止状态。',trace:'预算 3 → 首次检索暂时失败余 2 → 重试成功余 1 → 计算成功余 0。关闭工具权限时直接停止。',compare:'重试再次执行相同动作，改计划会更换工具或请求。输入缺失需要补参数；相同参数重发无法补齐缺失字段。',challenge:'把预算改为 1，即使允许重试，也应在第二次真正调用前停止。在记录里找最后一个有工具返回的步骤。',source:docs.retry};
 C.lessons['single-turn']={title:'单轮课程助手',question:'只给一个问题，助手能知道今天最新的课程安排吗？',purpose:'先固定请求和预设回答，记录还缺哪条可核对的证据。',previous:'从同一个具体问题开始：机器学习和项目实践一共多少课时？',task:'以直接回答模式运行一次，再保持原问题，切换到 RAG 对照读到的两段课程资料。',next:'学习怎样写清任务和引用约束，再接入检索及工具。',motive:'只凭模型既有知识就回答实现简单。遇到最新校内安排时，缺少本轮证据；加入检索能提供材料，但要核对命中内容与日期。',trace:'问题进入单轮模拟 → 没有工具调用 → 输出无法确认。改为检索模式 → 查到两段原文 → 输出课时摘录。',compare:'单轮模板只读本轮问题。检索版先从资料库找证据，得到可定位的两段课时。两种回答在本页都是教学模拟，只有检索由页面现场计算。',challenge:'把课程资料中的 12 改为 24 后，预测何种方式能看到变化。对资料里从未公布的日期，保留无法确定的结论。',source:docs.choice};
 agent.stops.unshift('single-turn');
 insert(llm,'kv','context-window');insert(agent,'agent-plan','workflow-agent');insert(agent,'workflow-agent','retry-stop');
 const contextState={width:4,restore:false};
 function contextPanel(el){
  const t=['离线','学习','希望','查看','课程','安排'];
  function render(){
   const visible=t.slice(-(contextState.width-(contextState.restore?1:0)));
   const result=contextState.restore?['离线',...visible]:visible;
   el.innerHTML='<h3>同一段输入会留下哪些词元？</h3><p>原始序列按空格分为 6 个教学词元。此例明确采用保留后缀的策略，真实系统可能截断、压缩或拒绝过长输入。</p><div class="time-track">'+t.map((v,i)=>'<div class="'+(i>=6-visible.length?'available':'')+'"><small>位置 '+(i+1)+'</small><b>'+v+'</b>'+(i>=6-visible.length?'保留':'截去')+'</div>').join('')+'</div><div class="param"><label>输入上限 <input type="range" min="2" max="6" value="'+contextState.width+'" data-width> '+contextState.width+' 词元</label><label><input type="checkbox" data-restore '+(contextState.restore?'checked':'')+'> 从外部笔记取回“离线”，占用 1 格</label></div><p>实际送入本轮的顺序：<strong>'+result.join(' · ')+'</strong>。'+(result.includes('离线')?'偏好出现在本轮可见输入中。':'课程偏好已不在本轮可见输入中。')+'</p>';
   el.querySelector('[data-width]').onchange=e=>{contextState.width=+e.target.value;render();};el.querySelector('[data-restore]').onchange=e=>{contextState.restore=e.target.checked;render();};
  }render();
 }
 const scenarios=[
 ['学校昨天改了课程截止日，答案要能指出原通知。','换资料并检索','把新通知放进检索资料，回查日期和出处。用少量参数更新记住一个会过期的事实，很难证明引用来自当前版本。'],
 ['答案内容正确，但这一次需要整理成两列。','改输入指令','给出两列表头和所需字段，在同一资料上检查格式。这个一次性变化无需更新模型。'],
 ['已有大量审核过的示例，要求在许多新问题上稳定遵循同一套答复格式。','用示例微调','保留独立评估集。可用 SFT 学习示例映射，LoRA 是控制可训练参数量的一种实现；训练仍需模型、数据和算力。']];
 const choiceState={case:0,response:-1};
 function choices(el){
  const draw=()=>{const s=scenarios[choiceState.case];el.innerHTML='<h3>同一个课程助手，该改哪一层？</h3><label>实际需求 <select data-scenario>'+scenarios.map((a,i)=>'<option value="'+i+'" '+(i===choiceState.case?'selected':'')+'>'+a[0]+'</option>').join('')+'</select></label><p>先判断需要改变的是本轮表达、可查事实，还是跨任务行为。</p><div class="actions">'+scenarios.map((a,i)=>'<button data-choice="'+i+'" aria-pressed="'+(choiceState.response===i)+'">'+a[1]+'</button>').join('')+'</div><p aria-live="polite">'+(choiceState.response<0?'选择后核对依据。':(choiceState.case===choiceState.response?'判断符合这个需求。':'重新核对改动的对象。')+' '+s[2])+'</p>';el.querySelector('[data-scenario]').onchange=e=>{choiceState.case=+e.target.value;choiceState.response=-1;draw();};el.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{choiceState.response=+b.dataset.choice;draw();});};draw();
 }
 C.mount=(el,id)=>{
  if(id==='context-window'){contextPanel(el);return;}
  if(id==='single-turn'){
   el.innerHTML='<div class="companion"><h3>先体验单轮回答</h3><p>选择“直接回答”，运行一次并记录证据缺口。保留问题，再切换 RAG。</p></div><div></div>';
   return base(el.lastElementChild,'qa-project');
  }
  if(['workflow-agent','retry-stop'].includes(id))return base(el,'qa-project');
  if(['lora','sft','rag','prompt','agent-memory'].includes(id)){
   el.innerHTML='<div class="companion"></div><div class="original-workshop"></div>';
   const companion=el.firstElementChild;if(id==='agent-memory')contextPanel(companion);else choices(companion);
   return base(el.lastElementChild,id);
  }
  return base(el,id);
 };
})();