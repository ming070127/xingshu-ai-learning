/* 本地可复算教学机制，不加载模型，不代表真实部署评测。 */
(function (root) {
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
const fmt=x=>Number.isFinite(x)?Number(x.toFixed(4)).toString():'未定义';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// A与B共用一批100条可核对的教学记录，不随阈值改变标签。
function classification(threshold=0.5,positives=20,drift=0) {
  const items=Array.from({length:100},(_,i)=>{
    const y=i<positives?1:0;
    const j=y?i:i-positives;
    const n=y?positives:100-positives;
    const score=clamp((y?0.30:0.05)+(j+0.5)/Math.max(1,n)*0.65+drift,0,1);
    return {id:i+1,y,score,pred:score>=threshold?1:0};
  });
  const tp=items.filter(x=>x.y&&x.pred).length,fp=items.filter(x=>!x.y&&x.pred).length;
  const fn=positives-tp,tn=100-positives-fp;
  return {items,tp,fp,fn,tn,accuracy:(tp+tn)/100,precision:tp+fp?tp/(tp+fp):null,recall:positives?tp/positives:null};
}
const calibrationData=[{p:.1,y:0},{p:.2,y:0},{p:.3,y:1},{p:.4,y:0},{p:.6,y:1},{p:.7,y:0},{p:.8,y:1},{p:.9,y:1}];
function calibrate(temperature=1) {
  const data=calibrationData.map(x=>({...x,q:1/(1+Math.exp(-Math.log(x.p/(1-x.p))/temperature))}));
  const brier=avg(data.map(x=>(x.q-x.y)**2));
  const groups=[data.filter(x=>x.q<.5),data.filter(x=>x.q>=.5)].map(a=>({n:a.length,p:avg(a.map(x=>x.q)),rate:avg(a.map(x=>x.y))}));
  return {data,brier,groups,accuracy:avg(data.map(x=>Number((x.q>=.5?1:0)===x.y)))};
}
const neighbors=[{name:'甲',x:[1,900],y:0},{name:'乙',x:[4,100],y:1},{name:'丙',x:[2,500],y:0},{name:'丁',x:[5,200],y:1}];
function featureDistance(scale=true,amount=450) {
  const query=[4,amount];
  const distances=neighbors.map(n=>({...n,d:Math.hypot((n.x[0]-query[0])/(scale?4:1),(n.x[1]-query[1])/(scale?800:1))})).sort((a,b)=>a.d-b.d||a.name.localeCompare(b.name));
  return {query,distances,pred:distances[0].y};
}
function anomaly(value=20,contaminant=30,threshold=2) {
  const train=[9,10,10,11,contaminant];
  const mean=avg(train),sd=Math.sqrt(avg(train.map(x=>(x-mean)**2)));
  const sorted=train.slice().sort((a,b)=>a-b),median=sorted[2];
  const mad=train.map(x=>Math.abs(x-median)).sort((a,b)=>a-b)[2];
  const z=Math.abs(value-mean)/sd,robust=Math.abs(value-median)/(1.4826*mad);
  return {train,mean,sd,median,mad,z,robust,flag:z>threshold,robustFlag:robust>threshold};
}
const weights=[.12,1.35,-.43,2.76],samples=[[1,0,1,0],[0,1,0,1],[1,1,1,1],[2,-1,1,.5]];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function compress(bits=4,prune=0) {
  const max=2**(bits-1)-1,min=-(2**(bits-1));
  const scale=Math.max(...weights.map(Math.abs))/max;
  const order=weights.map((w,i)=>({i,v:Math.abs(w)})).sort((a,b)=>a.v-b.v);
  const removed=new Set(order.slice(0,prune).map(x=>x.i));
  const ints=weights.map((w,i)=>removed.has(i)?0:clamp(Math.round(w/scale),min,max));
  const reconstructed=ints.map(q=>q*scale),original=samples.map(x=>dot(x,weights)),prediction=samples.map(x=>dot(x,reconstructed));
  return {bits,scale,ints,reconstructed,original,prediction,mse:avg(prediction.map((p,i)=>(p-original[i])**2)),zero:reconstructed.filter(x=>x===0).length,
    payloadBits:weights.length*bits,referenceBits:weights.length*32};
}
// 正规方程配微小固定岭项，避免高阶Vandermonde矩阵在本算例中奇异。
const training=[[-1,-.8],[-.5,-.9],[0,.3],[.5,.1],[1,1.2]];
const holdout=[[-.8,-.8],[-.3,-.3],[.2,.2],[.8,.8]];
function polynomial(degree=1) {
  const n=degree+1,a=Array.from({length:n},()=>Array(n+1).fill(0));
  for(let j=0;j<n;j++){for(let k=0;k<n;k++)a[j][k]=training.reduce((s,[x])=>s+x**(j+k),0)+(j===k?1e-8:0);a[j][n]=training.reduce((s,[x,y])=>s+y*x**j,0);}
  for(let j=0;j<n;j++){
    let pivot=j;for(let k=j+1;k<n;k++)if(Math.abs(a[k][j])>Math.abs(a[pivot][j]))pivot=k;
    [a[j],a[pivot]]=[a[pivot],a[j]];const p=a[j][j];
    for(let k=j;k<=n;k++)a[j][k]/=p;
    for(let r=0;r<n;r++)if(r!==j){const q=a[r][j];for(let k=j;k<=n;k++)a[r][k]-=q*a[j][k];}
  }
  const coef=a.map(r=>r[n]),predict=x=>coef.reduce((s,c,j)=>s+c*x**j,0);
  return {coef,training:training.map(([x,y])=>({x,y,p:predict(x)})),holdout:holdout.map(([x,y])=>({x,y,p:predict(x)})),
    trainMSE:avg(training.map(([x,y])=>(predict(x)-y)**2)),testMSE:avg(holdout.map(([x,y])=>(predict(x)-y)**2)),curve:Array.from({length:61},(_,i)=>{const x=-1+i/30;return{x,y:predict(x)};})};
}
const definitions={
 calibration:{title:'概率可信度：温度怎样改变风险判断',task:'课程退订风险模型给出8条预测。先猜：温度增大后，分类正确率和Brier误差会一起变化吗？',naive:'只要分对就信任80%这样的概率。困难是：排序和概率可信度并非一回事。',design:'固定标签和原始分数，只变logit温度；比较概率、分箱频率和Brier。代价是校准需要独立数据。',limits:'这里只扫描温度，不在这8条上训练校准器；本样本变化不是部署收益证明。',controls:[['temperature','温度T',.5,3,.1,1]],steps:['原始概率转logit','除以温度后转回概率','比较同标签平方误差与分箱频率'],question:'先选一个预测：温度增大时会发生什么？',choices:['概率趋近0.5，分类可不变','每条概率都增大','概率变得更极端']},
 imbalance:{title:'少数类：99%准确率的盲点',task:'100笔交易里少数为风险交易。先预测：提高判正阈值，误报和漏报会怎样改变？',naive:'全部判正常可以得到很高准确率，却找不到风险。困难是错误代价与类别比例不同。',design:'固定样本生成规则，调风险数与判正阈值；同时读真阳、假阳、漏报、召回和精确率。代价是提高召回常引入误报。',limits:'教学分数来自确定性规则，未训练反欺诈模型；改变风险数会重建样本并清空预测。',controls:[['threshold','判正阈值',.1,.95,.05,.5],['positives','100笔中的风险数',1,50,1,10]],steps:['按风险数生成固定标签','分数与阈值比较','汇总混淆矩阵并与全正常基线对照'],question:'先预测提高阈值的方向。',choices:['误报减少，漏报可能增加','所有错误都必然减少','风险基率会跟着改变']},
 features:{title:'特征尺度：谁才是最近邻',task:'按每周使用次数与消费额寻找相似用户，查询用户每周4次。金额更大就应支配相似性吗？',naive:'直接在原单位上算欧氏距离。困难是金额数百元会压过次数个位数。',design:'同四位参考用户、同一查询，比较原距离与训练范围缩放距离。代价是缩放范围需固定且对新极值敏感。',limits:'范围4和800仅由四个训练参考用户确定；只展示1近邻机制，不证明哪个标签在真实业务更好。',controls:[['amount','查询用户消费额/元',100,900,25,450]],steps:['固定训练参考用户','按训练范围缩放或保持原单位','找最近邻并对照两种结果'],question:'先预测同一用户在两种距离下会找到谁。',choices:['可能找不同用户','缩放永远不改变排序','金额单位越大信息越可靠']},
 anomaly:{title:'异常阈值：参考集污染会掩盖异常吗',task:'设备正常读数在10左右，训练参考中可能混入一条高值。待测值20会被识别吗？',naive:'只看均值与标准差。困难是异常本身可能抬高中心与尺度，反而让新异常看起来正常。',design:'同训练集、同待测点，对比标准z分数与中位数/MAD分数。代价是鲁棒规则同样依赖阈值与正常模式。',limits:'MAD乘1.4826用于正态尺度一致性；此处只有5条参考，异常是统计告警，不等同故障。',controls:[['value','待测读数',5,40,1,20],['contaminant','第五条训练参考值',10,60,1,30],['threshold','绝对分数告警阈值',1,4,.25,2]],steps:['用同参考集计算两种中心尺度','标准化待测偏差','按同阈值比较告警结果'],question:'先预测把第五条参考抬高会怎样。',choices:['标准z分数可能降低','异常分数一定只会变大','中位数必然等于均值']},
 quant:{title:'量化：少几位，预测差多少',task:'把四个线性权重从FP32改成低位宽有符号整数。先预测存储与输出会怎样改变。',naive:'直接把浮点截成整数。困难是小权重丢失、误差积累。',design:'用固定权重最大绝对值定对称尺度，舍入并还原，再对同四个输入计算真实输出误差。代价是精度与算子支持。',limits:'位数只计算4个权重的理论有效载荷，不含尺度、打包与元数据；未测硬件速度。',controls:[['bits','整数位宽',2,8,1,4]],steps:['原权重定尺度','量化整数再还原','同输入乘加并测输出MSE'],question:'先预测降低位宽后最值得检查什么。',choices:['同输入输出误差与实际运行支持','只要文件小就必然更快','输出误差必然为0']},
 prune:{title:'剪枝：一半零权重能省一半时间吗',task:'同一四权重线性模型，按幅值移除最小权重。先预测训练外四个探针的输出误差。',naive:'看到权重小就删掉。困难是输入幅度也决定该权重的实际作用。',design:'按幅值生成掩码，保留8位量化作固定表示；逐输入比较剪前剪后乘加。代价是功能损失，零权重不直接等于加速。',limits:'这是幅值剪枝加固定8位表示，未执行微调；理论密集存储不随零权重数减少，未计稀疏索引或测延迟。',controls:[['prune','删除最小权重的个数',0,3,1,2]],steps:['固定幅值排序','生成掩码并保留8位表示','对照每个探针输出及稀疏率'],question:'先预测删掉更多权重后能确定什么。',choices:['零权重更多，速度仍需实测','误差一定不变','通用硬件时间必然同比减少']},
 shift:{title:'漂移：输入分数变了，性能一定下降吗',task:'上线后所有风险分数出现偏移。固定标签与阈值，观察预测比例、错误与基线。',naive:'只监控分数均值，漂移就立即重训。困难是统计变化未必等于任务退化，也可能来自流水线错误。',design:'同100条样本固定真实风险数20，给分数统一加偏移；同时对照均值和有标签错误。代价是实际真值常延迟。',limits:'此处是评分输出偏移机制，不等于模拟全部输入、标签与概念漂移；真值是假设已收齐的教学标签。',controls:[['drift','分数统一偏移',-.3,.3,.05,0],['threshold','固定判正阈值',.2,.9,.05,.5]],steps:['记录无偏移基线','同样本施加分数偏移','分开检查统计漂移与任务错误'],question:'先预测看到分数均值变化后该怎样判断。',choices:['分数均值变了，需另算任务错误','所有性能必然单调改善','真实风险数跟分数一起变化']},
 generalize:{title:'拟合噪声：训练满分之后呢',task:'5个训练点带有扰动，4个留出点来自y=x。先预测多项式从1阶升到4阶后两类误差。',naive:'挑训练误差最小的模型。困难是高阶模型可能精确记住噪声，却偏离新点。',design:'同一训练集拟合不同阶数，画预测曲线并计算固定留出点MSE。代价是模型选择消耗验证信息。',limits:'合成训练/留出教学集并非最终测试；已展示的留出集应视作验证集，反复选阶后还需新测试。固定岭项为1e−8。',controls:[['degree','多项式阶数',1,4,1,1]],steps:['只用5点拟合系数','在固定4个未训练点预测','对照训练与留出误差及曲线'],question:'先预测加阶数时误差怎样变化。',choices:['训练可降，留出不保证下降','训练留出必然同时变好','高阶自动消除噪声']}
};
function table(headers,rows){return '<div class="topic-table-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function points(items,x,y,color){return items.map(p=>'<circle cx="'+x(p.x)+'" cy="'+y(p.y)+'" r="4" fill="'+color+'"/>').join('');}
function outcome(id,v){
  if(id==='calibration'){
    const a=calibrate(1),b=calibrate(v.temperature);
    return '<p>Brier：原始 <b>'+fmt(a.brier)+'</b> → 当前 <b>'+fmt(b.brier)+'</b>（越低越好）；阈值0.5正确率 '+fmt(b.accuracy*100)+'%。正温度不改变这批样本的0.5分类。</p>'+table(['真实标签','原概率','当前概率'],b.data.map(x=>[x.y,fmt(x.p),fmt(x.q)]))+table(['当前分箱','数量','平均预测','实际阳性率'],b.groups.map((x,i)=>[i?'≥0.5':'<0.5',x.n,fmt(x.p),fmt(x.rate)]))+'<p class="topic-formula">q = sigmoid(logit(p) / T)；Brier = mean((q − y)²)</p>';
  }
  if(id==='imbalance'||id==='shift'){
    const p=id==='imbalance'?v.positives:20,d=id==='shift'?v.drift:0;
    const a=classification(v.threshold,p,0),b=classification(v.threshold,p,d);
    return '<p>真实风险 '+p+' / 100；全判正常准确率 '+(100-p)+'%。当前模型准确率 <b>'+fmt(b.accuracy*100)+'%</b>，召回 '+fmt(b.recall*100)+'%，精确率 '+(b.precision===null?'无判正样本':fmt(b.precision*100)+'%')+'。</p>'+table(['比较','真阳TP','误报FP','漏报FN','真阴TN'],[['无偏移同阈值',a.tp,a.fp,a.fn,a.tn],['当前',b.tp,b.fp,b.fn,b.tn]])+'<p>分数均值 '+fmt(avg(a.items.map(x=>x.score)))+' → '+fmt(avg(b.items.map(x=>x.score)))+'；预测判正数 '+(a.tp+a.fp)+' → '+(b.tp+b.fp)+'。</p>'+table(['首6条固定样本','真实','分数','判正'],b.items.slice(0,6).map(x=>[x.id,x.y,fmt(x.score),x.pred]))+'<p class="topic-formula">判正 = score ≥ 阈值；Precision = TP/(TP+FP)；Recall = TP/(TP+FN)</p>';
  }
  if(id==='features'){
    const a=featureDistance(false,v.amount),b=featureDistance(true,v.amount);
    return '<p>同一查询 ['+b.query.join(', ')+']：原单位最近邻 <b>'+a.distances[0].name+'</b>，标签'+a.pred+'；缩放后最近邻 <b>'+b.distances[0].name+'</b>，标签'+b.pred+'。</p>'+table(['训练用户','[次数,元]','标签','原距离','缩放距离'],neighbors.map(n=>[n.name,n.x.join(', '),n.y,fmt(a.distances.find(x=>x.name===n.name).d),fmt(b.distances.find(x=>x.name===n.name).d)]))+'<p class="topic-formula">d原 = √(Δ次数² + Δ金额²)；d缩放 = √((Δ次数/4)² + (Δ金额/800)²)</p>';
  }
  if(id==='anomaly'){
    const a=anomaly(v.value,v.contaminant,v.threshold);
    return '<p>同一训练参考 ['+a.train.join(', ')+']；待测 '+v.value+'；阈值 '+v.threshold+'。</p>'+table(['规则','中心','尺度','绝对分数','是否告警'],[['均值/标准差',fmt(a.mean),fmt(a.sd),fmt(a.z),a.flag?'告警':'不告警'],['中位数/MAD',fmt(a.median),fmt(1.4826*a.mad),fmt(a.robust),a.robustFlag?'告警':'不告警']])+'<p class="topic-formula">z = ∣x−mean∣/sd；鲁棒分数 = ∣x−median∣/(1.4826×MAD)</p>';
  }
  if(id==='quant'||id==='prune'){
    const a=compress(id==='quant'?v.bits:8,id==='prune'?v.prune:0);
    return '<p>尺度 '+fmt(a.scale)+'；零权重 '+a.zero+'/4；同输入输出MSE <b>'+fmt(a.mse)+'</b>。FP32权重有效载荷128位 → 当前密集表示'+a.payloadBits+'位（不含元数据）。</p>'+table(['位置','原权重','量化整数','还原权重'],weights.map((w,i)=>[i+1,w,a.ints[i],fmt(a.reconstructed[i])]))+table(['同一输入','原输出','当前输出','误差'],samples.map((x,i)=>[x.join(', '),fmt(a.original[i]),fmt(a.prediction[i]),fmt(a.prediction[i]-a.original[i])]))+'<p class="topic-formula">s = max∣w∣/(2^(b−1)−1)；q = clip(round(w/s))；ŵ = sq</p>';
  }
  const a=polynomial(v.degree),x=t=>40+(t+1)*130,y=t=>clamp(130-t*65,12,248);
  const path=a.curve.map((p,i)=>(i?'L':'M')+x(p.x)+','+y(p.y)).join(' ');
  return '<p>'+v.degree+'阶训练MSE <b>'+fmt(a.trainMSE)+'</b>；留出MSE <b>'+fmt(a.testMSE)+'</b>。曲线越贴训练点，不代表越贴留出点。</p><svg class="topic-curve" viewBox="0 0 340 270" role="img" aria-label="多项式拟合：金色训练点，青色留出点，浅色预测曲线"><path d="M40 15V248H310M40 130H310" fill="none" stroke="currentColor" opacity=".3"/><path d="'+path+'" fill="none" stroke="#d9dcf7" stroke-width="2"/>'+points(a.training,x,y,'#d8b77c')+points(a.holdout,x,y,'#76c9bc')+'<text x="42" y="265" fill="currentColor" font-size="11">x: −1</text><text x="282" y="265" fill="currentColor" font-size="11">x: 1</text></svg><p>金色为训练点，青色为留出点，浅色线为预测。y轴显示约−1.8至1.8，越界截在边缘；精确值见表。</p>'+table(['留出x','真实y','预测y'],a.holdout.map(p=>[p.x,p.y,fmt(p.p)]))+'<p class="topic-formula">ŷ = Σ cⱼxʲ；MSE = mean((ŷ−y)²)</p>';
}
function mount(host,id){
  if(!host||!definitions[id])return false;
  if(host.__topicLabCleanup)host.__topicLabCleanup();
  const d=definitions[id],v=Object.fromEntries(d.controls.map(c=>[c[0],c[5]]));let prediction=null,revealed=false;
  host.innerHTML='<section class="topic-lab cosmic-panel" aria-label="'+esc(d.title)+'"><p class="topic-kicker">可调机制 · 同样本对照</p><h3>'+esc(d.title)+'</h3><p>'+esc(d.task)+'</p><details><summary>从朴素办法到设计取舍</summary><p>'+esc(d.naive)+'</p><p>'+esc(d.design)+'</p></details><ol class="topic-steps">'+d.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><div class="topic-controls">'+d.controls.map(([key,label,min,max,step,start])=>'<label>'+esc(label)+' <output data-value="'+key+'">'+start+'</output><input aria-label="'+esc(label)+'" data-param="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+start+'"></label>').join('')+'</div><fieldset><legend>'+esc(d.question)+'</legend>'+d.choices.map((s,i)=>'<button type="button" class="topic-choice" data-choice="'+i+'" aria-pressed="false">'+esc(s)+'</button>').join('')+'</fieldset><div class="topic-actions"><button type="button" data-verify>计算并验证</button><button type="button" data-reset>恢复初始参数</button></div><p class="topic-status" role="status" aria-live="polite">先作预测，再用计算核验。</p><div class="topic-result" hidden></div><p class="topic-limit">'+esc(d.limits)+'</p></section>';
  const result=host.querySelector('.topic-result'),status=host.querySelector('.topic-status');
  const invalidate=()=>{revealed=false;result.hidden=true;prediction=null;host.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed','false'));status.textContent='参数已更新。重新预测，再计算验证。';};
  const onInput=e=>{const key=e.target.dataset.param;if(!key)return;const c=d.controls.find(c=>c[0]===key);v[key]=clamp(Number(e.target.value),c[2],c[3]);host.querySelector('[data-value="'+key+'"]').textContent=fmt(v[key]);invalidate();};
  const onClick=e=>{const b=e.target.closest('button');if(!b||!host.contains(b))return;
    if(b.hasAttribute('data-choice')){prediction=Number(b.dataset.choice);host.querySelectorAll('[data-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));status.textContent='已记录预测：'+d.choices[prediction]+'。点击计算验证。';}
    if(b.hasAttribute('data-verify')){result.innerHTML=outcome(id,v);result.hidden=false;revealed=true;status.textContent=prediction===null?'已显示真实计算。可选一个预测，再解释差异。':'你的预测：'+d.choices[prediction]+'。请对照下面数值，判断哪些部分得到支持。';}
    if(b.hasAttribute('data-reset')){d.controls.forEach(c=>{v[c[0]]=c[5];host.querySelector('[data-param="'+c[0]+'"]').value=c[5];host.querySelector('[data-value="'+c[0]+'"]').textContent=c[5];});invalidate();}
  };
  host.addEventListener('input',onInput);host.addEventListener('click',onClick);
  const cleanup=()=>{host.removeEventListener('input',onInput);host.removeEventListener('click',onClick);if(host.__topicLabCleanup===cleanup)delete host.__topicLabCleanup;};
  host.__topicLabCleanup=cleanup;
  return {destroy:cleanup,getState:()=>({id,values:{...v},prediction,revealed})};
}
root.TopicLabs={ids:Object.keys(definitions),mount,categories:[{id:'risk-decision',title:'风险概率与决策',type:'mechanism',nodes:['calibration','imbalance','shift']},{id:'input-distance',title:'输入表示与异常',type:'mechanism',nodes:['features','anomaly']},{id:'compression',title:'压缩与真实输出',type:'mechanism',nodes:['quant','prune']},{id:'generalization',title:'多项式拟合与泛化',type:'algorithm',nodes:['generalize']}],math:{classification,calibrate,featureDistance,anomaly,compress,polynomial}};
})(typeof window!=='undefined'?window:globalThis);
