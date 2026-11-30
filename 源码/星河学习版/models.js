/* 星淑：同一份数据，沿两条判断路线。无网络、无第三方依赖。 */
(function (root) {
'use strict';
const colors=['#62d8e8','#ffbb79','#b49cff','#8ce0aa','#f293bd','#ffe07d','#75b9ff','#ed987e','#c3d481','#d3b3e9'];
function counts(rows,y){const c=Array(10).fill(0);rows.forEach(i=>c[y[i]]++);return c;}
function majority(c){return c.indexOf(Math.max(...c));}
function gini(c,n){return n?1-c.reduce((s,v)=>s+(v/n)**2,0):0;}
function knn(X,y,ids,q,k,scale){const near=ids.map(i=>({i,d:Math.sqrt(X[i].reduce((s,v,f)=>s+((v-q[f])*(f===0?scale:1))**2,0))})).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,k);const votes=Array(10).fill(0);near.forEach(p=>votes[y[p.i]]++);return {label:majority(votes),near,votes};}
function tree(X,y,ids,maxDepth,minLeaf=2){
 function build(rows,depth){const c=counts(rows,y),n=rows.length,node={label:majority(c),counts:c,n,impurity:gini(c,n)};if(depth>=maxDepth||node.impurity===0||n<minLeaf*2)return node;
 let best=null,bestScore=node.impurity;
 for(let f=0;f<X[0].length;f++){const a=rows.slice().sort((i,j)=>X[i][f]-X[j][f]||i-j),left=Array(10).fill(0),right=c.slice();for(let z=0;z<n-1;z++){left[y[a[z]]]++;right[y[a[z]]]--;const nl=z+1,nr=n-nl;if(nl<minLeaf||nr<minLeaf||X[a[z]][f]===X[a[z+1]][f])continue;const score=(nl*gini(left,nl)+nr*gini(right,nr))/n;if(score<bestScore-1e-12){bestScore=score;best={f,t:(X[a[z]][f]+X[a[z+1]][f])/2};}}}
 if(best){node.f=best.f;node.t=best.t;node.gain=node.impurity-bestScore;node.left=build(rows.filter(i=>X[i][best.f]<=best.t),depth+1);node.right=build(rows.filter(i=>X[i][best.f]>best.t),depth+1);}return node;
 }return build(ids,0);
}
function predict(t,q){const path=[];while(t.left){const left=q[t.f]<=t.t;path.push({f:t.f,t:t.t,v:q[t.f],left,n:t.n,gain:t.gain});t=left?t.left:t.right;}return {label:t.label,path,leaf:t};}
function digitSplit({train,y}){
 const grouped=train.slice().sort((a,b)=>y[a]-y[b]);
 const selected=new Set(grouped.filter((_,index)=>index%5===4));
 return {fit:train.filter(id=>!selected.has(id)),validation:train.filter(id=>selected.has(id))};
}
function evaluate(y,ids,preds){const matrix=Array.from({length:10},()=>Array(10).fill(0));ids.forEach((id,z)=>matrix[y[id]][preds[z]]++);let correct=0,macro=0;for(let c=0;c<10;c++){correct+=matrix[c][c];const tp=matrix[c][c],fp=matrix.reduce((s,r)=>s+r[c],0)-tp,fn=matrix[c].reduce((s,v)=>s+v,0)-tp;macro+=2*tp/(2*tp+fp+fn||1);}return {matrix,accuracy:correct/ids.length,f1:macro/10};}
const states={scatter:{X:[[12,20],[19,38],[25,19],[28,49],[34,33],[39,65],[46,43],[49,22],[57,55],[64,29],[69,70],[76,47],[82,80],[88,61],[60,88],[20,78]],y:[0,0,0,0,0,1,0,1,1,1,1,1,1,1,0,0],q:[52,48],k:3,depth:3,scale:1,before:'',pick:'',mode:'query'},digits:{k:3,depth:7,selected:0,trained:false,model:'knn',view:'both',filter:null,before:'',guess:''}};
function sensitivity(s){
 const ids=s.X.map((_,i)=>i),baseK=knn(s.X,s.y,ids,s.q,s.k,1),baseT=predict(tree(s.X,s.y,ids,1,1),s.q);let changeK=null,changeT=null;
 for(const scale of [0.2,0.5,1,2,3,5,8,10]){const r=knn(s.X,s.y,ids,s.q,s.k,scale);if(r.label!==baseK.label&&!changeK)changeK={value:scale,result:r};}
 for(let depth=2;depth<=7;depth++){const r=predict(tree(s.X,s.y,ids,depth,1),s.q);if(r.label!==baseT.label&&!changeT)changeT={value:depth,result:r};}
 return {baseK,baseT,changeK,changeT};
}
function sensitivityHTML(s){const v=sensitivity(s),label=x=>x?'B':'A',near=r=>r.near.map(n=>'#'+(n.i+1)+'('+n.d.toFixed(2)+')').join('、'),route=r=>r.path.map(p=>(p.f?'y':'x')+(p.left?'≤':'>')+p.t.toFixed(1)).join(' → ')||'根节点即叶子';
 return '<section class="ml-task"><h3>把同一个点固定住，寻找第一次改判</h3><p>待测点 ('+s.q.map(x=>x.toFixed(1)).join(', ')+')，k='+s.k+'。下表独立复算：尺度基线=1，树深基线=1；不会暗改上方控件。</p><div class="ml-controls"><button data-sensitive="scale">定位尺度敏感代表点</button><button data-sensitive="depth">定位树深敏感代表点</button></div><div class="ml-table-wrap"><table class="ml-comparison"><thead><tr><th>实验</th><th>基线证据</th><th>首次检查到改判</th><th>另一模型</th></tr></thead><tbody><tr><th>改变横轴权重</th><td>KNN '+label(v.baseK.label)+'；邻居 '+near(v.baseK)+'</td><td>'+(v.changeK?'权重 '+v.changeK.value+' → '+label(v.changeK.result.label)+'；邻居 '+near(v.changeK.result):'候选权重内未改判')+'</td><td>深度1的树仍为 '+label(v.baseT.label)+'，路径 '+route(v.baseT)+'</td></tr><tr><th>增加树深</th><td>深度1 → '+label(v.baseT.label)+'；'+route(v.baseT)+'</td><td>'+(v.changeT?'深度 '+v.changeT.value+' → '+label(v.changeT.result.label)+'；'+route(v.changeT.result):'深度2～7未改判')+'</td><td>尺度1的KNN仍为 '+label(v.baseK.label)+'，邻居 '+near(v.baseK)+'</td></tr></tbody></table></div><p>尺度按 0.2、0.5、1、2、3、5、8、10 的顺序检查，报告首次与尺度1不同的候选值，不是连续变化的精确临界点。树深逐整数检查2～7。</p><p>正数单调缩放必须同时作用于训练样本与查询点：x≤t 与 ax≤at 等价，训练值顺序及两侧标签不变，因此 CART 的候选分组与基尼下降不变；把阈值换回原坐标，分区和路径完全相同。本页权重直接进入距离式，树使用原坐标，等价于上述缩放后再换回坐标。若只缩放查询点，就破坏了这个前提。</p></section>';
}
function pct(v){return (v*100).toFixed(1)+'%';}
function mount(host,kind,options={}){const s=states[kind];if(!s)throw Error('Unknown model lesson: '+kind);const go=id=>{if(options.goNode)options.goNode(id);};let dead=false;
 const links='<nav class="ml-links" aria-label="关联知识"><button data-go="knn">读 KNN 原理 ↗</button><button data-go="tree">读决策树原理 ↗</button><button data-go="metrics">读评估指标 ↗</button></nav>';
 function on(){host.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));}
 function scatter(live=false){const ids=s.X.map((_,i)=>i),tr=tree(s.X,s.y,ids,s.depth,1),a=knn(s.X,s.y,ids,s.q,s.k,s.scale),b=predict(tr,s.q);s.result={a,b};
 const content='<section class="ml-lesson ml-scatter-lesson"><p class="ml-scatter-instruction">拖动白色待测点，看邻居名单和树路径怎样变化。</p><div class="ml-controls"><label>邻居 k <select data-k>'+[1,3,5,7].map(v=>'<option '+(v===s.k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>树深度 <input data-depth type="range" min="1" max="7" value="'+s.depth+'"><output>'+s.depth+'</output></label><label>横轴距离权重 <select data-scale>'+[0.2,1,5].map(v=>'<option '+(v===s.scale?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div><div class="ml-two"><div class="ml-scatter-visual"><svg class="ml-scatter" viewBox="0 0 440 360" role="img" aria-label="可拖动的分类散点与决策树分区"></svg><p class="ml-caption">青=A，橙=B，白色菱形=待测点。点击空白移动待测点；手机拖动同样可用。虚线连接最近邻，细线为树的切分。</p><div class="ml-coordinates"><label>待测横坐标 <input data-q="0" type="number" min="0" max="100" step="1" value="'+s.q[0].toFixed(0)+'"></label><label>待测纵坐标 <input data-q="1" type="number" min="0" max="100" step="1" value="'+s.q[1].toFixed(0)+'"></label></div></div><div class="ml-evidence" aria-live="polite"><h3>KNN → '+(a.label?'B':'A')+'</h3><p>距离 √((Δx × '+s.scale+')² + Δy²)。票数 A='+a.votes[0]+'，B='+a.votes[1]+'；平票取较小类别编号。</p><ol>'+a.near.map(n=>'<li>样本 #'+(n.i+1)+' · '+(s.y[n.i]?'B':'A')+' · 距离 '+n.d.toFixed(2)+'</li>').join('')+'</ol><h3>决策树 → '+(b.label?'B':'A')+'</h3>'+pathHTML(b,false)+'<p>叶子内 A='+b.leaf.counts[0]+'，B='+b.leaf.counts[1]+'。树用训练样本的基尼不纯度下降选择切分。</p><strong>'+ (a.label===b.label?'此处两模型一致；一致并不证明正确。':'此处存在实算分歧：两个模型采用不同的相似性假设。')+'</strong></div></div><div class="ml-task"><h3>先作预测，再改变条件</h3><p>横轴权重从 1 改成 5，谁会换答案？树深度增加后，边界会怎样变化？</p><label>我预测下一次 KNN 会判为 <select data-student-guess><option value="A" '+(s.guess!=='B'?'selected':'')+'>A</option><option value="B" '+(s.guess==='B'?'selected':'')+'>B</option></select></label> <button data-guess>记录我的预测</button> <button data-disagree>寻找一个实算分歧点</button> <button data-reset>恢复散点</button><p>'+s.before+'</p><p>'+s.pick+'</p></div>'+sensitivityHTML(s)+'<p class="ml-caption">增加横轴权重会改变近邻用的距离度量。训练与查询特征一起正比例缩放时，树的轴对齐划分保持相同。可用坐标输入完成键盘操作。</p>'+links+'</section>';
 if(!live)host.innerHTML=content;else{const temp=document.createElement('div');temp.innerHTML=content;host.querySelector('.ml-evidence').innerHTML=temp.querySelector('.ml-evidence').innerHTML;host.querySelectorAll('[data-q]').forEach(el=>el.value=s.q[+el.dataset.q].toFixed(0));}
 on();host.querySelector('[data-student-guess]').onchange=e=>{s.guess=e.target.value;};host.querySelector('[data-k]').onchange=e=>{s.k=+e.target.value;scatter();};host.querySelector('[data-depth]').oninput=e=>{s.depth=+e.target.value;scatter();};host.querySelector('[data-scale]').onchange=e=>{s.scale=+e.target.value;scatter();};host.querySelectorAll('[data-q]').forEach(el=>el.onchange=()=>{s.q[+el.dataset.q]=Math.max(0,Math.min(100,+el.value||0));scatter();});host.querySelector('[data-guess]').onclick=()=>{s.guess=host.querySelector('[data-student-guess]').value;s.before='你的预测：下一次 KNN 会判 '+s.guess+'。记录时程序判断为 KNN '+(a.label?'B':'A')+'、树 '+(b.label?'B':'A')+'；改变参数后对照上方实时结果。';scatter();};host.querySelector('[data-disagree]').onclick=()=>{let found=false;for(let x=2;x<100&&!found;x+=2)for(let y=2;y<100;y+=2)if(knn(s.X,s.y,ids,[x,y],s.k,s.scale).label!==predict(tr,[x,y]).label){s.q=[x,y];found=true;break;}s.pick=found?'已通过网格搜索找到分歧点，查看上方两条证据链。':'当前 2 单位间隔网格未找到分歧，试改 k 或树深；不能据此断言处处相同。';scatter();};host.querySelector('[data-reset]').onclick=()=>{s.X=initialX.map(r=>r.slice());s.y=initialY.slice();s.q=[52,48];s.before='';s.pick='';scatter();};
 host.querySelectorAll('[data-sensitive]').forEach(el=>el.onclick=()=>{let found=false;for(let x=4;x<100&&!found;x+=4)for(let y=4;y<100;y+=4){const q=[x,y],v=sensitivity({...s,q});if(el.dataset.sensitive==='scale'?v.changeK:v.changeT){s.q=q;found=true;break;}}s.pick=found?'已定位实算代表点；下方表格列出相同坐标的前后证据。':'当前网格未找到代表点，请更换 k 或移动训练点。';scatter();});
 const visual=host.querySelector('.ml-scatter-visual');if(!live){const legend=visual.querySelector('.ml-caption');legend.after(visual.querySelector('svg'));}const svg=host.querySelector('svg'),px=x=>40+x*3.6,py=y=>320-y*2.8;let parts=['<rect x="40" y="40" width="360" height="280" fill="#101f36"/>'];
 function regions(t,x0,y0,x1,y1){if(!t.left){parts.push('<rect x="'+px(x0)+'" y="'+py(y1)+'" width="'+((x1-x0)*3.6)+'" height="'+((y1-y0)*2.8)+'" fill="'+colors[t.label]+'" opacity=".13"/>');return;}if(t.f===0){regions(t.left,x0,y0,t.t,y1);regions(t.right,t.t,y0,x1,y1);parts.push('<path d="M '+px(t.t)+' '+py(y0)+' V '+py(y1)+'" stroke="#a6b6cb" opacity=".4"/>');}else{regions(t.left,x0,y0,x1,t.t);regions(t.right,x0,t.t,x1,y1);parts.push('<path d="M '+px(x0)+' '+py(t.t)+' H '+px(x1)+'" stroke="#a6b6cb" opacity=".4"/>');}}regions(tr,0,0,100,100);
 a.near.forEach(n=>parts.push('<path d="M '+px(s.q[0])+' '+py(s.q[1])+' L '+px(s.X[n.i][0])+' '+py(s.X[n.i][1])+'" stroke="#e1eafa" stroke-dasharray="4 5" opacity=".6"/>'));s.X.forEach((r,i)=>parts.push('<circle data-point="'+i+'" cx="'+px(r[0])+'" cy="'+py(r[1])+'" r="7" fill="'+colors[s.y[i]]+'"><title>样本 #'+(i+1)+'</title></circle>'));parts.push('<path data-point="q" d="M '+px(s.q[0])+' '+(py(s.q[1])-10)+' l 10 10 -10 10 -10 -10 Z" fill="white"/>','<text x="40" y="343">0</text><text x="375" y="343">横轴 100</text><text x="5" y="45">100</text>');svg.innerHTML=parts.join('');
 if(!live){let dragging=null;const move=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const v=p.matrixTransform(svg.getScreenCTM().inverse()),r=[Math.max(0,Math.min(100,(v.x-40)/3.6)),Math.max(0,Math.min(100,(320-v.y)/2.8))];if(dragging==='q')s.q=r;else s.X[+dragging]=r;scatter(true);};svg.onpointerdown=e=>{e.preventDefault();dragging=e.target.dataset.point===undefined?'q':e.target.dataset.point;svg.setPointerCapture(e.pointerId);move(e);};svg.onpointermove=e=>{if(dragging!==null)move(e);};svg.onpointerup=e=>{if(dragging!==null){move(e);dragging=null;scatter();}};svg.onpointercancel=()=>{dragging=null;scatter();};}
 }
 function pathHTML(b,pixel){return '<ol class="ml-path">'+b.path.map(v=>'<li>'+(pixel?'像素 第'+(Math.floor(v.f/8)+1)+'行第'+(v.f%8+1)+'列':(v.f?'纵轴':'横轴'))+'：'+v.v.toFixed(1)+(v.left?' ≤ ':' > ')+v.t.toFixed(1)+' → '+(v.left?'左':'右')+' <small>（节点 '+v.n+' 条，基尼下降 '+v.gain.toFixed(3)+'）</small></li>').join('')+'</ol>';}
 function imageHTML(row,label,highlight){return '<figure class="ml-digit"><div class="ml-pixels" role="img" aria-label="'+label+'">'+row.map((v,f)=>'<i title="第'+(Math.floor(f/8)+1)+'行 第'+(f%8+1)+'列：'+v+'" style="background:rgb('+[v/16*235+12,v/16*235+12,v/16*235+12].join(',')+');'+(highlight&&highlight.includes(f)?'outline:1px solid #ffad66;z-index:1;':'')+'"></i>').join('')+'</div><figcaption>'+label+'</figcaption></figure>';}
 function train(d,training,samples){
  s.tree=tree(d.X,d.y,training,s.depth);
  s.predK=samples.map(i=>knn(d.X,d.y,training,d.X[i],s.k,1).label);
  s.predT=samples.map(i=>predict(s.tree,d.X[i]).label);
  s.evalK=evaluate(d.y,samples,s.predK);
  s.evalT=evaluate(d.y,samples,s.predT);
  s.trained=true;
  s.filter=null;
 }
 function digits(){
  const d=root.LearningDatasets?.digits;
  if(!d){host.innerHTML='<p>Digits 数据尚未载入，请检查离线文件。</p>';return;}
  const {fit,validation}=digitSplit(d);
  const training=s.final?d.train:fit;
  const samples=s.final?d.test:validation;
  const phase=s.final?'测试':'验证';
  const locked=s.final?' disabled':'';
  const idx=samples[s.selected], row=d.X[idx];
  const a=s.trained?knn(d.X,d.y,training,row,s.k,1):null;
  const b=s.trained?predict(s.tree,row):null;
 host.innerHTML='<section class="ml-lesson"><h2>让两种模型认同一张数字</h2><p>用 KNN 和 CART 决策树识别 8×8 灰度图。</p>'+links+'<div class="ml-task"><h3>'+phase+'阶段</h3><p>'+(s.final?'参数已锁定。用 '+training.length+' 张图重新训练，在 '+samples.length+' 张测试图上报告结果。':'用 '+training.length+' 张图训练，在 '+samples.length+' 张验证图上试参数。确认后锁定参数并测试。')+'</p><label>先猜这张图是什么 <input data-guess-digit type="number" min="0" max="9" value="'+s.guess+'"></label><div class="ml-controls"><label>近邻数 k <select data-dk'+locked+'>'+[1,3,5,7].map(v=>'<option '+(s.k===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>最大树深 <select data-dd'+locked+'>'+[2,4,7,10,14].map(v=>'<option '+(s.depth===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+(s.final?'':'<button type="button" data-train>运行验证</button><button type="button" data-final'+(s.trained?'':' disabled')+'>锁定参数并测试</button>')+'</div><p data-train-status aria-live="polite">'+(s.trained?'已完成'+phase+'。':'先猜数字，再运行验证。')+'</p></div><div class="ml-two"><div><h3>'+phase+'样本 #'+idx+' · 第 '+(s.selected+1)+' / '+samples.length+' 张</h3>'+imageHTML(row,s.trained?'真实标签 '+d.y[idx]:'待预测图像',b?b.path.map(v=>v.f):[])+'<div class="ml-controls"><button data-prev>上一张</button><button data-next>下一张</button><button data-find>寻找模型分歧</button><button data-error>寻找当前模型错图</button></div><p>'+s.before+'</p></div><div class="ml-evidence" aria-live="polite">'+(a?'<h3>KNN → '+a.label+' / 树 → '+b.label+'</h3><p>你的预测：'+(s.guess===''?'未填写':s.guess)+'。真实标签为 '+d.y[idx]+'。</p><h4>近邻距离与票数</h4><p>'+a.votes.map((v,i)=>v?i+'：'+v+'票':'').filter(Boolean).join('；')+'。欧氏距离比较全部64像素，未标准化（统一原始量纲）。</p><div class="ml-neighbors">'+a.near.map(n=>imageHTML(d.X[n.i],'#'+n.i+' · 标签 '+d.y[n.i]+' · d='+n.d.toFixed(2))).join('')+'</div><h4>树的像素阈值路径</h4><p>橙色描边指出当前路径检查过的像素；一格亮暗不能代表整张数字。</p>'+pathHTML(b,true)+'<p>叶节点 '+b.leaf.n+' 张训练图，类别票数 '+b.leaf.counts.map((v,i)=>v?i+':'+v:'').filter(Boolean).join('，')+'。</p>':'<p>训练后将显示邻居原图、距离、投票，以及每一步像素阈值判断。</p>')+'</div></div>'+(s.trained?metricsHTML(phase):'')+'<details><summary>数据出处、边界与复现</summary><p>数据取自 scikit-learn 内置 Digits（1,797 张，像素值 0～16）。从原有训练索引中按类别顺序每五张抽一张做验证，原有测试索引独立保留。决策树采用基尼准则，叶节点最少 2 张图。投票平局取较小类别。结果适用于这份数据的固定划分。</p><a href="https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits" target="_blank" rel="noopener">UCI 数据说明（联网）</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · <a href="https://scikit-learn.org/stable/modules/cross_validation.html" target="_blank" rel="noopener">训练、验证与测试</a></details></section>';
 if(s.trained){const evidence=host.querySelector('.ml-evidence'),all=evidence.innerHTML,kStart=all.indexOf('<h4>近邻距离与票数</h4>'),tStart=all.indexOf('<h4>树的像素阈值路径</h4>');const intro=all.slice(0,kStart),kEvidence=all.slice(kStart,tStart),tEvidence=all.slice(tStart);evidence.innerHTML='<div class="ml-controls" aria-label="预测证据视图"><button data-view="knn" aria-pressed="'+(s.view==='knn')+'">KNN证据</button><button data-view="tree" aria-pressed="'+(s.view==='tree')+'">树证据</button><button data-view="both" aria-pressed="'+(s.view==='both')+'">并排比较</button></div>'+intro+(s.view==='both'?'<div class="ml-evidence-pair"><section>'+kEvidence+'</section><section>'+tEvidence+'</section></div>':s.view==='tree'?tEvidence:kEvidence)+'<p class="ml-caption">错图和混淆矩阵对应'+(s.model==='knn'?' KNN':'决策树')+'。</p>';host.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>{s.view=el.dataset.view;if(s.view!=='both'){s.model=s.view;s.filter=null;}digits();});}
 on();
 host.querySelector('[data-guess-digit]').oninput=e=>{s.guess=e.target.value;};
 if(!s.final){
  for(const [selector,parameter] of [['[data-dk]','k'],['[data-dd]','depth']]){
   host.querySelector(selector).onchange=e=>{
    s[parameter]=Number(e.target.value);
    s.trained=false;
    s.before='';
    digits();
    host.querySelector(selector).focus({preventScroll:true});
   };
  }
  const compute=final=>{
   if(final&&!s.trained)return;
   host.querySelectorAll('button, select').forEach(control=>{control.disabled=true;});
   host.querySelector('[data-train-status]').textContent=final?'正在训练并测试…':'正在训练并验证…';
   setTimeout(()=>{
    if(dead)return;
    train(d,final?d.train:fit,final?d.test:validation);
    s.final=final;
    s.before='';
    if(final){s.selected=0;s.guess='';}
    digits();
    host.querySelector(final?'[data-digit-metrics]':'[data-train]').focus();
   },30);
  };
  host.querySelector('[data-train]').onclick=()=>compute(false);
  host.querySelector('[data-final]').onclick=()=>compute(true);
 }
 host.querySelector('[data-prev]').onclick=()=>{s.selected=(s.selected+samples.length-1)%samples.length;digits();};host.querySelector('[data-next]').onclick=()=>{s.selected=(s.selected+1)%samples.length;digits();};host.querySelector('[data-find]').onclick=()=>{if(!s.trained){s.before='请先训练两个模型。';digits();return;}const j=s.predK.findIndex((v,i)=>v!==s.predT[i]);s.before=j<0?'当前'+phase+'集没有模型分歧。':'已找到两个模型预测不同的图。';if(j>=0)s.selected=j;digits();};host.querySelector('[data-error]').onclick=()=>{if(!s.trained)return;const p=s.model==='knn'?s.predK:s.predT,j=p.findIndex((v,i)=>v!==d.y[samples[i]]);s.before=j<0?'当前模型在'+phase+'集没有错图。':'已定位当前模型的一张错图。';if(j>=0)s.selected=j;digits();};host.querySelectorAll('[data-model]').forEach(el=>el.onclick=()=>{s.model=el.dataset.model;s.view=s.model;s.filter=null;digits();});host.querySelectorAll('[data-cell]').forEach(el=>el.onclick=()=>{const [truth,pred]=el.dataset.cell.split(',').map(Number),p=s.model==='knn'?s.predK:s.predT;s.filter=samples.map((id,z)=>({id,z})).filter(v=>d.y[v.id]===truth&&p[v.z]===pred);s.before='已筛选：真实 '+truth+' → 预测 '+pred+'，共 '+s.filter.length+' 张。';if(s.filter.length)s.selected=s.filter[0].z;digits();});host.querySelectorAll('[data-sample]').forEach(el=>el.onclick=()=>{s.selected=+el.dataset.sample;digits();});
 }
 function metricsHTML(phase){const e=s.model==='knn'?s.evalK:s.evalT;return '<section class="ml-metrics"><h3 data-digit-metrics tabindex="-1">'+phase+'集结果</h3><p>KNN 准确率 <b>'+pct(s.evalK.accuracy)+'</b> · 宏平均 F1 '+s.evalK.f1.toFixed(3)+'；树准确率 <b>'+pct(s.evalT.accuracy)+'</b> · 宏平均 F1 '+s.evalT.f1.toFixed(3)+'。</p><details><summary>指标怎么算</summary><p>准确率是预测正确的比例。宏平均 F1 对十个类别的 F1 等权平均。</p></details><div class="ml-controls"><button data-model="knn" aria-pressed="'+(s.model==='knn')+'">KNN 混淆矩阵</button><button data-model="tree" aria-pressed="'+(s.model==='tree')+'">树混淆矩阵</button></div><p>行=真实，列=预测。点击任意非空格，回到对应原图。</p><div class="ml-table-wrap"><table class="ml-matrix"><caption>'+(s.model==='knn'?'KNN':'决策树')+' 混淆矩阵</caption><thead><tr><th scope="col">真 / 预测</th>'+Array.from({length:10},(_,i)=>'<th scope="col">'+i+'</th>').join('')+'</tr></thead><tbody>'+e.matrix.map((r,i)=>'<tr><th scope="row">'+i+'</th>'+r.map((v,j)=>'<td><button data-cell="'+i+','+j+'" '+(!v?'disabled':'')+' style="background:rgba(98,216,232,'+(v?0.12+v/30*0.4:0)+')" aria-label="真实 '+i+'，预测 '+j+'，'+v+'张">'+v+'</button></td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(s.filter?'<div class="ml-filter">'+s.filter.map(v=>'<button data-sample="'+v.z+'">查看 #'+v.id+'</button>').join('')+'</div>':'')+'</section>';}
 if(kind==='scatter')scatter();else digits();return {destroy(){dead=true;},refresh(){if(kind==='scatter')scatter();else digits();}};
}
const initialX=states.scatter.X.map(r=>r.slice()),initialY=states.scatter.y.slice();
root.ModelLessons={mount,engine:{knn,tree,predict,evaluate,sensitivity,digitSplit},states};
})(typeof window!=='undefined'?window:globalThis);
