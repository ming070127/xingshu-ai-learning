const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=fs.realpathSync(__dirname);
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const sha=text=>crypto.createHash('sha256').update(text).digest('hex').toUpperCase();
const inventory=JSON.parse(read('线上基线.json').replace(/^\uFEFF/,''));
const modules=['teaching.js','routes.js','路线补充.js','models.js','comparisons.js','new-projects.js','validation-projects.js','prototype-labs.js','经典实验计算.js','经典项目.js','项目目录.js','星河按钮.js'];
modules.push('研习互动.js','研习实践.js','研习专题.js','研习目录.js','方向课程.js','方向实验.js','进阶课程.js','进阶实验.js','知识联系.js');
const sheet=['models.css','routes.css','project-tables.css','validation-projects.css','prototype-labs.css','星云课程接入.css','实战界面.css','星河按钮.css','研习实验.css','课程组件星河.css'];
const partial=process.argv.includes('--dev');
const flowing=!process.argv.includes('--按钮版');
const outputArg=process.argv.indexOf('--输出目录');
if(outputArg!==-1&&!process.argv[outputArg+1])throw new Error('--输出目录 需要一个目录路径');
const outputDir=outputArg===-1?root:path.resolve(process.argv[outputArg+1]);
fs.mkdirSync(outputDir,{recursive:true});
function append(names){
 return names.filter(n=>!partial||fs.existsSync(path.join(root,n))).map(read).join('\n');
}
function addBefore(source,marker,content){
 const index=source.indexOf(marker);
 if(index<0||index!==source.lastIndexOf(marker))throw new Error('无法确认发布版插入点 '+marker);
 return source.slice(0,index)+content+source.slice(index);
}
function safeScript(js){if(/<\/script/i.test(js))throw Error('内嵌脚本边界');return '<script>\n'+js+'\n</script>\n';}
const classic=JSON.stringify(JSON.parse(read('经典数据.json'))).replaceAll('<','\\u003c');
const versions=JSON.parse(read('研习来源版本.json').replace(/^\uFEFF/,''));
const pins=Object.fromEntries(versions.map(item=>[item.repo,item.commit]));
const code='window.StudyRevisions='+JSON.stringify(pins)+';\nwindow.ClassicData='+classic+';\n'+append(modules),css=append(sheet),data=read('知识扩展.js'),ui=read('星云课程接入.js');
if(/<\/script/i.test(data))throw Error('知识扩展内嵌边界');
const outputs=[];
for(const base of inventory){
 const input=read('发布基线/'+base.Name);
 if(sha(input)!==base.SHA256)throw Error('发布基线不一致 '+base.Name);
 if(!/^(知序_AI算法学习版|知序_AI算法学习版_手机版)\.html$/.test(base.Name))throw Error('未知成品名 '+base.Name);
 const brandedName=base.Name.replace(/^知序_/,'星淑_');
 const output=outputArg===-1?brandedName.replace('学习版','学习版_经典项目实战'+(flowing?'_流动星河试验版':'')):brandedName;
 const target=path.join(outputDir,output);
 if(fs.existsSync(target)&&fs.lstatSync(target).isSymbolicLink())throw Error('输出为链接');
 let html=addBefore(input,'</head>','<style>\n'+css+'\n</style>\n'+safeScript(code));
 html=addBefore(html,'const $=id=>document.getElementById(id);',data+'\n');
 html=html.replaceAll('zhixu.learning.v1','zhixu.nebula-learning.v3.practice')
  .replaceAll('zhixu.routes.v1','zhixu.nebula-learning.v3.routes')
  .replaceAll('六条学习路线','系统学习路线').replaceAll('六条路线','系统路线')
  .replaceAll('https://web.stanford.edu/class/cme308/OldWebsite/notes/MonteCarlo.pdf','https://www.deeplearningbook.org/contents/monte_carlo.html')
  .replaceAll('Stanford：Monte Carlo','Deep Learning 第17章：Monte Carlo Methods')
  .replaceAll('https://www.nature.com/articles/nature14236','https://web.stanford.edu/class/psych209/Readings/MnihEtAlHassibis15NatureControlDeepRL.pdf');
 html=addBefore(html,'</body>',safeScript(ui));
 if(flowing){
  html=addBefore(html,'</head>','<style>\n'+read('流动星河.css')+'\n</style>\n');
  html=addBefore(html,'</body>',safeScript(read('流动星河.js')));
  const decorativeStars=html.match(/^\s*for\(const st of stars\)\{[^\r\n]+\}ctx\.globalAlpha=1;\r?$/gm);
  if(decorativeStars?.length!==1)throw Error('无法确认知识球的装饰星点绘制位置');
  html=html.replace(decorativeStars[0],'').replaceAll('zhixu.nebula-learning.v3.','zhixu.nebula-learning.flow-trial.');
 }
 html=html.replaceAll('知序','星淑');
 outputs.push([target,html]);
 if(process.argv.includes('--本地学习版')){
  if(partial||!flowing)throw Error('本地学习版需要完整的流动星河构建');
  outputs.push([path.join(root,'..','..',brandedName),html.replaceAll('zhixu.nebula-learning.flow-trial.practice','zhixu.learning.v1').replaceAll('zhixu.nebula-learning.flow-trial.routes','zhixu.routes.v1')]);
 }
}
for(const [target,html] of outputs){fs.writeFileSync(target,html);console.log(target,Buffer.byteLength(html));}
