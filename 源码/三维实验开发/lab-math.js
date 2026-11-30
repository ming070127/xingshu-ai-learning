/* 纯数值实现；无 DOM、网络或依赖。浏览器与 Node 验证使用同一份代码。 */
(function(root){
'use strict';
function rng(seed=1){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function normal(r){return Math.sqrt(-2*Math.log(Math.max(1e-12,r())))*Math.cos(2*Math.PI*r());}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function regressionData(seed=7,noise=.35,n=48){const r=rng(seed);return Array.from({length:n},(_,i)=>{const x=-2+4*i/(n-1);return{x,y:.95*x+.35+normal(r)*noise};});}
function regressionLoss(data,w,b,lambda=0){return mean(data.map(p=>(w*p.x+b-p.y)**2))+lambda*w*w;}
function regressionOptimal(data,lambda=0){const mx=mean(data.map(p=>p.x)),my=mean(data.map(p=>p.y));let xx=0,xy=0;for(const p of data){xx+=(p.x-mx)**2;xy+=(p.x-mx)*(p.y-my);}const denominator=xx+data.length*lambda,w=denominator>1e-14?xy/denominator:0;return{w,b:my-w*mx};}
function regressionStep(data,state,eta,lambda=0){let gw=0,gb=0;for(const p of data){const e=state.w*p.x+state.b-p.y;gw+=2*p.x*e/data.length;gb+=2*e/data.length;}return{w:state.w-eta*(gw+2*lambda*state.w),b:state.b-eta*gb};}
const optimizerNames={gd:'梯度下降',sgd:'随机梯度下降',momentum:'动量法',nesterov:'Nesterov',adagrad:'AdaGrad',rmsprop:'RMSProp',adam:'Adam',adamw:'AdamW'};
function hessian(curvature=8){const c=Math.cos(.48),s=Math.sin(.48);return[[c*c+curvature*s*s,(1-curvature)*c*s],[(1-curvature)*c*s,s*s+curvature*c*c]];}
function optGradient(pos,p={},sample=-1){const h=hessian(p.curvature||8);let dx=pos[0]-1.2,dy=pos[1]+.65;if(sample>=0){const r=rng(173+Math.floor(sample/2)*419),sign=sample%2?1:-1;dx-=sign*normal(r)*(p.noise??.3);dy-=sign*normal(r)*(p.noise??.3);}return[h[0][0]*dx+h[0][1]*dy,h[1][0]*dx+h[1][1]*dy];}
function optLoss(pos,p={}){const d=[pos[0]-1.2,pos[1]+.65],g=optGradient(pos,p);return.5*(d[0]*g[0]+d[1]*g[1]);}
function optimizerState(method,p={}){return{method,pos:[p.startX??-2.8,p.startY??2.4],m:[0,0],v:[0,0],t:0,path:[[p.startX??-2.8,p.startY??2.4]],losses:[],diverged:false};}
function optimizerStep(s,p={}){
 if(s.diverged)return s;const eta=p.eta??.1,beta=p.beta??.9,beta2=.99,eps=1e-8,t=s.t+1,old=[...s.pos];let point=old;
 if(s.method==='nesterov')point=old.map((v,j)=>v-eta*beta*s.m[j]);
 const sample=s.method==='sgd'?Math.floor(rng((p.seed||7)*71+t*119)()*24):-1,g=optGradient(point,p,sample);
 for(let j=0;j<2;j++){
  if(s.method==='gd'||s.method==='sgd')s.pos[j]-=eta*g[j];
  else if(s.method==='momentum'||s.method==='nesterov'){s.m[j]=beta*s.m[j]+g[j];s.pos[j]-=eta*s.m[j];}
  else if(s.method==='adagrad'){s.v[j]+=g[j]*g[j];s.pos[j]-=eta*g[j]/(Math.sqrt(s.v[j])+eps);}
  else if(s.method==='rmsprop'){s.v[j]=.95*s.v[j]+.05*g[j]*g[j];s.pos[j]-=eta*g[j]/(Math.sqrt(s.v[j])+eps);}
  else{const b1=.9;s.m[j]=b1*s.m[j]+(1-b1)*g[j];s.v[j]=beta2*s.v[j]+(1-beta2)*g[j]*g[j];const update=eta*(s.m[j]/(1-b1**t))/(Math.sqrt(s.v[j]/(1-beta2**t))+eps);s.pos[j]=old[j]-update-(s.method==='adamw'?eta*(p.decay??.1)*old[j]:0);}
 }
 s.t=t;s.diverged=s.pos.some(v=>!Number.isFinite(v)||Math.abs(v)>40);if(!s.diverged)s.path.push([...s.pos]);s.losses.push(s.diverged?null:optLoss(s.pos,p));return s;
}
function clusterData(seed=7,spread=.4,n=75){const r=rng(seed),centers=[[-1.45,-.65],[1.1,-.9],[.05,1.2]];return Array.from({length:n},(_,i)=>{const c=centers[i%3];return{x:c[0]+normal(r)*spread,y:c[1]+normal(r)*spread};});}
function kmeansInit(data,k=3,seed=7,mode='spread'){const r=rng(seed),centers=[{...data[Math.floor(r()*data.length)]}];while(centers.length<k){const chosen=mode==='random'?data[Math.floor(r()*data.length)]:data.reduce((best,p)=>Math.min(...centers.map(c=>dist2(c,p)))>Math.min(...centers.map(c=>dist2(c,best)))?p:best,data[0]);centers.push({...chosen});}return{centers,labels:data.map(()=>-1),phase:'assign',iteration:0,steps:0,converged:false,loss:null,history:[]};}
function clusterSSE(data,s){return data.reduce((sum,p,i)=>sum+(s.labels[i]<0?0:dist2(p,s.centers[s.labels[i]])),0);}
function kmeansStep(data,s){
 if(s.converged)return s;
 if(s.phase==='assign'){const old=s.labels;s.labels=data.map(p=>s.centers.reduce((best,c,j)=>dist2(p,c)<dist2(p,s.centers[best])?j:best,0));s.converged=s.iteration>0&&s.labels.every((v,i)=>v===old[i]);s.phase='update';}
 else{s.centers=s.centers.map((c,j)=>{const members=data.filter((_,i)=>s.labels[i]===j);return members.length?{x:mean(members.map(p=>p.x)),y:mean(members.map(p=>p.y))}:c;});s.iteration++;s.phase='assign';}
 s.loss=clusterSSE(data,s);s.steps++;s.history.push(s.loss);return s;
}
function classificationData(seed=7,noise=.08,shape='wave',n=100){const r=rng(seed);return Array.from({length:n},(_,i)=>{const x=(r()*2-1)*2.3,y=(r()*2-1)*2.3;let label=shape==='rings'?+(x*x+y*y>2.1):shape==='xor'?+(x*y>0):+(y>Math.sin(1.7*x));if(r()<noise)label=1-label;return{x,y,label,test:i%4===0};});}
function knnPredict(data,q,k=5,metric='euclidean',weighted=false){
 const near=data.map((p,i)=>({i,p,d:metric==='manhattan'?Math.abs(q.x-p.x)+Math.abs(q.y-p.y):Math.sqrt(dist2(q,p))})).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,k),exact=near.filter(n=>n.d<1e-12),used=weighted&&exact.length?exact:near;const votes=[0,0];for(const n of used)votes[n.p.label]+=weighted?(exact.length?1:1/Math.max(n.d,1e-12)):1;return{label:votes[1]>votes[0]?1:0,prob:votes[1]/(votes[0]+votes[1]),near,votes};
}
function gini(labels){if(!labels.length)return 0;const p=mean(labels);return 2*p*(1-p);}
function fitTree(data,maxDepth=3,minLeaf=3){let id=0;function grow(points,depth,bounds){const ones=points.filter(p=>p.label===1).length,node={id:id++,depth,n:points.length,prob:ones/points.length,label:+(ones>points.length/2),bounds,impurity:gini(points.map(p=>p.label))};if(depth>=maxDepth||node.impurity===0||points.length<minLeaf*2)return node;let best=null;for(const f of ['x','y']){const values=[...new Set(points.map(p=>p[f]))].sort((a,b)=>a-b);for(let i=1;i<values.length;i++){const threshold=(values[i-1]+values[i])/2,left=points.filter(p=>p[f]<threshold),right=points.filter(p=>p[f]>=threshold);if(left.length<minLeaf||right.length<minLeaf)continue;const cost=(left.length*gini(left.map(p=>p.label))+right.length*gini(right.map(p=>p.label)))/points.length;if(!best||cost<best.cost-1e-12)best={f,threshold,left,right,cost};}}if(!best||node.impurity-best.cost<1e-12)return node;node.feature=best.f;node.threshold=best.threshold;node.gain=node.impurity-best.cost;const lb={...bounds},rb={...bounds};if(best.f==='x'){lb.xmax=best.threshold;rb.xmin=best.threshold;}else{lb.ymax=best.threshold;rb.ymin=best.threshold;}node.left=grow(best.left,depth+1,lb);node.right=grow(best.right,depth+1,rb);return node;}return grow(data,0,{xmin:-2.5,xmax:2.5,ymin:-2.5,ymax:2.5});}
function treePredict(node,q){while(node.feature)node=q[node.feature]<node.threshold?node.left:node.right;return node.label;}
function treeNodes(node){return[node,...(node.left?treeNodes(node.left):[]),...(node.right?treeNodes(node.right):[])];}
function accuracy(data,predict){return data.filter(p=>predict(p)===p.label).length/data.length;}
function pcaData(seed=7,angle=35,minor=.35,n=65){const r=rng(seed),a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return Array.from({length:n},()=>{const u=normal(r)*1.3,v=normal(r)*minor;return{x:c*u-s*v+.2,y:s*u+c*v-.1};});}
function pca(data,dims=1){const mx=mean(data.map(p=>p.x)),my=mean(data.map(p=>p.y)),n=data.length;let xx=0,xy=0,yy=0;for(const p of data){xx+=(p.x-mx)**2;xy+=(p.x-mx)*(p.y-my);yy+=(p.y-my)**2;}xx/=n-1;xy/=n-1;yy/=n-1;const angle=.5*Math.atan2(2*xy,xx-yy),v1={x:Math.cos(angle),y:Math.sin(angle)},v2={x:-Math.sin(angle),y:Math.cos(angle)},d=Math.sqrt((xx-yy)**2+4*xy*xy),values=[(xx+yy+d)/2,Math.max(0,(xx+yy-d)/2)],reconstructed=data.map(p=>{const u=(p.x-mx)*v1.x+(p.y-my)*v1.y,v=(p.x-mx)*v2.x+(p.y-my)*v2.y;return{x:mx+u*v1.x+(dims===2?v*v2.x:0),y:my+u*v1.y+(dims===2?v*v2.y:0),u,v};});return{mean:{x:mx,y:my},covariance:[[xx,xy],[xy,yy]],vectors:[v1,v2],values,reconstructed,ratio:dims===2?1:values[0]/(values[0]+values[1]),error:mean(data.map((p,i)=>dist2(p,reconstructed[i])))};}
function attention(q,keys,values,{temperature=1,causal=false,index=3}={}){const scores=keys.map((k,j)=>causal&&j>index?-Infinity:(q[0]*k[0]+q[1]*k[1])/Math.sqrt(2)/temperature),max=Math.max(...scores),exp=scores.map(s=>s===-Infinity?0:Math.exp(s-max)),sum=exp.reduce((a,b)=>a+b,0),weights=exp.map(v=>v/sum),output=[0,1].map(d=>weights.reduce((s,w,i)=>s+w*values[i][d],0));return{scores,weights,output};}
const api={rng,normal,mean,dist2,regressionData,regressionLoss,regressionOptimal,regressionStep,optimizerNames,hessian,optGradient,optLoss,optimizerState,optimizerStep,clusterData,kmeansInit,kmeansStep,clusterSSE,classificationData,knnPredict,gini,fitTree,treePredict,treeNodes,accuracy,pcaData,pca,attention};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LabMath=api;
})(typeof window!=='undefined'?window:globalThis);
