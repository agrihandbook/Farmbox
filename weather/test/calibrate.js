global.window=undefined;const fs=require('fs'),W=require('../src/calc.js');require('../src/crops.js');
const pointElev={shimla:2200,leh:3500,nairobi:1795,bengaluru:920};
const names=process.argv.slice(2).length?process.argv.slice(2):['bengaluru','ludhiana','shimla','jaisalmer','kochi','nagpur','guwahati','leh','nairobi','amsterdam','dubai','sydney','iowa'];
for(const nm of names){
 let C=JSON.parse(fs.readFileSync(`${__dirname}/fixtures/climate-${nm}.json`));
 const dz=(pointElev[nm]||C.cell.elevation)-C.cell.elevation;C=W.adjustClimate(C,dz);
 const m=C.monthly;
 console.log(`\n=== ${nm}  elev shift ${Math.round(dz)} m | Tmax/Tmin Jan ${m[0].tmax}/${m[0].tmin}  Apr ${m[3].tmax}/${m[3].tmin}  Jul ${m[6].tmax}/${m[6].tmin} | rain/yr ${m.reduce((a,x)=>a+x.rain,0)} mm`);
 for(const [lab,mode,irr] of [['open, rain-fed','open',false],['open, irrigated','open',true],['polyhouse','poly',true]]){
  const r=W.rankCrops(C.doy,mode,irr);
  console.log('  '+lab.padEnd(16),'TOP:',r.slice(0,9).map(x=>x.crop.n.split(' (')[0]+' '+x.best.score).join(', '));
  if(mode==='open'&&!irr)console.log('  '.padEnd(18),'LOW:',r.slice(-5).map(x=>x.crop.n.split(' (')[0]+' '+x.best.score).join(', '));
 }
}
