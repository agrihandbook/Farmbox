const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/projects/sandbox/Farmbox/farmbox-standalone.html','utf8');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(String(e.message).slice(0,200)));
function boot(url,storage){
 const dom=new JSDOM(html,{runScripts:'dangerously',url,virtualConsole:vc,pretendToBeVisual:true,beforeParse(w){
  w.confirm=()=>true;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
  w.CompressionStream=CompressionStream;w.DecompressionStream=DecompressionStream;w.Response=Response;w.Blob=Blob;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
  if(storage)for(const k in storage)w.localStorage.setItem(k,storage[k]);
 }});return dom.window;
}
const tick=(ms=10)=>new Promise(r=>setTimeout(r,ms));
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
(async()=>{
let w=boot('https://x.test/');let d=w.document;const $=s=>d.querySelector(s),T=s=>($(s)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const log=(k,v)=>console.log(k.padEnd(28),typeof v==='string'?v:JSON.stringify(v));
const tab=async t=>{$('.fbx-tab[data-t="'+t+'"]').click();await tick()};
const sel=async(s,pred)=>{await tick();const e=$(s);const o=[...e.options].find(pred);e.value=o.value;e.dispatchEvent(new w.Event('change',{bubbles:true}));await tick()};
const submit=async(f)=>{f.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick()};
const setup=async(br,sub,crop)=>{await tab('setup');await sel('.fbx-pickbox[data-for="sbr"] select',o=>br.test(o.text));if(sub){if($('.fbx-pickbox[data-for="sseg"] select'))await sel('.fbx-pickbox[data-for="sseg"] select',o=>sub.test(o.text));else{$('#fbxBody [data-act="sseg"][data-v="veg"]').click();await tick()}}await sel('.fbx-pickbox[data-for="sitem"] select',o=>o.text===crop);for(let i=0;i<6;i++){const b=$('[data-act="sskip"]');if(!b)break;const t=b.textContent;b.click();await tick();if(/save/i.test(t))break}};
log('season tab',!!$('.fbx-tab[data-t="season"]')+' after '+$('.fbx-tab[data-t="season"]').previousElementSibling.dataset.t);
await tab('season');log('no farm',T('#fbxBody h3'));
await setup(/^Agronomy/,null,'Wheat');
await tab('season');log('start card',T('#fbxBody h3'));log('draft note',T('.fbx-tk-draft').slice(0,110));
$('form[data-act="tkbegin"] input[name="anchor"]').value=iso(-30);await submit($('form[data-act="tkbegin"]'));
log('head',T('.fbx-tk-head h3'));log('counts',T('.fbx-tk-count'));
log('groups',[...d.querySelectorAll('.fbx-tk-list > .fbx-opgroup > .fbx-eyebrow, .fbx-tk-list > details.fbx-opgroup > summary')].map(x=>x.textContent.trim()));
log('late ops',[...d.querySelectorAll('.fbx-op-late .fbx-op-top b')].map(x=>x.textContent));
log('due/this week',[...d.querySelectorAll('.fbx-op-due .fbx-op-top b, .fbx-opgroup:nth-of-type(2) .fbx-op-upcoming .fbx-op-top b')].map(x=>x.textContent));
const id=$('.fbx-op-late [data-act="tkopen"]').dataset.id;$('[data-act="tkopen"][data-id="'+id+'"]').click();await tick();
const f=$('form[data-act="tkdone"]');f.querySelector('[name="cost"]').value='1200';f.querySelector('[name="note"]').value='tractor hire';log('default category',f.querySelector('[name="category"]').value);await submit(f);
log('after done',T('.fbx-tk-count'));
await tab('expenses');log('expense in Expenses',$('#fbxBody').textContent.includes('Field preparation')&&$('#fbxBody').textContent.includes('1,200'));
await tab('season');const sk=$('.fbx-op [data-act="tkskip"]').dataset.id;$('[data-act="tkskip"][data-id="'+sk+'"]').click();await tick();log('after skip',T('.fbx-tk-count'));
$('[data-act="tkundo"][data-id="'+sk+'"]').click();await tick();log('after undo',T('.fbx-tk-count'));
const fa=$('form[data-act="tkadd"]');fa.querySelector('[name="title"]').value='Check field drainage';await submit(fa);log('own op',$('.fbx-tk-list').textContent.includes('Check field drainage')+' / added by you: '+$('.fbx-tk-list').textContent.includes('added by you'));
const st=JSON.parse(w.localStorage.getItem('agrihandbook_farmbox_seg_v2'));const op0=st.trk.ops.find(o=>o.status==='open'&&o.src==='template');
const fm=$('form[data-act="tkmove"]');fm.querySelector('[name="anchor"]').value=iso(-25);await submit(fm);
const st2=JSON.parse(w.localStorage.getItem('agrihandbook_farmbox_seg_v2'));const op1=st2.trk.ops.find(o=>o.id===op0.id),doneOp=st2.trk.ops.find(o=>o.status==='done');
log('move',{head:T('.fbx-tk-head h3'),open:op0.from+' -> '+op1.from,doneKept:doneOp.from===st.trk.ops.find(o=>o.id===doneOp.id).from});
const fh=$('form[data-act="tkharvest"]');fh.querySelector('[name="qty"]').value='18';fh.querySelector('[name="unit"]').value='quintal';fh.querySelector('[name="grade"]').value='A';await submit(fh);
log('harvest note',T('.fbx-card:has(form[data-act="tkharvest"]) p.fbx-hint:nth-of-type(2)'));
log('results',[...d.querySelectorAll('.fbx-tk-stats .fbx-stat')].map(x=>x.textContent.replace(/\s+/g,' ').trim()));
log('category bars',[...d.querySelectorAll('.fbx-tk-cat')].map(x=>x.textContent.replace(/\s+/g,' ').trim()));
log('related',[...d.querySelectorAll('.fbx-related .fbx-related-t')].map(x=>x.textContent));
$('[data-act="tkshare"]').click();await tick(300);const url=($('#fbxShareOut input')||{}).value||'';
log('share',{len:url.length,hash:url.includes('#s=z'),wa:!!$('#fbxShareOut a[href^="https://wa.me/"]')});
await tab('dash');log('week card',T('.fbx-tk-week h3'));log('week rows',[...d.querySelectorAll('.fbx-tk-week .fbx-row b')].map(x=>x.textContent));
$('.fbx-tk-week [data-act="tkquick"]').click();await tick();log('quick done',{tab:$('.fbx-tab.on').dataset.t,form:!!$('form[data-act="tkdone"]')});
await tab('guides');log('workbench sections',[...d.querySelectorAll('.fbx-wb-tab')].map(x=>x.textContent).slice(0,3));
$('.fbx-wb-tab[data-v="season"]').click();await tick();log('workbench season',T('.fbx-wb-body .fbx-tk-head h3'));
// import on a clean device
const hash=url.slice(url.indexOf('#'));
w=boot('https://y.test/'+hash);d=w.document;await tick(500);
log('import card',T('.fbx-card.fbx-draft h3')+' | '+T('.fbx-card.fbx-draft .fbx-hint').slice(0,90));log('hash cleared',w.location.hash==='');
$('[data-act="tkinyes"]').click();await tick();
log('after import',{tab:$('.fbx-tab.on').dataset.t,head:T('.fbx-tk-head h3'),farms:JSON.parse(w.localStorage.getItem('agrihandbook_farmbox_v1')).farms.length});
await tab('expenses');log('imported expense',$('#fbxBody').textContent.includes('1,200'));
// damaged link
let w2=boot('https://z.test/#s=zAAAAbroken');await tick(500);log('damaged link',(w2.document.querySelector('.fbx-card.fbx-draft .fbx-hint')||{}).textContent);
// crop without a template, then closing wheat
await tab('expenses');await sel('#fbxFarmMenu',o=>o.value==='__new');await setup(/^Horticulture/,/^Olericulture/,'Cucumber');
await tab('season');log('no-template',T('#fbxBody .fbx-card .fbx-hint').slice(0,70));await submit($('form[data-act="tkbegin"]'));log('no-template counts',T('.fbx-tk-count'));
await tab('expenses');await sel('#fbxFarmMenu',o=>/Wheat/.test(o.text));await tab('season');$('[data-act="tkclose"]').click();await tick();
log('after close',T('#fbxBody .fbx-card:not(.fbx-farmstrip) h3')+' | past: '+T('.fbx-card:last-of-type .fbx-row'));
{const st=JSON.parse(w.localStorage.getItem('agrihandbook_farmbox_seg_v2'));log('trk after close',String(st.trk));log('past',st.trkPast);
 const c=[...d.querySelectorAll('.fbx-card')].find(x=>/Past seasons/.test(x.textContent));log('past card',c?c.textContent.replace(/\s+/g,' ').slice(0,160):'not shown');}
log('errors',errs);
})();
