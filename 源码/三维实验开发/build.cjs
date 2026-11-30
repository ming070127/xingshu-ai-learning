const fs=require('node:fs'),path=require('node:path');
const root=__dirname,read=n=>fs.readFileSync(path.join(root,n),'utf8');
const bg=fs.readFileSync(path.join(root,'实验星云背景.webp')).toString('base64');
const galaxy=fs.readFileSync(path.join(root,'assets/星河留白背景.webp')).toString('base64');
const css=':root{--experience-sky:url("data:image/webp;base64,'+bg+'")}\n'+read('labs.css')+'\n'+read('three-labs.css').replaceAll('__BACKGROUND__','data:image/webp;base64,'+bg)+'\n'+read('learn.css')+'\n'+read('experience.css')+'\n'+read('study-upgrade.css')+'\n'+read('instrument.css')+'\n:root{--galactic-atlas:url("data:image/webp;base64,'+galaxy+'")}\n'+read('galactic-frame.css');
const model=fs.readFileSync(path.join(root,'建模素材_已验证/loss-terrain.glb')).toString('base64');
const assets='window.LAB_MODEL_B64='+JSON.stringify(model)+';window.LAB_THREE_LICENSE='+JSON.stringify(read('vendor/THREE-LICENSE.txt'))+';';
const learningAssets='window.LearningDatasets='+read('learning-datasets.json')+';window.LearningPython='+read('learning-python.json')+';';
const code=assets+['vendor/three.min.js','lab-math.js','regression-engine.js','extra-math.js','spatial-math.js','more-math.js','advanced-math.js','lab-render.js','three-lab.js','extra-labs.js','more-labs.js','mechanism-labs.js','advanced-labs.js','labs.js','lab-catalog.js'].map(read).join('\n')+'\n'+learningAssets+'\n'+['learn-math.js','learn-content.js','learn-trace.js','learn-ui.js','experience-ui.js','study-notes.js','study-upgrade.js','stellar-ui.js'].map(read).join('\n');
if(/<\/script/i.test(code))throw Error('脚本包含不安全的内嵌边界');
for(const [input,output] of [['图谱电脑版.html','星淑_AI算法学习版.html'],['图谱手机版.html','星淑_AI算法学习版_手机版.html']]){
 const base=read(path.join('.base',input));
 const html=base.replace('</head>',()=>'<style>\n'+css+'\n</style>\n</head>').replace('</body>',()=>'<script>\n'+code+'\n</script>\n</body>');
 fs.writeFileSync(path.join(root,output),html,'utf8');console.log(output+' '+Buffer.byteLength(html)+' bytes');
}
