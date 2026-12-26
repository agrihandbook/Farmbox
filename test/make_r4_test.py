"""Writes a Playwright script testing several farms: header farm switcher, the farm strip on data tabs,
"set up a farm first", and the all-farms comparison. Phone and desktop. Run with browser_run_code_unsafe."""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s; const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/';
const HOST='https://farmbox-r5-'+Date.now()+'.test/';
const R={errors:[],steps:[]}; page.on('pageerror',e=>R.errors.push(e.message)); page.setDefaultTimeout(3000);
await page.unrouteAll({behavior:'ignoreErrors'});
await page.route(HOST+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
const log=(k,v)=>R.steps.push(k+': '+(typeof v==='string'?v:JSON.stringify(v)));
const tab=async t=>{await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(200)};
const txt=s=>page.$eval(s,e=>e.textContent.replace(/\s+/g,' ').trim()).catch(()=>'(none)');
const setupFarm=async(crop)=>{await tab('setup');const l=await page.$$eval('.fbx-pickbox[data-for="sbr"] option',o=>o.map(x=>x.textContent).find(t=>/^Field crops/.test(t)));await page.selectOption('.fbx-pickbox[data-for="sbr"] select',{label:l});await page.waitForTimeout(250);await page.selectOption('.fbx-pickbox[data-for="sitem"] select',{label:crop});await page.waitForTimeout(250);for(let i=0;i<6;i++){const b=await page.$('[data-act="sskip"]');if(!b)break;const t=(await b.textContent()).trim();await b.click();await page.waitForTimeout(220);if(/save/i.test(t))break}};
const addExp=async(a,d)=>{await tab('expenses');await page.fill('form[data-act="expense"] input[name="amount"]',a);await page.fill('form[data-act="expense"] input[name="desc"]',d);await page.click('form[data-act="expense"] button[type="submit"]');await page.waitForTimeout(250)};
const seen=async()=>((await page.textContent('#fbxBody')).match(/paddy seed|wheat seed/g)||[]).join(',');
for(const vp of [{w:390,h:844,n:'phone'},{w:1280,h:800,n:'desk'}]){
 const P=vp.n+' ';
 try{
 await page.setViewportSize({width:vp.w,height:vp.h});
 await page.goto(HOST+vp.n);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(300);
 log(P+'header with no farm',await txt('.fbx-hero .fbx-h1')); log(P+'farm menu with no farm',!!await page.$('#fbxFarmMenu'));
 await tab('expenses'); log(P+'expenses with no farm',await txt('#fbxBody h3'));
 await page.screenshot({path:SHOTS+'r5-'+vp.n+'-farmfirst.png'});
 await page.click('#fbxBody [data-act="wzstart"]');await page.waitForTimeout(250); log(P+'farm-first button opens',await page.$eval('.fbx-tab.on',e=>e.dataset.t));
 await setupFarm('Paddy'); log(P+'header after first farm',await page.$eval('#fbxFarmMenu',s=>s.options[s.selectedIndex].text));
 await addExp('1111','paddy seed'); log(P+'strip',await txt('.fbx-farmstrip'));
 await page.selectOption('#fbxFarmMenu','__new');await page.waitForTimeout(300); log(P+'new farm from header opens',await page.$eval('.fbx-tab.on',e=>e.dataset.t));
 log(P+'header during new setup',await page.$eval('#fbxFarmMenu',s=>[...s.options].map(o=>o.text).join(' | ')));
 await setupFarm('Wheat'); await addExp('2222','wheat seed');
 log(P+'switcher options',await page.$eval('#fbxFarmMenu',s=>[...s.options].map(o=>o.text).join(' | ')));
 log(P+'expenses with Wheat open',await seen()); log(P+'header title',await txt('.fbx-hero .fbx-h1'));
 for(const t of ['dash','setup','units','budget','income','cost']){await tab(t);log(P+t+' has farm menu',await page.$eval('#fbxFarmMenu',s=>s.options[s.selectedIndex].text).catch(()=>'MISSING'))}
 await tab('expenses'); log(P+'strip',await txt('.fbx-farmstrip'));
 await page.screenshot({path:SHOTS+'r5-'+vp.n+'-expenses-wheat.png'});
 const paddyId=await page.$eval('#fbxFarmMenu',s=>[...s.options].find(o=>/^Paddy/.test(o.text)).value);
 await page.selectOption('#fbxFarmMenu',paddyId);await page.waitForTimeout(300);
 log(P+'after switching in header, tab',await page.$eval('.fbx-tab.on',e=>e.dataset.t)); log(P+'expenses with Paddy open',await seen()); log(P+'strip',await txt('.fbx-farmstrip'));

 await tab('dash'); log(P+'compare rows',await page.$$eval('.fbx-compare tbody tr',r=>r.map(x=>x.textContent.replace(/\s+/g,' ').trim())));
 await page.screenshot({path:SHOTS+'r5-'+vp.n+'-dash.png',fullPage:true});
 const wheatBtn=await page.$$('.fbx-compare [data-act="farmopen"]'); await wheatBtn[1].click();await page.waitForTimeout(300);
 log(P+'after tapping Wheat in table',await page.$eval('#fbxFarmMenu',s=>s.options[s.selectedIndex].text)); await tab('expenses'); log(P+'expenses',await seen());
 await tab('expenses'); await page.selectOption('#fbxFarmMenu','__all');await page.waitForTimeout(300); log(P+'compare from header goes to',await page.$eval('.fbx-tab.on',e=>e.dataset.t));
 // reload keeps the open farm
 await page.reload();await page.waitForTimeout(300); log(P+'after reload open farm',await page.$eval('#fbxFarmMenu',s=>s.options[s.selectedIndex].text));
 log(P+'side scroll',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
 }catch(e){R.steps.push(P+'STOPPED: '+e.message.split('\n')[0]);await page.screenshot({path:SHOTS+'r4-'+vp.n+'-stopped.png'}).catch(()=>{})}
}
return R;
}''' % json.dumps(sa)
out=sys.argv[1] if len(sys.argv)>1 else '/projects/sandbox/.kiro/artifacts/screenshots/r4-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out)
