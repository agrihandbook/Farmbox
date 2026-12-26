const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/projects/sandbox/Farmbox/farmbox-standalone.html','utf8');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(String(e.message).slice(0,200)));
const tick=(ms=10)=>new Promise(r=>setTimeout(r,ms));
function boot(store){return new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',virtualConsole:vc,pretendToBeVisual:true,beforeParse(w){w.confirm=()=>true;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};if(store)for(const k in store)w.localStorage.setItem(k,store[k])}}).window}
const log=(k,v)=>console.log(k.padEnd(30),typeof v==='string'?v:JSON.stringify(v));
(async()=>{
let w=boot(),d=w.document,$=s=>d.querySelector(s);const T=s=>($(s)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const tab=async t=>{$('.fbx-tab[data-t="'+t+'"]').click();await tick()};
const type=async v=>{const i=$('#fbxFind');i.value=v;i.dispatchEvent(new w.Event('input',{bubbles:true}));await tick()};
await tab('setup');
log('landing stats',[...d.querySelectorAll('.fbx-hero .fbx-stat')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).slice(0,2));
const opts=[...d.querySelectorAll('.fbx-pickbox[data-for="sbr"] optgroup')].map(g=>g.label+': '+[...g.querySelectorAll('option')].map(o=>o.textContent).join(', '));
opts.forEach(o=>log('group',o));
log('search box',!!$('#fbxFind'));
for(const q of ['cherry','tellicherry','goat','napier','arka','hydro','nft','mushroom','paddy','gherkin','xyz']){await type(q);log('search "'+q+'"',[...d.querySelectorAll('.fbx-find-hit b')].map(b=>b.textContent).slice(0,4))}
await type('cherry');$('.fbx-find-hit').click();await tick();
log('after pick',{title:T('#fbxBody h3:not(.fbx-h2.x)'),chips:[...d.querySelectorAll('#fbxBody .fbx-st')].map(x=>x.textContent).join(' | ')});
const seg=JSON.parse(w.localStorage.getItem('agrihandbook_farmbox_seg_v2'));log('saved',{br:seg.br,seg:seg.seg,item:seg.item,variant:seg.variant});
// browse path: Fruits has no sub-branch step, crop list grouped by climate
$('#fbxBody .fbx-st[data-act="sjump"][data-v="0"]').click();await tick();
const s=$('.fbx-pickbox[data-for="sbr"] select');s.value=[...s.options].find(o=>/^Fruits/.test(o.text)).value;s.dispatchEvent(new w.Event('change',{bubbles:true}));await tick(30);
log('fruit step',T('#fbxBody h3:last-of-type'));
log('fruit groups',[...d.querySelectorAll('.fbx-pickbox[data-for="sitem"] optgroup')].map(g=>g.label+' ('+g.children.length+')'));
log('fruit chips',[...d.querySelectorAll('#fbxBody .fbx-st')].map(x=>x.textContent).join(' | '));
await tab('guides');log('guide groups (all)',(()=>{const g=$('.fbx-pickbox[data-for="gseg"] select');return g?g.options.length-1:'no dropdown'})());
await tab('protect');log('protect items',d.querySelectorAll('[data-act="ppick"]').length+' shown');
// tomato types now include cherry, spacing filled for grasses
const vw=boot();await tick();
log('errors so far',errs);
// migration of farms saved under the old structure
const mk=(id,br,sg,item,extra)=>({id,name:item,savedAt:1,f:Object.assign({br,seg:sg,item,variant:'',topo:'',state:'',district:'',place:'',area:'2',system:'',variety:'',step:5,done:true,wx:null,soil:'',soilTest:'',soilv:null,report:null,bud:{},sym:[],p:{},name:item},extra||{}),units:[],budgets:[],expenses:[{id:'e'+id,date:'2026-12-01',desc:'x',category:'seeds',amount:500,season:'2026'}],incomes:[],items:[],moves:[],unitSkip:false});
const farms=[mk('a','horticulture','veg','Tomato'),mk('b','agronomy','agro','Napier hybrid'),mk('c','engineering','eng','NFT system'),mk('d','horticulture','hort','Mango'),mk('e','animal','poul','Broiler'),mk('f','engineering','eng','Tractor')];
const store={agrihandbook_farmbox_v1:JSON.stringify({season:'2026',farms,active:'a',profile:{}}),agrihandbook_farmbox_seg_v2:JSON.stringify(farms[0].f)};
w=boot(store);d=w.document;$=s=>d.querySelector(s);await tick(50);
const res=[];
for(const f of farms){
 const sel=()=>d.querySelector('#fbxFarmMenu');
 $('.fbx-tab[data-t="expenses"]').click();await tick();
 const m=sel();m.value=f.id;m.dispatchEvent(new w.Event('change',{bubbles:true}));await tick(20);
 const cur=JSON.parse(w.localStorage.getItem('agrihandbook_farmbox_seg_v2'));
 $('.fbx-tab[data-t="setup"]').click();await tick();
 res.push(f.f.item+': '+f.f.br+'/'+f.f.seg+' -> '+cur.br+'/'+cur.seg+' | item '+cur.item+' | setup: '+(((d.querySelector('#fbxBody .fbx-saved'))||{}).textContent||'').slice(0,60));
}
res.forEach(r=>log('migrate',r));
$('.fbx-tab[data-t="expenses"]').click();await tick();log('expense still there',d.querySelector('#fbxBody').textContent.includes('500'));
log('errors',errs);
})();
