(() => {
 'use strict';
 const {cases}=window.DirectionLabs;
 const mean=values=>values.reduce((sum,x)=>sum+x,0)/values.length;
 const n=(value,digits=3)=>value.toFixed(digits);
 const controls=(label,choices,initial)=>[[label,choices,initial]];
 const evidence=(summary,columns,rows)=>({summary,columns,rows});
 const theory='学习与推断', decisions='搜索与决策', applied='行业与科学应用';

 cases.push(
  {id:'prediction-coverage',title:'保形预测：区间宽度与覆盖',category:theory,
   description:'用独立校准残差计算预测区间，再在平稳数据和偏移数据上分别测覆盖。',
   nodes:['conformal-interval','calibration','forecast-baseline','ood-abstention'],
   controls:controls('目标边际覆盖率',[[0.65,'65%'],[0.8,'80%'],[0.9,'90%']],0.8),
   run(target){
    const residuals=[0.1,0.18,0.22,0.28,0.38,0.41,0.52,0.66,0.72,0.86,1,1.32];
    const rank=Math.ceil((residuals.length+1)*target), radius=residuals[rank-1];
    const test=[0.16,0.24,0.31,0.4,0.43,0.59,0.61,0.82,0.9,1.08,1.2,1.4];
    return evidence('校准集有 12 个残差。使用第 '+rank+' 小的绝对残差作为半宽。固定测试集报告的是经验覆盖率。',
     ['测试场景','区间宽度','命中次数','经验覆盖'],[0,0.55].map(shift=>{
      const hits=test.filter(error=>error+shift<=radius).length;
      return [shift?'测试误差偏移':'相近误差分布',n(2*radius,2),hits+' / '+test.length,n(100*hits/test.length,1)+'%'];
     }));
   }},
  {id:'label-budget',title:'主动学习：同样预算问哪些样本',category:theory,
   description:'在单阈值分类假设下，对照均匀标注与边界查询。',
   nodes:['active-query','weak-labels','bayes-optimization','calibration'],
   controls:controls('允许查询标签次数',[[2,'2 次'],[3,'3 次'],[5,'5 次']],3),
   run(budget){
    const test=Array.from({length:100},(_,i)=>i+0.5),truth=54;
    const rows=[false,true].map(active=>{
     let lo=0,hi=100;const selected=[];
     for(let i=1;i<=budget;i++){
      const x=active?(lo+hi)/2:100*i/(budget+1);
      selected.push(n(x,1));
      if(x<truth)lo=Math.max(lo,x);else hi=Math.min(hi,x);
     }
     const estimate=(lo+hi)/2;
     return [active?'边界查询':'均匀查询',selected.join('、'),n(estimate,1),
      test.filter(x=>(x>=estimate)===(x>=truth)).length+'%'];
    });
    return evidence('标签由固定阈值 54 产生，查询前只知道两端标签。两种方法都用最后的边界区间中点作为估计。',
     ['方法','查询位置','估计阈值','留出准确率'],rows);
   }},
  {id:'tradeoff-front',title:'多目标搜索：找出可行的非支配解',category:decisions,
   description:'在合成的设备方案表上改变功耗上限，计算帕累托前沿。',
   nodes:['pareto-front','efficiency-benchmark','robot-safety','combinatorial-opt'],
   controls:controls('可接受功耗上限',[[4,'4 W'],[7,'7 W'],[10,'10 W']],7),
   run(limit){
    const candidates=[['甲',2.3,3],['乙',1.6,4],['丙',1.8,6],['丁',1.0,7],['戊',0.8,9],['己',1.1,7]];
    const valid=candidates.filter(([,error,power])=>power<=limit);
    const dominates=([,a,b],[,c,d])=>a<=c&&b<=d&&(a<c||b<d);
    return evidence('误差与功耗都越低越好。被其他可行方案同时压过的方案记为被支配。',
     ['方案','误差','功耗（W）','结论'],candidates.map(row=>[...row,row[2]>limit?'超过功耗上限':
      valid.some(other=>dominates(other,row))?'被支配':'非支配']));
   }},
  {id:'rule-check',title:'约束求解：排课有解吗',category:decisions,
   description:'枚举两门课的时段，定位导致无解的约束组合。',
   nodes:['knowledge-rules','sat-smt','verified-reasoning','combinatorial-opt'],
   controls:controls('下午时段',[[0,'两门课都可选'],[1,'课甲不能选'],[2,'两门课都不能选']],0),
   run(mode){
    const rows=[];
    for(const a of [0,1])for(const b of [0,1]){
     const failures=[];
     if(a===b)failures.push('同一老师时段冲突');
     if(mode>=1&&a===1)failures.push('课甲下午不可用');
     if(mode===2&&b===1)failures.push('课乙下午不可用');
     rows.push([a?'下午':'上午',b?'下午':'上午',failures.join('、')||'满足所有规则']);
    }
    const valid=rows.filter(row=>row[2]==='满足所有规则').length;
    return evidence(valid?'找到 '+valid+' 种排课方式。':'没有可行安排。两门课都只能排上午，但共享一位老师。',
     ['课甲','课乙','规则检查'],rows);
   }},
  {id:'bandit-regret',title:'老虎机：探索会带来多少机会成本',category:decisions,
   description:'用固定随机样本比较贪心与 ε-贪心，核对期望遗憾。',
   nodes:['contextual-bandits','explore','off-policy-eval','rec-cold-start'],
   controls:controls('ε-贪心的探索概率',[[0.05,'5%'],[0.2,'20%'],[0.55,'55%']],0.2),
   run(epsilon){
    const rates=[0.42,0.64,0.5], trials=30, horizon=60;
    const rows=[0,epsilon].map(e=>{
     let total=0,regret=0,best=0;
     for(let t=1;t<=trials;t++){
      let seed=t*17761;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      const counts=[0,0,0],hits=[0,0,0];
      for(let step=0;step<horizon;step++){
       const choice=random(),arm=Math.floor(random()*3),draws=rates.map(()=>random());
       const greedy=[0,1,2].reduce((a,b)=>(hits[b]/counts[b]>hits[a]/counts[a]?b:a));
       const selected=step<3?step:choice<e?arm:greedy;
       const reward=Number(draws[selected]<rates[selected]);
       counts[selected]++;hits[selected]+=reward;total+=reward;
       regret+=0.64-rates[selected];best+=Number(selected===1);
      }
     }
     return [e?'ε = '+n(e,2):'贪心',n(total/trials,1),n(regret/trials,2),n(best/trials,1)];
    });
    return evidence('两种方法先各试每个选项一次。比较 30 个固定种子的回合，每回合 60 步。选项成功率固定为 0.42、0.64、0.50。',
     ['策略','平均累计回报','平均期望遗憾','平均选择最优次数'],rows);
   }},
  {id:'detection-choice',title:'目标检测：NMS 会删掉哪个框',category:'视觉与音频',
   description:'在同一组人工候选框上调重叠阈值，逐框查看保留与抑制原因。',
   nodes:['detection-eval','motion-track','segmentation','metrics'],
   controls:controls('抑制阈值 IoU',[[0.18,'0.18'],[0.45,'0.45'],[0.85,'0.85']],0.45),
   run(threshold){
    const candidates=[['甲',0.93,0,10],['乙',0.84,1,11],['丙',0.78,6,16],['丁',0.63,22,32]];
    const overlap=(a,b)=>{const inter=Math.max(0,Math.min(a[3],b[3])-Math.max(a[2],b[2]));return inter/(20-inter);};
    const kept=[];
    const rows=candidates.map(box=>{
     const blocker=kept.find(previous=>overlap(previous,box)>threshold);
     if(!blocker)kept.push(box);
     return [box[0],box[1],box[2]+'–'+box[3],blocker?'与 '+blocker[0]+' 的 IoU='+n(overlap(blocker,box),2)+'，抑制':'保留'];
    });
    return evidence('四个框同类别、等宽等高，展示横向区间。按置信度从高到低检查，每次仅与已保留的框比较。',
     ['框','置信度','横向区间','结果'],rows);
   }},
  {id:'audio-arrival',title:'空间听觉：从两路波形估计方向',category:'视觉与音频',
   description:'改变两路合成波形的时移，用互相关峰及阵列几何估计到达方向。',
   nodes:['audio-position','audio-stft','robot-frames','audio-separation'],
   controls:controls('右路相对左路时移',[[-3,'提前 3 个采样点'],[0,'同步'],[4,'延后 4 个采样点']],0),
   run(delay){
    const pulse=i=>Math.sin(i*0.61)*Math.exp(-(((i-15)/6)**2));
    const lags=Array.from({length:11},(_,i)=>i-5);
    const scores=lags.map(lag=>Array.from({length:36},(_,i)=>pulse(i)*pulse(i+lag-delay)).reduce((a,b)=>a+b,0));
    const peak=lags[scores.indexOf(Math.max(...scores))], angle=Math.asin(peak*343/(8000*0.22))*180/Math.PI;
    return evidence('录制频率 8 kHz，阵列间距 0.22 m。最大相关峰位于 '+peak+' 个采样点，远场简化角度为 '+n(angle,1)+'°。',
     ['候选时移（样点）','互相关','结果'],lags.map((lag,i)=>[lag,n(scores[i]),lag===peak?'最大峰':'']));
   }},
  {id:'hybrid-ranking',title:'检索融合：关键词与语义排名',category:'数据与决策',
   description:'在固定的稀疏与稠密排名上计算倒数名次融合，检查共同命中与单路命中。',
   nodes:['hybrid-retrieval','approximate-neighbors','grounded-rag','rerank'],
   controls:controls('召回方式',[[0,'只用关键词'],[1,'只用语义'],[2,'倒数名次融合']],2),
   run(mode){
    const sparse=['调课编号通知','课程旧通知','教室调整说明'];
    const dense=['教室调整说明','调课编号通知','座位使用规则'];
    const rank=(list,doc)=>list.includes(doc)?list.indexOf(doc)+1:null;
    const offset=5;
    const score=r=>r===null?0:1/(offset+r);
    const term=r=>r===null?'0':'1/('+offset+'+'+r+')';
    const rows=[...new Set([...sparse,...dense])].map(doc=>{
     const a=rank(sparse,doc),b=rank(dense,doc);
     return [doc,a,b,mode===0?score(a):mode===1?score(b):score(a)+score(b)];
    }).sort((a,b)=>b[3]-a[3]);
    const result=evidence('两套排名为教学输入。k = '+offset+'，未召回的一路贡献 0。',
     ['片段','关键词名次','语义名次','当前得分'],rows.map(row=>[row[0],row[1]??'未召回',row[2]??'未召回',n(row[3])]));
    result.examples=[rows[0],rows.find(row=>row[1]===null||row[2]===null)].map(([doc,a,b,value])=>{
     const expression=mode===0?term(a):mode===1?term(b):term(a)+' + '+term(b);
     return doc+' · '+expression+' ≈ '+n(value);
    });
    return result;
   }},
  {id:'nearby-forecast',title:'邻站信息能改善客流预测吗',category:applied,
   description:'对固定的合成站点序列做一步预测，比较自行延续和邻接融合。',
   nodes:['spatiotemporal-graphs','forecast-baseline','trajectory-forecast','graph-messages'],
   controls:controls('邻站权重',[[0,'0%'],[0.25,'25%'],[0.65,'65%']],0.25),
   run(weight){
    const pairs=[[45,46,46],[48,50,50],[52,55,53],[66,56,58],[56,73,66],[53,78,69],[50,55,52],[48,46,47]];
    const rows=pairs.map(([own,near,truth],i)=>{
     const estimate=(1-weight)*own+weight*near;
     return [i+1,own,near,truth,n(estimate,1),n(Math.abs(estimate-truth),1)];
    });
    return evidence('预测时只读本站与邻站的上一时刻。整体 MAE 为 '+n(mean(pairs.map(([a,b,y])=>Math.abs((1-weight)*a+weight*b-y))),2)+'。',
     ['目标日','本站历史','邻站历史','真实客流','预测','绝对误差'],rows);
   }},
  {id:'media-adherence',title:'生成评估：均分与关键约束',category:'视觉与音频',
   description:'对照教学评分表，比较不同权重与必须满足的约束。',
   nodes:['media-evaluation','generation-conditioning','trust-evals','creative-ai'],
   controls:controls('指令符合的权重',[[0.15,'15%'],[0.5,'50%'],[0.85,'85%']],0.5),
   run(weight){
    const media=[['结果甲',0.55,0.98],['结果乙',0.82,0.75],['结果丙',0.94,0.62]];
    const rows=media.map(([title,fit,quality])=>[title,fit,quality,
     n(weight*fit+(1-weight)*quality),fit>=0.8?'通过':'未达标']).sort((a,b)=>Number(b[3])-Number(a[3]));
    return evidence('表格按加权分排序。当前任务还要求指令符合至少 0.80。数据为合成评分。',
     ['样本','指令符合','保留质量','加权分','指令约束'],rows);
   }},
  {id:'aisle-coordination',title:'单通道会车：预约与等待',category:'机器人协作',
   description:'改变第一台小车的通行时间，对照直接进入和互斥预约。',
   nodes:['robot-fleets','robot-local-plan','combinatorial-opt','multiagent-coordination'],
   controls:controls('第一台占用通道时长',[[2,'2 秒'],[4,'4 秒'],[6,'6 秒']],4),
   run(duration){
    const secondArrival=1, secondStart=Math.max(duration,secondArrival);
    return evidence('两台车分别在第 0 秒、第 1 秒到达。第二台占用 2 秒。区间右端点释放通道。',
     ['规则','第一台占用','第二台占用','冲突时长（s）','第二台等待（s）'],[
      ['直接进入','0–'+duration,'1–3',Math.max(0,Math.min(duration,3)-1),0],
      ['互斥预约','0–'+duration,secondStart+'–'+(secondStart+2),0,secondStart-1]]);
   }},
  {id:'selective-risk',title:'模型拒答：覆盖率与接受风险',category:theory,
   description:'改变置信阈值，对比分组覆盖与已接收预测错误率。',
   nodes:['ood-abstention','calibration','conformal-interval','deployment-drift'],
   controls:controls('置信度阈值',[[0.55,'0.55'],[0.75,'0.75'],[0.9,'0.90']],0.75),
   run(threshold){
    const groups=[['熟悉来源',[[0.96,0],[0.91,0],[0.84,0],[0.7,1],[0.6,0]]],
     ['新来源',[[0.93,1],[0.8,0],[0.72,1],[0.64,0],[0.52,1]]]];
    return evidence('阈值以上交付预测，其余送人工复核。已接收风险的分母是已接收数量。',
     ['样本组','接受数','覆盖率','已接受错误率'],groups.map(([title,records])=>{
      const accepted=records.filter(([confidence])=>confidence>=threshold);
      return [title,accepted.length+'/'+records.length,n(accepted.length/records.length,2),
       accepted.length?n(mean(accepted.map(([,error])=>error)),2):'无已接收样本'];
     }));
   }},
  {id:'maintenance-alert',title:'维修告警：误报与漏检成本',category:applied,
   description:'提高漏检代价，找出总成本最低的告警阈值。',
   nodes:['maintenance-learning','business-risk','ts-residual','imbalance'],
   controls:controls('漏检代价',[[1,'1 分'],[3,'3 分'],[7,'7 分']],3),
   run(missCost){
    const records=[[0.91,1],[0.81,0],[0.7,0],[0.68,1],[0.62,0],[0.58,1],[0.5,0],[0.43,0],[0.32,0]];
    const rows=[0.5,0.65,0.8,0.9].map(threshold=>{
     const fp=records.filter(([score,y])=>score>=threshold&&!y).length;
     const fn=records.filter(([score,y])=>score<threshold&&y).length;
     return [threshold,fp,fn,fp+missCost*fn];
    }).sort((a,b)=>a[3]-b[3]);
    return evidence('每次误报代价为 1。表格按当前代价排序，数据为合成告警分数。',
     ['阈值','误报次数','漏检次数','总代价'],rows);
   }},
  {id:'spike-response',title:'脉冲神经元：输入时序与阈值',category:theory,
   description:'保持输入数量不变，观察到达顺序如何影响发放时刻。',
   nodes:['spiking-networks','neural-signals','activation','edge-inference'],
   controls:controls('三个输入脉冲的到达方式',[[0,'连续 3 步'],[1,'间隔 1 步'],[2,'间隔 2 步']],0),
   run(mode){
    const arrivals=[0,1+mode,2*(1+mode)];let voltage=0,count=0;
    const rows=Array.from({length:9},(_,t)=>{
     const input=arrivals.includes(t)?0.6:0;
     const before=voltage*0.75+input, fired=before>=1;
     if(fired)count++;
     voltage=fired?0:before;
     return [t,input,n(before),fired?'发放并重置':'继续积累',n(voltage)];
    });
    return evidence('泄漏系数 0.75，发放阈值 1，发放后电位归零。当前发放 '+count+' 次。',
     ['时刻','输入','判定前电位','事件','下一步初始电位'],rows);
   }}
 );
})();
