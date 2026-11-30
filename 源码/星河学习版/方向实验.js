(() => {
 'use strict';
 const pi=Math.PI, num=(x,n=3)=>x.toFixed(n);
 const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const robot='机器人与具身智能', media='视觉与音频', data='数据与决策';
 const result=(summary,columns,rows,plot)=>({summary,columns,rows,plot});
 const line=(label,series,xLabel,yLabel)=>({label,series,xLabel,yLabel});
 const dots=values=>values.map((y,x)=>[x,y]);

 function motor(kp,ki){
  let x=0,v=0,integral=0,previous=1;const dt=0.025,positions=[x];
  for(let i=0;i<320;i++){
   const e=1-x;
   integral=clamp(integral+e*dt,-2,2);
   const u=clamp(kp*e+ki*integral+0.4*(e-previous)/dt,-5,5);
   v+=dt*(u-1.5*v-(i>=160?0.8:0));
   x+=dt*v;previous=e;positions.push(x);
  }
  return positions;
 }

 function gridSearch(gap,heuristic){
  const width=12,height=8,start=width*2+1,goal=width*5+10;
  const walls=new Set(Array.from({length:height},(_,y)=>y*width+5).filter(i=>Math.floor(i/width)!==gap));
  const queue=[start], distance=new Map([[start,0]]), parent=new Map(), expanded=new Set();
  const h=i=>heuristic*(Math.abs(i%width-goal%width)+Math.abs(Math.floor(i/width)-Math.floor(goal/width)));
  while(queue.length){
   queue.sort((a,b)=>distance.get(a)+h(a)-distance.get(b)-h(b)||h(a)-h(b));
   const current=queue.shift();
   expanded.add(current);
   if(current===goal){
    const path=[goal];
    while(path.at(-1)!==start)path.push(parent.get(path.at(-1)));
    return {cost:distance.get(goal),expanded:expanded.size,path:path.reverse(),walls,width,height,start,goal};
   }
   const x=current%width,y=Math.floor(current/width);
   for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
    if(nx<0||nx>=width||ny<0||ny>=height)continue;
    const next=ny*width+nx,cost=distance.get(current)+1;
    if(walls.has(next)||cost>=(distance.get(next)??Infinity))continue;
    distance.set(next,cost);parent.set(next,current);
    if(!queue.includes(next))queue.push(next);
   }
  }
  return {cost:null,expanded:expanded.size,path:[],walls,width,height,start,goal};
 }

 function arm(x,y,branch){
  const c=(x*x+y*y-2)/2;
  if(c < -1-1e-9 || c > 1+1e-9)return null;
  const q2=branch*Math.acos(clamp(c,-1,1));
  const q1=Math.atan2(y,x)-Math.atan2(Math.sin(q2),1+Math.cos(q2));
  const elbow=[Math.cos(q1),Math.sin(q1)];
  const end=[elbow[0]+Math.cos(q1+q2),elbow[1]+Math.sin(q1+q2)];
  return {q1,q2,elbow,end};
 }

 function imitation(coverage,start){
  const examples=coverage===1?[[0.1,0.2,0.3,0.4,0.5]]:[[0.1,0.2,0.3,0.4,0.5],[-0.04,-0.08,-0.1,-0.12,-0.14]];
  const gains=[1,0.25];
  const labels=examples.map((xs,i)=>xs.map(x=>clamp(-x/gains[i],-0.6,0.6)));
  const weights=examples.map((xs,i)=>mean(xs.map((x,j)=>x*labels[i][j]))/mean(xs.map(x=>x*x)));
  const policy=x=>clamp((weights[x<0?1:0]??weights[0])*x,-0.6,0.6);
  const trajectory=[start];
  for(let i=0;i<12;i++){
   const x=trajectory.at(-1);
   // 沙地与平地的动作响应不同，用未见到的一侧检验恢复。
   const gain=x<0?0.25:1;
   trajectory.push(x+gain*policy(x));
  }
  const trainMae=mean(examples.flatMap((xs,i)=>xs.map((x,j)=>Math.abs(policy(x)-labels[i][j]))));
  return {trajectory,trainMae};
 }

 const cases=[
  {id:'motor-control',title:'电机位置控制：阶跃响应与负载扰动',category:robot,
   description:'改变比例和积分增益，比较第 8 秒跟踪误差和最大超调。',
   nodes:['feedback-pid','state-space','robot-safety'],controls:[
    ['比例增益 Kₚ',[[0.8,'0.8'],[2.5,'2.5'],[5,'5'] ],2.5],['积分增益 Kᵢ',[[0,'0'],[0.6,'0.6'],[1.5,'1.5']],0.6]
   ],run(kp,ki){
    const baseline=motor(kp,0), tuned=motor(kp,ki);
    return result('第 4 秒加入负载扰动。第 8 秒误差只反映该时刻的偏差。',
     ['控制器','第 8 秒绝对误差','最大超调','全程平均绝对误差'],[baseline,tuned].map((ys,i)=>
      [i?'当前参数':'积分为零',num(Math.abs(1-ys.at(-1))),num(Math.max(0,Math.max(...ys)-1)),num(mean(ys.map(y=>Math.abs(1-y))))]),
     line('位置随时间变化',[['目标',[[0,1],[8,1]]],['积分为零',baseline.map((y,i)=>[i*0.025,y])],
      ['当前参数',tuned.map((y,i)=>[i*0.025,y])]],'时间 / s','位置'));
   }},
  {id:'grid-navigation',title:'室内栅格导航：A* 与 Dijkstra',category:robot,
   description:'移动或封闭墙体缺口，比较两种搜索的最短路和展开节点数。',
   nodes:['robot-local-plan','robot-slam','astar'],controls:[
    ['墙体缺口',[[1,'靠上'],[5,'靠下'],[-1,'封闭']],1]
   ],run(gap){
    const d=gridSearch(gap,0),a=gridSearch(gap,1);
    return result(a.cost===null?'墙体封闭。搜索耗尽后，两个算法都报告无可行路径。':'每次只能沿横竖方向走一格。两种方法使用相同地图和移动代价。',
     ['搜索算法','最短步数','展开节点'],[['Dijkstra',d.cost??'无路径',d.expanded],['A*',a.cost??'无路径',a.expanded]],
     {label:'墙体缺口与 A* 路径',grid:a});
   }},
  {id:'sensor-fusion',title:'小车定位：里程计与卡尔曼融合',category:robot,
   description:'改变测量噪声假设，对比单独使用里程计、测距与融合估计。',
   nodes:['robot-odometry','robot-kalman','robot-slam'],controls:[
    ['测量噪声方差 R',[[0.03,'0.03 · 更相信测距'],[0.3,'0.3'],[3,'3 · 更相信里程计']],0.3]
   ],run(r){
    const truth=[],odometry=[],measured=[],fused=[];
    let x=0,p=0.4,k=0;
    for(let t=1;t<=16;t++){
     const z=t+[0.2,-0.5,0.6,-0.1,0.3][(t-1)%5];
     const predicted=x+1.1,uncertainty=p+0.06;
     k=uncertainty/(uncertainty+r);
     x=predicted+k*(z-predicted);p=(1-k)*uncertainty;
     truth.push([t,t]);odometry.push([t,1.1*t]);measured.push([t,z]);fused.push([t,x]);
    }
    const rows=[['只用里程计',odometry],['只用测距',measured],['卡尔曼融合',fused]];
    return result('教学模型固定过程噪声方差 Q 为 0.06。里程计每步多报 0.1 m。当前末步测量权重 K = '+num(k)+'。',
     ['估计方式','全程 MAE（m）','末步估计（m）'],rows.map(([title,values])=>
      [title,num(mean(values.map(([t,v])=>Math.abs(v-t)))),num(values.at(-1)[1])]),
     line('一维位置与融合结果',[['真实位置',truth],['只用里程计',odometry],['卡尔曼融合',fused]],'时间步','位置 / m'));
   }},
  {id:'arm-reach',title:'二连杆机械臂：目标可达与双解',category:robot,
   description:'切换目标和肘姿，核对逆解、正运动学回代误差与奇异边界。',
   nodes:['robot-fk','robot-ik','robot-motion'],controls:[
    ['目标坐标',[[0,'(1, 1)'],[1,'(2, 0) · 伸直边界'],[2,'(2.2, 0.4)']],0],
    ['肘姿',[[1,'肘在目标射线下方'],[-1,'肘在目标射线上方']],1]
   ],run(target,branch){
    const [x,y]=[[1,1],[2,0],[2.2,0.4]][target],s=arm(x,y,branch);
    return result(s?'两杆等长且各为 1。将反求的角度带回正运动学检验。':'目标到原点的距离大于两杆长度之和，目标不可达。',
     ['关节 1','关节 2','回代误差','雅可比行列式'],[s?
      [num(s.q1*180/pi,1)+'°',num(s.q2*180/pi,1)+'°',num(Math.hypot(x-s.end[0],y-s.end[1])),num(Math.sin(s.q2))]:
      ['无可行解','—','—','—']],
     line('机械臂构型与目标',[[ '目标',[[x,y]]],['连杆构型',s?[[0,0],s.elbow,s.end]:[[0,0]]]],'x','y'));
   }},
  {id:'robot-imitation',title:'机器人模仿学习：示范覆盖与闭环误差',category:robot,
   description:'实际拟合线性行为克隆策略，比较不同示范范围下的单步误差和回合结果。',
   nodes:['embodied-loop','robot-demo-data','behavior-clone','robot-transfer'],controls:[
    ['初始偏差',[[-1.4,'−1.4 · 沙地'],[0.4,'0.4 · 平地'],[1.4,'1.4 · 平地']],-1.4]
   ],run(start){
    const runs=[imitation(1,start),imitation(2,start)];
    return result('每种地面各拟合一个纠偏系数。未见过沙地时沿用平地系数。沙地响应仅为平地的四分之一。用 |偏差| ≤ 0.05 判定 12 步后是否到达。',
     ['示范范围','训练 MAE','末端绝对偏差','到达目标'],runs.map(({trajectory,trainMae},i)=>
       [i?'跨两侧':'仅目标右侧',num(trainMae),num(Math.abs(trajectory.at(-1))),Math.abs(trajectory.at(-1))<=0.05?'到达':'未到达']),
     line('闭环偏差轨迹',runs.map(({trajectory},i)=>[i?'跨两侧':'仅目标右侧',dots(trajectory)]),'步数','带符号偏差'));
   }},
  {id:'camera-depth',title:'双目深度：像素误差怎样放大',category:media,
   description:'改变相机基线与焦距，观察近处和远处的深度对视差误差有多敏感。',
   nodes:['camera-model','stereo-depth','sfm'],controls:[
    ['基线（m）',[[0.06,'0.06'],[0.12,'0.12'],[0.24,'0.24']],0.12],
    ['焦距（px）',[[400,'400'],[800,'800'],[1200,'1200']],800]
   ],run(baseline,focal){
    return result('从真实深度反算视差，再故意把视差多读 1 px。比较同一像素误差带来的测距变化。',
     ['真实距离（m）','视差（px）','估计距离（m）','绝对误差（m）'],[1,2,5,10,20].map(z=>{
      const disparity=baseline*focal/z, observed=baseline*focal/(disparity+1);
      return [z,num(disparity,1),num(observed),num(z-observed)];
     }));
   }},
  {id:'image-text-alignment',title:'图文匹配：看到颜色还是形状',category:media,
   description:'用可读的教学向量计算图文余弦相似度，测试近似文本标签的排序。',
   nodes:['multimodal-alignment','vision-language','clip'],controls:[
    ['图像描述',[[0,'红色方块'],[1,'蓝色圆形']],0],['图像线索',[[0,'颜色与形状俱全'],[1,'颜色遮挡'],[2,'形状遮挡']],0]
   ],run(image,mask){
    const texts=[['红色方块',[1,0,1,0]],['蓝色方块',[0,1,1,0]],['红色圆形',[1,0,0,1]],['蓝色圆形',[0,1,0,1]]];
    const features=texts[image?3:0][1].map((v,i)=>mask===1&&i<2||mask===2&&i>=2?0:v);
    const scores=texts.map(([name,vector])=>[name,vector.reduce((s,v,i)=>s+v*features[i],0)/(Math.hypot(...vector)*Math.hypot(...features))]);
    scores.sort((a,b)=>b[1]-a[1]);
    return result('向量由已知颜色和形状构造。遮挡会让候选同分，分数本身无法消除歧义。',
     ['文本候选','余弦相似度'],scores.map(([name,score])=>[name,num(score)]));
   }},
  {id:'audio-spectrum',title:'双音频谱：窗口长度与频率分辨率',category:media,
   description:'在同一组合成音上计算窗内频谱，比较谱峰能否被分开。',
   nodes:['audio-stft','speech-asr'],controls:[
    ['采样点数',[[64,'64'],[128,'128'],[256,'256']],128]
   ],run(n){
    const fs=2048,signal=Array.from({length:n},(_,i)=>
     (Math.sin(2*pi*256*i/fs)+Math.sin(2*pi*280*i/fs))*(0.5-0.5*Math.cos(2*pi*i/n)));
    const spectrum=Array.from({length:Math.floor(420*n/fs)+1},(_,k)=>{
     let re=0,im=0;
     for(let i=0;i<n;i++){const angle=2*pi*i*k/n;re+=signal[i]*Math.cos(angle);im-=signal[i]*Math.sin(angle);}
     return [k*fs/n,4*Math.hypot(re,im)/n];
    });
    const peaks=spectrum.filter((p,i)=>i>0&&i<spectrum.length-1&&p[1]>0.15&&p[1]>spectrum[i-1][1]&&p[1]>spectrum[i+1][1]);
    return result('合成信号含 256 Hz 和 280 Hz。以 Hann 窗截取，再逐频点计算离散傅里叶变换。',
     ['窗长（ms）','频率栅格（Hz）','检测到的局部峰（Hz）'],
     [[num(n/fs*1000,1),fs/n,peaks.map(([f])=>f).join('、')||'无']],
     line('幅度谱',[['窗口频谱',spectrum]],'频率 / Hz','相对幅度'));
   }},
  {id:'notice-extraction',title:'课程通知抽取：边界如何影响 F1',category:'自然语言处理',
   description:'同一条通知使用两套规则抽取时间和地点，核对严格匹配的精确率、召回率与 F1。',
   nodes:['text-features','text-extraction','metrics'],controls:[
    ['通知',[[0,'动手实验'],[1,'课程答疑']],0],['抽取规则',[[0,'只取星期与楼名'],[1,'加入时段与房间号']],0]
   ],run(sample,rule){
    const [text,time,room]=[
     ['周三下午在实验楼A204进行动手实验。','周三下午','实验楼A204'],
     ['课程答疑改为周五上午，地点是教学楼305。','周五上午','教学楼305']
    ][sample];
    const expected=[['时间',time,text.indexOf(time)],['地点',room,text.indexOf(room)]];
    const patterns=rule?[/周[一二三四五六日](?:上午|下午)?/gu,/(?:实验楼|教学楼)[A-Z]?\d{2,3}/gu]:
     [/周[一二三四五六日]/gu,/(?:实验楼|教学楼)/gu];
    const predictions=patterns.flatMap((pattern,i)=>Array.from(text.matchAll(pattern),match=>[expected[i][0],match[0],match.index]));
    const matched=predictions.filter(candidate=>expected.some(truth=>truth.every((value,i)=>value===candidate[i]))).length;
    const precision=predictions.length?matched/predictions.length:0,recall=matched/expected.length;
    const f1=precision+recall?2*precision*recall/(precision+recall):0;
    const span=([,value,start])=>value+' ['+start+', '+(start+value.length)+')';
    return result(text+' 精确率 '+num(precision)+'，召回率 '+num(recall)+'，F1 '+num(f1)+'。严格匹配同时检查类别与字符区间。',
     ['实体类型','标准标注','规则预测'],expected.map(truth=>[truth[0],span(truth),
      predictions.filter(prediction=>prediction[0]===truth[0]).map(span).join('、')||'未抽到']));
   }},
  {id:'course-ranking',title:'课程推荐：召回和排序对照',category:data,
   description:'切换候选召回规则与排序权重，现场计算 Recall@2 和 NDCG@2。',
   nodes:['rec-retrieval','rec-ranking','rec-evaluation'],controls:[
    ['召回方式',[[0,'热门度'],[1,'个性化相似度']],0],['排序目标',[[0,'偏热门'],[1,'偏个性化']],1]
   ],run(retrieval,ranking){
    const courses=[['通用办公',9,2,0],['机器学习基础',8,8,1],['Python 速查',7,5,0],
     ['机器人入门',3,9,2],['摄影构图',6,1,0],['图神经网络',2,7,1]];
    const candidates=[...courses].sort((a,b)=>b[retrieval+1]-a[retrieval+1]).slice(0,3);
    const weight=ranking?0.8:0.2,score=c=>c[1]*(1-weight)+c[2]*weight;
    const top=candidates.sort((a,b)=>score(b)-score(a)).slice(0,2);
    const dcg=top.reduce((s,c,i)=>s+(2**c[3]-1)/Math.log2(i+2),0);
    return result('留出的教学相关性独立于排序分数。Recall@2 = '+num(top.filter(c=>c[3]>0).length/3)+
     '，NDCG@2 = '+num(dcg/(3+1/Math.log2(3)))+'。先召回 3 个候选，再显示前 2 名。',
     ['课程','召回分','排序分','留出相关性'],top.map(c=>[c[0],c[retrieval+1],num(score(c),1),c[3]]));
   }},
  {id:'neighbor-aggregation',title:'图消息传递：新增一条边改变谁',category:data,
   description:'从标量节点特征出发，同步计算邻居平均并检查信息传播跳数。',
   nodes:['graph-messages','graph-links','gcn'],controls:[
    ['图结构',[[0,'链 A—B—C—D'],[1,'增加边 A—D']],0],['传播层数',[[1,'1 层'],[2,'2 层'],[4,'4 层']],1]
   ],run(edge,layers){
    const graph=[[1],[0,2],[1,3],[2]], initial=[1,0,0,0],history=[initial];
    if(edge){graph[0].push(3);graph[3].push(0);}
    for(let i=0;i<layers;i++){
     const prev=history.at(-1);
     history.push(graph.map((neighbors,v)=>mean([prev[v],...neighbors.map(u=>prev[u])])));
    }
    return result('每层同时使用上一层的值，按自身与邻居做平均。只改变一条边，观察 D 收到 A 的信息需要几步。',
     ['层','A','B','C','D'],history.map((row,i)=>[i,...row.map(x=>num(x))]));
   }},
  {id:'seasonal-forecast',title:'预约量预测：滚动回测与季节基线',category:data,
   description:'按时间切分模拟预约量，对比朴素法与每周季节性基线的回测误差。',
   nodes:['rolling-eval','forecast-baseline','ts-residual'],controls:[
    ['数据场景',[[0,'每周规律稳定'],[1,'后两周模式变化']],0],['预测步长',[[1,'未来 1 天'],[3,'未来 3 天'],[7,'未来 7 天']],1]
   ],run(shift,horizon){
    const ys=Array.from({length:56},(_,i)=>60+Math.floor(i/7)+([0,3,5,1,-3,12,16][i%7])*(shift&&i>=42?-1:1)+(i*13%7-3));
    const actual=[],naive=[],seasonal=[];
    for(let cutoff=27;cutoff+horizon<ys.length;cutoff++){
     const t=cutoff+horizon;
     actual.push([t+1,ys[t]]);naive.push([t+1,ys[cutoff]]);seasonal.push([t+1,ys[t-7]]);
    }
    const mae=pred=>num(mean(pred.map(([,v],i)=>Math.abs(v-actual[i][1]))));
    return result('第 28 天开始发布预测。所有输入都取自当时已观测到的日期，误差按相同目标日计算。',
     ['基线','回测点数','MAE'],[['最后观测值',actual.length,mae(naive)],['上周同日',actual.length,mae(seasonal)]],
     line('目标日预约量与回测预测',[['真实值',actual],['最后观测值',naive],['上周同日',seasonal]],'日','预约量'));
   }},
  {id:'causal-strata',title:'辅导效果：汇总与分层为什么反转',category:data,
   description:'改变两个基础组的参与比例，比较原始差异和同权重标准化差异。',
   nodes:['causal-dag','causal-effect','ab-design'],controls:[
    ['参与分布',[[0,'高基础组更常参加'],[1,'各组参与率相同'],[2,'低基础组更常参加']],0]
   ],run(scenario){
    const high=[90,50,10][scenario], low=100-high;
    const attend=(high*88+low*58)/100,control=((100-high)*90+(100-low)*60)/100;
    return result('模拟数据的汇总差异为 '+num(attend-control,1)+' 分。按总体各占一半标准化后，差异为 −2.0 分。',
     ['组别','参加人数','参加均分','未参加人数','未参加均分'],[
      ['高基础',high,88,100-high,90],['低基础',low,58,100-low,60],['汇总',100,num(attend,1),100,num(control,1)]]);
   }},
  {id:'constraint-schedule',title:'三项任务排程：约束与最优分配',category:data,
   description:'枚举可行分配，比较省总工时与最早完工的方案。',
   nodes:['symbolic-planning','combinatorial-opt','multiagent-coordination'],controls:[
    ['可用性变动',[[0,'所有人都可做三项'],[1,'小林无法值班'],[2,'这次值班无人可接']],0],
    ['优化目标',[[0,'总工时最少'],[1,'并行完工最早']],0]
   ],run(block,objective=0){
    const costs=[[18,8,6],[9,16,8],[8,7,13]], names=['小林','小雨','小陈'],outcomes=[];
    for(let a=0;a<3;a++)for(let b=0;b<3;b++){
     if(a===b)continue;
     const c=3-a-b;
     if(block===2||block===1&&c===0)continue;
     const durations=[costs[a][0],costs[b][1],costs[c][2]];
     outcomes.push([a,b,c,durations.reduce((sum,t)=>sum+t,0),Math.max(...durations)]);
    }
    outcomes.sort((a,b)=>a[3+objective]-b[3+objective] || a[4-objective]-b[4-objective]);
    return result(outcomes.length?'三人同时开工，各做一项。总工时取和，完工时间取最大值。':'在既定约束下无可行方案。',
     ['资料录入','设备检查','值班','总工时（人分钟）','并行完工（分钟）'],
     outcomes.map(([a,b,c,total,finish])=>[names[a],names[b],names[c],total,finish]));
   }},
  {id:'edge-quantization',title:'端侧量化：离群值与 4 位误差',category:'AI 工程与科学计算',
   description:'比较完整范围与截断校准，观察小数值误差和离群值裁剪。',
   nodes:['edge-inference','quant','serve'],controls:[
    ['校准范围',[[1,'±1'],[3,'±3'],[10,'±10']],10]
   ],run(range){
    const s=range/7, xs=[-0.86,-0.25,0.13,0.48,0.95,10];
    const rows=xs.map(x=>{const q=clamp(Math.round(x/s),-7,7);return [x,q,q*s,Math.abs(x-q*s)];});
    return result('示例使用对称整数区间 −7 到 7，步长是 '+num(s)+'。观察典型数值的误差以及尾部值被裁剪的程度。',
     ['原值','量化整数','反量化','绝对误差'],rows.map(([x,q,r,e])=>[x,q,num(r),num(e)]));
   }},
  {id:'heat-grid',title:'热扩散：用数值基线检验稳定性',category:'AI 工程与科学计算',
   description:'计算一维热方程显式差分，比较稳定步长与振荡发散的预警信号。',
   nodes:['physics-baselines','physics-informed','operator-learning'],controls:[
    ['扩散系数比 r',[[0.2,'0.2'],[0.5,'0.5'],[0.65,'0.65']],0.2]
   ],run(r){
    const initial=Array.from({length:31},(_,i)=>i===15?1:0),series=[initial];let state=initial;
    for(let n=1;n<=20;n++){
     const prev=state;
     state=prev.map((v,i)=>i===0||i===prev.length-1?0:v+r*(prev[i-1]-2*v+prev[i+1]));
     if(n===5||n===20)series.push(state);
    }
    return result('边界温度固定为 0，中央初始温度为 1。r 大于 0.5 时，此显式离散会出现非物理振荡。',
     ['时间步','最低温度','最高温度'],series.map((values,i)=>[[0,5,20][i],num(Math.min(...values)),num(Math.max(...values))]),
     line('温度分布随时间变化',series.map((values,i)=>['步数 '+[0,5,20][i],dots(values)]),'空间格点','温度'));
   }}
 ];

 function draw(canvas,plot){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  ctx.fillStyle='#0c1c29';ctx.fillRect(0,0,w,h);
  if(plot.grid){
   const {width,height,walls,path,start,goal}=plot.grid;
   const cell=Math.min((w-18)/width,(h-18)/height),ox=(w-width*cell)/2,oy=(h-height*cell)/2;
   for(let i=0;i<width*height;i++){
    ctx.fillStyle=walls.has(i)?'#71839c':path.includes(i)?'#82dbcb':'#172f43';
    if(i===start)ctx.fillStyle='#e9bd68';
    if(i===goal)ctx.fillStyle='#da9fe5';
    ctx.fillRect(ox+i%width*cell,oy+Math.floor(i/width)*cell,cell-2,cell-2);
   }
   return;
  }
  const points=plot.series.flatMap(([,coords])=>coords);
  let loX=Math.min(...points.map(p=>p[0])),hiX=Math.max(...points.map(p=>p[0]));
  let loY=Math.min(...points.map(p=>p[1])),hiY=Math.max(...points.map(p=>p[1]));
  if(loX===hiX){loX-=1;hiX+=1;}
  if(loY===hiY){loY-=1;hiY+=1;}
  const xy=([x,y])=>[58+((x-loX)/(hiX-loX))*(w-91),h-45-((y-loY)/(hiY-loY))*(h-76)];
  ctx.font='16px sans-serif';ctx.fillStyle='#e2eaf2';ctx.textAlign='left';
  ctx.fillText(plot.yLabel,12,21);ctx.textAlign='center';
  ctx.fillText(plot.xLabel,w/2,h-5);
  for(let i=0;i<=4;i++){
   const ratio=i/4,px=58+ratio*(w-91),py=h-45-ratio*(h-76);
   ctx.strokeStyle='#45637b';ctx.lineWidth=1;ctx.setLineDash([]);
   ctx.beginPath();ctx.moveTo(58,py);ctx.lineTo(w-33,py);ctx.stroke();
   ctx.textAlign='right';ctx.fillText(num(loY+ratio*(hiY-loY),1),52,py+5);
   ctx.textAlign='center';ctx.fillText(num(loX+ratio*(hiX-loX),1),px,h-24);
  }
  plot.series.forEach(([,data],i)=>{
   ctx.strokeStyle=ctx.fillStyle=['#e9bd68','#82dbcb','#d7a6ed'][i];
   ctx.lineWidth=3;ctx.setLineDash([[],[8,4],[2,4]][i]);
   ctx.beginPath();
   data.forEach((point,j)=>{const [x,y]=xy(point);if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
   ctx.stroke();
   if(data.length<=4)for(const point of data){
    const [x,y]=xy(point);ctx.beginPath();ctx.arc(x,y,5,0,2*pi);ctx.fill();
   }
  });
 }

 const selections=new Map();
 function mount(host,id){
  const project=cases.find(item=>item.id===id);
  host.innerHTML='<section class="vp-root" data-direction-project="'+esc(project.id)+'" aria-label="参数对照实验"><div class="vp-controls">'+
   project.controls.map(([label,choices,initial],i)=>'<label>'+esc(label)+'<select data-direction-control>'+
    choices.map(([value,text])=>'<option value="'+value+'"'+(value===(selections.get(id)?.[i]??initial)?' selected':'')+'>'+esc(text)+'</option>').join('')+
    '</select></label>').join('')+'</div><p class="vp-metrics" data-direction-summary role="status"></p><div data-direction-evidence></div></section>';
  const inputs=[...host.querySelectorAll('[data-direction-control]')];
  const evidence=host.querySelector('[data-direction-evidence]');
  function update(){
   const parameters=inputs.map(select=>Number(select.value));
   selections.set(id,parameters);
   const {summary,columns,rows,plot,examples}=project.run(...parameters);
   const showExamples=evidence.querySelector('details')?.open;
   host.querySelector('[data-direction-summary]').textContent=summary;
   const table='<div class="vp-table" tabindex="0" role="region" aria-label="计算结果"><table><caption>计算结果</caption><thead><tr>'+
    columns.map(col=>'<th scope="col">'+esc(col)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
   const legend=plot?.grid?'黄色起点 · 紫色终点 · 青色路径 · 灰色墙体':
    plot?.series.map(([label],i)=>['黄色实线','青色虚线','紫色点线'][i]+' '+label).join(' · ');
   const calculations=examples?'<details class="vp-calculations"'+(showExamples?' open':'')+
    '><summary>查看得分怎么算</summary><ul>'+examples.map(example=>'<li>'+esc(example)+'</li>').join('')+'</ul></details>':'';
   evidence.innerHTML=(plot?'<figure><canvas role="img" aria-label="'+esc(plot.label)+'" width="640" height="320" style="display:block;width:100%;height:auto"></canvas><figcaption>'+
    esc(plot.label)+' · '+esc(legend)+'</figcaption></figure>':'')+table+calculations;
   if(plot)draw(evidence.querySelector('canvas'),plot);
  }
  inputs.forEach(input=>input.onchange=update);
  update();
 }
 window.DirectionLabs={cases,mount};
})();
