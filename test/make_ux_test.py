"""Writes a Playwright script that measures how much scrolling each view needs on a 390 x 844 phone.
Run the output with browser_run_code_unsafe."""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s; const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/';
const R={errors:[]}; page.on('pageerror',e=>R.errors.push(e.message));
await page.unrouteAll({behavior:'ignoreErrors'});
await page.route('https://farmbox-ux2.test/**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
await page.setViewportSize({width:390,height:844});
await page.goto('https://farmbox-ux2.test/'); await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
const H=()=>page.evaluate(()=>Math.round(document.getElementById('fbxBody').getBoundingClientRect().height));
const tab=async t=>{await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(250)};
R.h={};
for(const t of ['dash','setup','units','budget','expenses','income','guides','protect','cost']){await tab(t);R.h[t]=await H();await page.screenshot({path:SHOTS+'r2-'+t+'.png',fullPage:true})}
R.sideScroll=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
await tab('dash'); R.dashHidden=await page.$$eval('.fbx-empty-hide',e=>e.length);
await tab('guides'); R.guideDirRows=await page.$$eval('.fbx-dir',e=>e.length);
await page.click('.fbx-dir'); await page.waitForTimeout(300); R.guideAfterOpen={h:await H(),items:await page.$$eval('#fbxBody .fbx-opt',e=>e.length),pill:await page.textContent('.fbx-pill.on')};
await page.screenshot({path:SHOTS+'r2-guides-group.png'});
await page.fill('[data-act="gsearch2"]','tom'); await page.waitForTimeout(300); R.guideSearch=await page.$$eval('#fbxBody .fbx-opt',e=>e.map(x=>x.querySelector('strong').textContent).slice(0,6));
await page.fill('[data-act="gsearch2"]',''); await page.waitForTimeout(200);
await tab('setup'); await page.click('#fbxBody [data-act="sbr"]'); await page.waitForTimeout(300);
R.cropPicker=await H();
R.footVisible=await page.evaluate(()=>{const f=document.querySelector('.fbx-wzfoot');const r=f.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1});
await page.evaluate(()=>window.scrollTo(0,1200));await page.waitForTimeout(150);
R.stickyMid=await page.evaluate(()=>{const f=document.querySelector('.fbx-wzfoot').getBoundingClientRect();const t=document.getElementById('fbxTabs').getBoundingClientRect();return {footBottom:Math.round(f.bottom),tabsTop:Math.round(t.top),vh:innerHeight}});
await page.screenshot({path:SHOTS+'r2-crop-picker-mid.png'});await page.evaluate(()=>window.scrollTo(0,0));
await page.screenshot({path:SHOTS+'r2-crop-picker.png'});
await page.click('#fbxBody [data-act="sitem"]'); await page.waitForTimeout(300); R.afterCrop=await page.evaluate(()=>document.querySelector('#fbxBody h3').textContent);
// some data: a budget line -> dashboard should show all cards again
await tab('budget'); await page.fill('form[data-act="budget"] input[name="planned"]','5000'); await page.click('form[data-act="budget"] button[type="submit"]'); await page.waitForTimeout(300);
await page.screenshot({path:SHOTS+'r2-budget-filled.png'});
await tab('expenses'); await page.fill('form[data-act="expense"] input[name="amount"]','1200'); await page.fill('form[data-act="expense"] input[name="desc"]','Seed'); await page.click('form[data-act="expense"] button[type="submit"]'); await page.waitForTimeout(300);
R.expenseSaved=(await page.textContent('#fbxBody')).includes('1,200');
await tab('dash'); R.dashWithData={h:await H(),hidden:await page.$$eval('.fbx-empty-hide',e=>e.length)};
await page.screenshot({path:SHOTS+'r2-dash-data.png',fullPage:true});
return R;
}''' % json.dumps(sa)
out=sys.argv[1] if len(sys.argv)>1 else '/projects/sandbox/.kiro/artifacts/screenshots/ux-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out)
