(function(){
'use strict';
const A=window.atlasLabs,by=id=>document.getElementById(id),escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const count=Object.keys(A.registry).length,covered=Object.keys(A.nodeMap).length;
for(const n of document.querySelectorAll('.lab-coverage-note'))n.textContent=count+' 类实验 / '+covered+' 个知识点';
by('algorithmLab').querySelector('.lab-runtime').textContent='本地三维计算 · 无需联网';
const settings=by('algorithmLab').querySelector('.lab-settings');settings.insertBefore(settings.querySelector('.lab-actions'),by('labControlHint'));
const catalog=document.createElement('details');catalog.className='lab-catalog';catalog.id='labCatalog';
catalog.innerHTML='<summary>实验目录与覆盖情况 <span>'+count+' 类实验 · '+covered+' / '+NODES.length+' 个知识点</span></summary><div class="lab-catalog-inner"><p>已接入交互计算的知识点可直接进入。机制示例会说明简化条件；其余知识点保留阅读内容，实验待补充。</p><div class="lab-catalog-filters"><label>搜索名称<input id="labCatalogSearch" placeholder="例如：神经网络、聚类、PCA"></label><label>覆盖状态<select id="labCatalogFilter"><option value="ready">已接入实验</option><option value="all">全部知识点</option><option value="pending">待补充</option></select></label></div><div id="labCatalogList" class="lab-catalog-list"></div></div>';
by('labBody').insertBefore(catalog,by('labBody').querySelector('.lab-intro'));
function list(){const q=by('labCatalogSearch').value.trim().toLowerCase(),filter=by('labCatalogFilter').value;by('labCatalogList').innerHTML=NODES.filter(n=>{const ready=!!A.nodeMap[n.id];return(filter==='all'||filter==='ready'&&ready||filter==='pending'&&!ready)&&JSON.stringify([n.name,n.en,n.id]).toLowerCase().includes(q);}).map(n=>{const key=A.nodeMap[n.id],d=A.registry[key];return key?'<button data-lab="'+key+'" data-lab-node="'+n.id+'"><strong>'+escape(n.name)+'</strong><small>'+escape(n.kind)+' · '+(d.mechanism?'机制实验（简化）':d.static?'交互计算':'算法过程实验')+'</small></button>':'<div class="lab-catalog-pending"><strong>'+escape(n.name)+'</strong><small>'+escape(n.kind)+' · 实验待补充</small></div>';}).join('')||'<p>没有匹配的知识点。</p>';}
by('labCatalogSearch').oninput=list;by('labCatalogFilter').onchange=list;list();
document.addEventListener('click',e=>{if(e.target.closest('#labCatalogList [data-lab]'))catalog.open=false;});
const note=document.createElement('details');note.className='lab-license';note.innerHTML='<summary>三维引擎、模型与背景说明</summary><p>Three.js 0.160.1，MIT License，Copyright © 2010–2023 three.js authors；'+escape(window.LAB_THREE_LICENSE||'')+'</p><p>损失曲面网格由本项目 Blender 脚本原创生成，网页依据当前参数重算其高度与法线。星云背景依据用户截图使用内置图像工具去除界面并重建，非真实天文观测图。所有实验数据均为合成教学数据。</p>';by('labBody').append(note);
// Keep a reproducible snapshot available for verification and future adapters.
window.labCoverage={experiments:count,covered,total:NODES.length,pending:NODES.filter(n=>!A.nodeMap[n.id]).map(n=>({id:n.id,name:n.name,kind:n.kind}))};
})();
