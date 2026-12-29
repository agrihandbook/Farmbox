// Validates the knowledge base: every sign tag exists, every entry is complete, names are unique per segment.
global.window=undefined;const fs=require('fs'),path=require('path');
const PK=require('../src/kb/core.js');const dir=path.join(__dirname,'../src/kb');
['cattle','smallrum','poultry','pig','aqua','bee','plants-universal','plants-groups','plants-patch'].forEach(f=>require(path.join(dir,f+'.js')));
let bad=0;const err=m=>{bad++;console.log('ERR',m)};
const segs={};PK.E.forEach(e=>{(segs[e.g]=segs[e.g]||[]).push(e)});
for(const g in segs){const tags=new Set();(PK.SIGNS[g]||[]).forEach(G=>G.t.forEach(t=>{if(!t.l)err(g+' tag without label '+t.t);tags.add(t.t)}));
 const ids=new Set();
 segs[g].forEach(e=>{
  if(ids.has(e.id))err(g+' duplicate id '+e.id);ids.add(e.id);
  e.st.forEach(t=>{if(!tags.has(t))err(g+':'+e.id+' unknown tag '+t)});
  ['n','d'].forEach(k=>{if(!e[k])err(g+':'+e.id+' missing '+k)});
  if(!e.now.length)err(g+':'+e.id+' no first steps');
  if(g!=='plant'||!e.id.startsWith('g_')){if(!e.vet&&!e.prev.length)err(g+':'+e.id+' no vet or prevention')}
  if(!e.st.length)err(g+':'+e.id+' no signs');
  if(e.l===2&&!e.now.some(x=>/call|report/i.test(x)))err(g+':'+e.id+' emergency without a call-the-vet step');
  if(/\b\d+\s?(mg|ml|cc|iu)\s*(\/|per)\s*(kg|animal|bird|head)/i.test(e.now.join(' ')))err(g+':'+e.id+' looks like a drug dose');
 });
 // every tag should be used by at least one entry
 const used=new Set();segs[g].forEach(e=>e.st.forEach(t=>used.add(t)));[...tags].filter(t=>!used.has(t)).forEach(t=>console.log('note: unused tag',g,t));
}
console.log(Object.keys(segs).map(g=>g+' '+segs[g].length).join(', '),'| total',PK.E.length,'| problems',bad);
if(bad)process.exit(1);
require(path.join(dir,'ruleout.js'));
let rb=0;for(const g in PK.RULEOUT)for(const d in PK.RULEOUT[g]){if(!PK.byId[g+':'+d]){rb++;console.log('ERR ruleout unknown',g,d)}PK.RULEOUT[g][d].split(' ').forEach(i=>{if(!PK.byId[g+':'+i]){rb++;console.log('ERR ruleout look-alike unknown',g,i)}})}
const t1=PK.ruleOut('cattle',['mange','ringworm','lice']).map(x=>x.e.id);if(!t1.includes('lsd')){rb++;console.log('ERR LSD not ruled out')}
console.log('rule-out check',rb?'FAILED':'ok');if(rb)process.exit(1);
