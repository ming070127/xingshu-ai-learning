/* Three.js 0.160.1: on-demand rendering, no external fetches. */
(function(root){
'use strict';
const T=root.THREE,M=root.LabMath,C=['#a5d9c6','#8dbbeb','#e5bd7c','#c7a6e9','#e5a2a9','#87d4de','#ccd18e','#b4badb'];
const old=root.LabRender,by=id=>document.getElementById(id),v=a=>new T.Vector3(...a);
let orthographic,activeCamera,viewMode='perspective';let renderer,scene,camera,group,canvas,key='',lastC=null,theta=.68,phi=1.0,radius=12,target=new T.Vector3(0,.9,0),rotationTimer=null,enabled=true,dragged=false,modelTemplate=null;
let orbit=new T.Quaternion();function resetOrbit(){orbit.setFromEuler(new T.Euler(phi-Math.PI/2,theta,0,'YXZ'));}function rotateOrbit(dx,dy){theta+=dx;phi+=dy;orbit.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),dx));orbit.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),dy));orbit.normalize();}resetOrbit();const mouse=new Map();let previousPinch=null;
function loadTemplate(){try{const bytes=Uint8Array.from(atob(root.LAB_MODEL_B64),c=>c.charCodeAt(0)),dv=new DataView(bytes.buffer),len=dv.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+len))),bin=28+len,node=json.nodes.find(n=>n.name.startsWith('Loss L')),p=json.meshes[node.mesh].primitives[0];function accessor(i){const a=json.accessors[i],b=json.bufferViews[a.bufferView],size=a.type==='VEC3'?3:1,read=a.componentType===5126?'getFloat32':a.componentType===5125?'getUint32':'getUint16',width=a.componentType===5123?2:4;return Array.from({length:a.count*size},(_,j)=>dv[read](bin+(b.byteOffset||0)+(a.byteOffset||0)+Math.floor(j/size)*(b.byteStride||size*width)+(j%size)*width,true));}modelTemplate={positions:accessor(p.attributes.POSITION),indices:accessor(p.indices)};}catch(e){console.warn('Model topology could not be read; procedural mesh used.',e.message);}}
function init(host){
 canvas=document.createElement('canvas');canvas.id='labThree';canvas.tabIndex=0;canvas.setAttribute('aria-label','三维算法实验：拖动旋转，滚轮缩放；方向键旋转，Home复位，Shift加上下箭头缩放。');
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
 host.append(canvas);scene=new T.Scene();camera=new T.PerspectiveCamera(40,1,.05,150);orthographic=new T.OrthographicCamera(-5,5,5,-5,.05,150);group=new T.Group();scene.add(group);scene.add(new T.HemisphereLight(0xe3edff,0x282040,1.4));const light=new T.DirectionalLight(0xfff4eb,2.2);light.position.set(-3,8,5);scene.add(light);const rim=new T.DirectionalLight(0x9d85ff,2.0);rim.position.set(5,3,-5);scene.add(rim);const fill=new T.DirectionalLight(0x69e2ed,.65);fill.position.set(-5,1,0);scene.add(fill);loadTemplate();
 // Observe visible containers: the original 2D plot is hidden in 3D mode.
 // Its observer cannot detect layout changes while display:none.
 let resizeFrame=0;
 const resizeScene=new ResizeObserver(()=>{if(resizeFrame)return;resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;if(lastC&&!by('algorithmLab').hidden)draw(lastC,by('labPlot'),by('labAux'));});});
 resizeScene.observe(host);resizeScene.observe(by('labAux').parentElement);
 const bar=document.createElement('div');bar.className='lab-view-tools';bar.innerHTML='<span class="lab-three-tag">三维计算视图</span><button id="labViewReset">复位视角</button><button id="labRotate" aria-pressed="false">自动旋转</button><button id="labZoomIn" aria-label="放大三维视图">＋</button><button id="labZoomOut" aria-label="缩小三维视图">−</button><label class="lab-projection-label">投影<select id="labProjection"><option value="perspective">三维透视</option><option value="top">俯视正投影（压平高度）</option><option value="front">正视正投影</option></select></label><button id="labShow2d">切换二维</button>';(host.closest('.reg-compare') || host).before(bar);
 const tip=document.createElement('p');tip.id='labSceneNote';tip.className='lab-scene-note';(host.closest('.reg-compare') || host).after(tip);
 by('labProjection').onchange=e=>{viewMode=e.target.value;render();};by('labViewReset').onclick=()=>{viewMode='perspective';by('labProjection').value=viewMode;theta=.68;phi=1.0;resetOrbit();radius=lastC?.key==='convolution'?16:lastC?.key==='optim'?13.4:lastC?.key==='regression'?13:10;render();};by('labZoomIn').onclick=()=>zoom(.85);by('labZoomOut').onclick=()=>zoom(1.18);
 by('labRotate').onclick=()=>{if(rotationTimer){clearInterval(rotationTimer);rotationTimer=null;}else{rotationTimer=setInterval(()=>{if(by('algorithmLab').hidden||document.hidden)return;rotateOrbit(.008,0);render();},50);}by('labRotate').setAttribute('aria-pressed',String(!!rotationTimer));by('labRotate').textContent=rotationTimer?'暂停旋转':'自动旋转';};
 by('labShow2d').onclick=()=>{enabled=!enabled;draw(lastC,by('labPlot'),by('labAux'));};
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));},{passive:false});
 canvas.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);mouse.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});dragged=false;});
 canvas.addEventListener('pointermove',e=>{const p=mouse.get(e.pointerId);if(!p)return;if(mouse.size===2){mouse.set(e.pointerId,{...p,x:e.clientX,y:e.clientY});const a=[...mouse.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(previousPinch)zoom(previousPinch/d);previousPinch=d;dragged=true;}else{const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.hypot(e.clientX-p.startX,e.clientY-p.startY)>4)dragged=true;if(viewMode!=='perspective'){viewMode='perspective';by('labProjection').value=viewMode;}if(!root.labPickMode)rotateOrbit(-dx*.008,-dy*.008);mouse.set(e.pointerId,{...p,x:e.clientX,y:e.clientY});render();}});
 function up(e){if(root.labPickMode&&!dragged&&mouse.size===1){const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),activeCamera||camera);root.onLabSurfacePick?.(ray.intersectObjects(group.children).find(h=>h.object.name==='lossSurface')?.point);}if(lastC?.key==='knn'&&!dragged&&mouse.size===1){const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),activeCamera||camera);const p=new T.Vector3();if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),p)){lastC.query={x:Math.max(-2.5,Math.min(2.5,p.x)),y:Math.max(-2.5,Math.min(2.5,p.z))};lastC.model=M.knnPredict(lastC.train,lastC.query,lastC.p.k,lastC.p.metric,lastC.p.weighted==='yes');root.atlasLabs.refresh();}}mouse.delete(e.pointerId);previousPinch=null;}
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',e=>{mouse.delete(e.pointerId);previousPinch=null;});
 canvas.addEventListener('keydown',e=>{if(e.key==='Home'){by('labViewReset').click();e.preventDefault();return;}const dirs={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]};if(dirs[e.key]){e.preventDefault();if(e.shiftKey&&['ArrowUp','ArrowDown'].includes(e.key))zoom(e.key==='ArrowUp'?.9:1.1);else{if(viewMode!=='perspective'){viewMode='perspective';by('labProjection').value=viewMode;}rotateOrbit(...dirs[e.key]);render();}}});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();by('labSceneNote').textContent='三维显示暂时中断。请关闭后重新打开页面；参数和数值仍可阅读。';});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&rotationTimer)by('labRotate').click();});new MutationObserver(()=>{if(by('algorithmLab').hidden&&rotationTimer)by('labRotate').click();}).observe(by('algorithmLab'),{attributes:true,attributeFilter:['hidden']});
}
function zoom(factor){radius=Math.max(4,Math.min(35,radius*factor));render();}
function render(){if(!renderer||by('algorithmLab').hidden)return;const r=canvas.parentElement.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const rr=radius*(w/h<1.15?1.4:1);camera.position.copy(new T.Vector3(0,0,rr).applyQuaternion(orbit).add(target));camera.up.copy(new T.Vector3(0,1,0).applyQuaternion(orbit));camera.lookAt(target);activeCamera=camera;if(viewMode!=='perspective'){const half=radius*.32;orthographic.left=-half*w/h;orthographic.right=half*w/h;orthographic.top=half;orthographic.bottom=-half;orthographic.up.set(0,viewMode==='top'?0:1,viewMode==='top'?-1:0);orthographic.position.set(0,viewMode==='top'?24:target.y,viewMode==='top'?0:24);orthographic.lookAt(target);orthographic.updateProjectionMatrix();activeCamera=orthographic;}// Keep labels readable as the camera moves; numeric ticks yield to axis names.
 const occupied=[];activeCamera.updateMatrixWorld();
 for(const o of group.children.filter(o=>o.isSprite).sort((a,b)=>b.userData.priority-a.userData.priority)){
  o.visible=root.labLabelsVisible!==false;if(!o.visible)continue;
  const center=o.position.clone().project(activeCamera);
  const screenHeight=activeCamera.isPerspectiveCamera?o.scale.y*h/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(.1,o.position.distanceTo(activeCamera.position))):o.scale.y*h/(orthographic.top-orthographic.bottom);
  const sw=screenHeight*o.scale.x/o.scale.y,sh=screenHeight;
  const cx=(center.x+1)*w/2,cy=(1-center.y)*h/2,rect=[cx-sw/2-3,cy-sh/2-3,cx+sw/2+3,cy+sh/2+3];
  if(center.z < -1||center.z>1||rect[0]<0||rect[2]>w||rect[1]<0||rect[3]>h||occupied.some(b=>rect[0]<b[2]&&rect[2]>b[0]&&rect[1]<b[3]&&rect[3]>b[1]))o.visible=false;
  else occupied.push(rect);
 }
 renderer.render(scene,activeCamera);}
function clear(){group.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose();}}});group.clear();}
function line(a,b,color='#6b8ca6',opacity=.65){const geo=new T.BufferGeometry().setFromPoints([v(a),v(b)]),mat=new T.LineBasicMaterial({color,transparent:true,opacity});group.add(new T.Line(geo,mat));}
function label(p,text,color='#d8e6f7',scale=1){const c=document.createElement('canvas'),g=c.getContext('2d');g.font='36px "Microsoft YaHei UI",sans-serif';c.width=Math.ceil(g.measureText(text).width)+26;c.height=64;g.font='36px "Microsoft YaHei UI",sans-serif';g.textAlign='center';g.fillStyle='rgba(24,23,44,.86)';g.beginPath();g.roundRect(0,3,c.width,58,12);g.fill();g.fillStyle=color;g.fillText(text,c.width/2,45);const tex=new T.CanvasTexture(c),mat=new T.SpriteMaterial({map:tex,transparent:true,depthTest:false}),sprite=new T.Sprite(mat);sprite.position.copy(v(p));const height=.65*Math.max(.4,scale);sprite.scale.set(height*c.width/c.height,height,1);sprite.renderOrder=5;sprite.userData.labelText=text;sprite.userData.priority=/^[−\-]?\d+$/.test(text)?0:1;group.add(sprite);}

function ball(p,color,r=.06){const mesh=new T.Mesh(new T.SphereGeometry(r,24,16),new T.MeshPhysicalMaterial({color,roughness:.2,metalness:.12,clearcoat:1,emissive:color,emissiveIntensity:.09}));mesh.position.copy(v(p));group.add(mesh);}
function boxes(list){const geo=new T.BoxGeometry(1,1,1);for(const o of list){const mesh=new T.Mesh(geo.clone(),new T.MeshStandardMaterial({color:o.color,transparent:true,opacity:o.opacity??.9,roughness:.5}));mesh.position.copy(v(o.p));mesh.scale.copy(v(o.size));group.add(mesh);}geo.dispose();}
function axes(names=['横轴 x','高度','纵轴 y'],range=3){for(let i=-Math.floor(range);i<=range;i++){line([-range,-.07,i],[range,-.07,i],'#9b92c2',.12);line([i,-.07,-range],[i,-.07,range],'#9b92c2',.12);}line([-range,0,0],[range,0,0],'#aaa4cd');line([0,0,-range],[0,0,range],'#aaa4cd');line([0,0,0],[0,3.1,0],'#a1b8ca');label([range+.15,.13,0],names[0],'#bfdfed',.65);label([0,3.35,0],names[1],'#bfdfed',.65);label([0,.13,range+.25],names[2],'#bfdfed',.65);for(const n of[-2,2]){label([n,-.25,0],String(n),'#a5b7cb',.28);label([0,-.25,n],String(n),'#a5b7cb',.28);}label([.2,2.05,0],'2','#a5b7cb',.28);}
function surface(fn,range=2.5,template=false){
 let geo;
 if(template&&modelTemplate){
  geo=new T.BufferGeometry();const p=modelTemplate.positions.slice();
  for(let j=0;j<p.length;j+=3)p[j+1]=fn(p[j],p[j+2]);
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(modelTemplate.indices);
 }else{
  geo=new T.PlaneGeometry(range*2,range*2,96,96);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,fn(p.getX(i),p.getZ(i)));
 }
 geo.computeVertexNormals();geo.computeBoundingBox();
 const p=geo.attributes.position,lo=geo.boundingBox.min.y,hi=geo.boundingBox.max.y,span=Math.max(.001,hi-lo),colors=[];
 const stops=['#63dfcf','#61c5e4','#6999e9','#a18be5','#d1a6e3'].map(c=>new T.Color(c));
 for(let i=0;i<p.count;i++){
  const t=Math.max(0,Math.min(.99999,(p.getY(i)-lo)/span))*4,k=Math.floor(t);
  const col=stops[k].clone().lerp(stops[k+1],t-k);colors.push(col.r,col.g,col.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const material=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,
  transparent:true,opacity:root.labSurfaceOpacity??.94,roughness:.32,metalness:.08,
  clearcoat:.75,clearcoatRoughness:.25,depthWrite:true});
 // Isoheight contours come from actual mesh height, with screen-space antialiasing.
 material.onBeforeCompile=shader=>{
  shader.uniforms.studyInterval={value:span/12};
  shader.vertexShader='varying float vStudyHeight;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStudyHeight=position.y;');
  shader.fragmentShader='varying float vStudyHeight;\nuniform float studyInterval;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\nfloat level=vStudyHeight/studyInterval;\nfloat edge=abs(fract(level+0.5)-0.5)/max(fwidth(level),0.0001);\nfloat band=1.0-smoothstep(0.35,1.15,edge);\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*0.52,band*0.48);');
 };
 const mesh=new T.Mesh(geo,material);mesh.name='lossSurface';group.add(mesh);
 // One contour around the real boundary instead of a coarse rectangular cage.
 const outline=[],z0=template?-3.6:-range,z1=template?3.2:range;
 for(let edge=0;edge<4;edge++)for(let i=0;i<=64;i++){
  const u=i/64,x=edge===0?-range+2*range*u:edge===1?range:edge===2?range-2*range*u:-range;
  const z=edge===0?z0:edge===1?z0+(z1-z0)*u:edge===2?z1:z1-(z1-z0)*u;
  outline.push(new T.Vector3(x,fn(x,z)+.008,z));
 }
 const border=new T.Line(new T.BufferGeometry().setFromPoints(outline),new T.LineBasicMaterial({color:'#d4d7ff',transparent:true,opacity:.42}));
 group.add(border);
}
function trail(points,color,width=.022){
 const visible=p=>p.every(Number.isFinite)&&p.every(v=>Math.abs(v)<12);if(points.some(p=>!visible(p))){let run=[];for(const p of points){if(visible(p))run.push(p);else{if(run.length>1)trail(run,color,width);run=[];}}if(run.length>1)trail(run,color,width);return;}const valid=points;if(valid.length<2)return;
 const positions=[],indices=[],sides=8;
 for(let i=0;i<valid.length;i++){
  const center=v(valid[i]),before=v(valid[Math.max(0,i-1)]),after=v(valid[Math.min(valid.length-1,i+1)]),direction=after.sub(before);
  if(direction.lengthSq()<1e-12)direction.set(1,0,0);direction.normalize();
  const normal=new T.Vector3().crossVectors(direction,Math.abs(direction.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
  const binormal=new T.Vector3().crossVectors(direction,normal).normalize();
  for(let j=0;j<sides;j++){
   const a=j/sides*Math.PI*2,point=center.clone().addScaledVector(normal,Math.cos(a)*width).addScaledVector(binormal,Math.sin(a)*width);
   positions.push(point.x,point.y,point.z);
   if(i){const n=i*sides+j,last=(i-1)*sides+j,next=i*sides+(j+1)%sides,prev=(i-1)*sides+(j+1)%sides;indices.push(last,n,next,last,next,prev);}
  }
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 group.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.28,metalness:.15,emissive:color,emissiveIntensity:.12})));
}

function specScene(s){axes(s.axis,s.range||3);if(s.surface)surface(s.surface,s.range||2.5);for(const p of s.points||[])if(p.p.every(Number.isFinite)&&p.p.every(v=>Math.abs(v)<60))ball(p.p,p.color,p.r);for(const e of s.segments||[])line(e.a,e.b,e.color,e.opacity??.65);boxes(s.boxes||[]);for(const l of s.labels||[])label(l.p,l.text,l.color,.55);return s.note||'拖动旋转、滚轮或双指缩放；方向键旋转，Home复位。';}
function baseScene(c){const p=c.p;let note='';
 if(c.key==='optim'){axes(['参数 x','0.025 × 损失 L','−参数 y'],4);surface((x,z)=>.025*M.optLoss([x,-z],p),4,true);for(const[k,s]of Object.entries(c.model)){if(p.compare!=='all'&&k!==p.method)continue;const color=C[Object.keys(c.model).indexOf(k)],path=s.path.map(a=>[a[0],.025*M.optLoss(a,p)+.04,-a[1]]);trail(path,color,k===p.method?.034:.017);const a=path.at(-1);if(a.every(q=>Math.abs(q)<12))ball(a,color,k===p.method?.11:.065);}ball([1.2,.05,.65],'#fff4c6',.11);label([1.2,.42,.65],'最小值 (1.2, −0.65)','#f5df9d',.7);note='曲面网格来自 Blender 导出的真实 GLB；高度=0.025L。学习率改变真实轨迹，陡峭程度重算曲面。x/y为两个参数，第三轴是损失，不是第三个参数；过大轨迹超出视域时见发散提示。';}
 if(c.key==='regression'){axes(['斜率 w','0.15 × 目标 L','截距 b'],3);surface((w,b)=>.15*M.regressionLoss(c.data,w,b,p.lambda),3);const path=(c.timeline||[]).slice(0,(c.historyIndex??0)+1);const points=path.map(a=>[a.w,.15*a.loss+.07,a.b]);trail(points,'#a78c69',.018);trail(points.slice(-2),'#ffe1a2',.041);const best=M.regressionOptimal(c.data,p.lambda);ball([best.w,.15*M.regressionLoss(c.data,best.w,best.b,p.lambda)+.06,best.b],C[0],.1);if(!c.diverged)ball([c.model.w,.15*M.regressionLoss(c.data,c.model.w,c.model.b,p.lambda)+.07,c.model.b],C[2],.13);note='横向两轴是斜率w与截距b，高度是当前样本上的正则目标0.15L。金球是当前参数，金线为已执行的优化轨迹，青球是解析最优点。下方样本图可描点，等高线可选起点；两图与此曲面使用相同目标。';}
 if(c.key==='kmeans'){axes(['特征 x₁','展示平面','特征 x₂']);c.data.forEach((q,i)=>{const j=c.model.labels[i];ball([q.x,0,q.y],j<0?'#b0bac9':C[j],.055);if(j>=0){const m=c.model.centers[j];line([q.x,0,q.y],[m.x,.04,m.y],C[j],.3);}});c.model.centers.forEach((q,i)=>{ball([q.x,.10,q.y],C[i],.13);label([q.x,.43,q.y],'C'+(i+1),C[i],.45);});note='当前基础实验的距离计算使用两个真实特征，样本位于水平面；没有虚构第三维。分配、中心和SSE实时重算，球体大小区分中心与样本。';}
 if(c.key==='knn'){axes(['特征 x₁','2 × 类1票占比','特征 x₂']);surface((x,z)=>2*M.knnPredict(c.train,{x,y:z},p.k,p.metric,p.weighted==='yes').prob,2.5);c.data.forEach(q=>ball([q.x,q.label*2+.06,q.y],q.label?C[3]:C[0],q.test?.028:.05));const q=c.query,y=c.model.prob*2;ball([q.x,y+.1,q.y],C[2],.12);for(const n of c.model.near)line([q.x,0,q.y],[n.p.x,0,n.p.y],C[2],.9);note='高度=2×类1邻居票占比（非校准概率），距离仍在两个输入特征上计算。点击底部平面移动查询点；拖动只旋转。';}
 if(c.key==='tree'){axes(['特征 x₁','2 × 叶内类1比例','特征 x₂']);const leaves=M.treeNodes(c.tree).filter(n=>!n.feature);boxes(leaves.map(n=>{const b=n.bounds,h=.03+2*n.prob;return{p:[(b.xmin+b.xmax)/2,h/2,(b.ymin+b.ymax)/2],size:[b.xmax-b.xmin-.015,h,b.ymax-b.ymin-.015],color:n.label?C[3]:C[0],opacity:.55};}));c.data.forEach(q=>ball([q.x,2*q.label+.09,q.y],q.label?C[3]:C[0],q.test?.028:.05));note='每块底面对应树的一个真实叶区域，高度=0.03+2×该叶训练样本类1占比。不是额外数据特征；改变深度会重新拟合树。';}
 if(c.key==='pca'){axes(['特征 x₁','重构误差 × 2','特征 x₂']);c.data.forEach((q,i)=>{const a=c.model.reconstructed[i],err=Math.hypot(q.x-a.x,q.y-a.y);ball([q.x,err*2,q.y],C[0],.045);ball([a.x,0,a.y],C[2],.038);line([q.x,err*2,q.y],[a.x,0,a.y],'#c5d3e8',.4);});c.model.vectors.forEach((a,i)=>{const m=c.model.mean;line([m.x-a.x*3,0,m.y-a.y*3],[m.x+a.x*3,0,m.y+a.y*3],i?C[1]:C[2]);});note='本基础PCA仍是二维特征→一维/二维。额外高度明确编码2×每点重构距离，青点抬高便于观察信息损失，金点在重构平面；不是三维PCA。';}
 if(c.key==='attention'){axes(['A—D位置','2.5 × 注意力权重','计算阶段']);const weights=c.model.weights;for(let i=0;i<4;i++){const x=(i-1.5)*1.2,w=c.phase>=2?weights[i]:0;ball([x,0,-1.2],C[0],.1);label([x,.3,-1.2],String.fromCharCode(65+i)+'：K',C[0],.45);if(c.phase>=2){boxes([{p:[x,w*1.25,0],size:[.4,Math.max(.01,w*2.5),.4],color:C[0]}]);label([x,w*2.5+.3,0],weights[i].toFixed(3),C[0],.4);}if(c.phase>=3){const z=[c.values[i][0]*1.3,c.values[i][1]*1.3,1.6];ball(z,C[3],.08);line([x,w*2.5,0],z,C[3],Math.max(.1,w));}}if(c.phase>=3){const a=c.model.output;ball([a[0]*1.3,a[1]*1.3,1.6],C[2],.16);label([a[0]*1.3,a[1]*1.3+.45,1.6],'加权输出',C[2],.6);}note='K层是位置排列；权重柱高=2.5α。前景V层用水平/竖直坐标展示二维值向量（乘1.3），金球为其加权平均。不是完整Transformer；注意力权重不是因果解释。';}
 return note;
}
function enhanceScene(c){
 if(c.key==='kmeans'){
  const previous=root.LearnTrace?.getBefore(c);
  c.model.centers.forEach((p,i)=>{label([p.x,p.y+.3,p.z],'C'+(i+1),C[i%C.length],.4);const a=previous?.centers?.[i];if(a&&Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)>1e-8){const from=v([a.x,a.y,a.z]),to=v([p.x,p.y,p.z]),delta=to.clone().sub(from);group.add(new T.ArrowHelper(delta.clone().normalize(),from,delta.length(),C[2],Math.min(.16,delta.length()*.35),.09));}});
 }
 if(c.key==='pca'&&+c.p.dims===2){
  const m=c.model,a=m.vectors[0],b=m.vectors[1],point=(u,w)=>m.mean.map((x,j)=>x+u*a[j]+w*b[j]),corners=[point(-2.6,-1.5),point(2.6,-1.5),point(2.6,1.5),point(-2.6,1.5)],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();group.add(new T.Mesh(g,new T.MeshBasicMaterial({color:C[2],side:T.DoubleSide,transparent:true,opacity:.13,depthWrite:false})));for(let i=0;i<4;i++)line(corners[i],corners[(i+1)%4],C[2],.5);
 }
 if(c.key==='knn'){
  const distance=c.model.near.at(-1)?.d;if(Number.isFinite(distance)){const q=c.query,points=Array.from({length:81},(_,i)=>{const a=i/80*Math.PI*2,co=Math.cos(a),si=Math.sin(a),scale=c.p.metric==='manhattan'?distance/(Math.abs(co)+Math.abs(si)):distance;return[q.x+co*scale,.02,q.y+si*scale];});for(let i=1;i<points.length;i++)line(points[i-1],points[i],C[2],.65);}
 }
 if(c.key==='attention'){
  const s=c.model;for(let i=0;i<4;i++)if(c.phase>=1)label([(i-1.5)*1.2,.7,-1.2],Number.isFinite(s.scores[i])?'s='+s.scores[i].toFixed(2):'mask: −∞',C[2],.32);
 }
}
function extraAux(c,aux){const g=aux.getContext('2d'),r=aux.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);aux.width=r.width*d;aux.height=r.height*d;g.scale(d,d);g.font='12px Microsoft YaHei UI';g.fillStyle='#cbdbea';const series=c.model.history;
 if(Array.isArray(series)&&series.length>1&&series.every(Number.isFinite)){const lo=Math.min(...series),hi=Math.max(...series),x=i=>45+i/(series.length-1)*(r.width-65),y=v=>r.height-25-(v-lo)/(hi-lo||1)*(r.height-60);g.fillText(c.key==='gmm'?'实际对数似然':c.key==='qlearn'||c.key==='sarsa'?'实际逐回合回报（非单调）':c.key==='dp'?'实际最大价值更新量':'实际训练目标 / 误差',16,20);g.strokeStyle='#5f7797';g.beginPath();g.moveTo(45,32);g.lineTo(45,r.height-25);g.lineTo(r.width-15,r.height-25);g.stroke();g.strokeStyle='#a5d9c6';g.lineWidth=1.5;g.beginPath();series.forEach((v,i)=>{if(i)g.lineTo(x(i),y(v));else g.moveTo(x(i),y(v));});g.stroke();g.fillText(hi.toPrecision(3),3,42);g.fillText(lo.toPrecision(3),3,r.height-25);g.fillText('0',45,r.height-8);g.fillText(String(series.length-1),r.width-35,r.height-8);
 }else{c.def.status(c).forEach(([a,b],i)=>g.fillText(a+'：'+b,18,24+i*27));}}
function draw(c,plot,aux){if(!c)return;lastC=c;const oldKey=key;key=c.key;try{if(!renderer)init(plot.parentElement);}catch(e){plot.hidden=false;const msg=document.createElement('p');msg.textContent='当前浏览器无法启动WebGL三维显示。原二维实验与数值仍可使用。'+e.message;(plot.closest('.reg-compare') || plot.parentElement).after(msg);if(!c.def.extra)old.draw(c,plot,aux);return;}
 by('labShow2d').hidden=!!c.def.extra;canvas.hidden=!enabled&&!c.def.extra;plot.style.display=enabled||c.def.extra?'none':'block';canvas.hidden=!enabled&&!c.def.extra;
 if(!c.def.extra){old.draw(c,plot,aux);if(c.key==='regression'&&enabled)old.draw(c,aux,plot);}else extraAux(c,aux);
 clear();if(oldKey!==c.key){theta=.68;phi=1;resetOrbit();radius=c.key==='convolution'?16:c.key==='optim'?13.4:c.key==='regression'?13:10;}target.set(0,c.key==='regression'?1.7:1.1,0);const note=c.def.extra?specScene(c.def.scene(c)):baseScene(c);enhanceScene(c);group.children.filter(o=>o.isSprite).forEach(o=>o.visible=root.labLabelsVisible!==false);by('labSceneNote').textContent=note;let scale=by('labTerrainScale');if(!scale){scale=document.createElement('div');scale.id='labTerrainScale';scale.className='lab-terrain-scale';scale.innerHTML='<span>曲面高度</span><span>低</span><i></i><span>高</span><small>颜色编码当前视域内的相对高度</small>';const plotHost=by('labThree').parentElement;(plotHost.closest('.reg-compare') || plotHost).after(scale);}scale.hidden=!group.children.some(o=>o.name==='lossSurface');by('labShow2d').textContent=enabled?'查看二维细节':'返回三维';render();
 root.lab3dInfo={key:c.key,blenderTopology:!!modelTemplate,vertices:modelTemplate?.positions.length/3,objects:group.children.length,camera:()=>({theta,phi,radius,quaternion:orbit.toArray(),viewMode}),memory:()=>renderer.info.memory,signature:()=>group.children.reduce((s,o,i)=>{const p=o.geometry?.attributes.position;let sum=0;if(p)for(let j=0;j<p.count;j+=Math.max(1,Math.floor(p.count/50)))sum+=p.getX(j)*.7+p.getY(j)*1.3+p.getZ(j)*.9;return s+(i+1)*(sum+o.position.x+o.position.y*2+o.position.z*3+o.scale.x*.3+o.scale.y*.4);},0)};
}
root.LabRender={draw,queryFromEvent:old.queryFromEvent};root.LabView={redraw:()=>draw(lastC,by('labPlot'),by('labAux')),render,project:p=>{const r=canvas.getBoundingClientRect(),q=new T.Vector3(...p).project(activeCamera||camera);return{x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2};},setLabels:show=>{group.children.filter(o=>o.isSprite).forEach(o=>o.visible=show);render();}};
})(window);
