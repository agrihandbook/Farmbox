"""Writes a Playwright script testing the season tracker on phone and desktop: template start, timeline
groups, done with cost into Expenses, skip and undo, own operation, moving the date, harvest record,
results, dashboard card, workbench section, share link import, a crop without template, and closing.
Run with browser_run_code_unsafe."""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sa=open(os.path.join(root,'farmbox-standalone.html'),encoding='utf8').read()
js=r'''async (page) => {
const SA=%s; const SHOTS='/projects/sandbox/.kiro/artifacts/screenshots/';
const HOST='https://farmbox-r10-'+Date.now()+'.test/';
const R={errors:[],steps:[]}; page.on('pageerror',e=>R.errors.push(e.message)); page.setDefaultTimeout(4000);
page.on('dialog',d=>d.accept());
await page.unrouteAll({behavior:'ignoreErrors'});
await page.route(HOST+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:SA}));
const log=(k,v)=>R.steps.push(k+': '+(typeof v==='string'?v:JSON.stringify(v)));
const tab=async t=>{await page.click('.fbx-tab[data-t="'+t+'"]');await page.waitForTimeout(250)};
const txt=s=>page.$eval(s,e=>e.textContent.replace(/\s+/g,' ').trim()).catch(()=>'(none)');
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const setup=async(brRe,subRe,crop)=>{await tab('setup');const l=await page.$$eval('.fbx-pickbox[data-for="sbr"] option',(o,re)=>o.map(x=>x.textContent).find(t=>new RegExp(re).test(t)),brRe);await page.selectOption('.fbx-pickbox[data-for="sbr"] select',{label:l});await page.waitForTimeout(250);
 if(subRe){if(await page.$('.fbx-pickbox[data-for="sseg"] select')){const s=await page.$$eval('.fbx-pickbox[data-for="sseg"] option',(o,re)=>o.map(x=>x.textContent).find(t=>new RegExp(re).test(t)),subRe);await page.selectOption('.fbx-pickbox[data-for="sseg"] select',{label:s})}else{await page.click('#fbxBody [data-act="sseg"][data-v="veg"]')}await page.waitForTimeout(250)}
 await page.selectOption('.fbx-pickbox[data-for="sitem"] select',{label:crop});await page.waitForTimeout(250);
 for(let i=0;i<6;i++){const b=await page.$('[data-act="sskip"]');if(!b)break;const t=(await b.textContent()).trim();await b.click();await page.waitForTimeout(220);if(/save/i.test(t))break}};
let shareUrl='';
for(const vp of [{w:390,h:844,n:'phone'},{w:1280,h:800,n:'desk'}]){
 const P=vp.n+' ';
 try{
 await page.setViewportSize({width:vp.w,height:vp.h});
 await page.goto(HOST+vp.n);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(400);
 log(P+'season tab exists',!!await page.$('.fbx-tab[data-t="season"]'));
 await tab('season'); log(P+'no farm',await txt('#fbxBody h3'));
 await setup('^Agronomy',null,'Wheat');
 await tab('season'); log(P+'start card',await txt('#fbxBody h3')); log(P+'draft note',(await txt('.fbx-tk-draft')).slice(0,90));
 await page.fill('form[data-act="tkbegin"] input[name="anchor"]',iso(-30)); await page.click('form[data-act="tkbegin"] button[type="submit"]');await page.waitForTimeout(300);
 log(P+'head',await txt('.fbx-tk-head h3')); log(P+'counts',await txt('.fbx-tk-count'));
 log(P+'groups',await page.$$eval('.fbx-tk-list > .fbx-opgroup > .fbx-eyebrow, .fbx-tk-list > details.fbx-opgroup > summary',e=>e.map(x=>x.textContent.trim())));
 await page.screenshot({path:SHOTS+'r10-'+vp.n+'-timeline.png'});
 const firstLate=await page.$eval('.fbx-op-late [data-act="tkopen"]',b=>b.dataset.id);
 await page.click('[data-act="tkopen"][data-id="'+firstLate+'"]');await page.waitForTimeout(250);
 await page.fill('form[data-act="tkdone"] input[name="cost"]','1200');await page.fill('form[data-act="tkdone"] input[name="note"]','tractor hire');
 await page.screenshot({path:SHOTS+'r10-'+vp.n+'-done-form.png'});
 await page.click('form[data-act="tkdone"] button[type="submit"]');await page.waitForTimeout(300);
 log(P+'after done counts',await txt('.fbx-tk-count'));
 await tab('expenses'); log(P+'expense created',(await page.textContent('#fbxBody')).includes('Field preparation'));
 await tab('season');
 const anyOpen=await page.$eval('.fbx-op [data-act="tkskip"]',b=>b.dataset.id); await page.click('[data-act="tkskip"][data-id="'+anyOpen+'"]');await page.waitForTimeout(250);
 log(P+'after skip',await txt('.fbx-tk-count'));
 await page.click('details.fbx-opgroup:has([data-act="tkundo"]) > summary');await page.waitForTimeout(150);
 await page.click('[data-act="tkundo"][data-id="'+anyOpen+'"]');await page.waitForTimeout(250); log(P+'after undo',await txt('.fbx-tk-count'));
 await page.click('details.fbx-opgroup:has(form[data-act="tkadd"]) > summary');
 await page.fill('form[data-act="tkadd"] input[name="title"]','Check field drainage');await page.click('form[data-act="tkadd"] button[type="submit"]');await page.waitForTimeout(300);
 log(P+'own op listed',(await page.textContent('.fbx-tk-list')).includes('Check field drainage'));
 const before=await page.$$eval('.fbx-op-meta',e=>e.map(x=>x.textContent)[0]);
 await page.click('details.fbx-opgroup:has(form[data-act="tkmove"]) > summary');
 await page.fill('form[data-act="tkmove"] input[name="anchor"]',iso(-25));await page.click('form[data-act="tkmove"] button[type="submit"]');await page.waitForTimeout(300);
 log(P+'moved',{head:await txt('.fbx-tk-head h3'),firstMetaBefore:before,firstMetaAfter:await page.$$eval('.fbx-op-meta',e=>e.map(x=>x.textContent)[0])});
 await page.fill('form[data-act="tkharvest"] input[name="qty"]','18');await page.selectOption('form[data-act="tkharvest"] select[name="unit"]','quintal');await page.selectOption('form[data-act="tkharvest"] select[name="grade"]','A');
 await page.click('form[data-act="tkharvest"] button[type="submit"]');await page.waitForTimeout(300);
 log(P+'results',await page.$$eval('.fbx-tk-stats .fbx-stat',s=>s.map(x=>x.textContent.replace(/\s+/g,' ').trim())));
 log(P+'related links',await page.$$eval('.fbx-related .fbx-related-t',a=>a.map(x=>x.textContent)));
 await page.click('[data-act="tkshare"]');await page.waitForTimeout(800);
 shareUrl=await page.$eval('#fbxShareOut input',i=>i.value).catch(()=>'');
 log(P+'share link length',shareUrl.length); log(P+'whatsapp button',!!await page.$('#fbxShareOut a[href^="https://wa.me/"]'));
 await page.$eval('#fbxShareOut',e=>e.scrollIntoView());await page.screenshot({path:SHOTS+'r10-'+vp.n+'-share.png'});
 await tab('dash'); log(P+'week card',await txt('.fbx-tk-week h3'));
 await page.screenshot({path:SHOTS+'r10-'+vp.n+'-dash.png'});
 const q=await page.$('.fbx-tk-week [data-act="tkquick"]'); if(q){await q.click();await page.waitForTimeout(300);log(P+'quick done opens form',{tab:await page.$eval('.fbx-tab.on',e=>e.dataset.t),form:!!await page.$('form[data-act="tkdone"]')})}
 await tab('guides'); log(P+'workbench first section',await page.$eval('.fbx-wb-tab',b=>b.textContent).catch(()=>'none'));
 await page.click('.fbx-wb-tab[data-v="season"]');await page.waitForTimeout(250); log(P+'workbench season head',await txt('.fbx-wb-body .fbx-tk-head h3'));
 // import the share link on a clean device
 await page.evaluate(()=>localStorage.clear());
 await page.goto(shareUrl.replace(/^https:\/\/[^/]+\/[^#]*/,HOST+vp.n+'-import'));await page.waitForTimeout(1200);
 log(P+'import card',await txt('.fbx-card.fbx-draft h3')); log(P+'hash cleared',await page.evaluate(()=>location.hash===''));
 await page.click('[data-act="tkinyes"]');await page.waitForTimeout(400);
 log(P+'after import',{tab:await page.$eval('.fbx-tab.on',e=>e.dataset.t),head:await txt('.fbx-tk-head h3'),farms:await page.evaluate(()=>JSON.parse(localStorage.getItem('agrihandbook_farmbox_v1')||'{}').farms.length)});
 await tab('expenses'); log(P+'imported expense',(await page.textContent('#fbxBody')).includes('Field preparation'));
 // crop with no template
 await tab('expenses');await page.selectOption('#fbxFarmMenu','__new');await page.waitForTimeout(300);
 await setup('^Horticulture','^Olericulture','Cucumber');
 await tab('season'); log(P+'no-template start',(await txt('#fbxBody .fbx-hint')).slice(0,80));
 await page.click('form[data-act="tkbegin"] button[type="submit"]');await page.waitForTimeout(300); log(P+'no-template counts',await txt('.fbx-tk-count'));
 // close the wheat season
 await tab('expenses'); const wid=await page.$eval('#fbxFarmMenu',s=>[...s.options].find(o=>/Wheat/.test(o.text)).value); await page.selectOption('#fbxFarmMenu',wid);await page.waitForTimeout(300);
 await tab('season'); await page.click('[data-act="tkclose"]');await page.waitForTimeout(300);
 log(P+'after close',{start:await txt('#fbxBody .fbx-card h3'),past:await txt('.fbx-card:has(> h3) .fbx-row')});
 log(P+'side scroll',await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
 }catch(e){R.steps.push(P+'STOPPED: '+e.message.split('\n')[0]);await page.screenshot({path:SHOTS+'r10-'+vp.n+'-stopped.png'}).catch(()=>{})}
}
return R;
}''' % json.dumps(sa)
out='/projects/sandbox/.kiro/artifacts/screenshots/r10-test.js'
open(out,'w',encoding='utf8').write(js); print('wrote',out)
