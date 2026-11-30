/* Learning surfaces and the editable regression laboratory. No network or storage migration. */
(function(root){
'use strict';
const A=root.atlasLabs,M=root.LabMath,R=root.RegressionEngine,by=id=>document.getElementById(id);
const fmt=(v,n=4)=>Number.isFinite(v)?(Math.abs(v)>1e5?v.toExponential(2):v.toFixed(n)):'超出数值范围';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lab=by('algorithmLab'),visual=lab.querySelector('.lab-visual');
let currentRef=null,selectedPoint=0,editMode='move',micro=0,dragIndex=-1,dirty=false,drawFrame=0;
const modes={move:'选择 / 移动',add:'添加样本',delete:'删除样本'};

// One compact experiment selector replaces a 52-button horizontal journey.
const picker=document.createElement('label');picker.className='experience-picker';picker.innerHTML='切换实验 <select id="experienceSelect" aria-label="选择算法实验">'+Object.entries(A.registry).map(([k,d])=>'<option value="'+k+'">'+esc(d.short)+(d.mechanism?' · 机制':'')+'</option>').join('')+'</select><button type="button" id="experienceCatalog">查看全部知识点</button>';
by('labTabs').before(picker);by('labTabs').hidden=true;
by('experienceSelect').onchange=e=>A.open(e.target.value,A.registry[e.target.value].node);
by('experienceCatalog').onclick=()=>{by('labCatalog').open=!by('labCatalog').open;if(by('labCatalog').open)by('labCatalogSearch').focus();};
const studioJump=document.createElement('button');studioJump.id='regJumpStudio';studioJump.textContent='描点与过程';studioJump.hidden=true;studioJump.onclick=()=>by('regressionStudio').scrollIntoView({block:'start'});lab.querySelector('.lab-mobile-jump').append(studioJump);
const focus=document.createElement('button');focus.id='experienceFocus';focus.className='lab-back';focus.textContent='专注图形';focus.setAttribute('aria-pressed','false');lab.querySelector('.lab-header').append(focus);
focus.onclick=()=>{const active=lab.classList.toggle('experience-focused');focus.textContent=active?'显示完整实验':'专注图形';focus.setAttribute('aria-pressed',String(active));A.refresh();};

const process=document.createElement('section');process.className='experience-process';process.innerHTML='<div><strong id="experienceKind"></strong><span id="experienceStep"></span></div><p id="experienceNow"></p>';
visual.querySelector('.lab-chart-header').after(process);
const mobileJump = lab.querySelector('.lab-mobile-jump');
const terrain = visual.querySelector('.lab-plot-wrap');
const comparison = document.createElement('div');
comparison.className = 'reg-compare';
terrain.before(comparison);
const sampleView = document.createElement('section');
sampleView.className = 'reg-fit-preview';
sampleView.hidden = true;
sampleView.innerHTML = '<h2>样本与拟合直线</h2><canvas id="regFitPreview" role="img" aria-label="教学样本、当前直线与上一步直线"></canvas><p><span>● 样本</span><span>━ 当前</span><span>┄ 上一步</span></p>';
comparison.append(sampleView, terrain);
const switcher = document.createElement('div');
switcher.className = 'reg-compare-switch';
switcher.hidden = true;
switcher.setAttribute('role', 'group');
switcher.setAttribute('aria-label', '选择观察图形');
switcher.innerHTML = '<button type="button" aria-pressed="true" data-view="fit">拟合直线</button><button type="button" aria-pressed="false" data-view="terrain">损失曲面</button>';
comparison.before(switcher);
function selectRegressionView(view) {
 lab.dataset.regView = view;
 switcher.querySelectorAll('button').forEach(button =>
   button.setAttribute('aria-pressed', String(button.dataset.view === view)));
}
selectRegressionView('fit');
switcher.onclick = event => {
 const view = event.target.dataset.view;
 if (!view) return;
 selectRegressionView(view);
 A.refresh();
};
const changes = document.createElement('section');
changes.className = 'reg-step-result';
changes.hidden = true;
changes.innerHTML = '<p id="regStepOutcome" role="status"></p><dl><div><dt>斜率 w</dt><dd id="regChangeW"></dd></div><div><dt>截距 b</dt><dd id="regChangeB"></dd></div><div><dt>损失 L</dt><dd id="regChangeLoss"></dd></div></dl>';
comparison.after(changes);

function renderComparison(c) {
 if (comparison.nextElementSibling !== changes) comparison.after(changes);
 const after = c.timeline[c.historyIndex];
 const before = c.timeline[c.historyIndex - 1];
 const rejected = c.lastTransition?.rejected;
 const outcome = by('regStepOutcome');
 const difference = before ? after.loss - before.loss : 0;
 const direction = Math.abs(difference) < 1e-10 ? '损失几乎不变' : difference < 0 ? '损失下降' : '损失上升';
 const message = rejected
   ? '本次更新超出数值范围，保留最后一次有效结果。'
   : before ? '第 ' + after.t + ' 步 · ' + direction
     : '初始状态 · 点一次单步，观察直线和损失的变化。';
 if (outcome.textContent !== message) outcome.textContent = message;
 for (const [field, id] of [['w', 'regChangeW'], ['b', 'regChangeB'], ['loss', 'regChangeLoss']]) {
   const now = fmt(after[field], 3);
   by(id).textContent = before ? fmt(before[field], 3) + ' → ' + now : now;
 }
 if (!sampleView.clientWidth || !by('regFitPreview').clientWidth) return;
 drawSamples(c, 'regFitPreview', before);
}

const reg=document.createElement('section');reg.id='regressionStudio';reg.hidden=true;
reg.innerHTML=`<div class="reg-studio-head"><h2>亲手改变数据，追踪每一步</h2><span>样本空间 ↔ 参数空间</span></div>
 <div class="reg-panes">
  <section class="reg-pane"><h3>样本与拟合</h3><p>青点是样本，金线是预测，细线是残差。</p>
   <div class="reg-mode" role="group" aria-label="样本编辑方式">${Object.entries(modes).map(([k,v])=>'<button data-edit-mode="'+k+'" aria-pressed="'+(k==='move')+'">'+v+'</button>').join('')}</div>
   <canvas id="regSamples" tabindex="0" aria-label="样本编辑图。可添加、拖动和删除点；也可使用下方坐标表单。"></canvas>
   <div class="reg-point-inputs"><label>样本<select id="regSampleIndex"></select></label><label>x<input id="regPointX" type="number" min="-4" max="4" step="0.1"></label><label>y<input id="regPointY" type="number" min="-6" max="6" step="0.1"></label><button id="regApplyPoint">应用坐标</button><button id="regAddPoint">添加此点</button><button id="regDeletePoint">删除选中</button></div>
   <p id="regPointStatus" role="status"></p><div class="reg-presets"><button data-reg-preset="line">三点直线</button><button data-reg-preset="outlier">加入离群点</button><button id="regDefaultData">恢复生成样本</button><button id="regDownloadData">下载当前数据</button></div>
  </section>
  <section class="reg-pane"><h3>参数与损失等高线</h3><p>横轴是斜率 w，纵轴是截距 b；同一条线表示相同损失。</p>
   <div class="reg-mode"><button id="regPickSurface" aria-pressed="false">在三维曲面上选起点</button><button id="regRestart">从原起点重新运行</button></div>
   <canvas id="regContours" tabindex="0" aria-label="损失等高线。点击选择初始斜率和截距；方向键移动起点，Enter确认。"></canvas>
   <p>点击等高线即可重设起点。金线为已执行轨迹，白箭头是下一次更新；白箭头不代表已执行。</p>
   <div class="reg-point-inputs"><label>起点 w<input id="regStartW" type="number" min="-3" max="3" step="0.1"></label><label>起点 b<input id="regStartB" type="number" min="-3" max="3" step="0.1"></label><button id="regApplyStart">应用起点</button></div>
  </section>
 </div>
 <section class="reg-timeline"><div><h3>真实计算记录</h3><output id="regHistoryLabel"></output></div><input id="regHistory" type="range" min="0" max="0" value="0" step="1" aria-label="查看历史迭代"><p>回看后继续单步或播放，会从所选步骤重新分支，替换它之后的轨迹。</p><canvas id="regLossHistory" aria-label="实际损失随迭代变化"></canvas></section>
 <section class="reg-calculation"><div class="reg-calculation-heading"><h3>一次梯度下降，发生了什么</h3><button id="regMicro">计算微步</button></div><ol class="reg-steps"><li>预测</li><li>计算损失</li><li>计算梯度</li><li>同时更新</li></ol><div id="regCalculation"></div><p id="regStability"></p><details><summary>公式、符号与边界</summary><p>L = (1/n)Σ(wxᵢ+b−yᵢ)² + λw²。n 为样本数，w 为斜率，b 为截距，λ 为斜率惩罚；截距不惩罚。g_w=(2/n)Σxᵢ(wxᵢ+b−yᵢ)+2λw；g_b=(2/n)Σ(wxᵢ+b−yᵢ)。两个参数均使用更新前的同一组残差。</p><p>此目标是凸二次函数，正定时有唯一最优解。若所有x相同且λ=0，则参数不可唯一辨识；解析参照取w=0、b=样本y的均值。显示范围不限制数学目标，超出视域会明确提示。</p><p>参考：<a href="https://scikit-learn.org/stable/modules/linear_model.html#ridge-regression-and-classification" target="_blank" rel="noopener">scikit-learn 线性模型</a>；<a href="https://www.deeplearningbook.org/contents/optimization.html" target="_blank" rel="noopener">Deep Learning · 优化</a>。与 sklearn Ridge 对照时，alpha=nλ，因为这里使用均方误差。</p></details></section>`;
visual.append(reg);

function current(){const c=A.getCurrent();return c?.key==='regression'?c:null;}
function pause(){A.stop();root.LearnTrace?.clear();micro=0;}
function changeData(data){const c=current();if(!c)return;pause();try{R.setData(c,data);selectedPoint=Math.min(selectedPoint,c.data.length-1);by('regPointStatus').textContent='数据已更新，优化从原起点重新开始。';A.refresh();}catch(e){selectedPoint=Math.min(selectedPoint,c.data.length-1);by('regPointStatus').textContent=e.message;}}
function resetStart(w,b){const c=current();if(!c)return;if(!Number.isFinite(w)||!Number.isFinite(b)||Math.abs(w)>3||Math.abs(b)>3){by('regPointStatus').textContent='起点的w、b均应在−3到3之间。';return;}pause();c.p.startW=w;c.p.startB=b;for(const k of ['startW','startB']){const input=by('labParam-'+k);input.min=-3;input.max=3;input.step=.001;input.value=c.p[k];by('labOut-'+k).textContent=fmt(c.p[k],3);}R.reset(c);A.refresh();}
function inputPoint(){return{x:Number(by('regPointX').value),y:Number(by('regPointY').value)};}
by('regApplyPoint').onclick=()=>{const c=current(),data=c.data.map(p=>({...p}));data[selectedPoint]=inputPoint();changeData(data);};
by('regAddPoint').onclick=()=>{const c=current();selectedPoint=c.data.length;changeData([...c.data,inputPoint()]);};
by('regDeletePoint').onclick=()=>{const c=current();changeData(c.data.filter((_,i)=>i!==selectedPoint));};
by('regSampleIndex').onchange=e=>{selectedPoint=+e.target.value;renderRegression(current());};
by('regApplyStart').onclick=()=>resetStart(+by('regStartW').value,+by('regStartB').value);
by('regRestart').onclick=()=>{pause();R.reset(current());A.refresh();};
by('regDefaultData').onclick=()=>{current().customData=null;A.restart();};
by('regDownloadData').onclick=()=>{const c=current(),data={type:'zhixu-regression-teaching-data',objective:'mean((w*x+b-y)^2)+lambda*w^2',parameters:c.p,samples:c.data};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='星淑_回归描点数据.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
by('regHistory').oninput=e=>{pause();R.seek(current(),+e.target.value);A.refresh();};
by('regPickSurface').onclick=()=>{root.labPickMode=!root.labPickMode;if(root.labPickMode){if(by('labThree').hidden)by('labShow2d').click();by('labThree').scrollIntoView({block:'center'});}updatePick();};
function updatePick(){by('regPickSurface').setAttribute('aria-pressed',String(!!root.labPickMode));by('regPickSurface').textContent=root.labPickMode?'已开启选点 · 点击退出':'在三维曲面上选起点';if(by('labThree'))by('labThree').style.cursor=root.labPickMode?'crosshair':'grab';}
root.onLabSurfacePick=p=>{if(!p||!current())return;resetStart(p.x,p.z);root.labPickMode=false;updatePick();};
by('regMicro').onclick=()=>{A.stop();if(micro===3){A.step();micro=0;}else{micro++;renderRegression(current());}};
reg.addEventListener('click',e=>{const m=e.target.closest('[data-edit-mode]');if(m){editMode=m.dataset.editMode;reg.querySelectorAll('[data-edit-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===m)));}const p=e.target.closest('[data-reg-preset]');if(p){selectedPoint=0;changeData(p.dataset.regPreset==='line'?[{x:-1,y:-1},{x:0,y:1},{x:1,y:3}]:[{x:-1.5,y:-1},{x:-.5,y:0},{x:.5,y:1},{x:1.5,y:2},{x:1.2,y:-4}]);}});

function plot(id,xmin,xmax,ymin,ymax){const canvas=by(id),r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(1,r.width),h=Math.max(1,r.height);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);const g=canvas.getContext('2d');g.scale(d,d);const pad={l:44,r:16,t:22,b:34},pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
 const xy=(x,y)=>[pad.l+(x-xmin)/(xmax-xmin)*pw,h-pad.b-(y-ymin)/(ymax-ymin)*ph],inverse=(x,y)=>[xmin+(x-pad.l)/pw*(xmax-xmin),ymin+(h-pad.b-y)/ph*(ymax-ymin)];
 g.font='11px "Microsoft YaHei UI"';g.textAlign='center';
 for(let i=0;i<=4;i++){const x=xmin+(xmax-xmin)*i/4,y=ymin+(ymax-ymin)*i/4,[px,py]=xy(x,y);g.strokeStyle='#263548';g.lineWidth=1;g.beginPath();g.moveTo(px,pad.t);g.lineTo(px,h-pad.b);g.moveTo(pad.l,py);g.lineTo(w-pad.r,py);g.stroke();g.fillStyle='#aebed0';g.fillText(fmt(x,1),px,h-12);g.textAlign='right';g.fillText(fmt(y,1),pad.l-7,py+4);g.textAlign='center';}
 canvas._plot={xy,inverse,w,h,pad};return{canvas,g,w,h,pad,xy,inverse};}
function stroke(g,points,color,width=1.5,dash=[]){g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();g.setLineDash([]);}
function dot(g,p,color,r=4){g.fillStyle=color;g.beginPath();g.arc(...p,r,0,Math.PI*2);g.fill();}
function clip(p){p.g.save();p.g.beginPath();p.g.rect(p.pad.l,p.pad.t,p.w-p.pad.l-p.pad.r,p.h-p.pad.t-p.pad.b);p.g.clip();}
function arrow(g,a,b,color){stroke(g,[a,b],color,2);const t=Math.atan2(b[1]-a[1],b[0]-a[0]);stroke(g,[[b[0]-8*Math.cos(t-.45),b[1]-8*Math.sin(t-.45)],b,[b[0]-8*Math.cos(t+.45),b[1]-8*Math.sin(t+.45)]],color,2);}
function drawSamples(c, id = 'regSamples', previous = null) {
 const preview = id === 'regFitPreview';
 const xMax = preview ? Math.max(1, ...c.data.map(q => Math.abs(q.x))) * 1.12 : 4;
 const yMax = preview ? Math.max(1, ...c.data.map(q => Math.abs(q.y)),
   Math.abs(c.p.startB) + xMax * Math.abs(c.p.startW)) * 1.1 : 6;
 const p = plot(id, -xMax, xMax, -yMax, yMax);
 const {g, xy} = p;
 function line(model, color, width, dash) {
   stroke(g, [xy(-xMax, model.b - xMax * model.w), xy(xMax, model.b + xMax * model.w)], color, width, dash);
 }
 clip(p);
 if (preview) {
   if (previous) line(previous, '#c3cedd', 1.8, [6, 5]);
 } else {
   line(M.regressionOptimal(c.data, c.p.lambda), '#93a4b9', 1.3, [5, 5]);
 }
 line(c.model, '#e5bd7c', 2.4);
 c.data.forEach((q, i) => {
   const selected = !preview && i === selectedPoint;
   stroke(g, [xy(q.x, q.y), xy(q.x, c.model.w * q.x + c.model.b)], '#71869f', .8);
   dot(g, xy(q.x, q.y), selected ? '#fff1c2' : '#a5d9c6', selected ? 6 : 3.5);
 });
 g.restore();
 g.fillStyle = '#c5d5e5';
 g.textAlign = 'left';
 g.fillText('y', 8, 15);
 g.textAlign = 'right';
 g.fillText('x', p.w - 5, p.h - 3);
}
let contourCache=null;
function drawContours(c){const p=plot('regContours',-3,3,-3,3),{g,xy}=p;clip(p);const best=M.regressionOptimal(c.data,c.p.lambda),minimum=M.regressionLoss(c.data,best.w,best.b,c.p.lambda),cacheKey=JSON.stringify([c.data,c.p.lambda]);
 if(!contourCache||contourCache.key!==cacheKey){const paths=[],sameX=c.data.every(p=>Math.abs(p.x-c.data[0].x)<1e-12)&&c.p.lambda===0;for(const delta of[.025,.1,.3,.8,2,5,12,25,50]){if(sameX){for(const sign of[-1,1])paths.push([[-3,best.b+3*c.data[0].x+sign*Math.sqrt(delta)],[3,best.b-3*c.data[0].x+sign*Math.sqrt(delta)]]);continue;}const points=[];for(let i=0;i<=140;i++){const a=i*Math.PI/70,dw=Math.cos(a),db=Math.sin(a),q=M.regressionLoss(c.data,best.w+dw,best.b+db,c.p.lambda)-minimum;if(q<1e-13)continue;const r=Math.sqrt(delta/q);points.push([best.w+r*dw,best.b+r*db]);}paths.push(points);}contourCache={key:cacheKey,paths};}
 contourCache.paths.forEach((points,i)=>stroke(g,points.map(a=>xy(...a)),i%2?'#5e9aa5':'#557991',1));
 const history=c.timeline.slice(0,c.historyIndex+1);stroke(g,history.map(s=>xy(s.w,s.b)),'#e5bd7c',2);history.filter((_,i)=>i%Math.max(1,Math.floor(history.length/18))===0).forEach(s=>dot(g,xy(s.w,s.b),'#e5bd7c',2));dot(g,xy(best.w,best.b),'#a5d9c6',5);dot(g,xy(c.model.w,c.model.b),'#fff1c2',6);
 const d=R.inspect(c.data,c.model,c.p.lambda),next=[c.model.w-c.p.eta*d.gw,c.model.b-c.p.eta*d.gb];arrow(g,xy(c.model.w,c.model.b),xy(...next),'#f3f6f9');g.restore();g.fillStyle='#c5d5e5';g.textAlign='left';g.fillText('b',8,15);g.textAlign='right';g.fillText('w',p.w-5,p.h-12);}
function drawHistory(c){const values=c.timeline.map(s=>s.loss),max=Math.max(...values,1e-6),p=plot('regLossHistory',0,Math.max(1,values.length-1),0,max*1.05);clip(p);stroke(p.g,values.map((l,i)=>p.xy(i,l)),'#a5d9c6',2);dot(p.g,p.xy(c.historyIndex,values[c.historyIndex]),'#e5bd7c',5);p.g.restore();p.g.textAlign='left';p.g.fillStyle='#bdcfdf';p.g.fillText('L（线性刻度）',8,14);}
function pointerValue(canvas,e){const r=canvas.getBoundingClientRect();return canvas._plot.inverse(e.clientX-r.left,e.clientY-r.top);}
const samples=by('regSamples');samples.addEventListener('pointerdown',e=>{const c=current();if(!c)return;const r=samples.getBoundingClientRect(),q=pointerValue(samples,e),near=c.data.reduce((a,p,i)=>{const [x,y]=samples._plot.xy(p.x,p.y),d=Math.hypot(x-e.clientX+r.left,y-e.clientY+r.top);return d<a.d?{i,d}:a;},{i:-1,d:15});
 if(editMode==='add'){selectedPoint=c.data.length;changeData([...c.data,{x:Math.max(-4,Math.min(4,q[0])),y:Math.max(-6,Math.min(6,q[1]))}]);return;}
 if(near.i<0)return;selectedPoint=near.i;if(editMode==='delete'){changeData(c.data.filter((_,i)=>i!==near.i));return;}pause();dragIndex=near.i;samples.setPointerCapture(e.pointerId);renderRegression(c);
});
samples.addEventListener('pointermove',e=>{if(dragIndex<0)return;const c=current(),[x,y]=pointerValue(samples,e);c.data[dragIndex]={x:Math.max(-4,Math.min(4,x)),y:Math.max(-6,Math.min(6,y))};c.customData=c.data.map(p=>({...p}));R.reset(c);dirty=true;if(!drawFrame)drawFrame=requestAnimationFrame(()=>{drawFrame=0;drawSamples(c);drawContours(c);});});
function finishDrag(){dragIndex=-1;if(dirty){dirty=false;A.refresh();}}
samples.addEventListener('pointerup',finishDrag);samples.addEventListener('pointercancel',finishDrag);
samples.addEventListener('keydown',e=>{const c=current();if(e.key==='Delete'){e.preventDefault();by('regDeletePoint').click();return;}const dir={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(dir){e.preventDefault();const data=c.data.map(p=>({...p}));data[selectedPoint].x+=dir[0];data[selectedPoint].y+=dir[1];changeData(data);}});
by('regContours').addEventListener('pointerdown',e=>{const[w,b]=pointerValue(e.currentTarget,e);resetStart(Math.max(-3,Math.min(3,w)),Math.max(-3,Math.min(3,b)));});
by('regContours').addEventListener('keydown',e=>{const dir={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(dir){e.preventDefault();by('regStartW').value=Math.max(-3,Math.min(3,+by('regStartW').value+dir[0])).toFixed(2);by('regStartB').value=Math.max(-3,Math.min(3,+by('regStartB').value+dir[1])).toFixed(2);}if(e.key==='Enter'){e.preventDefault();by('regApplyStart').click();}});

function renderRegression(c){if(!c)return;selectedPoint=Math.max(0,Math.min(selectedPoint,c.data.length-1));
 by('regSampleIndex').innerHTML=c.data.map((_,i)=>'<option value="'+i+'" '+(selectedPoint===i?'selected':'')+'>样本 '+(i+1)+'</option>').join('');
 const point=c.data[selectedPoint];by('regPointX').value=fmt(point.x,3);by('regPointY').value=fmt(point.y,3);by('regStartW').value=fmt(c.p.startW,3);by('regStartB').value=fmt(c.p.startB,3);by('regDeletePoint').disabled=c.data.length<=2;by('regAddPoint').disabled=c.data.length>=160;
 by('regHistory').max=c.timeline.length-1;by('regHistory').value=c.historyIndex;by('regHistoryLabel').textContent='第 '+c.t+' 步 / 已记录 '+(c.timeline.length-1)+' 步';
 const s=R.inspect(c.data,c.model,c.p.lambda),next=M.regressionStep(c.data,c.model,c.p.eta,c.p.lambda),q=s.samples[selectedPoint],dw=-c.p.eta*s.gw,db=-c.p.eta*s.gb;
 const rows=[['当前参数','w = '+fmt(c.model.w)+'；b = '+fmt(c.model.b)],['选中点的预测与残差','ŷ = '+fmt(q.prediction)+'；e = '+fmt(q.error)],['全部样本的目标','L = '+fmt(s.loss,6)+'；n = '+c.data.length],['当前梯度','g_w = '+fmt(s.gw)+'；g_b = '+fmt(s.gb)],['下一步改变量','Δw = '+fmt(dw)+'；Δb = '+fmt(db)+'（η = '+c.p.eta+'）'],['下一步参数（预览）','w′ = '+fmt(next.w)+'；b′ = '+fmt(next.b)]];
 by('regCalculation').innerHTML='<dl>'+rows.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>'+(c.lastTransition?'<p>刚刚'+(c.lastTransition.rejected?'拒绝执行的更新':'实际执行的更新')+'：('+fmt(c.lastTransition.before.w)+', '+fmt(c.lastTransition.before.b)+') → ('+fmt(c.lastTransition.after.w)+', '+fmt(c.lastTransition.after.b)+')；L：'+fmt(c.lastTransition.before.loss)+' → '+fmt(c.lastTransition.after.loss)+'</p>':'<p>当前显示第 '+c.t+' 步状态。下一步预览尚未执行。</p>');
 const outside=Math.abs(c.model.w)>3||Math.abs(c.model.b)>3;
 by('regStability').textContent=(c.diverged?'下一次更新超出安全范围，已暂停。':c.p.eta>=s.stableEta?'当前学习率超过此二次目标的稳定上界，可能振荡或发散。':'当前学习率位于此二次目标的稳定区间内。')+' 全量梯度下降的充分步长条件：0 < η < '+fmt(s.stableEta)+ '（2 / Hessian最大特征值）。'+(outside?' 当前参数已超出等高线的±3视域，数值仍如实显示。':'');
 reg.querySelectorAll('.reg-steps li').forEach((el,i)=>el.classList.toggle('active',i===micro));by('regMicro').textContent=micro===3?'执行本次更新':'计算微步 · '+['预测','损失','梯度','更新'][micro];drawSamples(c);drawContours(c);drawHistory(c);
}

function decorateTools(){if(by('experienceLabels')||!by('labThree'))return;const bar=lab.querySelector('.lab-view-tools');const controls=document.createElement('div');controls.className='experience-view-options';controls.innerHTML='<label><input id="experienceLabels" type="checkbox" checked>坐标标签</label><label>曲面透明度<input id="experienceOpacity" type="range" min="0.15" max="0.95" step="0.05" value="0.95" aria-label="曲面透明度"></label>';bar.after(controls);const tools=document.createElement('details');tools.id='experienceViewMenu';tools.className='experience-view-menu';tools.open=innerWidth>720 && !current();tools.innerHTML='<summary>视角与显示设置 <span>旋转 · 缩放 · 投影</span></summary>';bar.before(tools);tools.append(bar,controls);matchMedia('(max-width:720px)').addEventListener('change',e=>tools.open=!e.matches);by('experienceLabels').onchange=e=>{root.labLabelsVisible=e.target.checked;root.LabView.setLabels(e.target.checked);};by('experienceOpacity').oninput=e=>{root.labSurfaceOpacity=+e.target.value;root.LabView.redraw();};}
function render(c){
 lab.dataset.experiment=c.key;by('experienceSelect').value=c.key;reg.hidden=c.key!=='regression';studioJump.hidden=reg.hidden;decorateTools();
 sampleView.hidden = changes.hidden = switcher.hidden = reg.hidden;
 if (reg.hidden && mobileJump.parentElement !== by('labBody')) by('labBody').prepend(mobileJump);
 if (!reg.hidden && mobileJump.parentElement === by('labBody')) visual.after(mobileJump);
 if(currentRef!==c){if(currentRef?.key!=='regression' || reg.hidden)selectRegressionView('fit');currentRef=c;micro=0;selectedPoint=0;root.labPickMode=false;updatePick();}
 const type=c.def.mechanism?'简化机制':c.def.static?'即时计算':'逐步算法';by('experienceKind').textContent=type;by('experienceStep').textContent=by('labStepLabel').textContent;
 let note=c.def.static?'调整参数后实时重算。旋转只改变观察方向，坐标含义见图下说明。':'单步推进实际计算，暂停后可以从任意角度查看当前状态。';
 if(c.key==='kmeans')note=c.model.steps===0?'准备：中心已初始化。下一步计算每个样本到各中心的距离。':c.model.converged?'分配已稳定。可改变K或初始化方式，观察不同解。':c.model.steps%2?'已按最近中心分配颜色。下一步计算每簇均值，并移动中心。':'中心已移动到簇均值。金色移动线连接更新前后的中心，下一步重新分配。';
 if(c.key==='pca')note='保留 '+c.p.dims+' 个主成分。金色直线 / 半透明平面表示保留的子空间；连线长度是被舍弃的信息。';
 if(c.key==='attention')note=['准备 Q、K、V。','计算缩放内积；掩码位置不参与后续归一化。','softmax得到权重，观察每项分数与权重。','将V按权重相加，金球为输出向量。'][c.phase];
 if(c.key==='regression')note='损失曲面上的一个点，对应样本图上的一条拟合直线。';
 by('experienceNow').textContent=note;
 if(c.key==='regression'){renderComparison(c);renderRegression(c);}
}
root.onExperienceRender=render;
new ResizeObserver(()=>{if(current()&&!lab.hidden)renderComparison(current());}).observe(sampleView);
new ResizeObserver(()=>{if(!reg.hidden&&current())renderRegression(current());}).observe(reg);
if(A.getCurrent())render(A.getCurrent());
// Keep navigation compact without changing the original graph data or storage keys.
const rail=document.querySelector('.rail');if(rail){const entries=[...rail.querySelectorAll('.lab-rail-entry')];if(entries.length>8){const parent=entries[0].parentElement,details=document.createElement('details');details.className='experience-rail-catalog';details.innerHTML='<summary>浏览全部 '+Object.keys(A.registry).length+' 类实验</summary>';entries.forEach(e=>details.append(e));parent.append(details);}}
function regressionPython(c,backend='numpy'){
 const intro='# Browser-edited synthetic teaching samples. CPU only.\n# Objective: mean((w*x+b-y)**2) + lambda*w*w; intercept is not penalized.\nimport numpy as np\nX = np.array('+JSON.stringify(c.data.map(p=>[p.x,p.y]))+', dtype=float)\nx, y = X[:, 0], X[:, 1]\nlam = '+c.p.lambda+'\n';
 if(backend==='library')return intro+'from sklearn.linear_model import Ridge, LinearRegression\n# sklearn uses a sum, so alpha = n * lambda.\nmodel = Ridge(alpha=len(x)*lam) if lam > 0 else LinearRegression()\nmodel.fit(x[:, None], y)\nw, b = float(model.coef_[0]), float(model.intercept_)\nprint({"w": w, "b": b, "objective": np.mean((w*x+b-y)**2)+lam*w*w})\n# This is an optimum reference, not the same gradient-descent trajectory.\n';
 return intro+'w, b = '+c.p.startW+', '+c.p.startB+'\neta = '+c.p.eta+'\nfor step in range(181):\n    error = w*x+b-y\n    loss = np.mean(error**2)+lam*w*w\n    gw = np.mean(2*x*error)+2*lam*w\n    gb = np.mean(2*error)\n    print(step, w, b, loss, gw, gb)\n    if step == 180: break\n    next_w, next_b = w-eta*gw, b-eta*gb\n    if not np.isfinite(next_w+next_b) or max(abs(next_w),abs(next_b)) > 50:\n        print("Stopped: next update exceeds the browser safety range")\n        break\n    w, b = next_w, next_b\n';
}
root.Experience={setData:changeData,setStart:resetStart,renderRegression,python:regressionPython,seek:i=>{pause();R.seek(current(),i);A.refresh();}};
})(window);
