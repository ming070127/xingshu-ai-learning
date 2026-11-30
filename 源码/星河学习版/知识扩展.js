/* 在发布版计算球面坐标、邻接表和路线菜单之前装配内容。 */
(() => {
 const courses=window.CourseRoutes;
 const agentNodes=new Set(courses.routes[1].stops.filter(id=>!courses.routes[0].stops.includes(id)));
 GROUPS.push({id:'agent',name:'Agent 开发',color:'#a2dac0',desc:'从单轮回答走到可核对的工具、状态和证据。'});
 const known=new Set(NODES.map(n=>n.id));
 for(const [id,lesson] of Object.entries(courses.lessons)){
  const sourceKey='course-'+id;
  SOURCES[sourceKey]=lesson.source;
  if(known.has(id)){
   const node=NODES.find(n=>n.id===id);
   if(!node.sources.some(k=>SOURCES[k][1]===lesson.source[1]))node.sources.push(sourceKey);
   continue;
  }
  const group=agentNodes.has(id)?'agent':'llm';
  NODES.push({id,name:lesson.title,en:lesson.purpose,kind:'原理与系统',group,summary:lesson.purpose,
   mechanism:lesson.motive,math:lesson.trace,example:lesson.task,limits:lesson.challenge,prereq:[],sources:[sourceKey]});
  LINKS.push({a:id,b:'group-'+group,type:'belongs',note:'将「'+lesson.title+'」放在 '+(group==='agent'?'Agent 开发':'语言模型')+' 中学习。'});
  known.add(id);
 }
 const hasPair=(a,b,type)=>LINKS.some(e=>e.type===type&&((e.a===a&&e.b===b)||(type==='compare'&&e.a===b&&e.b===a)));
 for(const [id,lesson] of Object.entries(window.NodeLessons)){
  if(lesson.peer&&lesson.relation&&known.has(lesson.peer)&&!hasPair(id,lesson.peer,'compare')){
   LINKS.push({a:id,b:lesson.peer,type:'compare',note:lesson.relation});
  }
 }
 const relationRows=[
  ['token','embed','flow','分词输出离散编号；嵌入表用编号读出对应行，供后续位置与注意力计算使用。'],
  ['embed','position','flow','词元向量进入序列前，需要把它所在的位置编码进表示。'],
  ['position','attention','flow','教学例中，叠加位置后的向量投影出 Q、K、V。'],
  ['multihead','attention','uses','每个头用独立投影计算注意力，头的输出拼接后再投影。'],
  ['decoder','causal-mask','uses','因果解码器把未来位置分数设为负无穷，softmax 后未来权重为零。'],
  ['decoder','decoding','flow','解码器给出词元分数；解码规则从分布里选择一个词元并把它接回前缀。'],
  ['retrieval','rerank','flow','初检输出候选片段；重排只在这些候选中重新计算相关顺序。'],
  ['workflow-agent','agent','compare','固定求和流程只执行事先编排好的动作。教学 Agent 根据检索结果和问题选择求和、相差或停止。'],
  ['agent','tools','uses','决策部分给出工具名与参数。程序检查权限和预算后调度工具，再把返回值交回决策过程。'],
  ['agent-memory','context-window','compare','外部记忆要显式检索并放回输入，才会占用和进入当前上下文窗口。'],
  ['retry-stop','agent-eval','flow','重试、停止原因及预算都进入执行轨迹，可用于区分工具错误与最终回答错误。'],
  ['tools','qa-project','applies','课程资料问答把检索与课时计算拆成两个真实动作，记录参数、返回值和引用编号。'],
  ['single-turn','retrieval','compare','单轮预设回答没有课程原文。检索先读取候选段落，再核对课时证据。'],
  ['knn','tree','compare','对同一待分类点，KNN 按距离挑邻居，CART 用训练好的阈值路径选叶。邻居投票与叶内投票可能分歧。']
 ];
 RELATIONS.flow={name:'数据流',label:'输出进入',color:'#83bed6',dash:[3,4]};
 RELATIONS.route={name:'推荐学习顺序',label:'下一站',color:'#d0b37b',dash:[3,6]};
 for(const [a,b,type,note] of relationRows)if(known.has(a)&&known.has(b))LINKS.push({a,b,type,note});
 for(const r of courses.routes){
  PATHS.push({courseId:r.id,name:r.id==='llm'?'大模型学习路线':'Agent 开发学习路线',desc:r.summary,ids:r.stops});
  r.stops.slice(1).forEach((id,index)=>{
   const previous=r.stops[index];
   if(!hasPair(previous,id,'route'))LINKS.push({a:previous,b:id,type:'route',note:records(previous,id)});
  });
 }
 function records(a,b){return '从「'+courses.lessons[a].title+'」进入「'+courses.lessons[b].title+'」，接下来解决：'+courses.lessons[b].question;}
})();

(() => {
 const {sources,groups,curriculum}=window.DirectionCurriculum;
 const byId=new Map(NODES.map(node=>[node.id,node]));
 for(const [id,name,color,desc] of groups)GROUPS.push({id,name,color,desc});
 for(const [key,source] of Object.entries(sources))SOURCES['direction-'+key]=source;
 const lessons={};
 const projectCases=new Map([ProjectCases,ValidationProjects,ClassicProjects,DirectionLabs].flatMap(
  module=>module.cases.map(project=>[project.id,project])));
 const groupIds=new Set(GROUPS.map(group=>group.id));
 for(const [id,group,name,desc,projectId,rows] of curriculum){
  const ids=rows.map(row=>row[0]);
  if(projectId&&!projectCases.has(projectId))throw new Error('方向路线缺少实验 '+id);
  if(!groupIds.has(group))throw new Error('未知学习方向 '+group);
  PATHS.push({courseId:id,direction:true,topicGroup:group,name,desc,ids,projectId});
  rows.forEach(([id,title,en,question,mechanism,math,task,challenge,requires,source],i)=>{
   const keys=source.split(' ');
   if(byId.has(id)||keys.some(key=>!sources[key]))throw new Error('无效的方向知识点 '+id);
   const prereq=requires.split(' ');
   const node={id,name:title,en,kind:'原理与系统',group,summary:mechanism,mechanism,math,
    example:task,limits:challenge,prereq,sources:keys.map(key=>'direction-'+key)};
   lessons[id]={title,question,purpose:task,steps:[mechanism,math],trace:math,
    motive:mechanism,compare:challenge,challenge,task};
   NODES.push(node);byId.set(id,node);
   LINKS.push({a:id,b:'group-'+group,type:'belongs',note:'学习方向 · '+name});
   for(const p of prereq){
    if(!byId.has(p))throw new Error('未知前置知识 '+p+' → '+id);
    LINKS.push({a:p,b:id,type:'prereq',note:'先理解「'+byId.get(p).name+'」，再练习「'+title+'」。'});
   }
   if(i)LINKS.push({a:ids[i-1],b:id,type:'route',note:question});
  });
 }
 for(const project of DirectionLabs.cases)for(const node of project.nodes){
  if(!byId.has(node))throw new Error('未知实验关联知识 '+project.id+' → '+node);
 }
 const connections=new Set();
 for(const [a,b,type,note] of KnowledgeConnections){
  const key=[a,b].sort().join('/');
  if(a===b||!byId.has(a)||!byId.has(b)||!RELATIONS[type]||!note||connections.has(key)){
   throw new Error('无效的教学关系 '+a+' / '+b+' / '+type);
  }
  connections.add(key);
  const existing=LINKS.find(e=>e.type===type&&((e.a===a&&e.b===b)||(type==='compare'&&e.a===b&&e.b===a)));
  if(existing)Object.assign(existing,{note,teaching:true});
  else LINKS.push({a,b,type,note,teaching:true});
 }
 const bookChapters=[
  ['2 · 线性代数','linear_algebra','vector eigen'],
  ['3 · 概率与信息论','prob','prob bayes expect entropy kl'],
  ['4 · 数值计算','numerical','derivative gd convex'],
  ['5 · 机器学习基础','ml','mle gp supervised semisup loss generalize'],
  ['6 · 前馈网络','mlp','mlp activation backprop'],
  ['7 · 正则化','regularization','regularize dropout transfer augment earlystop robust'],
  ['8 · 深度模型的优化','optimization','sgd momentum norm'],
  ['9 · 卷积网络','convnets','cnn pool'],
  ['10 · 序列建模','rnn','rnn lstm gru'],
  ['14 · 自编码器','autoencoders','ae'],
  ['17 · 蒙特卡洛方法','monte_carlo','sampling']
 ];
 for(const [chapter,slug,ids] of bookChapters){
  const key='dl-'+slug;
  SOURCES[key]=['Deep Learning 第 '+chapter,'https://www.deeplearningbook.org/contents/'+slug+'.html'];
  for(const id of ids.split(' ')){
   const node=byId.get(id);
   node.sources=node.sources.map(source=>source==='dl'?key:source);
  }
 }
 const exactSources=[
  ['hybrid-retrieval','rrf-paper','Cormack 等 · 倒数名次融合，第 1 节','https://cormack.uwaterloo.ca/cormack/cormacksigir09-rrf.pdf'],
  ['combinatorial-opt','sum-assignment','OR-Tools · 最小总成本分配','https://developers.google.com/optimization/assignment/linear_assignment'],
  ['combinatorial-opt','makespan','OR-Tools · 排程中的最晚完工时间','https://developers.google.com/optimization/scheduling/job_shop']
 ];
 for(const [id,key,title,url] of exactSources){
  SOURCES[key]=[title,url];
  byId.get(id).sources.unshift(key);
 }
 window.DirectionCurriculum.lessons=lessons;
})();
