const fs=require('node:fs'),vm=require('node:vm');
const M=require('./lab-math.js'),E=require('./extra-math.js'),S=require('./spatial-math.js'),B=require('./more-math.js'),A=require('./advanced-math.js');
const w={LabMath:M,ExtraMath:E,SpatialMath:S,MoreMath:B,AdvancedMath:A},context={window:w,M};
vm.createContext(context);
for(const file of ['extra-labs.js','more-labs.js','mechanism-labs.js','advanced-labs.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
const source=fs.readFileSync('labs.js','utf8');
vm.runInContext(source.slice(source.indexOf('const slider='),source.indexOf('const nodeMap='))+';this.REG=registry;',context);
fs.writeFileSync('learning-registry.json',JSON.stringify(Object.fromEntries(Object.entries(context.REG).map(([key,d])=>[key,{title:d.title,p:Object.fromEntries(d.controls.map(a=>[a.id,a.value])),mechanism:!!d.mechanism,sources:d.sources}]))));
console.log('Exported '+Object.keys(context.REG).length+' experiment definitions');
