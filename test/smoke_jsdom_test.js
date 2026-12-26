const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/projects/sandbox/Farmbox/farmbox-standalone.html','utf8');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(String(e.message).slice(0,200)));
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',virtualConsole:vc,pretendToBeVisual:true,beforeParse(w){w.confirm=()=>true;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){}}}).window;
const d=w.document,$=s=>d.querySelector(s),tick=(ms=10)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const tab=async t=>{$('.fbx-tab[data-t="'+t+'"]').click();await tick()};
const sel=async(s,pred)=>{await tick();const e=$(s);const o=[...e.options].find(pred);e.value=o.value;e.dispatchEvent(new w.Event('change',{bubbles:true}));await tick()};
const setup=async(brRe,crop)=>{await tab('setup');await tick(40);await sel('.fbx-pickbox[data-for="sbr"] select',o=>brRe.test(o.text));await tick(40);if($('.fbx-pickbox[data-for="sitem"] select'))await sel('.fbx-pickbox[data-for="sitem"] select',o=>o.text===crop);else{$('[data-act="sitem"][data-v="'+crop+'"]').click();await tick()}for(let i=0;i<6;i++){const b=$('[data-act="sskip"]');if(!b)break;const t=b.textContent;b.click();await tick();if(/save/i.test(t))break}};
await setup(/^Field crops/,'Paddy');await tab('expenses');await sel('#fbxFarmMenu',o=>o.value==='__new');await setup(/^Fruits/,'Mango');
await tab('expenses');await sel('#fbxFarmMenu',o=>o.value==='__new');await setup(/^Poultry/,'Broiler');
const out={};for(const b of [...d.querySelectorAll('.fbx-tab')]){await tab(b.dataset.t);out[b.dataset.t]=$('#fbxBody').textContent.trim().length}
console.log('tabs',JSON.stringify(out));
await tab('guides');const wb={};for(const b of [...d.querySelectorAll('.fbx-wb-tab')]){$('.fbx-wb-tab[data-v="'+b.dataset.v+'"]').click();await tick();wb[b.dataset.v]=$('.fbx-wb-body').textContent.trim().length}
console.log('workbench',JSON.stringify(wb));
await tab('dash');console.log('compare rows',d.querySelectorAll('.fbx-compare tbody tr').length,'| related',d.querySelectorAll('.fbx-related a').length,'| hero',$('.fbx-hsub').textContent);
await tab('protect');console.log('protect items',d.querySelectorAll('[data-act="ppick"]').length||'(crop preset)');
console.log('errors',errs);
})();
