"""Writes a Playwright script checking the data disclosures: the farm data box, the location note and
the photo note. Run with browser_run_code_unsafe."""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s; const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/';
const HOST='https://farmbox-r9-'+Date.now()+'.test/';
const R={errors:[]}; page.on('pageerror',e=>R.errors.push(e.message)); page.setDefaultTimeout(4000);
await page.unrouteAll({behavior:'ignoreErrors'});
await page.route(HOST+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
const tab=async t=>{await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(250)};
await page.setViewportSize({width:390,height:844});
await page.goto(HOST);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(400);
R.collapsed=await page.$eval('.fbx-privacy',d=>!d.open);
await page.click('.fbx-privacy summary');await page.waitForTimeout(200);
R.openText=await page.$eval('.fbx-privacy',d=>d.innerText.replace(/\s+/g,' ').slice(0,400));
R.policyLink=await page.$eval('.fbx-privacy a',a=>a.href);
await page.$eval('.fbx-privacy',d=>d.scrollIntoView());await page.screenshot({path:SHOTS+'r9-phone-privacy.png'});
await tab('setup');
const l=await page.$$eval('.fbx-pickbox[data-for="sbr"] option',o=>o.map(x=>x.textContent).find(t=>/^Field crops/.test(t)));await page.selectOption('.fbx-pickbox[data-for="sbr"] select',{label:l});await page.waitForTimeout(250);
await page.selectOption('.fbx-pickbox[data-for="sitem"] select',{label:'Paddy'});await page.waitForTimeout(250);
for(let i=0;i<4;i++){if(await page.$('[data-act="sgeo"]'))break;const b=await page.$('[data-act="sskip"]');if(!b)break;await b.click();await page.waitForTimeout(220)}
R.locNote=await page.$eval('.fbx-locnote',e=>e.textContent).catch(()=>'MISSING');
await tab('protect');await page.fill('[data-act="ppsearch"]','paddy');await page.waitForTimeout(300);
await page.click('[data-act="ppick"]');await page.waitForTimeout(300);
await page.setInputFiles('[data-act="ppphoto"]',SHOTS+'test-early-blight.jpg');await page.waitForTimeout(1200);
R.photoNote=await page.evaluate(()=>[...document.querySelectorAll('#fbxBody p.fbx-hint')].map(p=>p.textContent).find(t=>/Gemini/.test(t))||'MISSING');
R.sideScroll=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
return R;
}''' % json.dumps(sa)
out='/projects/sandbox/.kiro/artifacts/screenshots/r9-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out)
