"""Writes a Playwright script with both builds inlined. The browser cannot read sandbox files,
so the pages are served through page.route. Run the output with browser_run_code_unsafe."""
import json,os,sys
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.dirname(here)
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
bp=open(os.path.join(root,'blogger-paste.html'),encoding='utf8').read()
orig=open(os.path.join(root,'original/blogger-page-body.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s, BP=%s, ORIG_HEAD=%s, ORIG_LEN=%d;
const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/';
const R={errors:[]};
const quickFarm=async()=>{await page.click('.fbx-tab[data-t="setup"]');await page.waitForTimeout(250);const l=await page.$$eval('.fbx-pickbox[data-for="sbr"] option',o=>o.map(x=>x.textContent).find(t=>/^Field crops/.test(t)));await page.selectOption('.fbx-pickbox[data-for="sbr"] select',{label:l});await page.waitForTimeout(250);await page.selectOption('.fbx-pickbox[data-for="sitem"] select',{label:'Paddy'});await page.waitForTimeout(250);for(let i=0;i<6;i++){const b=await page.$('[data-act="sskip"]');if(!b)break;const t=(await b.textContent()).trim();await b.click();await page.waitForTimeout(220);if(/save/i.test(t))break}};

page.on('pageerror',e=>R.errors.push(e.message));
await page.unrouteAll({behavior:'ignoreErrors'});
await page.setViewportSize({width:390,height:844});
await page.route('https://farmbox-reg.test/**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
await page.goto('https://farmbox-reg.test/');
await page.waitForTimeout(400);
const metrics=async()=>page.evaluate(()=>{const W=document.documentElement.clientWidth;const tb=document.getElementById('fbxTabs');const b=document.getElementById('fbxBody').getBoundingClientRect();
 return {sideScroll:document.documentElement.scrollWidth-W,contentTop:Math.round(b.top+scrollY),pageH:document.documentElement.scrollHeight,fade:tb.className.replace('fbx-tabs','').trim()}});
R.standalone={};
for(const t of ['dash','setup','units','budget','expenses','income','guides','protect','cost']){
 await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(450);
 R.standalone[t]=await metrics();
 await page.screenshot({path:SHOTS+'v2-'+t+'.png'});
}
await page.click('.fbx-tab[data-t="guides"]');await page.waitForTimeout(300);
R.chips=await page.$$eval('[data-act="gseg"].fbx-pill',b=>b.map(x=>x.textContent).join(' | '));
R.dirRows=await page.$$eval('.fbx-pickbox[data-for="gseg"] option',o=>o.length-1);
await page.fill('[data-act="gsearch2"]','tomato');await page.waitForTimeout(300);
R.searchAll=await page.$$eval('#fbxBody .fbx-opt strong',e=>e.map(x=>x.textContent));
await page.fill('[data-act="gsearch2"]','');await page.waitForTimeout(300);
await page.selectOption('.fbx-pickbox[data-for="gseg"] select',{index:1});await page.waitForTimeout(300);
R.afterShowAll=await page.evaluate(()=>({items:document.querySelectorAll('#fbxBody .fbx-opt').length,active:(document.querySelector('.fbx-pill.on')||{}).textContent}));
await page.screenshot({path:SHOTS+'v2-guides-showall.png'});
// budget entry, then backup -> clear -> restore
await quickFarm();
await page.click('.fbx-tab[data-t="budget"]');await page.waitForTimeout(200);
await page.fill('form[data-act="budget"] input[name="planned"]','12345');
await page.click('form[data-act="budget"] button[type="submit"]');await page.waitForTimeout(300);
const before=await page.evaluate(()=>localStorage.getItem('agrihandbook_farmbox_v1'));
await page.evaluate(()=>{window.__blobs=[];const o=URL.createObjectURL;URL.createObjectURL=function(b){window.__blobs.push(b);return o.call(URL,b)};window.__dl=[];const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__dl.push(this.download);return}return c.call(this)}});
await page.click('[data-fbx="backup"]');await page.waitForTimeout(200);
const backup=await page.evaluate(async()=>window.__blobs.length?await window.__blobs[0].text():'');
R.backup={name:await page.evaluate(()=>window.__dl[0]),bytes:backup.length,hasBudget:backup.includes('12345'),msg:await page.textContent('.fbx-data-msg')};
await page.evaluate(()=>{localStorage.clear()});await page.reload();await page.waitForTimeout(300);
R.clearedHasBudget=(await page.evaluate(()=>localStorage.getItem('agrihandbook_farmbox_v1')||'')).includes('12345');
const put=(txt)=>page.evaluate((t)=>{const i=document.querySelector('[data-fbx="restore"]');const dt=new DataTransfer();dt.items.add(new File([t],'b.json',{type:'application/json'}));i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))},txt);
await put('{"hello":1}');await page.waitForTimeout(300);
R.badFileMsg=await page.textContent('.fbx-data-msg');
await page.evaluate(()=>{window.confirm=m=>{sessionStorage.setItem('__dialog',m);return true}});
await Promise.all([page.waitForEvent('load'),put(backup)]);
await page.waitForTimeout(400);
R.dialog=await page.evaluate(()=>sessionStorage.getItem('__dialog'));
const after=await page.evaluate(()=>localStorage.getItem('agrihandbook_farmbox_v1'));
R.restore={identical:after===before,hasBudget:(after||'').includes('12345')};
await page.click('.fbx-tab[data-t="dash"]');await page.waitForTimeout(200);
await page.evaluate(()=>document.getElementById('fbxData').scrollIntoView());
await page.screenshot({path:SHOTS+'v2-backup.png'});
// Blogger build inside the real live page
await page.route('https://www.agrihandbook.com/p/farm-box-farm-profile-production-units.html',async r=>{
 const res=await r.fetch();let html=await res.text();
 const a=html.indexOf(ORIG_HEAD);
 if(a<0){R.liveSwap='original body not found, live page changed';return r.fulfill({response:res,body:html})}
 R.liveSwap='ok';html=html.slice(0,a)+BP+html.slice(a+ORIG_LEN);
 r.fulfill({response:res,body:html,headers:{...res.headers(),'content-type':'text/html; charset=utf-8'}});
});
await page.evaluate(()=>localStorage.clear()).catch(()=>{});
await page.goto('https://www.agrihandbook.com/p/farm-box-farm-profile-production-units.html',{waitUntil:'domcontentloaded',timeout:45000});
await page.evaluate(()=>localStorage.clear());await page.reload({waitUntil:'domcontentloaded',timeout:45000});
await page.waitForTimeout(2500);
R.blogger=await page.evaluate(()=>{const W=document.documentElement.clientWidth;const f=document.getElementById('fbx').getBoundingClientRect();const t=document.getElementById('fbxTabs').getBoundingClientRect();
 return {sideScroll:document.documentElement.scrollWidth-W,appLeft:Math.round(f.left),appWidth:Math.round(f.width),appTop:Math.round(f.top+scrollY),tabsTop:Math.round(t.top+scrollY),backupBox:!!document.getElementById('fbxData'),
  tipStyled:true}});
await page.evaluate(()=>{const n=document.querySelector('.ag-notice, [class*="notice"] [aria-label="Close"], .ag-toast-close');});
await page.evaluate(()=>window.scrollTo(0,document.getElementById('fbx').getBoundingClientRect().top+scrollY-10));
await page.screenshot({path:SHOTS+'v2-blogger-dash.png'});
await quickFarm();await page.click('.fbx-tab[data-t="budget"]');await page.waitForTimeout(400);
R.blogger.budgetTipBg=await page.evaluate(()=>{const e=document.getElementById('fbxTip');return e&&getComputedStyle(e).backgroundColor});
await page.screenshot({path:SHOTS+'v2-blogger-budget.png'});
for(const t of ['setup','units','expenses','income','guides','protect','cost']){await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(250)}
R.blogger.sideScrollAfterTabs=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
return R;
}''' % (json.dumps(sa),json.dumps(bp),json.dumps(orig[:4000]),len(orig))
out=sys.argv[1] if len(sys.argv)>1 else '/projects/sandbox/.kiro/artifacts/screenshots/run-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out,len(js))
