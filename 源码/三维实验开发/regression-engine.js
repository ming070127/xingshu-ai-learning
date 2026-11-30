/* Batch gradient descent on the displayed MSE + lambda*w*w objective. */
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('./lab-math.js'):root.LabMath;
function inspect(data,model,lambda=0){
 const n=data.length;let gw=2*lambda*model.w,gb=0;
 const samples=data.map(p=>{const prediction=model.w*p.x+model.b,error=prediction-p.y;gw+=2*p.x*error/n;gb+=2*error/n;return{...p,prediction,error};});
 const loss=M.regressionLoss(data,model.w,model.b,lambda),mx=M.mean(data.map(p=>p.x)),xx=M.mean(data.map(p=>p.x*p.x));
 const a=2*(xx+lambda),b=2*mx,d=2,maxEigen=(a+d+Math.hypot(a-d,2*b))/2;
 return{loss,gw,gb,samples,maxEigen,stableEta:2/maxEigen};
}
function snapshot(c){return{t:c.t,w:c.model.w,b:c.model.b,...inspect(c.data,c.model,c.p.lambda),diverged:!!c.diverged};}
function reset(c){c.t=0;c.diverged=false;c.model={w:c.p.startW,b:c.p.startB};c.timeline=[snapshot(c)];c.historyIndex=0;c.losses=[c.timeline[0].loss];c.lastTransition=null;}
function advance(c){
 if(c.diverged)return;
 // Continuing from a historical state explicitly branches the trajectory.
 c.timeline=c.timeline.slice(0,c.historyIndex+1);c.losses=c.losses.slice(0,c.historyIndex+1);
 const before=snapshot(c),next=M.regressionStep(c.data,c.model,c.p.eta,c.p.lambda),loss=M.regressionLoss(c.data,next.w,next.b,c.p.lambda);
 c.lastTransition={before,after:{...next,loss},eta:c.p.eta};
 if(!Number.isFinite(loss)||Math.abs(next.w)>50||Math.abs(next.b)>50){c.diverged=true;c.lastTransition.rejected=true;return;}
 c.model=next;c.t++;c.timeline.push(snapshot(c));c.historyIndex=c.timeline.length-1;c.losses.push(loss);
}
function seek(c,index){index=Math.max(0,Math.min(c.timeline.length-1,index));const s=c.timeline[index];c.model={w:s.w,b:s.b};c.t=s.t;c.diverged=false;c.historyIndex=index;c.losses=c.timeline.slice(0,index+1).map(a=>a.loss);c.lastTransition=null;}
function setData(c,data){
 if(data.length<2||data.length>160||data.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>4||Math.abs(p.y)>6))throw Error('请保留2—160个点，x范围−4到4，y范围−6到6。');
 c.customData=data.map(p=>({x:p.x,y:p.y}));c.data=c.customData.map(p=>({...p}));reset(c);
}
const api={inspect,snapshot,reset,advance,seek,setData};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RegressionEngine=api;
})(typeof window!=='undefined'?window:globalThis);
