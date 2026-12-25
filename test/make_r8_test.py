"""Writes a Playwright script listing the AgriHandbook links shown in each section for a Paddy farm,
a Tomato farm and the Plant protection tool. Run with browser_run_code_unsafe."""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s; const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/';
const HOST='https://farmbox-r8-'+Date.now()+'.test/';
const R={errors:[],links:{},urls:[]}; page.on('pageerror',e=>R.errors.push(e.message)); page.setDefaultTimeout(4000);
await page.unrouteAll({behavior:'ignoreErrors'});
await page.route(HOST+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
const tab=async t=>{await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(250)};
const grab=async()=>page.$$eval('.fbx-related a',a=>a.map(x=>x.querySelector('.fbx-related-tag').textContent+': '+x.querySelector('.fbx-related-t').textContent+' -> '+x.getAttribute('href').replace('https://www.agrihandbook.com','')));
const setup=async(brRe,subRe,crop)=>{await tab('setup');const l=await page.$$eval('.fbx-pickbox[data-for="sbr"] option',(o,re)=>o.map(x=>x.textContent).find(t=>new RegExp(re).test(t)),brRe);await page.selectOption('.fbx-pickbox[data-for="sbr"] select',{label:l});await page.waitForTimeout(250);
 if(subRe){if(await page.$('.fbx-pickbox[data-for="sseg"] select')){const s=await page.$$eval('.fbx-pickbox[data-for="sseg"] option',(o,re)=>o.map(x=>x.textContent).find(t=>new RegExp(re).test(t)),subRe);await page.selectOption('.fbx-pickbox[data-for="sseg"] select',{label:s})}else{await page.click('#fbxBody [data-act="sseg"][data-v="veg"]')}await page.waitForTimeout(250)}
 await page.selectOption('.fbx-pickbox[data-for="sitem"] select',{label:crop});await page.waitForTimeout(250);
 R.links[crop+' setup (mid-flow)']=await grab();
 for(let i=0;i<6;i++){const b=await page.$('[data-act="sskip"]');if(!b)break;const t=(await b.textContent()).trim();await b.click();await page.waitForTimeout(220);if(/save/i.test(t))break}};
await page.setViewportSize({width:390,height:844});
await page.goto(HOST);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(2500);
R.feedLoaded=await page.evaluate(()=>{try{const c=JSON.parse(localStorage.getItem('agrihandbook_links_v1')||'null');return c?c.list.length:0}catch(e){return 'err'}});
R.links['no farm, dashboard']=await grab();
for(const [br,sub,crop] of [['^Agronomy',null,'Paddy'],['^Horticulture','^Olericulture','Tomato']]){
 if(crop!=='Paddy'){await tab('expenses');await page.selectOption('#fbxFarmMenu','__new');await page.waitForTimeout(300)}
 await setup(br,sub,crop);
 for(const t of ['dash','units','budget','expenses','income','cost']){await tab(t);R.links[crop+' '+t]=await grab()}
 await tab('guides');R.links[crop+' workbench guide']=await grab();
 await page.click('.fbx-wb-tab[data-v="protect"]');await page.waitForTimeout(300);R.links[crop+' workbench protect']=await grab();
 await page.click('.fbx-wb-tab[data-v="budget"]');await page.waitForTimeout(300);R.links[crop+' workbench budget']=await grab();
 await page.click('.fbx-wb-tab[data-v="guide"]');await page.waitForTimeout(200);
}
await tab('protect'); if(await page.$('[data-act="ppclear"]')){await page.click('[data-act="ppclear"]');await page.waitForTimeout(200)}
await page.fill('[data-act="ppsearch"]','capsicum');await page.waitForTimeout(300);await page.click('[data-act="ppick"][data-v="Capsicum"]');await page.waitForTimeout(300);
R.links['Plant protection, Capsicum']=await grab();
await tab('budget'); const card=await page.$('.fbx-related'); if(card){await card.scrollIntoViewIfNeeded();await page.screenshot({path:SHOTS+'r8-phone-budget-links.png'})}
R.urls=[...new Set(Object.values(R.links).flat().map(s=>s.split(' -> ')[1]))];
R.sideScroll=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
return R;
}''' % json.dumps(sa)
out=sys.argv[1] if len(sys.argv)>1 else '/projects/sandbox/.kiro/artifacts/screenshots/r8-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out)
