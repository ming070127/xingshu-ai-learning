/* 星淑原创微型教学实验。参考链接用于解释设计来源，不复制上游实现或模型权重。 */
(() => {
  'use strict';
  const palette = ['#69d8ef', '#ffbc78', '#ae9cff', '#8ee5aa'];
  const fmt = n => Number(n).toFixed(3);
  const sum = xs => xs.reduce((a, b) => a + b, 0);
  const softmax = xs => { const m = Math.max(...xs); const e = xs.map(x => Math.exp(x - m)); return e.map(x => x / sum(e)); };
  function el(tag, text, parent) { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; }
  function shell(host, intro, note) {
    host.replaceChildren(); const root = el('section', undefined, host); root.className = 'zx-studio';
    el('p', intro, root); const controls = el('div', undefined, root); controls.className = 'zx-controls';
    const chart = el('div', undefined, root); chart.className = 'zx-chart';
    const out = el('div', undefined, root); out.className = 'zx-result'; out.setAttribute('aria-live', 'polite');
    el('p', '教学边界：' + note, root).className = 'zx-note';
    return { root, controls, chart, out };
  }
  function range(parent, title, min, max, step, value, onChange) {
    const label = el('label', undefined, parent); el('span', title + ' ', label);
    const input = el('input', undefined, label); Object.assign(input, { type: 'range', min, max, step, value });
    const output = el('output', String(value), label);
    input.addEventListener('input', () => { output.value = input.value; input.setAttribute('aria-valuetext', input.value); onChange(+input.value); });
    input.zxSet = value => { input.value = value; output.value = input.value; input.setAttribute('aria-valuetext', input.value); };
    return input;
  }
  function select(parent, title, options, onChange) {
    const label = el('label', title + ' ', parent), s = el('select', undefined, label);
    options.forEach(([value, text]) => { const o = el('option', text, s); o.value = value; });
    s.addEventListener('change', () => onChange(s.value)); return s;
  }
  function button(parent, text, action) { const b = el('button', text, parent); b.type = 'button'; b.addEventListener('click', action); return b; }
  function table(parent, heads, rows, caption) {
    parent.replaceChildren(); const box = el('div', undefined, parent); box.style.overflowX = 'auto';
    const t = el('table', undefined, box); if (caption) el('caption', caption, t);
    const tr = el('tr', undefined, el('thead', undefined, t)); heads.forEach(h => { const th = el('th', h, tr); th.scope = 'col'; });
    const body = el('tbody', undefined, t); rows.forEach(row => { const r = el('tr', undefined, body); row.forEach(v => el('td', String(v), r)); });
  }
  function svg(parent, title) {
    parent.replaceChildren(); const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    n.setAttribute('viewBox', '0 0 560 280'); n.setAttribute('role', 'img'); n.setAttribute('aria-label', title); n.style.cssText = 'width:100%;height:auto;max-height:340px'; parent.append(n); return n;
  }
  function shape(s, tag, attrs) { const n = document.createElementNS(s.namespaceURI, tag); Object.entries(attrs).forEach(([k,v]) => n.setAttribute(k, v)); s.append(n); return n; }
  function scatter(parent, pts, lines = [], title = '样本与模型结果') {
    const s = svg(parent, title), x = v => 30 + (v + 2) * 125, y = v => 250 - (v + 2) * 55;
    shape(s, 'path', {d:'M30 10V250H540', stroke:'#8296ae',fill:'none'});
    lines.forEach((ls, i) => shape(s, 'polyline', {points:ls.map(p=>`${x(p[0])},${y(p[1])}`).join(' '),fill:'none',stroke:palette[(i+1)%4],'stroke-width':2}));
    pts.forEach(p=>shape(s,'circle',{cx:x(p[0]),cy:y(p[1]),r:p[3] || 4,fill:palette[p[2] || 0],stroke:'#0c1426'}));
    return s;
  }
  function bars(parent, labels, values, title) {
    const s = svg(parent, title), max = Math.max(0.001,...values.map(Math.abs));
    values.forEach((v,i)=>{ const y=15+i*240/values.length;
      shape(s,'rect',{x:140,y,width:Math.abs(v)/max*290,height:Math.min(22,210/values.length),fill:palette[i%4]});
      shape(s,'text',{x:8,y:y+16,fill:'currentColor','font-size':13}).textContent=labels[i];
      shape(s,'text',{x:445,y:y+16,fill:'currentColor','font-size':13}).textContent=fmt(v);
    });
  }
  const studios = [];
  function studio(id, title, repo, strengths, mount, path='README.md', branch='main') {
    studios.push({id,title,repo,evidence:`https://github.com/${repo}/blob/${branch}/${path}`,strengths,mount});
  }
  const samples = Array.from({length:30},(_,i)=>{const x=(i%6)/2-1.25,y=Math.floor(i/6)/2-1;return [x,y, x*x+y*y>.9?1:0];});
  function knn(train,p,k) { const near=train.map(t=>({d:(t[0]-p[0])**2+(t[1]-p[1])**2,c:t[2]})).sort((a,b)=>a.d-b.d).slice(0,k);return sum(near.map(t=>t.c))/near.length>=.5?1:0; }
  studio('atlas-compass','模型罗盘：邻居如何投票','danishcorder/machine-learning-atlas',[
    '数学直觉与实算：展示距离、邻居标签和多数票','参数实验：调整 K 与查询坐标立即重算','模型比较：同一查询对照 KNN 和线性规则，解释适用边界'
  ],host=>{
    const ui=shell(host,'先猜一猜：圆环类数据中，离原点很近的点会被分到哪一类？','30个合成样本；线性规则是固定基线，不代表所有线性模型。');
    let k=3,q=[.2,.2];
    function draw(){ const near=samples.map(t=>({t,d:Math.hypot(t[0]-q[0],t[1]-q[1])})).sort((a,b)=>a.d-b.d).slice(0,k);
      scatter(ui.chart,[...samples,[...q,2,8]],near.map(v=>[q,v.t]),'双色样本、紫色查询点与最近邻连线');
      table(ui.out,['邻居','距离','类别'],near.map((v,i)=>[i+1,fmt(v.d),v.t[2]?'外环':'中心']),`KNN：${knn(samples,q,k)?'外环':'中心'}；线性规则 x+y>0：${q[0]+q[1]>0?'外环':'中心'}。K越大越平滑，也可能抹平局部结构。`);
    }
    range(ui.controls,'邻居数 K',1,15,2,k,v=>{k=v;draw();});
    const qx=range(ui.controls,'查询 x',-1.5,1.5,.1,q[0],v=>{q[0]=v;draw();}),qy=range(ui.controls,'查询 y',-1.5,1.5,.1,q[1],v=>{q[1]=v;draw();});
    button(ui.controls,'测试边界点',()=>{q=[.9,.1];qx.zxSet(q[0]);qy.zxSet(q[1]);draw();});draw();
  });
  studio('threshold-metrics','阈值不是准确率：漏报与误报','fgnussbaum/ds-ml-interactive-demos',[
    '阈值探索：连续改变决策阈值并重算预测','评估联动：混淆矩阵与精确率、召回率同步','代价实验：改变漏报成本，搜索代价最小阈值'
  ],host=>{
    const ui=shell(host,'调低阈值能减少漏报，但会付出多少误报代价？','固定12个模拟概率，不代表医疗或真实风险判断。'),probs=[.05,.12,.2,.3,.4,.48,.52,.6,.67,.76,.85,.95],truth=[0,0,0,1,0,1,0,1,1,0,1,1];let t=.5,cost=3;
    function calc(v){let tp=0,fp=0,fn=0,tn=0;probs.forEach((p,i)=>{if(p>=v){if(truth[i])tp++;else fp++;}else if(truth[i])fn++;else tn++;});return {tp,fp,fn,tn};}
    function draw(){const m=calc(t);bars(ui.chart,['真阳 TP','误报 FP','漏报 FN','真阴 TN'],[m.tp,m.fp,m.fn,m.tn],'混淆矩阵计数');
      table(ui.out,['阈值','精确率','召回率','总代价 FP+成本×FN'],[[fmt(t),fmt(m.tp/(m.tp+m.fp||1)),fmt(m.tp/(m.tp+m.fn||1)),m.fp+cost*m.fn]],'零分母指标按0显示；阈值降低不保证准确率升高。');}
    const input=range(ui.controls,'阈值',0,1,.01,t,v=>{t=v;draw();});range(ui.controls,'漏报成本',1,10,1,cost,v=>{cost=v;draw();});
    button(ui.controls,'搜索最低代价阈值',()=>{t=Array.from({length:101},(_,i)=>i/100).sort((a,b)=>{const x=calc(a),y=calc(b);return x.fp+cost*x.fn-y.fp-cost*y.fn;})[0];input.value=t;input.dispatchEvent(new Event('input'));});draw();
  });
  studio('pca-challenge','投影挑战：把二维压成一维','michalmaj/interactive-ml-labs',[
    '循序引导：先手动找投影方向，再揭示PCA答案','可视残差：原始样本到重建点的连线显示信息损失','挑战反馈：实时解释方差与重建误差，自动判定目标'
  ],host=>{
    const ui=shell(host,'挑战：转动投影轴，让保留方差超过95%。再点击求解验证直觉。','中心化二维合成数据；PCA寻找最大方差方向，不使用类别标签。');
    const raw=Array.from({length:18},(_,i)=>{let x=(i-8.5)/5;return [x,.7*x+.2*Math.sin(i*2)];}),mean=[0,1].map(j=>sum(raw.map(p=>p[j]))/raw.length),pts=raw.map(p=>p.map((x,j)=>x-mean[j]));let angle=0;
    function draw(){const a=angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],project=pts.map(p=>{let z=p[0]*u[0]+p[1]*u[1];return [z*u[0],z*u[1]];});const total=sum(pts.map(p=>p[0]**2+p[1]**2)),err=sum(pts.map((p,i)=>(p[0]-project[i][0])**2+(p[1]-project[i][1])**2));
      scatter(ui.chart,[...pts.map(p=>[...p,0]),...project.map(p=>[...p,1])],[[u.map(v=>-2*v),u.map(v=>2*v)],...pts.map((p,i)=>[p,project[i]])],'青色原样本、橙色一维重建和残差连线');
      ui.out.textContent=`方向 ${fmt(angle)}°；保留方差 ${fmt((1-err/total)*100)}%；平均重建误差 ${fmt(err/pts.length)}。${1-err/total>.95?'挑战完成：大部分结构已保留。':'继续旋转，观察残差如何缩短。'}`;}
    const input=range(ui.controls,'投影角度',-90,90,.01,0,v=>{angle=v;draw();});button(ui.controls,'计算PCA最优方向',()=>{let xx=sum(pts.map(p=>p[0]*p[0])),yy=sum(pts.map(p=>p[1]*p[1])),xy=sum(pts.map(p=>p[0]*p[1]));angle=.5*Math.atan2(2*xy,xx-yy)*180/Math.PI;input.zxSet(angle.toFixed(2));draw();});draw();
  });
  studio('kanaries-validation','先验证再选模型：K 折选 K','Kanaries/ml',[
    '统一工作流：数据划分、训练、预测、评估分步可查','模型选择：每个候选K实际执行3折交叉验证','可复现实验：固定合成数据，保留独立测试集分数'
  ],host=>{
    const ui=shell(host,'训练集高分不代表新样本表现好。用验证折选择K，最后再看独立测试集。','原创微型KNN实现，不加载@kanaries/ml；小数据得分有明显方差。');let noise=.2;
    function draw(){const data=Array.from({length:72},(_,i)=>{const x=Math.sin(i*2.399)*1.6,y=Math.cos(i*1.47)*1.5;return [x,y, x*y+noise*Math.sin(i*8)>0?1:0];}),train=data.slice(0,54),test=data.slice(54);
      const rows=[1,3,5,9,15].map(k=>{const scores=[0,1,2].map(f=>{const fit=train.filter((_,i)=>i%3!==f),val=train.filter((_,i)=>i%3===f);return sum(val.map(p=>+(knn(fit,p,k)===p[2])))/val.length;});return [k,...scores,sum(scores)/3];});
      const best=rows.slice().sort((a,b)=>b[4]-a[4])[0][0];bars(ui.chart,rows.map(r=>'K='+r[0]),rows.map(r=>r[4]),'三个验证折的平均准确率');
      table(ui.out,['K','折1','折2','折3','平均'],rows.map(r=>r.map((v,i)=>i?fmt(v):v)),`fit → predict → score：推荐 K=${best}；54个训练样本，18个独立测试样本，测试准确率 ${fmt(sum(test.map(p=>+(knn(train,p,best)===p[2])))/test.length)}。测试集不参与选K。`);}
    range(ui.controls,'边界标签扰动',0,1,.1,noise,v=>{noise=v;draw();});button(ui.controls,'运行三折验证',draw);draw();
  },'README.md','master');
  studio('network-playground','神经网络：学会非线性边界','tensorflow/playground',[
    '真实训练：小型MLP执行前向传播与反向梯度','表征对照：切换原始特征与乘积特征观察XOR','过程可视：每次训练显示损失、准确率与决策网格'
  ],host=>{
    const ui=shell(host,'XOR：两个坐标同号为一类，异号为另一类。观察隐藏层怎样组合信息。','固定4个XOR样本，2→4→1 tanh/sigmoid网络；无预训练权重，网格仅展示插值。');let lr=.1,feature=false,w,b,v,c,epoch;
    function reset(){w=Array.from({length:4},(_,j)=>[Math.sin(j+1),Math.cos(j+2)]);b=[.1,-.2,.3,-.1];v=[.4,-.6,.8,-.3];c=0;epoch=0;}
    const data=[[-1,-1,1],[-1,1,0],[1,-1,0],[1,1,1]];
    function forward(p){const x=feature?[p[0]*p[1],p[1]]:p.slice(0,2),h=w.map((a,j)=>Math.tanh(a[0]*x[0]+a[1]*x[1]+b[j]));return {x,h,p:1/(1+Math.exp(-sum(h.map((a,j)=>a*v[j]))-c))};}
    function draw(){const grid=[];for(let x=-1.5;x<=1.5;x+=.15)for(let y=-1.5;y<=1.5;y+=.15)grid.push([x,y,forward([x,y]).p>=.5?1:0,3]);scatter(ui.chart,[...grid,...data.map(p=>[...p,8])],[],'青橙决策网格及四个XOR样本');
      const loss=-sum(data.map(p=>{const a=forward(p).p;return p[2]*Math.log(a+1e-9)+(1-p[2])*Math.log(1-a+1e-9);}))/4;ui.out.textContent=`训练轮数 ${epoch}；交叉熵 ${fmt(loss)}；准确率 ${sum(data.map(p=>+((forward(p).p>=.5)===!!p[2])))/4*100}%；网络 2 → 4 → 1；特征：${feature?'x₁×x₂, x₂':'x₁, x₂'}。`;
    }
    range(ui.controls,'学习率',.01,.5,.01,lr,x=>{lr=x;});select(ui.controls,'输入表征',[['raw','原始坐标'],['product','乘积特征']],x=>{feature=x==='product';reset();draw();});
    button(ui.controls,'训练100轮',()=>{for(let n=0;n<100;n++){for(const p of data){const f=forward(p),d=f.p-p[2],old=v.slice();for(let j=0;j<4;j++){v[j]-=lr*d*f.h[j];const g=d*old[j]*(1-f.h[j]**2);w[j][0]-=lr*g*f.x[0];w[j][1]-=lr*g*f.x[1];b[j]-=lr*g;}c-=lr*d;}epoch++;}draw();});button(ui.controls,'重置权重',()=>{reset();draw();});reset();draw();
  },'src/nn.ts','master');
  studio('cnn-window','卷积显微镜：一格输出从哪来','poloclub/cnn-explainer',[
    '局部展开：逐窗查看9次乘法与求和','层间联动：卷积、ReLU与最大池化实际串联','输入对照：切换竖线/横线与卷积核，观察检测方向'
  ],host=>{
    const ui=shell(host,'用3×3卷积核扫过5×5图像。先猜竖边检测核更喜欢哪种图案。','单通道、无填充、步长1的互相关（深度学习通常称卷积）；固定核，无训练过程。');let pattern='v',kernel='edge',pos=0;
    function draw(){const a=Array.from({length:25},(_,i)=>pattern==='v'?+(i%5>=2):+(Math.floor(i/5)>=2)),k=kernel==='edge'?[-1,0,1,-1,0,1,-1,0,1]:Array(9).fill(1/9),conv=[];
      for(let y=0;y<3;y++)for(let x=0;x<3;x++)conv.push(sum(k.map((v,j)=>v*a[(y+Math.floor(j/3))*5+x+j%3])));
      const relu=conv.map(v=>Math.max(0,v)),pool=[0,1,3,4].map(i=>Math.max(relu[i],relu[i+1],relu[i+3],relu[i+4]));
      ui.chart.replaceChildren();
      const panels=el('div',undefined,ui.chart);panels.className='studio-matrices';
      function matrix(title,data,size,selected){
        const figure=el('figure',undefined,panels);el('figcaption',title,figure);
        const cells=el('div',undefined,figure);cells.className='studio-cells';
        cells.style.gridTemplateColumns='repeat('+size+', 1fr)';
        data.forEach((value,i)=>{
          const cell=el('span',Number.isInteger(value)?value:value.toFixed(2),cells);
          if(value>0)cell.classList.add('positive');
          if(selected(i))cell.classList.add('selected');
        });
      }
      const row=Math.floor(pos/3),col=pos%3;
      matrix('输入 · 描边为取样窗口',a,5,i=>Math.floor(i/5)>=row&&Math.floor(i/5)<row+3&&i%5>=col&&i%5<col+3);
      matrix('检测核 · 逐格相乘',k,3,()=>false);
      matrix('卷积输出 · 当前格',conv,3,i=>i===pos);
      matrix('最大池化后',pool,2,()=>false);
      const x=pos%3,y=Math.floor(pos/3);table(ui.out,['核位置','像素','核权重','乘积'],k.map((v,j)=>[j+1,a[(y+Math.floor(j/3))*5+x+j%3],fmt(v),fmt(v*a[(y+Math.floor(j/3))*5+x+j%3])]),`当前窗(${y},${x})：求和 ${fmt(conv[pos])} → ReLU ${fmt(relu[pos])}；2×2最大池化（步长1）结果 [${pool.map(fmt).join(', ')}]。`);
    }
    select(ui.controls,'图像',[['v','竖直明暗分界'],['h','水平明暗分界']],v=>{pattern=v;draw();});select(ui.controls,'卷积核',[['edge','竖边检测'],['mean','均值平滑']],v=>{kernel=v;draw();});const position=range(ui.controls,'查看窗口',0,8,1,0,v=>{pos=v;draw();});button(ui.controls,'下一个窗口',()=>{pos=(pos+1)%9;position.zxSet(pos);draw();});draw();
  },'README.md','master');
  studio('attention-temperature','注意力与温度：下一词怎样选择','poloclub/transformer-explainer',[
    '内部计算展开：显示QK点积、缩放及softmax权重','上下文实验：切换查询词，联动注意力分配','生成实验：温度改变下一词分布，可执行有种子的采样'
  ],host=>{
    const ui=shell(host,'“小猫 喜欢 吃”之后可能是什么？切换查询位置，查看它从哪些词汇聚信息。','原创二维手工Q/K/V向量和4词词表，仅演示单头因果注意力；不是GPT，也不能自由文本生成。');let query=2,temp=1,seed=7,chosen='尚未采样';const words=['小猫','喜欢','吃'],vectors=[[1,.2],[.3,1],[1,1]],vocab=['鱼','饭','草','云'];
    function draw(){const scores=vectors.slice(0,query+1).map(v=>sum(v.map((x,i)=>x*vectors[query][i]))/Math.sqrt(2)),weights=softmax(scores),context=[0,1].map(j=>sum(weights.map((p,i)=>p*vectors[i][j]))),logits=[context[0]*2,context[1],-context[0],-context[1]*2],prob=softmax(logits.map(x=>x/temp));
      bars(ui.chart,vocab,prob,'温度缩放后的下一词概率');table(ui.out,['上下文词','Q·K / √2','注意力权重'],scores.map((x,i)=>[words[i],fmt(x),fmt(weights[i])]),`因果掩码：只看当前及之前位置。汇聚向量 [${context.map(fmt)}]；温度 ${temp}；采样结果：${chosen}。低温更集中，概率不等于事实正确率。`);return prob;}
    select(ui.controls,'查询位置',words.map((w,i)=>[String(i),w]),v=>{query=+v;chosen='尚未采样';draw();}).value='2';range(ui.controls,'温度',.1,2,.1,temp,v=>{temp=v;draw();});button(ui.controls,'采样一个下一词',()=>{const p=draw();seed=(seed*16807)%2147483647;let r=seed/2147483647,i=0;while(i<p.length-1&&r>p[i])r-=p[i++];chosen=vocab[i];draw();});draw();
  });
  studio('diffusion-steps','条件去噪：从噪声到图案','poloclub/diffusion-explainer',[
    '过程拆解：逐步查看噪声场与去噪结果','条件对照：相同种子改变文字条件对应的目标图案','可复现探索：种子、引导强度、误差曲线同步展示'
  ],host=>{
    const ui=shell(host,'选择“圆环”或“十字”，从同一噪声出发，观察条件强度怎样改变去噪轨迹。','这是已知目标的迭代收缩机制演示；没有训练噪声预测器、文本编码器或扩散模型，不能生成真实图片。');let kind='ring',strength=.25,seed=11,state,target,n=0,history=[];
    function reset(){let r=seed;state=Array.from({length:144},()=>{r=r*16807%2147483647;return r/2147483647;});target=state.map((_,i)=>{const x=i%12-5.5,y=Math.floor(i/12)-5.5;return kind==='ring'?+(Math.abs(Math.hypot(x,y)-3.5)<1):+(Math.abs(x)<1||Math.abs(y)<1);});n=0;history=[sum(state.map((x,i)=>(x-target[i])**2))/state.length];}
    function draw(){const s=svg(ui.chart,'12乘12噪声场与条件目标');state.forEach((a,i)=>shape(s,'rect',{x:12+i%12*19,y:16+Math.floor(i/12)*19,width:18,height:18,fill:`rgb(${Math.round(a*190)},${Math.round(a*220)},${Math.round(a*255)})`}));target.forEach((a,i)=>shape(s,'rect',{x:300+i%12*19,y:16+Math.floor(i/12)*19,width:18,height:18,fill:a?'#69d8ef':'#162437'}));
      const curveHost=el('div',undefined,ui.chart),curve=svg(curveHost,'迭代步数与真实均方误差曲线');curve.setAttribute('viewBox','0 0 560 130');
      shape(curve,'path',{d:'M35 15V100H535',fill:'none',stroke:'#8296ae'});shape(curve,'polyline',{points:history.map((v,i)=>`${35+i/Math.max(1,history.length-1)*490},${100-v/Math.max(.001,history[0])*75}`).join(' '),fill:'none',stroke:palette[0],'stroke-width':3});
      shape(curve,'text',{x:40,y:16,fill:'currentColor','font-size':12}).textContent='MSE（初始误差 '+fmt(history[0])+'）';shape(curve,'text',{x:360,y:122,fill:'currentColor','font-size':12}).textContent='迭代步数 0 → '+n;
      const mse=sum(state.map((a,i)=>(a-target[i])**2))/state.length;ui.out.textContent=`左：第 ${n} 步；右：已知条件目标。种子 ${seed}；MSE ${fmt(mse)}；最近误差 ${history.slice(-6).map(fmt).join(' → ')}。每步 x ← x + 引导强度×(目标−x)。`;}
    select(ui.controls,'图案条件',[['ring','圆环'],['cross','十字']],v=>{kind=v;reset();draw();});range(ui.controls,'引导强度',.05,.8,.05,strength,v=>{strength=v;draw();});range(ui.controls,'噪声种子',1,100,1,seed,v=>{seed=v;reset();draw();});button(ui.controls,'去噪一步',()=>{state=state.map((x,i)=>x+strength*(target[i]-x));n++;history.push(sum(state.map((x,i)=>(x-target[i])**2))/state.length);draw();});button(ui.controls,'同种子重置',()=>{reset();draw();});reset();draw();
  });
  studios[studios.length - 1].evidence = 'https://github.com/poloclub/diffusion-explainer/blob/main/js/function.js';
  studio('optimizer-race','优化器赛跑：同一起点不同路径','YashArote/descent-visualisers',[
    '并排对照：SGD、Momentum和RMSProp共享起点与损失','超参数实验：学习率与曲面病态程度实时可调','过程控制：单步、20步和重置保留真实迭代轨迹'
  ],host=>{
    const ui=shell(host,'狭长山谷里，为什么有的优化器来回震荡？所有优化器从同一点出发。','二维凸二次函数 f=(x²+ay²)/2；仅对照三种算法，不能推广为所有任务的优劣排名。');let lr=.08,a=8,models;
    function reset(){models=['SGD','Momentum','RMSProp'].map(name=>({name,p:[1.5,1.5],v:[0,0],r:[0,0],path:[[1.5,1.5]],steps:0}));}
    function step(){models.forEach(m=>{const g=[m.p[0],a*m.p[1]];m.p=m.p.map((x,j)=>{m.v[j]=.8*m.v[j]+g[j];m.r[j]=.9*m.r[j]+.1*g[j]**2;return Math.max(-1e6,Math.min(1e6,x-lr*(m.name==='SGD'?g[j]:m.name==='Momentum'?m.v[j]:g[j]/(Math.sqrt(m.r[j])+1e-8))));});m.path.push(m.p.slice());m.steps++;});}
    function draw(){scatter(ui.chart,models.map((m,i)=>[...m.p,i+1,7]),models.map(m=>m.path.filter(p=>Math.abs(p[0])<2&&Math.abs(p[1])<2)),'三种优化器在参数空间的迭代路径');table(ui.out,['优化器','步数','x','y','损失'],models.map(m=>[m.name,m.steps,fmt(m.p[0]),fmt(m.p[1]),fmt((m.p[0]**2+a*m.p[1]**2)/2)]),'路径超出显示范围时以数值为准；参数达到±1e6会截断，以保持演示稳定。');}
    range(ui.controls,'学习率',.01,.3,.01,lr,v=>{lr=v;reset();draw();});range(ui.controls,'y方向曲率 a',1,20,1,a,v=>{a=v;reset();draw();});button(ui.controls,'单步前进',()=>{step();draw();});button(ui.controls,'前进20步',()=>{for(let i=0;i<20;i++)step();draw();});button(ui.controls,'回到共同起点',()=>{reset();draw();});reset();draw();
  });
  window.ZhixuStudios = (window.ZhixuStudios || []).concat(studios);
})();
