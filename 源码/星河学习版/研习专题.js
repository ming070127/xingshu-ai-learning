/* 中文原创教学实验：只借鉴下列来源的教学组织，不复制上游代码或数据。 */
(() => {
  'use strict';
  const f = x => Number(x).toFixed(3);
  const sum = a => a.reduce((x,y)=>x+y,0);
  const avg = a => sum(a)/a.length;
  const sigmoid = x => 1/(1+Math.exp(-x));
  const repos = [
    ['descent','坡度如何变成一步','danielsobrado/Machine-Learning-Visualized','main/gradient-descent-animation/README.md',['曲线和当前位置同步','逐步展示梯度更新','调整步长观察收敛与振荡']],
    ['neighbors','邻居投票与错判检查','mahirmlk/Confluence','main/README.md',['参数变化同步留一预测','把错判定位到具体样本','同时计算混淆矩阵与准确率']],
    ['neuron','打开一个神经元','MrZoller/neural-viz','main/README.md',['前向、损失、反向、更新分解','每个数从公式实时计算','可控学习率与单步训练']],
    ['bandit','三台机器：探索值得吗','wadekarg/RL-interactive-lab','main/README.md',['探索率可调','单步奖励与估值更新可追踪','累计收益和遗憾同步统计']],
    ['gnn','朋友的特征传过来','Visual-Intelligence-UMN/GNN-101','main/README.md',['节点与矩阵两种视角','逐层计算邻居聚合','展开每个节点的数值来源']],
    ['trees','多棵好树怎么选','poloclub/timbertrek','main/README.md',['同时比较多个候选树','按准确率筛选候选','查看具体规则与预测路径']],
    ['umap','先把邻居织成图','PAIR-code/understanding-umap','master/README.md',['把算法拆成可解释阶段','邻居数量改变局部结构','比较局部尺度与对称连接强度']],
    ['tsne','一张降维图能相信多少','distillpub/post--misread-tsne','master/public/index.html',['同一数据比较困惑度','显示优化步数避免过早结论','原空间与嵌入并排核查']],
    ['perceptron','感知机为何只改错题','Dod-o/Statistical-Learning-Method_Code','master/perceptron/perceptron_dichotomy.py',['公式与实现逐项对齐','逐样本展示误分类更新','用小数据复核训练结果']],
    ['bellman','奖励怎样传回起点','ShangtongZhang/reinforcement-learning-an-introduction','master/README.md',['复现小型教材环境','同步价值迭代可逐轮核算','比较折扣参数和最终策略']]
  ];
  function shell(host, intro, controls, action) {
    host.innerHTML = `<section class="studio-experiment"><p>${intro}</p><div class="studio-controls">${controls}<button type="button" data-act>${action}</button><button type="button" data-reset>重置实验</button></div><p class="studio-status" role="status" aria-live="polite"></p><div class="studio-chart"></div><div class="studio-data"></div></section>`;
    const root=host.firstElementChild;
    root.querySelectorAll('input').forEach(el=>el.addEventListener('input',()=>{el.nextElementSibling.textContent=el.value;el.setAttribute('aria-valuetext',el.value);}));
    return {root,status:root.querySelector('.studio-status'),chart:root.querySelector('.studio-chart'),data:root.querySelector('.studio-data'),get:k=>Number(root.querySelector(`[name="${k}"]`).value),on(fn,reset){root.querySelector('[data-act]').onclick=fn;root.querySelector('[data-reset]').onclick=reset;}};
  }
  const slider=(key,label,min,max,step,val)=>`<label>${label} <input type="range" name="${key}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${val}</output></label>`;
  const table=(heads,rows)=>`<div class="studio-table-scroll" style="overflow:auto"><table><caption>实时计算记录</caption><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  function plot(points,lines=[],title='计算图') {
    const all=points.concat(...lines),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
    const xmin=Math.min(...xs)-.2,xmax=Math.max(...xs)+.2,ymin=Math.min(...ys)-.2,ymax=Math.max(...ys)+.2;
    const X=x=>25+(x-xmin)/(xmax-xmin)*450,Y=y=>240-(y-ymin)/(ymax-ymin)*210;
    return `<svg viewBox="0 0 500 270" role="img" aria-label="${title}" style="width:100%;max-height:320px"><title>${title}</title><path d="M25 15V240H480" stroke="currentColor" fill="none" opacity=".4"/>${lines.map(l=>`<polyline points="${l.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" stroke="#a99cff" fill="none" stroke-width="2"/>`).join('')}${points.map((p,i)=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5" fill="${p[2]===1?'#ffbb75':'#65d9dd'}"><title>样本${i+1}：${f(p[0])}, ${f(p[1])}</title></circle>`).join('')}</svg>`;
  }
  const commits={"danielsobrado/Machine-Learning-Visualized":"24b78a8277d1e383de5b73feabc798d587ab5801","mahirmlk/Confluence":"044dc3b0009b2e88c44e7275a1e14b3040a7070e","MrZoller/neural-viz":"da1c97e4c6534b3f4752e27c43f16270fb6e6a87","wadekarg/RL-interactive-lab":"cd66c70281daf83f7fe903259f788474ac29ebaf","Visual-Intelligence-UMN/GNN-101":"9c46b67e25b63c66dcc35313801817aaea62d6eb","poloclub/timbertrek":"e453ac5856738411c4260219513e6f0b274aa786","PAIR-code/understanding-umap":"1ff6f3a1aa3c036b7f4153862c5d95186dddb2f4","distillpub/post--misread-tsne":"f2492b469bec8aaa7aa83cc828081e14a295414d","Dod-o/Statistical-Learning-Method_Code":"1ab72871aa452d99f3e1940b2e58e9a7b48b6db5","ShangtongZhang/reinforcement-learning-an-introduction":"96bc203617a70eba6b7784a8f876aaf218b2c914"};
  const sourceNotes={
    descent:['上游 gradient-descent-animation/README.md 将抛物线、损失历史和参数练习分成三个面板。','本实验保留曲线位置、逐步损失表和学习率控制，平移谷底到 x=1。'],
    neighbors:['Confluence README 的 Interactive visualizations 提供混淆矩阵联动和 Wrong Prediction Explorer。','本实验用留一 KNN 显示每个错判的邻居编号并重算四格计数，避免训练自评的虚高准确率。'],
    neuron:['neural-viz README 的 Explained Step 将训练分为 Forward、Loss、Backward、Update。','本实验在单神经元上明列旧预测、解析梯度和新权重；不声称复现隐藏层网络。'],
    bandit:['RL-interactive-lab README 把探索利用、单步估值更新、累计奖励作为 Bandit 教学主线。','本实验用固定种子伯努利奖励、样本均值估计和期望遗憾进行可复核比较。'],
    gnn:['GNN-101 README 强调节点链接视角、矩阵视角及分层数学运算的互补。','本实验把链图的邻接矩阵与节点特征表并列，逐层同步均值聚合，观察特征极差。'],
    trees:['TimberTrek README 提供 Rashomon Set 多树探索及决策路径导入。','本实验枚举十棵树桩，按准确率筛选并逐样本展示所选树的真实分支，属于小型候选集。'],
    umap:['Understanding UMAP README 把理论文章与可单独开发的超参数、玩具数据图分开，并说明部分大图预计算。','本实验选择局部模糊图这一阶段，小数据在浏览器实时计算邻居、尺度及对称权重，不调用预计算嵌入。'],
    tsne:['Distill 文章第1节要求比较困惑度与稳定步数，第2、3节解释簇面积和簇间距离的误读。','本实验固定初始化、真实计算条件概率与 KL 损失，保留原空间对照和可累加优化步数。'],
    perceptron:['原 perceptron_dichotomy.py 用 y(wx+b) 判断误分类，再依次更新 w 和 b；注释对应书中公式。','本实验用四个二维样本替代 MNIST，每次只检查一个样本并显示更新前间隔。'],
    bellman:['reinforcement-learning-an-introduction README 按教材章节组织例题与复现图，包括第4章动态规划。','本实验采用同步 Bellman 最优更新，显示左右行动值并与解析最优回报核对。']
  };
  const mounts={
    descent(host){
      const ui=shell(host,'任务：从 x=4 走到谷底。损失 L=(x−1)²，梯度 g=2(x−1)。先把学习率调到 0.2，再试 1.1。',slider('lr','学习率',.05,1.1,.05,.2),'沿梯度走一步');
      let x=4,history=[];
      function draw(){ui.chart.innerHTML=plot([[x,(x-1)**2]], [Array.from({length:81},(_,i)=>{const t=-5+i/8;return[t,(t-1)**2];})],'抛物线损失与当前位置');ui.data.innerHTML=table(['步','旧 x','梯度','新 x','损失'],history.slice(-8));}
      ui.on(()=>{const old=x,g=2*(x-1);x=Math.max(-10000,Math.min(10000,x-ui.get('lr')*g));history.push([history.length+1,f(old),f(g),f(x),f((x-1)**2)]);ui.status.textContent=`x ← ${f(old)} − ${ui.get('lr')} × ${f(g)} = ${f(x)}。${Math.abs(x-1)>Math.abs(old-1)?'离谷底更远了，学习率可能过大。':'到谷底的距离正在缩小。'}`;draw();},()=>{x=4;history=[];ui.status.textContent='已回到起点。';draw();});draw();
    },
    neighbors(host){
      const ui=shell(host,'任务：用留一法评估 K 近邻。每次预测暂时移除被预测样本，避免自己给自己投票。橙点为正类，青点为负类；表格标注每个错判及其邻居。',slider('k','邻居数 K',1,7,2,3),'重新评估');
      const pts=[[-2,-1,0],[-1.6,-.4,0],[-1,-1.4,0],[-.5,.1,0],[.2,.4,1],[.8,1.3,1],[1.5,.6,1],[2,1.5,1],[.6,-.6,0],[-.7,.9,1]];
      function run(){const k=ui.get('k'),results=pts.map((p,i)=>{const near=pts.map((q,j)=>({q,j,d:(q[0]-p[0])**2+(q[1]-p[1])**2})).filter(v=>v.j!==i).sort((a,b)=>a.d-b.d).slice(0,k);return {p,i,pred:sum(near.map(n=>n.q[2]))>k/2?1:0,near};});const cm=[[0,0],[0,0]];results.forEach(v=>cm[v.p[2]][v.pred]++);ui.chart.innerHTML=plot(pts);ui.data.innerHTML=table(['样本','真实类','预测类','最近邻编号','核查'],results.map(v=>[v.i+1,v.p[2],v.pred,v.near.map(n=>n.j+1).join('、'),v.p[2]===v.pred?'正确':'× 错判']));ui.status.textContent=`留一准确率 ${((cm[0][0]+cm[1][1])/pts.length*100).toFixed(0)}%；真负 ${cm[0][0]}，假正 ${cm[0][1]}，假负 ${cm[1][0]}，真正 ${cm[1][1]}。`;}
      ui.on(run,run);ui.root.querySelector('input').addEventListener('input',run);run();
    },
    neuron(host){
      const ui=shell(host,'任务：让输入 x=1 的神经元输出接近标签 y=1。ŷ=sigmoid(wx+b)，二元交叉熵 L=−log ŷ。每按一次完成一次前向、反向和更新。',slider('lr','学习率',.05,2,.05,.5),'训练一步');let w=-1,b=0,n=0,rows=[];
      function draw(){const y=sigmoid(w+b);ui.chart.innerHTML=plot(Array.from({length:31},(_,i)=>{const x=-3+i/5;return[x,sigmoid(w*x+b)];}),[],'当前神经元的 S 形输出');ui.status.textContent=`第 ${n} 步；w=${f(w)}，b=${f(b)}，预测=${f(y)}，损失=${f(-Math.log(y))}`;ui.data.innerHTML=table(['步骤','更新前预测','∂L/∂w = ŷ−1','新权重','新偏置'],rows.slice(-8));}
      ui.on(()=>{const y=sigmoid(w+b),g=y-1;w-=ui.get('lr')*g;b-=ui.get('lr')*g;rows.push([++n,f(y),f(g),f(w),f(b)]);draw();},()=>{w=-1;b=0;n=0;rows=[];draw();});draw();
    },
    bandit(host){
      const ui=shell(host,'任务：三台机器中奖率分别为 0.25、0.5、0.75。ε 的概率随机探索，否则选择当前估值最高的机器。采用固定种子，重置后可比较策略。',slider('eps','探索率 ε',0,1,.05,.15),'尝试 20 次');let seed=42,n=0,reward=0,regret=0,count=[0,0,0],q=[0,0,0],curve=[];const prob=[.25,.5,.75];const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
      function draw(){ui.chart.innerHTML=plot(curve,[],'累计收益随尝试次数变化');ui.status.textContent=`尝试 ${n} 次，累计中奖 ${reward}；累计期望遗憾 ${f(regret)}（每次 0.75−所选真实中奖率）。`;ui.data.innerHTML=table(['机器','真实中奖率','尝试数','估计中奖率'],q.map((v,i)=>[i+1,prob[i],count[i],f(v)]));}
      ui.on(()=>{for(let j=0;j<20;j++){const a=rand()<ui.get('eps')?Math.floor(rand()*3):q.indexOf(Math.max(...q)),r=rand()<prob[a]?1:0;count[a]++;q[a]+=(r-q[a])/count[a];reward+=r;regret+=.75-prob[a];curve.push([++n,reward]);}draw();},()=>{seed=42;n=reward=regret=0;count=[0,0,0];q=[0,0,0];curve=[];draw();});draw();
    },
    gnn(host){
      const ui=shell(host,'任务：四个节点组成链 1—2—3—4。每层把自身和邻居的特征取平均（权重固定为 1），观察信息传播与过度平滑。这是均值聚合教学模型。',slider('self','自身特征权重',0,3,.5,1),'传播一层');let h=[1,0,0,3],layer=0;const A=[[0,1,0,0],[1,0,1,0],[0,1,0,1],[0,0,1,0]];
      function draw(old){ui.chart.innerHTML=plot(h.map((v,i)=>[i+1,v]),[h.map((v,i)=>[i+1,v])],'各节点特征');ui.status.textContent=`第 ${layer} 层；特征极差 ${f(Math.max(...h)-Math.min(...h))}。传播越多，节点可能越难区分。`;ui.data.innerHTML=table(['节点','邻接矩阵行','上一层特征','当前特征'],h.map((v,i)=>[i+1,A[i].join(' '),old?f(old[i]):'初始',f(v)]));}
      ui.on(()=>{const old=h.slice(),s=ui.get('self');h=A.map((r,i)=>(sum(r.map((v,j)=>v*old[j]))+s*old[i])/(sum(r)+s));layer++;draw(old);},()=>{h=[1,0,0,3];layer=0;draw();});draw();
    },
    trees(host){
      const ui=shell(host,'任务：比较在同一小数据集上表现相近的决策树桩。移动最低准确率筛选，再点击一条规则检查样本路径；相同准确率也可能依赖不同特征。',slider('acc','最低准确率 %',40,100,5,60),'生成候选树');
      const data=[[1,1,0],[2,4,0],[3,2,0],[4,5,1],[5,3,1],[6,6,1],[4,1,0],[2,5,1]];let selected=null;
      function run(){ui.root.querySelector('.studio-tree-path')?.remove();const candidates=[];for(let feature=0;feature<2;feature++)for(let t=1.5;t<=5.5;t++){const predict=p=>Number(p[feature]>t),correct=sum(data.map(p=>Number(predict(p)===p[2])));if(correct/8*100>=ui.get('acc'))candidates.push({feature,t,correct});}ui.status.textContent=`从 10 个候选树桩筛得 ${candidates.length} 个；训练集比较仅用于教学，不代表泛化效果。`;ui.chart.innerHTML=plot(data);ui.data.innerHTML=table(['候选规则','准确率','检查路径'],candidates.map((c,i)=>[`特征 ${c.feature+1} > ${c.t} → 类1，否则类0`,`${c.correct}/8`, `<button type="button" data-tree="${i}">查看这棵树</button>`]));ui.data.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{selected=candidates[Number(btn.dataset.tree)];ui.status.textContent=`已选择：特征 ${selected.feature+1} > ${selected.t}，下面逐一核查所有样本的真实路径。`;let detail=ui.root.querySelector('.studio-tree-path');if(!detail){detail=document.createElement('div');detail.className='studio-tree-path';ui.root.append(detail);}detail.innerHTML=table(['样本','特征值','分支','预测','真实'],data.map((p,j)=>{const yes=p[selected.feature]>selected.t;return[j+1,p[selected.feature],yes?'是 → 右叶':'否 → 左叶',Number(yes),p[2]];}));});}
      ui.on(run,run);ui.root.querySelector('input').addEventListener('input',run);run();
    },
    umap(host){
      const ui=shell(host,'任务：先研究 UMAP 的局部模糊图，不把它误当成完整降维。给每个点选 K 个邻居，以最近距离 ρ 和局部尺度 σ 计算有向权重，再用 a+b−ab 对称化。',slider('k','邻居数 K',2,5,1,3),'重织邻居图');const x=[0,.1,.3,1.2,2.8,3,3.1,4];
      function run(){const k=ui.get('k'),W=x.map((a,i)=>{const ds=x.map((b,j)=>({d:Math.abs(a-b),j})).filter(v=>v.j!==i).sort((a,b)=>a.d-b.d).slice(0,k),rho=ds[0].d;let lo=.00001,hi=20;for(let it=0;it<40;it++){const s=(lo+hi)/2,z=sum(ds.map(v=>Math.exp(-Math.max(0,v.d-rho)/s)));if(z>Math.log2(k))hi=s;else lo=s;}const sigma=(lo+hi)/2;return {rho,sigma,row:x.map((_,j)=>{const d=ds.find(v=>v.j===j);return d?Math.exp(-Math.max(0,d.d-rho)/sigma):0;})};});const edges=[];for(let i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++){const a=W[i].row[j],b=W[j].row[i],w=a+b-a*b;if(w>.01)edges.push([i+1,j+1,f(a),f(b),f(w)]);}ui.chart.innerHTML=plot(x.map((v,i)=>[v,i%2]),edges.map(e=>[[x[e[0]-1],(e[0]-1)%2],[x[e[1]-1],(e[1]-1)%2]]),'局部邻居连接图');ui.data.innerHTML=table(['起点','终点','有向 a','有向 b','对称 a+b−ab'],edges);ui.status.textContent=`K=${k}，保留 ${edges.length} 条权重大于 0.01 的边；点1：ρ=${f(W[0].rho)}，σ=${f(W[0].sigma)}。这里只计算模糊邻居图，尚未优化低维布局。`;}
      ui.on(run,run);ui.root.querySelector('input').addEventListener('input',run);run();
    },
    tsne(host){
      const ui=shell(host,'任务：同一批 18 个点进行精确 t-SNE。先比较困惑度 2 与 7，再观察优化 20、100、300 步后的图。左右图各自缩放，簇面积和簇间距不能直接解释为原空间距离。',slider('perp','困惑度',2,8,1,4),'优化 20 步');const n=18,X=Array.from({length:n},(_,i)=>[Math.floor(i/6)*5+Math.sin(i*2)*.5,Math.cos(i*3)*.5,i>=6&&i<12?1:0]);let Y,P,steps=0,kl=0;
      function init(){steps=0;Y=X.map((_,i)=>[Math.sin(i*7)*.01,Math.cos(i*5)*.01]);const cond=X.map((p,i)=>{const d=X.map(q=>(p[0]-q[0])**2+(p[1]-q[1])**2);let lo=0,hi=100,beta=1,row;for(let it=0;it<50;it++){row=d.map((v,j)=>j===i?0:Math.exp(-v*beta));const s=sum(row)||1;row=row.map(v=>v/s);const entropy=-sum(row.filter(v=>v>0).map(v=>v*Math.log(v)));if(entropy>Math.log(ui.get('perp')))lo=beta;else hi=beta;beta=(lo+hi)/2;}return row;});P=cond.map((r,i)=>r.map((v,j)=>(v+cond[j][i])/(2*n)));draw();}
      function stats(){const num=Y.map((p,i)=>Y.map((q,j)=>i===j?0:1/(1+(p[0]-q[0])**2+(p[1]-q[1])**2))),z=sum(num.map(sum));return {num,Q:num.map(r=>r.map(v=>v/z))};}
      function draw(){const {Q}=stats();kl=sum(P.map((r,i)=>sum(r.map((p,j)=>p>0?p*Math.log(p/Math.max(Q[i][j],1e-20)):0))));ui.chart.innerHTML=`<div class="studio-compare"><figure><figcaption>原始二维数据</figcaption>${plot(X)}</figure><figure><figcaption>t-SNE 嵌入（坐标独立缩放）</figcaption>${plot(Y.map((p,i)=>[...p,X[i][2]]))}</figure></div>`;ui.status.textContent=`困惑度 ${ui.get('perp')}；已优化 ${steps} 步；KL(P‖Q)=${f(kl)}。重新调参数会回到相同初始布局。`;ui.data.innerHTML=table(['点','嵌入横坐标','嵌入纵坐标'],Y.slice(0,6).map((p,i)=>[i+1,f(p[0]),f(p[1])]));}
      ui.on(()=>{for(let t=0;t<20;t++){const {num,Q}=stats(),G=Y.map((p,i)=>[0,1].map(d=>4*sum(Y.map((q,j)=>(P[i][j]-Q[i][j])*num[i][j]*(p[d]-q[d])))));Y=Y.map((p,i)=>p.map((v,d)=>v-10*G[i][d]));const mean=[avg(Y.map(p=>p[0])),avg(Y.map(p=>p[1]))];Y=Y.map(p=>p.map((v,d)=>v-mean[d]));steps++;}draw();},init);ui.root.querySelector('input').addEventListener('input',init);init();
    },
    perceptron(host){
      const ui=shell(host,'任务：逐个检查样本；当 y(w·x+b)≤0 时，按 w←w+ηyx、b←b+ηy 更新。小数据代替原仓库 MNIST，保留算法核心。',slider('lr','学习率 η',.1,1,.1,.5),'检查下一个样本');const pts=[[2,2,1],[1,2,1],[-2,-1,-1],[-1,-2,-1]];let w=[0,0],b=0,i=0,rows=[];
      function draw(){ui.chart.innerHTML=plot(pts,Math.abs(w[1])>.00001?[[[-3,(-b+3*w[0])/w[1]],[3,(-b-3*w[0])/w[1]]]]:[],'样本与当前分类直线');ui.data.innerHTML=table(['样本','更新前间隔 y·得分','本次操作','新 w','新 b'],rows.slice(-8));}
      ui.on(()=>{const p=pts[i%4],margin=p[2]*(w[0]*p[0]+w[1]*p[1]+b),bad=margin<=0;if(bad){w=w.map((v,j)=>v+ui.get('lr')*p[2]*p[j]);b+=ui.get('lr')*p[2];}rows.push([i%4+1,f(margin),bad?'误分类，更新':'正确，保持',w.map(f).join(', '),f(b)]);i++;ui.status.textContent=`已检查 ${i} 个样本；${bad?'更新了参数。':'参数保持。'}当前全体正确 ${pts.filter(p=>p[2]*(w[0]*p[0]+w[1]*p[1]+b)>0).length}/4。`;draw();},()=>{w=[0,0];b=0;i=0;rows=[];ui.status.textContent='参数归零。';draw();});draw();
    },
    bellman(host){
      const ui=shell(host,'任务：五格走廊，右端为终点。每走一步奖励 −1，进入终点后不再产生奖励。同步更新 V(s)=maxₐ[−1+γV(s′)]，左右出界原地停留。',slider('gamma','折扣 γ',0,1,.05,.9),'同步迭代一轮');let V=[0,0,0,0,0],iteration=0;
      function draw(delta=0){const g=ui.get('gamma');ui.chart.innerHTML=plot(V.map((v,i)=>[i+1,v]),[V.map((v,i)=>[i+1,v])],'各格状态价值');ui.data.innerHTML=table(['格子','向左行动价值','向右行动价值','当前 V','贪心动作'],V.map((v,i)=>{if(i===4)return[5,'终点','终点',0,'停止'];const l=-1+g*V[Math.max(0,i-1)],r=-1+g*V[i+1];return[i+1,f(l),f(r),f(v),r===l?'左右相同':r>l?'向右 →':'← 向左'];}));ui.status.textContent=`第 ${iteration} 轮，最大变化 ${f(delta)}。理论最优：${V.map((_,i)=>i===4?'0':f(-sum(Array.from({length:4-i},(_,t)=>g**t)))).join('，')}。`;}
      ui.on(()=>{const old=V.slice(),g=ui.get('gamma');V=old.map((v,i)=>i===4?0:Math.max(-1+g*old[Math.max(0,i-1)],-1+g*old[i+1]));iteration++;draw(Math.max(...V.map((v,i)=>Math.abs(v-old[i]))));},()=>{V=[0,0,0,0,0];iteration=0;draw();});ui.root.querySelector('input').addEventListener('input',()=>{V=[0,0,0,0,0];iteration=0;draw();});draw();
    }
  };
  window.ZhixuStudios=(window.ZhixuStudios||[]).concat(repos.map(([id,title,repo,path,strengths])=>({id:'research-'+id,title,repo,evidence:`https://github.com/${repo}/blob/${commits[repo]}/${path.split('/').slice(1).join('/')}`,sourceNotes:sourceNotes[id],strengths,mount:mounts[id]})));
})();
