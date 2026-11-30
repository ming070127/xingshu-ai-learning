/* 固定教学样本；输出只由下列数值计算产生。 */
window.FieldLab=(()=>{
 const ids=['kmeans','dbscan','leakage','split','forest','bagging'];
 const state={eps:1.12,k:2,time:9,fold:0,restricted:false};
 const dots=[[1,1],[1,2],[1,3],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[6.4,2.5]];
 function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
 function cluster(){
  const centers=[dots[0],dots[6],dots[10]].slice(0,state.k).map(p=>p.slice());
  let km=[],prev='';
  for(let iter=0;iter<50;iter++){km=dots.map(p=>centers.map(q=>distance(p,q))).map(ds=>ds.indexOf(Math.min(...ds)));
   if(km.join()===prev)break;prev=km.join();centers.forEach((c,i)=>{const ms=dots.filter((p,j)=>km[j]===i);if(ms.length)for(let ax=0;ax<2;ax++)c[ax]=ms.reduce((s,p)=>s+p[ax],0)/ms.length;});}
  const ns=dots.map(p=>dots.map((q,i)=>distance(p,q)<=state.eps?i:-1).filter(i=>i>=0)),db=Array(dots.length).fill(-1);
  let count=0;ns.forEach((neighbors,i)=>{if(db[i]>=0||neighbors.length<3)return;
   const queue=[i];db[i]=count;
   while(queue.length){const j=queue.pop();if(ns[j].length<3)continue;for(const n of ns[j])if(db[n]<0){db[n]=count;queue.push(n);}}
   count++;
  });
  return {km,db,centers,count};
 }
 const fmt=n=>Number(n.toFixed(3)),fields=[['进教室时间',8],['答题草稿',10],['最终得分',12]];
 const patients=[[1,1,0],[2,2,0],[3,1,0],[4,3,1],[5,2,1],[6,3,1]];
 function bestSplit(axis,rows){
  const vals=[...new Set(rows.map(r=>r[axis]))].sort((a,b)=>a-b);
  function impurity(group){const p=group.reduce((s,r)=>s+r[2],0)/group.length;return 2*p*(1-p);}
  let best={loss:Infinity,axis};
  vals.slice(1).forEach((n,i)=>{const th=(n+vals[i])/2,left=rows.filter(r=>r[axis]<=th),right=rows.filter(r=>r[axis]>th);
   const loss=(left.length*impurity(left)+right.length*impurity(right))/rows.length;if(loss<best.loss)best={loss,th,axis,left,right};});
  return best;
 }
 function mount(el,id){
  const render=()=>{
   if(id==='leakage'){
    el.innerHTML='<h3>能用几列来预测今天的考试成绩？</h3><p>模型在 09:00 给出预估，教师据此安排辅导。拖动观察时钟，核对每个字段首次可读的时刻。</p><div class="time-track">'+fields.map(([n,t])=>'<div class="'+(t<=state.time?'available':'')+'"><b>'+t+':00</b>'+n+'<small>'+(t<=state.time?'此时已产生':'尚未产生')+'</small></div>').join('')+'</div><label>观察时刻 <input type="range" min="8" max="12" value="'+state.time+'" data-field="time"> '+state.time+':00</label><p>09:00 的模型只能使用进教室时间；答题草稿产生于 10:00，最终得分是标签。即使事后导出的表格每列都有值，预测那一刻也读不到未来两列。</p>';
   }else if(id==='split'){
    const x=[1,2,3,6,7,8],y=[2,3,5,9,10,12],val=x.map((_,i)=>i).filter(i=>i%3===state.fold),tr=x.map((_,i)=>i).filter(i=>!val.includes(i)),avg=a=>a.reduce((s,n)=>s+n,0)/a.length,mx=avg(tr.map(i=>x[i])),my=avg(tr.map(i=>y[i])),w=tr.reduce((s,i)=>s+(x[i]-mx)*(y[i]-my),0)/tr.reduce((s,i)=>s+(x[i]-mx)**2,0),b=my-w*mx;
    el.innerHTML='<h3>同一条直线能预测没参与拟合的点吗？</h3><div class="time-track">'+x.map((v,i)=>'<div class="'+(val.includes(i)?'available':'')+'"><b>('+v+', '+y[i]+')</b>'+ (val.includes(i)?'本折验证':'本折训练')+'</div>').join('')+'</div><label>选择验证折 <select data-field="fold">'+[0,1,2].map(i=>'<option value="'+i+'" '+(i===state.fold?'selected':'')+'>第 '+(i+1)+' 折</option>').join('')+'</select></label><p>仅用本折 4 个训练点拟合，ŷ = '+fmt(w)+'x + '+fmt(b)+'。两个验证点的绝对误差为 '+val.map(i=>fmt(Math.abs(w*x[i]+b-y[i]))).join('、')+'。当前折 MAE = '+fmt(avg(val.map(i=>Math.abs(w*x[i]+b-y[i]))))+'。</p><p>换折后，原验证点重新有机会进入训练。若样本有时间先后，应依预测时刻划分；此例假定六个观测可交换。</p>';
   }else if(id==='kmeans'||id==='dbscan'){
    const v=cluster(),palette=['#79dfba','#ffbc81','#b6abff'];
    const chart=(labels,means,title)=>'<figure><figcaption>'+title+'</figcaption><svg viewBox="0 0 260 158" role="img" aria-label="'+title+'">'+dots.map(([x,y],i)=>'<circle cx="'+(x*33)+'" cy="'+(152-y*30)+'" r="6" fill="'+(palette[labels[i]]||'#bac3d1')+'"/><text x="'+(x*33+8)+'" y="'+(153-y*30)+'">'+String.fromCharCode(65+i)+'</text>').join('')+means.map(([x,y])=>'<path d="M'+(x*33-6)+' '+(152-y*30)+'h12m-6 -6v12" stroke="white" stroke-width="2"/>').join('')+'</svg></figure>';
    el.innerHTML='<h3>同一弯曲点列，应该分成几个簇？</h3><div class="dual-chart">'+chart(v.km,v.centers,'K-means · 十字为最终中心')+chart(v.db,[],'DBSCAN · 灰点为噪声')+'</div><div class="param"><label>中心数 K <select data-field="k">'+[2,3].map(k=>'<option '+(state.k===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label><label>邻域半径 ε <input data-field="eps" type="range" min="0.8" max="2" step=".01" value="'+state.eps+'"> '+state.eps+'</label></div><p>先看孤立点 K。最近中心法把它分到簇 '+(v.km[10]+1)+'；密度法'+(v.db[10]<0?'把它保留为噪声':'将它连入簇 '+(v.db[10]+1))+'。后者用含自身至少 3 点的核心邻域扩张，当前得到 '+v.count+' 个簇。两图簇号独立，颜色只在各图内部有意义。</p>';
   }else{
    const options=[bestSplit(0,patients),bestSplit(1,patients)],best=state.restricted?options[1]:options.reduce((a,b)=>a.loss<=b.loss?a:b),leaf=[4,1][best.axis]<=best.th?best.left:best.right,ones=leaf.filter(r=>r[2]).length;
    el.innerHTML='<h3>同一棵树根，换一组候选特征会怎样？</h3><p>6 个训练样本依次是（练习数，复习轮数，是否通过）：'+patients.map(r=>'('+r.join(',')+')').join('、')+'。先预测新生 (4,1) 会落入哪边。</p><label><input type="checkbox" data-field="restricted" '+(state.restricted?'checked':'')+'> 本次抽样只允许用复习轮数</label><div class="time-track"><div><small>候选特征</small><b>'+(state.restricted?'仅复习轮数':'两列均可')+'</b></div><div><small>加权基尼最小的切分</small><b>'+['练习数','复习轮数'][best.axis]+' ≤ '+best.th+'</b>'+fmt(best.loss)+'</div><div><small>命中叶的通过票</small><b>'+ones+' / '+leaf.length+'</b>预测'+(ones*2>leaf.length?'通过':'未通过')+'</div></div><p>两列各自最好的加权基尼为 '+options.map(s=>fmt(s.loss)).join(' 和 ')+'。限制候选列会改变可选边界。这里只有一个根分裂，平票取未通过；森林还需要多棵随机树投票。Breiman（2001）从单树强度与树之间的相关性解释这种取舍。<a target="_blank" rel="noopener" href="https://www.stat.berkeley.edu/~breiman/randomforest2001.pdf">Random Forests，§1、§4</a></p>';
   }
   el.querySelectorAll('[data-field]').forEach(input=>input.onchange=()=>{state[input.dataset.field]=input.type==='checkbox'?input.checked:Number(input.value);render();});
  };render();
 }
 return {ids,mount,cluster,state};
})();