"""Writes a Playwright script testing photo diagnosis: several photos, affected part, ticked signs, the new
reader's reply, the fallback to the old reader, and the workbench's plant protection. The readers are
stubbed with page.route so the test does not spend Gemini quota. Run with browser_run_code_unsafe."""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s; const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/'; const IMG=SHOTS+'test-early-blight.jpg';
const HOST='https://farmbox-r7-'+Date.now()+'.test/';
const R={errors:[],steps:[]}; page.on('pageerror',e=>R.errors.push(e.message)); page.setDefaultTimeout(4000);
await page.unrouteAll({behavior:'ignoreErrors'});
await page.route(HOST+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
let sent=null, mode='ok', legacyHit=0;
await page.route('https://farmbox-photo.ramesha-prasanna1994.workers.dev/**',async r=>{
 const b=JSON.parse(r.request().postData()||'{}'); sent={images:(b.images||[]).length,part:b.part,symptoms:b.symptoms,item:b.item,cands:(b.candidates||[]).length,firstIsJpeg:/^data:image\/jpeg;base64,/.test((b.images||[])[0]||'')};
 if(mode==='down')return r.fulfill({status:502,contentType:'application/json',body:'{"ok":false,"error":"reader unavailable"}'});
 const c=(b.candidates||[])[0]||{n:'x',k:'Disease',s:'',a:''};
 return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,matches:[{n:c.n,k:c.k,s:c.s,a:c.a,confidence:'high',seen:'brown rings'}],guess:'',note:'Test note',observed:'Brown spots with rings on two leaves',quality:'good',model:'stub'})});
});
await page.route('https://superagent-275d7459.base44.app/**',r=>{legacyHit++;return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,matches:[],guess:'Legacy guess',note:'from the old reader'})})});
const log=(k,v)=>R.steps.push(k+': '+(typeof v==='string'?v:JSON.stringify(v)));
const tab=async t=>{await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(250)};
for(const vp of [{w:390,h:844,n:'phone'},{w:1280,h:800,n:'desk'}]){
 const P=vp.n+' ';
 try{
 await page.setViewportSize({width:vp.w,height:vp.h});
 await page.goto(HOST+vp.n);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(300);
 await tab('protect');
 await page.fill('[data-act="ppsearch"]','tomato');await page.waitForTimeout(300);
 await page.click('[data-act="ppick"][data-v="Tomato"]');await page.waitForTimeout(300);
 log(P+'photo tip shown',!!await page.$('.fbx-phototip'));
 await page.setInputFiles('[data-act="ppphoto"]',IMG);await page.waitForTimeout(1200);
 log(P+'after first photo',{img:!!await page.$('img[alt="the photo you uploaded"]'),addBtn:!!await page.$('[data-act="ppphoto2"]'),part:!!await page.$('[data-act="pppart"]')});
 await page.setInputFiles('[data-act="ppphoto2"]',IMG);await page.waitForTimeout(1200);
 log(P+'thumbs',await page.$$eval('.fbx-thumb img',e=>e.length)); log(P+'count text',await page.$eval('.fbx-thumbs + p',e=>e.textContent));
 await page.setInputFiles('[data-act="ppphoto2"]',IMG);await page.waitForTimeout(1200);
 log(P+'add button gone at 3',!await page.$('[data-act="ppphoto2"]'));
 await page.click('[data-act="ppextradel"][data-v="1"]');await page.waitForTimeout(300); log(P+'after removing one',await page.$$eval('.fbx-thumb img',e=>e.length));
 await page.selectOption('[data-act="pppart"]','Leaf');
 await page.click('[data-act="ppsym"][data-v="spot"]');await page.waitForTimeout(300);
 log(P+'privacy note',await page.$eval('.fbx-observed, [data-act="ppread"]',()=>[...document.querySelectorAll('#fbxBody p.fbx-hint')].map(p=>p.textContent).find(t=>/Gemini/.test(t))||'missing'));
 await page.screenshot({path:SHOTS+'r7-'+vp.n+'-photos.png'});
 mode='ok'; await page.click('[data-act="ppread"]');await page.waitForTimeout(1200);
 log(P+'sent to new reader',sent);
 log(P+'result',{observed:await page.$eval('.fbx-observed',e=>e.textContent).catch(()=>'none'),match:await page.evaluate(()=>{const c=[...document.querySelectorAll('.fbx-card .fbx-eyebrow')].find(e=>e.textContent==='From your photo');return c?c.parentElement.querySelector('b + span, b').textContent:'none'})});
 await page.screenshot({path:SHOTS+'r7-'+vp.n+'-result.png'});
 mode='down'; legacyHit=0; await page.click('[data-act="ppread"]');await page.waitForTimeout(1500);
 log(P+'fallback to old reader',{legacyHit,shown:(await page.textContent('#fbxBody')).includes('Legacy guess')});
 // workbench: plant protection is the full tool on the farm's crop
 await tab('setup');
 const l=await page.$$eval('.fbx-pickbox[data-for="sbr"] option',o=>o.map(x=>x.textContent).find(t=>/^Vegetables/.test(t)));await page.selectOption('.fbx-pickbox[data-for="sbr"] select',{label:l});await page.waitForTimeout(250);
 if(await page.$('.fbx-pickbox[data-for="sseg"] select')){const s=await page.$$eval('.fbx-pickbox[data-for="sseg"] option',o=>o.map(x=>x.textContent).find(t=>/^Olericulture/.test(t)));await page.selectOption('.fbx-pickbox[data-for="sseg"] select',{label:s})}else if(await page.$('#fbxBody [data-act="sseg"]')){await page.click('#fbxBody [data-act="sseg"][data-v="veg"]')}
 await page.waitForTimeout(250);await page.selectOption('.fbx-pickbox[data-for="sitem"] select',{label:'Tomato'});await page.waitForTimeout(250);
 for(let i=0;i<6;i++){const b=await page.$('[data-act="sskip"]');if(!b)break;const t=(await b.textContent()).trim();await b.click();await page.waitForTimeout(220);if(/save/i.test(t))break}
 await tab('guides'); await page.click('.fbx-wb-tab[data-v="protect"]');await page.waitForTimeout(300);
 log(P+'workbench protect',{upload:!!await page.$('.fbx-wb-protect [data-act="ppphoto"]'),cropShown:await page.$eval('.fbx-wb-protect h3',e=>e.textContent).catch(()=>'none'),pickerHidden:await page.$eval('.fbx-wb-protect [data-act="ppsearch"]',e=>getComputedStyle(e.closest('.fbx-card')).display).catch(()=>'not rendered'),changeCropHidden:await page.$eval('.fbx-wb-protect [data-act="ppclear"]',e=>getComputedStyle(e).display).catch(()=>'not rendered')});
 await page.setInputFiles('.fbx-wb-protect [data-act="ppphoto"]',IMG);await page.waitForTimeout(1200);
 mode='ok'; await page.click('.fbx-wb-protect [data-act="ppread"]');await page.waitForTimeout(1200);
 log(P+'workbench read',{item:sent&&sent.item,observed:!!await page.$('.fbx-wb-protect .fbx-observed'),stillInWorkbench:await page.$eval('.fbx-wb-tab.on',e=>e.textContent).catch(()=>'left')});
 await page.screenshot({path:SHOTS+'r7-'+vp.n+'-workbench.png'});
 log(P+'side scroll',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
 }catch(e){R.steps.push(P+'STOPPED: '+e.message.split('\n')[0]);await page.screenshot({path:SHOTS+'r7-'+vp.n+'-stopped.png'}).catch(()=>{})}
}
return R;
}''' % json.dumps(sa)
out=sys.argv[1] if len(sys.argv)>1 else '/projects/sandbox/.kiro/artifacts/screenshots/r7-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out)
