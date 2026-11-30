/* Shared study workbench: progressive controls, linked explanations, accessible navigation. */
(function(root){
'use strict';
const A=root.atlasLabs,by=id=>document.getElementById(id),S=root.StudyNotes,lab=by('algorithmLab');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const make=(tag,cls,html)=>{const el=document.createElement(tag);el.className=cls;if(html)el.innerHTML=html;return el;};
const visual=lab.querySelector('.lab-visual'),settings=lab.querySelector('.lab-settings');
settings.querySelector('h2').textContent='实验参数';
const actions=lab.querySelector('.lab-actions');
const transport=make('div','study-transport');transport.setAttribute('aria-label','实验播放与状态');
transport.append(actions);const live=make('output','study-live');live.id='studyLive';transport.append(live);visual.prepend(transport);
const jumpbar=make('nav','study-sections','<button data-study-jump="lab-work">实验</button><button data-study-jump="studyGuide">看懂原理</button><button data-study-jump="studyReferences">查阅来源</button>');
jumpbar.setAttribute('aria-label','学习工作区导航');by('experienceCatalog').before(jumpbar);
const guide=make('section','study-guide');guide.id='studyGuide';guide.setAttribute('aria-label','直觉与操作指南');
guide.innerHTML='<div class="study-guide-title"><h2>从一个问题开始</h2><span id="studyScope"></span></div><p id="studyPlain" class="study-plain"></p><div class="study-guide-columns"><section><h3>图形在说什么</h3><p id="studyRead"></p></section><section><h3>动手验证</h3><p id="studyTry"></p><button id="studyReturn">回到实验，试一试</button></section></div><details><summary>容易误解的地方</summary><p id="studyMisconception"></p></details>';
const explanation=lab.querySelector('.lab-explanation');explanation.before(guide);
const references=make('section','study-references');references.id='studyReferences';explanation.after(references);
const reading=make('div','study-reading');guide.before(reading);reading.append(guide,explanation,references);
by('experienceCatalog').textContent='知识目录';
const mobileJump=lab.querySelector('.lab-mobile-jump');by('labJumpPlot').textContent='图形';by('labJumpParams').textContent='参数';
for(const [text,id]of [['原理','studyGuide'],['来源','studyReferences']]){const button=make('button','',text);button.type='button';button.onclick=()=>jump(by(id));mobileJump.append(button);}
const resultDetails=make('details','study-result-details','<summary>展开计算结果</summary>');by('labStats').before(resultDetails);resultDetails.append(by('labStats'));
resultDetails.append(by('labExtra'));
const basics={optim:['method','eta','compare'],regression:['eta','lambda'],attention:['qx','qy','temperature'],kmeans:['k','init'],knn:['k','metric','weighted'],pca:['dims','minor'],tree:['depth','minLeaf']};
let previous=null;
function jump(el){if(!el)return;const body=by('labBody');body.scrollTop+=el.getBoundingClientRect().top-body.getBoundingClientRect().top-16;}
jumpbar.onclick=e=>{const id=e.target.dataset.studyJump;if(id)jump(id==='lab-work'?lab.querySelector('.lab-work'):by(id));};
by('studyReturn').onclick=()=>jump(visual);
function sourceHTML(ids){return ids.map(id=>{const r=S.refs[id];return '<article class="study-source"><h3><a href="'+r.url+'" target="_blank" rel="noopener noreferrer">'+escape(r.title)+' ↗</a></h3><p class="study-bibliography">'+escape(r.authors)+' · '+escape(r.year)+' · '+escape(r.location)+'</p><p>'+escape(r.point)+'</p><p class="study-source-boundary"><strong>与本页的区别：</strong>'+escape(r.boundary)+'</p></article>';}).join('');}
function render(c){
 const metric=[...by('labStats').querySelectorAll('.lab-stat')].find(el=>/损失|SSE|正确率|误差|对数似然|回报/.test(el.querySelector('dt')?.textContent));
 live.textContent=by('labStepLabel').textContent+(by('labPlay').hidden?' · 即时重算':by('labPlay').textContent.includes('暂停')?' · 正在计算':' · 已暂停')+(metric?' · '+metric.textContent:'');
 lab.querySelector('.experience-process').hidden=!['attention','kmeans','regression'].includes(c.key);
 if(c===previous)return;previous=c;
 const controls=by('labControls'),labels=[...controls.querySelectorAll(':scope > .lab-control')],basic=basics[c.key]||c.def.controls.slice(0,3).map(x=>x.id);
 const advanced=make('details','study-advanced','<summary>更多参数与初始条件</summary>');
 for(const label of labels){const id=label.querySelector('[data-param]').dataset.param;if(!basic.includes(id))advanced.append(label);}
 if(advanced.children.length>1)controls.append(advanced);
 const n=S.notes[c.key];
 by('studyPlain').textContent=n?.plain||c.def.question;
 by('studyRead').textContent=n?.read||c.def.explain;
 const first=c.def.controls.find(x=>x.type==='range');
 by('studyTry').textContent=n?.try||(first?'先只改变“'+first.name+'”，比较图形和计算结果。保持其他条件不变，再用重置返回起点。':'先观察输入与输出，再单步或切换一个选项，对照计算结果解释变化。');
 by('studyMisconception').textContent=n?.misconception||c.def.limit;
 by('studyScope').textContent=c.def.mechanism?'简化机制实验':c.def.static?'参数驱动 · 即时计算':'实际数值更新';
 references.innerHTML='<h2>从原始资料继续理解</h2><p class="study-muted">以下为教学性转述；原始方法与当前演示的区别单独列出。</p>'+(n?.refs.length?sourceHTML(n.refs):'<p>此实验的公式与实现边界见上方说明；原始资料入口保留在“它实际计算了什么”中。</p>');
 const tools=by('experienceViewMenu');if(tools)tools.open=false;
 resultDetails.querySelector('summary').textContent=c.key==='attention'?'计算结果与K/V向量编辑':'展开计算结果';resultDetails.open=false;
}
const old=root.onExperienceRender;root.onExperienceRender=c=>{old?.(c);render(c);};
if(A.getCurrent())render(A.getCurrent());
new MutationObserver(()=>{if(A.getCurrent())render(A.getCurrent());}).observe(by('labPlay'),{childList:true});
// Pause before taking one manual step, including while continuous playback is active.
by('labStep').addEventListener('click',()=>A.stop(),true);
// Enhance existing knowledge reading without replacing the graph or its original source material.
const reader=by('readerContent');
function enhanceReader(){
 const node=byId.get(state.selected);if(!node||reader.querySelector('.study-node-reading'))return;
 const mapped=A.nodeMap[node.id],key=S.nodeNotes[node.id]||mapped,note=S.notes[key];
 const section=make('section','study-node-reading');
 section.innerHTML='<h3>先用直觉理解</h3><p>'+(escape(note?.plain||node.example||node.summary))+'</p>'+(note?'<details><summary>联系图形与实验理解</summary><p>'+escape(note.read||A.registry[mapped]?.explain||node.mechanism)+'</p><p><strong>可以试试：</strong>'+escape(note.try)+'</p><p><strong>别混淆：</strong>'+escape(note.misconception)+'</p></details>':'')+(note?.refs.length?'<details class="study-node-sources"><summary>原始资料怎么说</summary>'+sourceHTML(note.refs)+'</details>':'')+(!mapped?'<p class="study-muted">当前知识点以阅读为主，尚未接入对应实验。</p>':'');
 const target=reader.querySelector('.lab-entry')||reader.querySelector('.node-summary');target?.after(section);
}
new MutationObserver(enhanceReader).observe(reader,{childList:true});enhanceReader();
root.StudyWorkbench={render,sourceHTML};
})(window);
