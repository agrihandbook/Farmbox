"""Writes a Playwright script testing the setup flow: dropdowns, clickable steps, Skip, delete and
the unfinished-setup card, on a phone (390 x 844) and a desktop (1280 x 800). Run with browser_run_code_unsafe."""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s; const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/';
const HOST='https://farmbox-r3-'+Date.now()+'.test/';
const R={errors:[],steps:[]}; page.on('pageerror',e=>R.errors.push(e.message));
page.setDefaultTimeout(3000);
await page.unrouteAll({behavior:'ignoreErrors'});
await page.route(HOST+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
const log=(k,v)=>R.steps.push(k+': '+(typeof v==='string'?v:JSON.stringify(v)));
const tab=async t=>{await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(200)};
const H=()=>page.evaluate(()=>Math.round(document.getElementById('fbxBody').getBoundingClientRect().height));
const chips=()=>page.$$eval('#fbxBody .fbx-st',b=>b.map(x=>(x.classList.contains('on')?'*':'')+(x.dataset.act?'>':'')+x.textContent.trim()).join(' | '));
const title=()=>page.evaluate(()=>{const h=document.querySelector('#fbxBody h3');return h?h.textContent.trim():''});
const pick=async(act,label)=>{const s='.fbx-pickbox[data-for="'+act+'"] select';await page.selectOption(s,{label});await page.waitForTimeout(250)};
for(const vp of [{w:390,h:844,n:'phone'},{w:1280,h:800,n:'desk'}]){
 try{
 await page.setViewportSize({width:vp.w,height:vp.h});
 await page.goto(HOST+vp.n); await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
 const P=vp.n+' ';
 await tab('setup');
 log(P+'branch step dropdown options',await page.$$eval('.fbx-pickbox[data-for="sbr"] option',o=>o.length-1));
 log(P+'branch step height',await H());
 await page.screenshot({path:SHOTS+'r3-'+vp.n+'-branch.png'});
 const brLabel=await page.$$eval('.fbx-pickbox[data-for="sbr"] option',o=>o.map(x=>x.textContent).find(t=>/^Vegetables/.test(t)));
 await pick('sbr',brLabel); log(P+'after branch',await title()); log(P+'chips',await chips());
 const subDrop=await page.$('.fbx-pickbox[data-for="sseg"] select');
 if(subDrop){const l=await page.$$eval('.fbx-pickbox[data-for="sseg"] option',o=>o.map(x=>x.textContent).find(t=>/^Olericulture/.test(t)));await pick('sseg',l)}
 else if(await page.$('#fbxBody [data-act="sseg"]')){await page.click('#fbxBody [data-act="sseg"][data-v="veg"]');await page.waitForTimeout(250)}
 log(P+'crop step',await title()); log(P+'crop dropdown options',await page.$$eval('.fbx-pickbox[data-for="sitem"] option',o=>o.length-1)); log(P+'crop step height',await H());
 await page.screenshot({path:SHOTS+'r3-'+vp.n+'-crop.png'});
 await pick('sitem','Tomato'); log(P+'after crop',await title()); log(P+'chips',await chips());
 log(P+'skip shown on variety',!!await page.$('[data-act="sskip"]'));
 await page.click('[data-act="sskip"]'); await page.waitForTimeout(250); log(P+'after skip variety',await title());
 await page.screenshot({path:SHOTS+'r3-'+vp.n+'-location.png'});
 await page.click('[data-act="sskip"]'); await page.waitForTimeout(250); log(P+'after skip location',await title());
 // jump back to crop (step 3) by clicking its chip, then forward to the reached step
 await page.click('#fbxBody .fbx-st[data-act="sjump"][data-v="2"]'); await page.waitForTimeout(250); log(P+'jump to chip 3',await title()); log(P+'chips',await chips());
 const fwd=await page.$$eval('#fbxBody .fbx-st[data-act="sjump"]',b=>b.map(x=>x.dataset.v)); log(P+'jumpable chips',fwd);
 await page.click('#fbxBody .fbx-st[data-act="sjump"][data-v="5"]'); await page.waitForTimeout(250); log(P+'jump forward to chip 6',await title());
 // dashboard while unfinished
 await tab('dash'); log(P+'draft card',await page.$eval('.fbx-draft',e=>e.textContent.replace(/\s+/g,' ').trim().slice(0,160)).catch(()=>'none'));
 log(P+'your-farm card hidden while unfinished',await page.$eval('#fbxPlanTitle',e=>getComputedStyle(e.closest('.fbx-card')).display).catch(()=>'no card'));
 log(P+'getting-started hidden',await page.$eval('.fbx-cta',e=>getComputedStyle(e).display).catch(()=>'no cta'));
 await page.screenshot({path:SHOTS+'r3-'+vp.n+'-dash-draft.png',fullPage:vp.n==='desk'});
 await page.click('.fbx-draft [data-act="dcont"]'); await page.waitForTimeout(250); log(P+'continue opens',await title());
 await tab('dash'); await page.click('.fbx-draft [data-act="dedit"]'); await page.waitForTimeout(250); log(P+'edit opens',(await title())+' / chips '+(await chips()));
 // delete from inside the setup flow
 await page.click('[data-act="sdel"]'); await page.waitForTimeout(200); log(P+'confirm shown',!!await page.$('.fbx-draft-ask'));
 await page.click('[data-act="sdelno"]'); await page.waitForTimeout(200); log(P+'kept',await title());
 await page.click('[data-act="sdel"]'); await page.waitForTimeout(200); await page.click('[data-act="sdelok"]'); await page.waitForTimeout(250);
 log(P+'after delete tab',await page.$eval('.fbx-tab.on',e=>e.dataset.t)); log(P+'draft card after delete',!!await page.$('.fbx-draft'));
 log(P+'storage after delete',await page.evaluate(()=>{const f=JSON.parse(localStorage.getItem('agrihandbook_farmbox_seg_v2')||'{}');return {br:f.br,item:f.item}}));
 // a full run skipping everything optional, then Skip and save on the last step
 await tab('setup'); await pick('sbr',brLabel);
 if(await page.$('.fbx-pickbox[data-for="sseg"] select')){const l=await page.$$eval('.fbx-pickbox[data-for="sseg"] option',o=>o.map(x=>x.textContent).find(t=>/^Olericulture/.test(t)));await pick('sseg',l)}else if(await page.$('#fbxBody [data-act="sseg"]')){await page.click('#fbxBody [data-act="sseg"][data-v="veg"]');await page.waitForTimeout(250)}
 await pick('sitem','Tomato');
 for(let i=0;i<6;i++){const b=await page.$('[data-act="sskip"]');if(!b)break;const txt=(await b.textContent()).trim();await b.click();await page.waitForTimeout(250);if(/save/i.test(txt))break}
 log(P+'after skip and save tab',await page.$eval('.fbx-tab.on',e=>e.dataset.t));
 log(P+'farms list',await page.$$eval('.fbx-farmrow',r=>r.map(x=>x.textContent.replace(/\s+/g,' ').trim().slice(0,90))));
 log(P+'farm row buttons',await page.$$eval('.fbx-farmrow button',b=>b.map(x=>x.textContent.trim())));
 for(const t of ['units','budget','expenses','income','guides','protect','cost','dash']){await tab(t)}
 log(P+'heights',{dash:await H()});
 await page.screenshot({path:SHOTS+'r3-'+vp.n+'-dash-saved.png',fullPage:vp.n==='desk'});
 // guides: group dropdown then item dropdown
 await tab('guides'); log(P+'guides with a Vegetables farm: group rows',await page.$$eval('.fbx-dir',e=>e.filter(x=>!x.classList.contains('fbx-pick-hidden')).length)); log(P+'guides height (farm)',await H());
 await page.click('.fbx-dir[data-v="veg"]'); await page.waitForTimeout(250);
 log(P+'vegetable items dropdown',await page.$$eval('.fbx-pickbox[data-for="gopen"] option',o=>o.length-1)); log(P+'guides height (group)',await H());
 await page.screenshot({path:SHOTS+'r3-'+vp.n+'-guides.png'});
 await pick('gopen','Tomato'); log(P+'guide opened',await title());
 // delete the only farm from the list
 await tab('dash'); await page.click('.fbx-farmrow [data-act="fdel"]'); await page.waitForTimeout(200); await page.click('[data-act="fdelok"]'); await page.waitForTimeout(250);
 log(P+'farms after delete',await page.$$eval('.fbx-farmrow',r=>r.length)); log(P+'dash after last delete',await page.$eval('#fbxBody',e=>e.textContent.replace(/\s+/g,' ').slice(0,120)));
 await tab('guides'); if(await page.$('[data-act="gclose"]')){await page.click('[data-act="gclose"]');await page.waitForTimeout(250)} await page.click('.fbx-pill[data-act="gseg"][data-v=""]'); await page.waitForTimeout(250); log(P+'all-branch guide groups dropdown',await page.$$eval('.fbx-pickbox[data-for="gseg"] option',o=>o.length-1)); log(P+'guides height (all)',await H());
 await page.screenshot({path:SHOTS+'r3-'+vp.n+'-guides-all.png'});
 const g=await page.$$eval('.fbx-pickbox[data-for="gseg"] option',o=>o.map(x=>x.textContent).find(t=>/^Field crops/.test(t))); await pick('gseg',g);
 log(P+'agronomy items dropdown',await page.$$eval('.fbx-pickbox[data-for="gopen"] option',o=>o.length-1));
 await pick('gopen','Wheat'); log(P+'guide opened',await title());
 await tab('dash'); await page.screenshot({path:SHOTS+'r3-'+vp.n+'-dash-empty.png',fullPage:vp.n==='desk'}); log(P+'empty dash height',await H());
 await tab('budget'); await page.screenshot({path:SHOTS+'r3-'+vp.n+'-budget.png',fullPage:vp.n==='desk'}); log(P+'budget height',await H());
 await tab('expenses'); log(P+'expenses height',await H());
 log(P+'side scroll',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
 }catch(e){R.steps.push(vp.n+' STOPPED: '+e.message.split('\n')[0]);await page.screenshot({path:SHOTS+'r3-'+vp.n+'-stopped.png'}).catch(()=>{})}
}
return R;
}''' % json.dumps(sa)
out=sys.argv[1] if len(sys.argv)>1 else '/projects/sandbox/.kiro/artifacts/screenshots/r3-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out)
