global.window=undefined;const fs=require('fs'),W=require('../src/calc.js');require('../src/crops.js');
const pe={shimla:2200,leh:3500,nairobi:1795,bengaluru:920};
const load=n=>{let C=JSON.parse(fs.readFileSync(`${__dirname}/fixtures/climate-${n}.json`));return W.adjustClimate(C,(pe[n]||C.cell.elevation)-C.cell.elevation)};
const cases=[['Apple',['shimla','ludhiana','kochi','leh']],['Coconut',['kochi','bengaluru','ludhiana']],['Tea',['guwahati','shimla','jaisalmer']],['Wheat',['ludhiana','kochi','nagpur','jaisalmer']],
 ['Rice (paddy)',['ludhiana','guwahati','jaisalmer','kochi']],['Potato',['shimla','ludhiana','kochi']],['Mango',['ludhiana','kochi','bengaluru','shimla']],['Cotton',['nagpur','ludhiana','kochi']],
 ['Strawberry',['shimla','bengaluru','kochi']],['Tomato',['bengaluru','jaisalmer','kochi','leh']],['Pearl millet (bajra)',['jaisalmer','kochi','guwahati']],['Coffee (arabica)',['kochi','bengaluru','shimla']],
 ['Cauliflower',['ludhiana','bengaluru','kochi','shimla']],['Mustard',['ludhiana','kochi','shimla']],['Banana',['kochi','ludhiana','bengaluru','shimla']],['Sugarcane',['nagpur','ludhiana','kochi']]];
for(const [cn,places] of cases){const c=W.cropByName(cn);console.log('\n'+cn);
 for(const p of places){const C=load(p);for(const [lab,mode,irr] of [['rainfed','open',false],['irrigated','open',true]]){const m=W.plantingMonths(c,C.doy,mode,irr);const best=m.reduce((a,x,i)=>!a||x.score>a.s?{s:x.score,i:i}:a,null);console.log('  '+p.padEnd(10),lab.padEnd(10),String(best.s).padStart(3),W.band(best.s).label.padEnd(22),'window:',W.windowText(m)||'-'.padEnd(10))}}}
