"""Writes a Playwright script testing the workbench sections on phone and desktop. Run with browser_run_code_unsafe."""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s; const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/';
const HOST='https://farmbox-r6-'+Date.now()+'.test/';
const R={errors:[],steps:[]}; page.on('pageerror',e=>R.errors.push(e.message)); page.setDefaultTimeout(3000);
await page.unrouteAll({behavior:'ignoreErrors'});
await page.route(HOST+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
const log=(k,v)=>R.steps.push(k+': '+(typeof v==='string'?v:JSON.stringify(v)));
const tab=async t=>{await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(200)};
const setupFarm=async(crop)=>{await tab('setup');const l=await page.$$eval('.fbx-pickbox[data-for="sbr"] option',o=>o.map(x=>x.textContent).find(t=>/^Field crops/.test(t)));await page.selectOption('.fbx-pickbox[data-for="sbr"] select',{label:l});await page.waitForTimeout(250);await page.selectOption('.fbx-pickbox[data-for="sitem"] select',{label:crop});await page.waitForTimeout(250);for(let i=0;i<6;i++){const b=await page.$('[data-act="sskip"]');if(!b)break;const t=(await b.textContent()).trim();await b.click();await page.waitForTimeout(220);if(/save/i.test(t))break}};
for(const vp of [{w:390,h:844,n:'phone'},{w:1280,h:800,n:'desk'}]){
 const P=vp.n+' ';
 try{
 await page.setViewportSize({width:vp.w,height:vp.h});
 await page.goto(HOST+vp.n);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(300);
 await tab('guides'); log(P+'workbench with no farm',await page.$eval('#fbxBody h3',e=>e.textContent));
 await setupFarm('Paddy');
 await page.click('#fbxBody [data-act="go"][data-v="guides"]').catch(async()=>{await tab('guides')}); await page.waitForTimeout(250);
 log(P+'opened from dashboard Workbench button, tab',await page.$eval('.fbx-tab.on',e=>e.dataset.t));
 log(P+'sections',await page.$$eval('.fbx-wb-tab',b=>b.map(x=>x.textContent.trim())));
 log(P+'farm menu in workbench (should be none)',!!await page.$('.fbx-wb #fbxFarmMenu'));
 await page.screenshot({path:SHOTS+'r6-'+vp.n+'-workbench.png'});
 const secs=await page.$$eval('.fbx-wb-tab',b=>b.map(x=>x.dataset.v));
 for(const v of secs){
  await page.click('.fbx-wb-tab[data-v="'+v+'"]');await page.waitForTimeout(250);
  const r=await page.evaluate(()=>{const b=document.querySelector('.fbx-wb-body');const h=b&&b.querySelector('h3');return {title:h?h.textContent.trim().slice(0,40):'(none)',h:b?Math.round(b.getBoundingClientRect().height):0,library:!!document.querySelector('[data-act="gsearch2"]'),on:(document.querySelector('.fbx-wb-tab.on')||{}).textContent}});
  log(P+'section '+v,r);
 }
 // an expense added inside the workbench shows in the Expenses tab
 await page.click('.fbx-wb-tab[data-v="expenses"]');await page.waitForTimeout(250);
 await page.fill('.fbx-wb-body form[data-act="expense"] input[name="amount"]','750');await page.fill('.fbx-wb-body form[data-act="expense"] input[name="desc"]','urea from workbench');
 await page.click('.fbx-wb-body form[data-act="expense"] button[type="submit"]');await page.waitForTimeout(300);
 log(P+'active section visible',await page.evaluate(()=>{const n=document.querySelector('.fbx-wb-nav'),o=n.querySelector('.on');const a=n.getBoundingClientRect(),b=o.getBoundingClientRect();return b.left>=a.left-1&&b.right<=a.right+1}));
 log(P+'still in workbench after adding',await page.$eval('.fbx-wb-tab.on',e=>e.textContent).catch(()=>'left workbench'));
 await page.screenshot({path:SHOTS+'r6-'+vp.n+'-workbench-expenses.png'});
 await tab('expenses'); log(P+'expense visible in Expenses tab',(await page.textContent('#fbxBody')).includes('urea from workbench'));
 // a budget line from the workbench reaches the dashboard
 await tab('guides'); await page.click('.fbx-wb-tab[data-v="budget"]');await page.waitForTimeout(250);
 await page.fill('.fbx-wb-body form[data-act="budget"] input[name="planned"]','4000');await page.click('.fbx-wb-body form[data-act="budget"] button[type="submit"]');await page.waitForTimeout(300);
 await tab('dash'); log(P+'dashboard planned',await page.$$eval('.fbx-stat',s=>s.map(x=>x.textContent.replace(/\s+/g,' ').trim()).slice(0,2)));
 // second farm: the workbench follows the farm menu
 await tab('expenses'); await page.selectOption('#fbxFarmMenu','__new');await page.waitForTimeout(300); await setupFarm('Wheat');
 await tab('guides'); await page.click('.fbx-wb-tab[data-v="expenses"]');await page.waitForTimeout(250);
 log(P+'wheat workbench title',await page.$eval('.fbx-wb h3',e=>e.textContent)); log(P+'wheat sees paddy expense',(await page.textContent('#fbxBody')).includes('urea from workbench'));
 await tab('expenses');const pid=await page.$eval('#fbxFarmMenu',s=>[...s.options].find(o=>/^Paddy/.test(o.text)).value);
 await page.selectOption('#fbxFarmMenu',pid);await page.waitForTimeout(300);await tab('guides');
 log(P+'after switching in workbench',{title:await page.$eval('.fbx-wb h3',e=>e.textContent),section:await page.$eval('.fbx-wb-tab.on',e=>e.textContent),sees:(await page.textContent('#fbxBody')).includes('urea from workbench')});
 await tab('dash'); log(P+'farm menu on dashboard (should be none)',!!await page.$('#fbxFarmMenu'));
 for(const t of ['setup','units','budget','expenses','income','cost']){await tab(t);log(P+'menu on '+t,!!await page.$('#fbxFarmMenu'))}
 await tab('dash'); await page.screenshot({path:SHOTS+'r7-'+vp.n+'-dash.png'});
 log(P+'side scroll',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
 }catch(e){R.steps.push(P+'STOPPED: '+e.message.split('\n')[0]);await page.screenshot({path:SHOTS+'r6-'+vp.n+'-stopped.png'}).catch(()=>{})}
}
return R;
}''' % json.dumps(sa)
out=sys.argv[1] if len(sys.argv)>1 else '/projects/sandbox/.kiro/artifacts/screenshots/r6-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out)
