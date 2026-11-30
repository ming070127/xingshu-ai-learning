/* 在原知识详情、路线与实验面板上追加学习内容。 */
(() => {
'use strict';
const course=window.CourseRoutes, models=window.ModelLessons, field=window.FieldLab, topics=window.TopicLabs;
const reader=$('readerContent'), app=document.querySelector('.app');
const projects=[
 {id:'digits',title:'手写数字识别',description:'在同一张留出图上比较近邻原图和树的像素阈值路径。',nodes:['knn','tree','metrics'],mount:(el,opts)=>models.mount(el,'digits',opts)},
 {id:'qa-project',title:'课程资料问答',description:'固定问题与资料，比较直接回答、RAG、固定流程与按观察选工具。',nodes:['rag','retrieval','rerank','tools','agent','agent-memory'],mount:el=>course.mount(el,'qa-project')},
 ...[window.ProjectCases,window.ValidationProjects,window.ClassicProjects,window.DirectionLabs].flatMap(module=>module.cases.map(info=>({...info,mount:(el,opts)=>module.mount(el,info.id,opts)})))
];
const lessonFor=id=>course.lessons[id]||DirectionCurriculum.lessons[id];
const projectMap=new Map(projects.map(p=>[p.id,p]));
const groupsById=new Map(GROUPS.map(g=>[g.id,g]));
const learnerKey='zhixu.nebula-learning.v3.predictions';
let predictions={};
try{predictions=JSON.parse(localStorage.getItem(learnerKey)||'{}')||{};}catch{}
const btn=(label,attr='',cls='btn')=>'<button class="'+cls+'" '+attr+'>'+esc(label)+'</button>';
const chapterMap=new Map(PATHS.map((p,i)=>[p,i]));
const routeName=(id)=>byId.get(id)?.name||id;
const nodeRoutes=new Map();
for(const path of PATHS){
 for(const id of path.ids){
  if(!nodeRoutes.has(id))nodeRoutes.set(id,[]);
  nodeRoutes.get(id).push(path);
 }
}
function available(id){
 if(id==='knn'||id==='tree')return {mode:'scatter',label:'拖动同一个点，比较 KNN 与决策树'};
 if(field.ids.includes(id))return {mode:'field',label:({leakage:'查看预测时刻和字段时间线',split:'改变验证折，观察拟合与误差',forest:'比较同一训练表的两组候选特征',bagging:'比较同一训练表的两组候选特征'})[id]||'在同一批点上比较 K-means 与 DBSCAN'};
 if(course.lessons[id])return {mode:'course',label:({attention:'切换注意力头，查看每个词元的权重',multihead:'切换注意力头，查看每行权重',transformer:'追踪同一个词元',tools:'运行一次工具调用，查返回与状态'})[id]||course.lessons[id].task};
 if(topics?.ids.includes(id))return {mode:'topic',label:'改变一个条件，核对本页算例'};
 return null;
}
const newShell=document.createElement('section');
newShell.id='courseWorkbench';newShell.className='lab-shell';newShell.hidden=true;
newShell.setAttribute('aria-label','课程与项目实验');
newShell.innerHTML='<header class="lab-header"><button id="courseBack" class="btn">← 返回</button><div><h1 id="courseWorkTitle"></h1><p id="courseWorkText"></p></div><span class="lab-runtime">浏览器本地计算</span></header><main class="lab-body course-workbody"><div id="courseTaskChoice"></div><div class="study-references cosmic-panel" id="courseHost"></div><nav class="reading-actions" id="courseKnowledge"></nav></main>';
document.body.append(newShell);
const host=$('courseHost'),part=$('courseTaskChoice'),links=$('courseKnowledge'),body=newShell.querySelector('.course-workbody');
let active=null,returnProject='',returnView='graph',returnFocus=null,dispose=null,focusNode='',projectFromIndex=false;
let studioOrigin='graph', studioFromList=false, studioLast='';
function openStudio(id){
 if(id&&!StudyLibrary.find(id))return;
 if(active?.mode!=='studios'&&active?.mode!=='studio'){
  studioOrigin=active?.mode==='index'?'index':'graph';studioFromList=false;
 }
 if(active?.mode==='studios'&&id){studioFromList=true;studioLast=id;}
 openWorkbench(id?'studio':'studios',id);
}
function studioBack(){
 if(active?.mode==='studio'&&studioFromList){openStudio();return;}
 if(studioOrigin==='index'){
  openWorkbench('index');part.querySelector('[data-open-studios]')?.focus();return;
 }
 closeWorkshop();
}
function release(){
 if(typeof dispose==='function')dispose();else dispose?.destroy?.();
 dispose=null;
}
function closeWorkshop(){
 if(newShell.hidden)return;
 release();newShell.hidden=true;app.inert=false;
 state.view=returnView;active=null;returnFocus?.focus({preventScroll:true});scheduleDraw();
}
function openWorkbench(mode,id=''){
 if(mode==='project'&&!projectMap.has(id))return;
 const fromProject=active?.mode==='project';
 if(mode==='project'&&returnProject!==id)projectFromIndex=active?.mode==='index';
 if(newShell.hidden){
  if(!$('learningHub').hidden)LearningApp.close();
  if(!$('algorithmLab').hidden)atlasLabs.close();
  returnView=state.view;returnFocus=document.activeElement;
 }
 release();atlasLabs.stop();app.inert=true;newShell.hidden=false;state.view='course-work';
 const project=projectMap.get(id);
 active={mode,id};
 newShell.dataset.workMode=mode;
 $('courseBack').textContent=mode==='project'&&projectFromIndex?'← 项目目录':mode==='index'?'← 知识图谱':'← 知识页';
 $('courseWorkTitle').textContent=mode==='index'?'经典项目实验室':mode==='project'?project.title:routeName(id);
 $('courseWorkText').textContent=mode==='index'?'选一个任务，在固定输入上比较方法、结果与证据。':mode==='project'?project.description:'先预测，改变一个条件，再核对输出。';
 host.innerHTML='';part.innerHTML='';links.innerHTML='';host.hidden=mode==='index';body.scrollTop=0;
 if(mode==='studios'||mode==='studio'){
  const lesson=StudyLibrary.find(id);
  host.hidden=true;newShell.dataset.workMode=mode;
  $('courseBack').textContent=mode==='studio'&&studioFromList?'← 研习目录':studioOrigin==='index'?'← 项目目录':'← 知识图谱';
  $('courseWorkTitle').textContent=lesson?.title||'算法研习室';
  $('courseWorkText').textContent=lesson?StudyLibrary.group(lesson):'选一个问题，改变输入，核对算法的每一步。';
  if(lesson)dispose=StudyLibrary.mountLesson(part,lesson);
  else StudyLibrary.mountIndex(part);
 }else if(mode==='index'){
  dispose=ProjectAtlas.mount(part,projects,body,routeName);
 }else if(mode==='project'){
  const opts={goNode:node=>{
   const from=active.id;closeWorkshop();returnProject=from;openNode(node);
  }};
  dispose=project.mount(host,opts);
  if(!projectFromIndex)part.innerHTML='<button class="btn" type="button" data-study-projects>打开全部 '+projects.length+' 个项目</button>';
  links.innerHTML=project.nodes.filter(node=>byId.has(node)).map(node=>btn('回查 '+routeName(node),'data-project-node="'+node+'"')).join('');
  links.querySelectorAll('button').forEach(b=>b.onclick=()=>opts.goNode(b.dataset.projectNode));
 }else if(mode==='scatter')dispose=models.mount(host,'scatter',{goNode:node=>{closeWorkshop();openNode(node);}});
 else if(mode==='course')dispose=course.mount(host,id);
 else if(mode==='field')field.mount(host,id);
 else if(mode==='topic')dispose=topics.mount(host,id);
 $('courseBack').focus({preventScroll:true});
 if(mode==='studios'&&studioFromList&&studioLast){
  const last=part.querySelector('[data-open-studio="'+studioLast+'"]');
  if(last){last.focus({preventScroll:true});last.scrollIntoView({block:'nearest'});}
 }
 if(mode==='index'&&fromProject)dispose.focus();
}
$('courseBack').onclick=()=>{
 if(['studios','studio'].includes(active?.mode))return studioBack();
 if(active?.mode==='project'&&projectFromIndex)return openWorkbench('index');
 closeWorkshop();
};
const nativeRefresh=refresh;
refresh=function(){
 nativeRefresh();
 if(!state.local||focusNode!==state.selected)return;
 const related=shortRelations(state.selected);
 const keep=new Set([state.selected,...related.map(e=>e.a===state.selected?e.b:e.a)]);
 state.visible=state.visible.filter(n=>keep.has(n.id)||n.hub&&n.group===byId.get(state.selected)?.group);
 state.edges=state.edges.filter(edge=>related.includes(edge));
 $('status').textContent=keep.size+' 个聚焦知识点 · '+related.length+' 条关系';
};
const otherNode=(edge,id)=>edge.a===id?edge.b:edge.a;
const relationPriority=['compare','flow','uses','applies','extends','prereq','route'];
function orderedRelations(id){
 const edges=(adjacency.get(id)||[]).filter(e=>e.type!=='belongs');
 const used=new Set();
 const cross=edge=>byId.get(otherNode(edge,id)).group!==byId.get(id).group;
 return edges.sort((a,b)=>Number(!!b.teaching)-Number(!!a.teaching)||Number(cross(b))-Number(cross(a))||
  relationPriority.indexOf(a.type)-relationPriority.indexOf(b.type)).filter(e=>{
  const key=otherNode(e,id);
  if(used.has(key))return false;
  used.add(key);return true;
 });
}
function shortRelations(id){return orderedRelations(id).slice(0,4);}
function connectionCard(title,context,edge,attribute,label){
 return '<button type="button" class="related-button" data-context-jump '+attribute+'>'+
  '<span class="related-top"><span class="related-name">'+esc(title)+'</span>'+
  '<span class="relation-tag" style="--rc:'+RELATIONS[edge.type].color+'">'+esc(label)+'</span></span>'+
  '<small class="connection-context">'+esc(context)+'</small><small>'+esc(edge.note)+'</small></button>';
}
function relationMarkup(id){
 const edges=orderedRelations(id);
 const item=edge=>{
  const other=otherNode(edge,id),group=groupsById.get(byId.get(other).group);
  const dir=edge.type==='compare'?'↔':edge.a===id?'→':'←';
  return connectionCard(routeName(other),group.name,edge,'data-open="'+other+'"',dir+' '+RELATIONS[edge.type].name);
 };
 const rest=edges.slice(4);
 return edges.slice(0,4).map(item).join('')+(rest.length?
  '<details class="course-connections"><summary>展开其余 '+rest.length+' 条知识联系</summary>'+
  rest.map(item).join('')+'</details>':'');
}
function routeConnections(route){
 const options=new Map();
 const routeNodes=new Set(route.ids);
 for(const id of route.ids)for(const edge of adjacency.get(id)||[]){
  if(!edge.teaching)continue;
  const other=otherNode(edge,id);
  if(routeNodes.has(other))continue;
  const target=(nodeRoutes.get(other)||[]).find(path=>path!==route&&path.direction)
   ||(nodeRoutes.get(other)||[]).find(path=>path!==route);
  if(!target||options.has(target))continue;
  options.set(target,{edge,id,other});
 }
 return [...options].map(([target,{edge,id,other}])=>connectionCard(target.name,routeName(id)+' · '+routeName(other),
  edge,'data-path="'+chapterMap.get(target)+'"',RELATIONS[edge.type].name)).join('');
}
const nativeNode=openNode;
openNode=function(id,options){
 if(!byId.has(id))return;
 focusNode=id;state.local=true;state.paused=true;updateMotion();
 nativeNode(id,options);
};
const nativePaths=openPath;
openPath=function(index,options){
 focusNode='';nativePaths(index,options);
 const route=PATHS[index];
 if(route.courseId)reader.querySelectorAll('.path-step').forEach((button,i)=>{
  const lesson=lessonFor(route.ids[i]);
  button.querySelector('small').textContent=lesson.question;
 });
 const actions=reader.querySelector('.reading-actions');
 if(route.projectId){
  const project=projectMap.get(route.projectId);
  actions.insertAdjacentHTML('beforeend',btn('打开实验 · '+project.title,'data-study-project="'+project.id+'"'));
 }
 const connections=routeConnections(route);
 if(connections)actions.insertAdjacentHTML('afterend',
  '<details class="course-connections" data-route-connections><summary>相关学习路线</summary>'+connections+'</details>');
};
const nativeRelated=relatedHTML;
relatedHTML=function(id){
 const items=relationMarkup(id);
 return items||nativeRelated(id);
};
function backToGlobe(){
 focusNode='';state.local=false;
 if(state.view!=='graph')setView('graph');
 mobileReader(false);refresh();
}
const nativeRender=renderNode;
renderNode=function(n){
 nativeRender(n);
 const c=lessonFor(n.id),l=NodeLessons[n.id],action=available(n.id);
 const relatedProjects=projects.filter(p=>p.nodes.includes(n.id));
 const directionProjects=DirectionCurriculum.lessons[n.id]?relatedProjects.filter(p=>p.controls):[];
 const example=c?.question||l?.question||n.example;
 const question=['knn','tree'].includes(n.id)?'同一个白点，近邻和树会判成同一类吗？':example;
 const section=document.createElement('section');
 section.className='study-node-reading expand-lesson';section.setAttribute('aria-label','教学问题和动手验证');
 section.innerHTML='<h3>'+esc(question)+'</h3><p class="body-text">'+esc(c?.purpose||n.summary)+'</p><div class="reading-actions">'+
  (action?btn(action.label,'data-study-work="'+action.mode+'" data-topic="'+n.id+'"','btn primary'):'')+
  directionProjects.map(p=>btn('打开实验 · '+p.title,'data-study-project="'+p.id+'"','btn primary')).join('')+
  btn('核对推理','data-expand-reveal aria-expanded="false"','btn')+'</div>'+
  '<div class="expand-steps">'+(l?.steps||c.steps||c.trace.split('→')).slice(0,5).map((step,i)=>'<span><b>'+(i+1)+'</b> '+esc(step)+'</span>').join('')+'</div>'+
  '<p class="body-text" data-expand-answer hidden>'+esc(l?.trace||c.trace)+'</p>'+
  '<details><summary>为什么这样设计</summary><p>'+esc(l?.motive||c.motive)+'</p>'+(c&&l?'<p>'+esc(c.motive)+'</p>':'')+'</details>'+
  '<details><summary>同题方法与第一次分歧</summary><p>'+esc(l?.compare||c.compare)+'</p>'+(c&&l?'<p>'+esc(c.compare)+'</p>':'')+'</details>'+
  '<details><summary>写下预测并检查反例</summary><p>'+esc(c?.challenge||l.challenge)+'</p><label>我的预测 <textarea rows="2" data-expand-note></textarea></label></details>';
 const summary=reader.querySelector('.node-summary');
 summary.after(section);
 const missingExperiment=reader.querySelector('.lab-unavailable');
 if((action||directionProjects.length)&&missingExperiment)missingExperiment.remove();
  const nativeActions=reader.querySelector('.reading-actions:has([data-focus])');
 if(nativeActions){
  nativeActions.insertAdjacentHTML('beforeend',btn('返回全景','data-expand-globe'));
  if(state.path)nativeActions.insertAdjacentHTML('beforeend',btn('返回路线','data-path="'+chapterMap.get(state.path)+'"'));
 }
 if(returnProject&&projectMap.has(returnProject))section.insertAdjacentHTML('beforeend','<div class="reading-actions">'+btn('返回原项目和样本','data-study-project="'+returnProject+'"')+'</div>');
 const studios=StudyLibrary.forNode(n.id);
 if(studios.length)section.insertAdjacentHTML('beforeend','<details class="studio-node" open><summary>动手研习</summary><div class="reading-actions">'+studios.map(item=>btn(item.title,'data-open-studio="'+item.id+'"')).join('')+'</div></details>');
 const moreProjects=relatedProjects.filter(p=>!directionProjects.includes(p));
 if(moreProjects.length)section.insertAdjacentHTML('beforeend','<details><summary>在 '+moreProjects.length+' 个经典项目中对照</summary><div class="reading-actions">'+moreProjects.map(p=>btn(p.title,'data-study-project="'+p.id+'"')).join('')+'</div></details>');
 if(c){
  const route=state.path?.ids.includes(n.id)?state.path:PATHS.find(p=>p.courseId&&p.ids.includes(n.id));
  const i=route?.ids.indexOf(n.id)??-1,previous=i>0?route.ids[i-1]:null,next=route?.ids[i+1];
  if(i>=0)section.insertAdjacentHTML('beforeend','<nav class="reading-actions expand-route-nav" aria-label="路线站点">'+
   (previous?btn('← '+routeName(previous),'data-open="'+previous+'"'):'')+
   btn('第 '+(i+1)+' / '+route.ids.length+' 站','data-path="'+chapterMap.get(route)+'"')+
   (next?btn(routeName(next)+' →','data-open="'+next+'"'):'')+'</nav>');
  if(!route?.direction)section.insertAdjacentHTML('beforeend','<details><summary>为什么从上一站走到这里</summary><p>'+esc(previous?'上一站「'+routeName(previous)+'」解决了：'+(lessonFor(previous)?.question||byId.get(previous)?.summary)+'。接下来要验证本页问题。':c.previous)+'</p><p>'+esc(c.task)+'</p><p>'+esc(next?'完成后去「'+routeName(next)+'」：'+(lessonFor(next)?.question||byId.get(next)?.summary):c.next)+'</p></details>');
 }
 const note=section.querySelector('[data-expand-note]');note.value=predictions[n.id]||'';
 note.onchange=()=>{predictions[n.id]=note.value.slice(0,1500);try{localStorage.setItem(learnerKey,JSON.stringify(predictions));}catch{}};
 section.querySelector('[data-expand-reveal]').onclick=e=>{const el=section.querySelector('[data-expand-answer]');el.hidden=!el.hidden;e.currentTarget.setAttribute('aria-expanded',String(!el.hidden));};
};
const routeSections=[
 ['机器人与具身智能',['robot-control','robot-nav','robot-arm','embodied','robot-interaction']],
 ['概率、学习与决策',['probabilistic','adaptive-learning','planning','rl']],
 ['视觉、声音与语言',['perception','language','gen']],
 ['数据建模与检索',['structured']],
 ['工程、科学与行业应用',['trust','scientific','applications','cognitive']],
 ['基础与通用路线',[]]
];
function routeIndex({record=true}={}){
 closeRail();
 if(record)pushPage({type:'courseIndex'});
 $('readerNavLabel').textContent='学习路线';$('copy').hidden=true;
 const sections=new Map(routeSections.map(([name])=>[name,[]]));
 PATHS.forEach((p,i)=>{
  const name=routeSections.find(([,groups])=>groups.includes(p.topicGroup))?.[0]||'基础与通用路线';
  sections.get(name).push('<button type="button" class="route-item" data-path="'+i+'"><span><strong>'+esc(p.name)+'</strong><small>'+esc(p.desc)+' · '+p.ids.length+' 站</small></span><span aria-hidden="true">→</span></button>');
 });
 reader.innerHTML='<h2>学习路线</h2>'+[...sections].map(([name,items])=>
  '<section><h3>'+esc(name)+'</h3>'+items.join('')+'</section>').join('');
 reader.scrollTop=0;mobileReader(true);
 if(typeof phoneActive==='function')phoneActive('pathsTop');
}
const nativeHistory=navigateHistory;
navigateHistory=function(delta){
 const index=state.historyIndex+delta;
 if(state.history[index]?.type==='courseIndex'){state.historyIndex=index;routeIndex({record:false});updateHistory();return;}
 nativeHistory(delta);
};
$('pathsTop').onclick=()=>routeIndex();
$('mobileGraph').addEventListener('click',backToGlobe);
const railProject=document.createElement('button');railProject.className='path-btn';railProject.type='button';railProject.dataset.studyProjects='';railProject.textContent='经典项目实验室 →';$('pathButtons').before(railProject);
railProject.insertAdjacentHTML('afterend','<button type="button" class="path-btn" data-open-studios>算法研习室 →</button>');
const nav=document.querySelector('.mobile-nav');
if(nav){
 const mobileProject=document.createElement('button');mobileProject.type='button';mobileProject.id='mobileProjects';
 mobileProject.dataset.studyProjects='';mobileProject.setAttribute('aria-label','经典项目实验室');
 mobileProject.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M7 15h10"/></svg><span>项目实验室</span>';
 nav.insertBefore(mobileProject,$('mobileRead'));if(typeof phoneTabs!=='undefined')phoneTabs.push('mobileProjects');
}
const top=document.querySelector('.top-actions');
if(top){const projectBtn=document.createElement('button');projectBtn.type='button';projectBtn.className='text-btn nebula-project-top';projectBtn.dataset.studyProjects='';projectBtn.textContent='经典项目实验室';top.append(projectBtn);}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-context-jump]')){
  const title=reader.querySelector('h2');
  if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
 }
 const studioButton=e.target.closest('[data-open-studio]');
 if(studioButton){openStudio(studioButton.dataset.openStudio);return;}
 if(e.target.closest('[data-open-studios]')){openStudio();return;}
 if(e.target.closest('[data-study-projects]')){returnProject='';openWorkbench('index');return;}
 const p=e.target.closest('[data-study-project]');
 if(p){openWorkbench('project',p.dataset.studyProject);return;}
 const lab=e.target.closest('[data-study-work]');
 if(lab){openWorkbench(lab.dataset.studyWork,lab.dataset.topic);return;}
 if(e.target.closest('[data-expand-globe]'))backToGlobe();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!newShell.hidden&&!newShell.querySelector('dialog[open]')){e.preventDefault();$('courseBack').click();}},true);
renderNode(byId.get(state.selected));
window.NebulaStudy={paths:PATHS,projects,get active(){return active;},available,topics:topics?.categories||[],openNode,openWorkbench,closeWorkshop};
function openLinkedStudio(){
 const id=new URLSearchParams(location.hash.slice(1)).get('studio');
 if(id&&StudyLibrary.find(id))openStudio(id);
}
window.addEventListener('hashchange',openLinkedStudio);
openLinkedStudio();
})();
