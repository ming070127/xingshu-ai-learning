/* Local-only star layers. Independent of the scientific scene and its light sources. */
(function(root){
'use strict';
const lab=document.getElementById('algorithmLab'),picker=lab.querySelector('.experience-picker');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=!reduced.matches,frame=0,frames=0,lastTime=0,dirty=true,visible=true;
const pointer={x:0,y:0},layers=[];
function layer(host,name,count){
 const canvas=document.createElement('canvas');canvas.className=name;canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
 const item={canvas,context:canvas.getContext('2d'),stars:[],width:0,height:0,count};
 let seed=name.length*1827;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<count;i++)item.stars.push({x:random(),y:random(),r:.45+random()*.85,a:.16+random()*.48,phase:random()*6.28,depth:.3+random()*.7});
 layers.push(item);new ResizeObserver(()=>{resize(item);dirty=true;schedule();}).observe(host);resize(item);return item;
}
function resize(item){const r=item.canvas.parentElement.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);item.width=r.width;item.height=r.height;item.canvas.width=Math.max(1,Math.round(r.width*dpr));item.canvas.height=Math.max(1,Math.round(r.height*dpr));item.context.setTransform(dpr,0,0,dpr,0,0);}
function draw(item,time){
 const g=item.context,w=item.width,h=item.height;if(!w||!h)return;g.clearRect(0,0,w,h);
 for(let i=0;i<item.stars.length;i++){
  const star=item.stars[i],twinkle=enabled?.74+.26*Math.sin(time*.00042+star.phase):.82;
  const x=star.x*w+(enabled?pointer.x*star.depth*5:0),y=star.y*h+(enabled?pointer.y*star.depth*4:0);
  g.globalAlpha=star.a*twinkle;g.fillStyle=i%9===0?'#c4d9f8':'#e5e8eb';g.beginPath();g.arc(x,y,star.r,0,Math.PI*2);g.fill();
  if(star.r>1.16&&i%7===0){g.globalAlpha=star.a*twinkle*.34;g.strokeStyle='#edf1f7';g.lineWidth=.6;g.beginPath();g.moveTo(x-3,y);g.lineTo(x+3,y);g.moveTo(x,y-3);g.lineTo(x,y+3);g.stroke();}
 }
 if(enabled&&item.canvas.classList.contains('stellar-stage')){
  const phase=(time%14000)/1100;
  if(phase<1){const x=w*(.12+phase*.25),y=h*(.10+phase*.16),tail=Math.min(66,w*.14),fade=Math.sin(phase*Math.PI)*.42;
   const trail=g.createLinearGradient(x-tail,y-tail*.43,x,y);trail.addColorStop(0,'rgba(209,224,244,0)');trail.addColorStop(1,'rgba(209,224,244,'+fade+')');
   g.strokeStyle=trail;g.lineWidth=1;g.beginPath();g.moveTo(x-tail,y-tail*.43);g.lineTo(x,y);g.stroke();}
 }
 g.globalAlpha=1;
}
function active(){return !lab.hidden&&!document.hidden&&visible;}
function tick(time){frame=0;if(!active())return;if(dirty||time-lastTime>66){layers.forEach(l=>{if(!l.canvas.hidden)draw(l,time);});lastTime=time;dirty=false;frames++;}if(enabled)schedule();}
function schedule(){if(!frame&&active()&&(enabled||dirty))frame=requestAnimationFrame(tick);}
function refresh(){dirty=true;if(!active()&&frame){cancelAnimationFrame(frame);frame=0;}schedule();}
const button=document.createElement('button');button.id='stellarEffects';button.className='stellar-toggle';button.type='button';
button.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 2l1.6 4.4L14 8l-4.4 1.6L8 14l-1.6-4.4L2 8l4.4-1.6L8 2Zm7 9 .9 2.6 2.6.9-2.6.9L15 18l-.9-2.6-2.6-.9 2.6-.9L15 11Z"/></svg>';
picker.append(button);
function update(){button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',enabled?'暂停星空动效':'开启星空动效');button.title=enabled?'暂停星空动效':'开启星空动效';refresh();}
button.onclick=()=>{enabled=!enabled;update();};reduced.addEventListener('change',e=>{enabled=!e.matches;update();});
layer(lab,'stellar-backdrop',100);
let stage=null,workbench=null;
function decorate(){
 const host=lab.querySelector('.lab-plot-wrap');if(!stage&&host){stage=layer(host,'stellar-stage',76);installFrame(host);}
 const regression=lab.dataset.experiment==='regression';
 if(regression&&!workbench){
  workbench=layer(lab.querySelector('.lab-visual'),'stellar-workbench',145);
  layer(document.getElementById('regressionStudio'),'stellar-workbench',180);
 }
 if(workbench)workbench.canvas.hidden=!regression;
 decoratePanels();
 const play=document.getElementById('labPlay');play.dataset.playing=String(play.textContent.includes('暂停'));
 const regenerate=document.getElementById('labNew');regenerate.textContent='换数据';regenerate.title='生成另一组教学数据';
 const studio=document.getElementById('regJumpStudio');if(studio)studio.textContent='描点';
}
function decoratePanels(){
 const heading=lab.querySelector('.lab-chart-header'),process=lab.querySelector('.experience-process');
 if(heading&&!heading.closest('.lab-experiment-caption')){const caption=document.createElement('div');caption.className='lab-experiment-caption';heading.before(caption);caption.append(heading);if(process)caption.append(process);}
 const selectors=['.study-transport','.lab-experiment-caption','.experience-view-menu > summary','.lab-terrain-scale','.lab-scene-note','.lab-legend','.lab-settings','.reg-fit-preview','.reg-compare-switch','.reg-step-result','.reg-studio-head','.reg-pane','.reg-timeline','.reg-calculation','.study-guide','.lab-explanation'];
 for(const panel of lab.querySelectorAll(selectors.join(',')+',.study-references')){
  if(panel.querySelector(':scope > .panel-cosmos'))continue;
  panel.classList.add('cosmic-panel');const decoration=document.createElement('span');decoration.className='panel-cosmos';decoration.setAttribute('aria-hidden','true');
  const constellation='<svg viewBox="0 0 82 28" aria-hidden="true"><path d="M2 20l18-9 15 7 17-13 27 4"/><circle cx="2" cy="20" r="1.3"/><circle cx="20" cy="11" r="1.6"/><circle cx="35" cy="18" r="1.1"/><circle cx="52" cy="5" r="1.8"/><circle cx="79" cy="9" r="1.1"/></svg>';
  decoration.innerHTML=constellation+constellation;panel.append(decoration);
 }
}
function installFrame(host){
 const frame=document.createElement('div');frame.className='galactic-frame';frame.setAttribute('aria-hidden','true');
 frame.innerHTML='<svg viewBox="0 0 1000 560" preserveAspectRatio="none"><path class="frame-rule" d="M12 46V12h76M912 12h76v34M12 514v34h76M912 548h76v-34M148 8H430m140 0h282M148 552h282m140 0h282"/><path class="frame-constellation" d="M18 84l20-25 29 15 22-39 33 16M978 120l-24-30-18-40-30 13-23-32M20 440l26 34 31-9 25 40 22-11M978 448l-21 38-30-8-20 41-34-13"/><g class="frame-star"><circle cx="18" cy="84" r="1.5"/><circle cx="38" cy="59" r="2"/><circle cx="67" cy="74" r="1.4"/><circle cx="89" cy="35" r="2.3"/><circle cx="122" cy="51" r="1.5"/><circle cx="978" cy="120" r="1.4"/><circle cx="954" cy="90" r="1.8"/><circle cx="936" cy="50" r="2.2"/><circle cx="906" cy="63" r="1.4"/><circle cx="883" cy="31" r="1.6"/><circle cx="20" cy="440" r="1.4"/><circle cx="46" cy="474" r="1.7"/><circle cx="77" cy="465" r="2"/><circle cx="102" cy="505" r="1.5"/><circle cx="124" cy="494" r="1.2"/><circle cx="978" cy="448" r="1.2"/><circle cx="957" cy="486" r="1.7"/><circle cx="927" cy="478" r="2.2"/><circle cx="907" cy="519" r="1.4"/><circle cx="873" cy="506" r="1.5"/></g><path class="frame-diamond" d="M500 3l5 5-5 5-5-5zM500 547l5 5-5 5-5-5zM8 270l5 10-5 10-5-10zM992 270l5 10-5 10-5-10z"/></svg>';
 host.append(frame);
}
const previous=root.onExperienceRender;root.onExperienceRender=c=>{previous?.(c);decorate();refresh();};
new MutationObserver(()=>{decorate();}).observe(document.getElementById('labPlay'),{childList:true});
new MutationObserver(refresh).observe(lab,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',refresh);
if('IntersectionObserver'in root)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;refresh();}).observe(lab);
lab.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!enabled)return;pointer.x=Math.max(-1,Math.min(1,e.clientX/innerWidth*2-1));pointer.y=Math.max(-1,Math.min(1,e.clientY/innerHeight*2-1));},{passive:true});
lab.addEventListener('pointerleave',()=>{pointer.x=pointer.y=0;},{passive:true});
decorate();update();
root.StellarSky={setEnabled(value){enabled=!!value;update();},getState:()=>({enabled,frames,scheduled:!!frame,layers:layers.length,reducedMotion:reduced.matches})};
})(window);
