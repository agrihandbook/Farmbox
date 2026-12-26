/* ===== Farm Box round 3 (inside the app): step chips you can click, Skip on optional steps,
   delete an unfinished setup, and an "Unfinished setup" card on the dashboard ===== */
var OPTIONAL_STEPS={'var':1,loc:1,land:1,pick:1};
function draftOpen(){return !!(F.br&&!F.done)}
function draftConfirm(){return !!(S.ui&&S.ui.draftDel)}
function draftAsk(on){S.ui=S.ui||{};S.ui.draftDel=on?1:0}
function draftDelete(){
 var e=farmById(S.active);
 if(e&&!(e.f&&e.f.done))S.farms=(S.farms||[]).filter(function(x){return x.id!==e.id});
 var nx=(S.farms||[])[0];
 if(nx){S.active=nx.id;farmApply(nx)}
 else{S.active='';F=fBlank();fSave()}
 draftAsk(false);save();
}
function draftConfirmRow(){
 return '<div class="fbx-draft-ask"><span>Delete this unfinished setup? Anything already entered for it is removed too.</span>'+
  '<button class="fbx-btn sm" data-act="sdelok">Yes, delete</button><button class="fbx-btn ghost sm" data-act="sdelno">Keep it</button></div>';
}

var _setupView=VIEWS.setup;
VIEWS.setup=function(){
 var h=_setupView();
 if(!curSeg()&&!curBr())return h;
 var steps=stepList();
 F.reach=Math.min(Math.max(F.reach||0,F.step),steps.length-1);
 /* step chips: earlier steps, and later ones already reached, open with a click */
 h=h.replace(/<div class="fbx-st([^"]*)"><i>(\d+)<\/i>([^<]*)<\/div>/g,function(m,cls,n,label){
  var i=+n-1,go=i!==F.step&&i<=F.reach;
  return '<button type="button" class="fbx-st'+cls+(go?' fbx-st-go':'')+'"'+(go?' data-act="sjump" data-v="'+i+'" title="Go to '+label+'"':' disabled')+'><i>'+n+'</i>'+label+'</button>';
 });
 var k=steps[F.step];
 var skip=OPTIONAL_STEPS[k]?'<button class="fbx-btn ghost fbx-skip" data-act="sskip">'+(F.step>=steps.length-1?'Skip and save':'Skip')+'</button>':'';
 h=h.replace('<div class="fbx-wzfoot"><button class="fbx-back" data-act="sback">&larr; Back</button>',
  '<div class="fbx-wzfoot"><button class="fbx-back" data-act="sback">&larr; Back</button><span class="fbx-wzgap"></span>'+skip);
 if(!F.done){
  var del=draftConfirm()?draftConfirmRow():'<button class="fbx-linkbtn" data-act="sdel">Delete this setup</button>';
  h=h.replace('<p class="fbx-saved">','<div class="fbx-draftbar">'+del+'</div><p class="fbx-saved">');
 }
 return h;
};

var _dashView=VIEWS.dash;
VIEWS.dash=function(){
 var h=_dashView();
 if(!draftOpen())return h;
 var steps=stepList(),st=Math.min(F.step,steps.length-1);
 var c='<div class="fbx-card fbx-draft"><p class="fbx-eyebrow">Unfinished setup</p>'+
  '<h3 class="fbx-h2" style="margin:3px 0 2px">'+esc((F.name||'').trim()||farmDefaultName(F))+'</h3>'+
  '<p class="fbx-hint" style="margin:0 0 10px">'+esc(summaryLine())+' Next: step '+(st+1)+' of '+steps.length+', '+esc(stepLabel(steps[st],st))+'.</p>';
 c+=draftConfirm()?draftConfirmRow():'<div class="fbx-flex fbx-draft-btns"><button class="fbx-btn sm" data-act="dcont">Continue</button><button class="fbx-btn ghost sm" data-act="dedit">Edit from the start</button><button class="fbx-btn ghost sm" data-act="sdel">Delete</button></div>';
 c+='</div>';
 return c+h;
};

root.addEventListener('click',function(ev){
 var t=ev.target.closest('[data-act]');if(!t)return;
 var a=t.getAttribute('data-act'),v=t.getAttribute('data-v');
 /* a new choice early on changes the steps after it, so they have to be visited again */
 if(a==='sbr'||a==='sseg'||a==='sitem'||a==='svar'||a==='sreset'){F.reach=F.step;fSave();if(tab==='setup')render();return}
 if(a==='sjump'){var i=+v,sl=stepList();if(i>=0&&i<sl.length&&i<=(F.reach||0)){F.step=i;fSave();render();var c=body.querySelector('.fbx-prog');if(c&&c.getBoundingClientRect().top<0)c.scrollIntoView({block:'start'})}return}
 if(a==='sskip'){
  var steps=stepList(),k=steps[F.step];
  if(!OPTIONAL_STEPS[k])return;
  if(F.step>=steps.length-1){F.done=true;fSave();farmCommit();tab='dash';render();toast('Farm saved');return}
  F.step++;F.reach=Math.max(F.reach||0,F.step);fSave();render();return;
 }
 if(a==='sdel'){draftAsk(true);render();return}
 if(a==='sdelno'){draftAsk(false);render();return}
 if(a==='sdelok'){draftDelete();tab='dash';render();toast('Setup deleted');return}
 if(a==='dcont'){tab='setup';render();window.scrollTo(0,0);return}
 if(a==='dedit'){F.step=0;fSave();tab='setup';render();window.scrollTo(0,0);return}
 if(a==='fedit'){
  if(v&&v!==S.active){farmStash();var e=farmById(v);if(!e)return;S.active=e.id;farmApply(e);save()}
  F.step=0;fSave();tab='setup';render();window.scrollTo(0,0);return;
 }
});

/* ===== round 4: one farm is always "open"; make that visible and switchable everywhere ===== */
var FARM_TABS={units:1,budget:1,expenses:1,income:1,stock:1,cost:1};
function farmLabel(e){var f=e.f||{};if(!(e.name||'').trim()&&!f.br)return 'New farm (not set up yet)';return farmNameOf(e)+(f.br&&!f.done?' (unfinished)':'')}
function openFarmName(){var e=farmById(S.active);return e?farmNameOf(e):((F.name||'').trim()||(F.br?farmDefaultName(F):''))}
function startNewFarm(){
 farmStash();S.farms=S.farms||[];
 var e=farmNewEntry(null);S.farms.push(e);S.active=e.id;farmApply(e);save();
 tab='setup';F.step=0;F.reach=0;fSave();render();window.scrollTo(0,0);toast('New farm started');
}
function switchFarm(id){
 if(!id||id===S.active)return;
 farmStash();var e=farmById(id);if(!e)return;
 S.active=e.id;farmApply(e);save();render();toast('Now showing '+farmNameOf(e));
}

/* header: the title shows the open farm's name */
function renderFarmPick(){
 var list=S.farms||[],h1=root.querySelector('.fbx-hero .fbx-h1');if(!h1)return;
 if(list.length&&S.active)h1.textContent=farmLabel(farmById(S.active)||{name:openFarmName()});
 else h1.textContent=F.br?openFarmName()+' (unfinished)':'Your farm at a glance';
}
function farmOptions(){
 var list=S.farms||[];
 return list.map(function(e){return '<option value="'+esc(e.id)+'"'+(e.id===S.active?' selected':'')+'>'+esc(farmLabel(e))+'</option>'}).join('')+
  '<option disabled>\u2500\u2500\u2500\u2500\u2500\u2500</option>'+(list.length>1?'<option value="__all">Compare all farms</option>':'')+'<option value="__new">+ Set up a new farm</option>';
}
function onFarmMenu(v){
 if(v==='__new'){startNewFarm();return}
 if(v==='__all'){tab='dash';render();var c=body.querySelector('.fbx-compare');if(c)c.scrollIntoView({block:'start'});return}
 switchFarm(v);
}

/* data tabs say which farm the entries go to, and ask for a farm when there is none */
function hasLooseData(){return !!((S.budgets||[]).length||(S.expenses||[]).length||(S.incomes||[]).length||(S.units||[]).length||(S.items||[]).length)}
function farmFirstCard(){
 var draft=F.br&&!F.done;
 return '<div class="fbx-card fbx-farmfirst"><p class="fbx-eyebrow">One farm at a time</p><h3 class="fbx-h2" style="margin:3px 0 4px">'+(draft?'Finish setting up '+esc(openFarmName())+' first':'Set up a farm first')+'</h3>'+
  '<p class="fbx-hint" style="margin:0 0 12px">Units, budget, expenses, sales and stock are kept separately for each farm, so Farm Box needs to know which farm they belong to. Only the branch and crop are required, everything else can be skipped.</p>'+
  '<button class="fbx-btn" data-act="'+(draft?'dcont':'wzstart')+'">'+(draft?'Continue the setup':'Set up a farm')+'</button></div>';
}
function farmStrip(){
 if(!(S.farms||[]).length)return '';
 var word={setup:'Setting up'}[tab]||'Entries go to';
 return '<div class="fbx-farmstrip"><label class="fbx-farmstrip-l" for="fbxFarmMenu">'+word+'</label>'+
  '<select id="fbxFarmMenu" class="fbx-farmmenu" data-act="farmmenu" aria-label="Farm">'+farmOptions()+'</select>'+
  '<span class="fbx-farmstrip-s">Season '+esc(S.season)+'</span></div>';
}
var BASE_VIEWS={};
Object.keys(FARM_TABS).forEach(function(k){
 var base=VIEWS[k];if(!base)return;BASE_VIEWS[k]=base;
 VIEWS[k]=function(){
  if(!(S.farms||[]).length&&!hasLooseData())return farmFirstCard();
  return farmStrip()+base();
 };
});

/* dashboard: compare every farm for the season, one tap opens a farm */
function farmTotals(e){
 var live=e.id===S.active,b=live?S.budgets:(e.budgets||[]),x=live?S.expenses:(e.expenses||[]),i=live?S.incomes:(e.incomes||[]);
 var inS=function(r){return !r.season||r.season===S.season};
 var planned=sum(b.filter(inS),function(r){return r.planned}),spent=sum(x.filter(inS),function(r){return r.amount}),income=sum(i.filter(inS),function(r){return r.amount});
 return {planned:planned,spent:spent,income:income,net:income-spent};
}
function moneyS(n){return (n<0?'\u2212':'')+money(Math.abs(n))}
function compareCard(){
 var list=S.farms||[];if(list.length<2)return '';
 var tot={planned:0,spent:0,income:0,net:0};
 var rows=list.map(function(e){var t=farmTotals(e);for(var k in tot)tot[k]+=t[k];
  return '<tr'+(e.id===S.active?' class="on"':'')+'><th><button class="fbx-linkbtn fbx-linkbtn-plain" data-act="farmopen" data-v="'+esc(e.id)+'">'+esc(farmLabel(e))+'</button>'+(e.id===S.active?' <small>open</small>':'')+'</th><td>'+money(t.planned)+'</td><td>'+money(t.spent)+'</td><td>'+money(t.income)+'</td><td class="'+(t.net<0?'neg':'')+'">'+moneyS(t.net)+'</td></tr>'}).join('');
 return '<div class="fbx-card fbx-compare"><h3 class="fbx-h2">All farms, season '+esc(S.season)+'</h3><p class="fbx-hint">Tap a farm to open it. The rest of Farm Box then shows that farm.</p>'+
  '<div class="fbx-tablewrap"><table class="fbx-tbl"><thead><tr><th>Farm</th><th>Planned</th><th>Spent</th><th>Income</th><th>Net</th></tr></thead><tbody>'+rows+
  '<tr><th>All farms</th><td>'+money(tot.planned)+'</td><td>'+money(tot.spent)+'</td><td>'+money(tot.income)+'</td><td class="'+(tot.net<0?'neg':'')+'">'+moneyS(tot.net)+'</td></tr></tbody></table></div></div>';
}
var _dashView2=VIEWS.dash;
VIEWS.dash=function(){
 var h=_dashView2(),c=compareCard();
 if(!c)return h;
 var at='<div class="fbx-stats">';
 return h.indexOf(at)>=0?h.replace(at,c+at):h+c;
};

var _setupView2=VIEWS.setup;
VIEWS.setup=function(){
 var h=farmStrip()+_setupView2();
 return h.replace('<div id="fbxWx">','<p class="fbx-hint fbx-locnote">The district and state, or your position if you press Use my location, are sent to Open-Meteo only to get the weather. Everything you type here stays on this device; the position is not saved.</p><div id="fbxWx">');
};

/* ===== round 6: the workbench holds everything for the open farm, not only the guide and protection ===== */
var WB_SECTIONS=[['guide',null],['protect',null],['units','Units'],['budget','Budget'],['expenses','Expenses'],['income','Income'],['stock','Stock'],['cost','Cost per kg']];
function wbLabel(k){for(var i=0;i<WB_SECTIONS.length;i++)if(WB_SECTIONS[i][0]===k)return WB_SECTIONS[i][1]||wsecLabel(k);return k}
guideWorkbench=function(){
 var it=curItem();
 if(!it)return '<div class="fbx-card"><h3 class="fbx-h2">Your workbench</h3><p class="fbx-hint">The workbench opens on the crop you set up: its guide, plant protection, units, budget, expenses, sales, stock and cost per kg in one place. Pick your branch and crop in Farm setup once, and it fills itself.</p><button class="fbx-btn sm" data-act="wzstart">Set up my farm &rarr;</button></div>';
 var ok=WB_SECTIONS.some(function(x){return x[0]===WSEC&&(x[1]===null||BASE_VIEWS[x[0]])});
 if(!ok)WSEC='guide';
 var bar='<div class="fbx-card fbx-wb"><div class="fbx-wb-head"><div><p class="fbx-eyebrow">Workbench</p><h3 class="fbx-h2" style="margin:2px 0 0">'+esc(openFarmName()||it.n)+'</h3>'+
  '<p class="fbx-hint" style="margin:2px 0 0">Everything for this farm in one place. Entries made here are the same as in the tabs above.</p></div></div>'+
  '<div class="fbx-wb-nav" role="tablist">'+WB_SECTIONS.filter(function(x){return x[1]===null||BASE_VIEWS[x[0]]}).map(function(x){
   var on=WSEC===x[0];
   return '<button class="fbx-wb-tab'+(on?' on':'')+'" role="tab" aria-selected="'+on+'" data-act="wsec" data-v="'+x[0]+'">'+esc(wbLabel(x[0]))+'</button>';
  }).join('')+'</div></div>';
 var inner=(WSEC==='guide'||WSEC==='protect')?'<div class="fbx-card">'+stepBody(WSEC)+'</div>':BASE_VIEWS[WSEC]();
 return bar+'<div class="fbx-wb-body">'+inner+'</div>';
};
/* in the Crop guides tab, the guide library follows only the guide and protection sections */
var _guidesView=VIEWS.guides;
VIEWS.guides=function(){
 if(WSEC!=='guide'&&WSEC!=='protect'&&curItem()&&!(typeof GVIEW!=='undefined'&&GVIEW.item))return guideWorkbench();
 return _guidesView();
};

var _renderBase=render;
function wbNavCentre(){var nv=body.querySelector('.fbx-wb-nav'),on=nv&&nv.querySelector('.fbx-wb-tab.on');if(!on||nv.scrollWidth<=nv.clientWidth)return;nv.scrollLeft=Math.max(0,on.offsetLeft-nv.offsetLeft-(nv.clientWidth-on.offsetWidth)/2)}
render=function(){_renderBase();renderFarmPick();wbNavCentre()};

root.addEventListener('change',function(ev){
 var t=ev.target;if(!t.getAttribute||t.getAttribute('data-act')!=='farmmenu')return;
 onFarmMenu(t.value);
});
root.addEventListener('click',function(ev){
 var t=ev.target.closest('[data-act]');if(!t)return;
 var a=t.getAttribute('data-act'),v=t.getAttribute('data-v');
 if(a==='farmopen'){switchFarm(v);return}
 if(a==='wsec'){var nv=body.querySelector('.fbx-wb-nav');if(nv&&nv.getBoundingClientRect().top<0)nv.scrollIntoView({block:'start'});return}
});

/* ===== round 7: photo diagnosis through our own reader, up to 3 photos, the affected part,
   and the workbench's plant protection uses the full diagnosis tool ===== */
var PHOTO_API='https://farmbox-photo.ramesha-prasanna1994.workers.dev/identify';
var PHOTO_MAX=3;
var PARTS=['Leaf','Underside of leaf','Stem or branch','Fruit or pod','Flower','Root or base','Whole plant'];
PPT.extra=PPT.extra||[];PPT.part=PPT.part||'';
function pptPhotos(){return [PPT.photo].concat(PPT.extra||[]).filter(Boolean).slice(0,PHOTO_MAX)}
function pptSymLabels(){var on=PPT.sym||[];return SYMS.filter(function(s){return on.indexOf(s[0])>=0}).map(function(s){return s[1]})}

pptRead=function(){
 var prof=ppProf(PPT.item);
 if(!PPT.photo||!prof||PPT.reading)return;
 PPT.reading=true;PPT.aiErr='';render();
 var finish=function(ok,data,msg){
  PPT.reading=false;
  if(ok)PPT.ai=data;
  else{PPT.ai=null;PPT.aiErr=msg||'The photo reader did not answer. Press Read the photo again in a minute, or tick the signs below for the matches.'}
  render();
 };
 var cands=pptCandidates(prof);
 var send=function(url,payload,ms,cb){
  var x=new XMLHttpRequest();x.open('POST',url,true);x.setRequestHeader('content-type','application/json');x.timeout=ms;
  x.onload=function(){var d=null;try{d=JSON.parse(x.responseText||'{}')}catch(e){}cb(x.status,d)};
  x.onerror=function(){cb(0,null)};x.ontimeout=function(){cb(-1,null)};
  x.send(JSON.stringify(payload));
 };
 var legacy=function(){
  /* the earlier Base44 reader stays as a backup while the new one beds in */
  send(PP_API,{image:PPT.photo,item:PPT.item,candidates:cands},60000,function(st,d){
   if(st===200&&d&&d.ok)finish(true,{matches:d.matches||[],guess:d.guess||'',note:d.note||''});
   else finish(false,null,st===0?'The photo reader could not be reached. Check the connection and press Read the photo again.':null);
  });
 };
 send(PHOTO_API,{images:pptPhotos(),item:PPT.item,part:PPT.part,symptoms:pptSymLabels(),candidates:cands},65000,function(st,d){
  if(st===200&&d&&d.ok){finish(true,{matches:d.matches||[],guess:d.guess||'',note:d.note||'',observed:d.observed||'',quality:d.quality||''});return}
  if(st===429&&d&&d.error){finish(false,null,'You have sent a lot of photos in a short time. Wait a few minutes and try again.');return}
  if(st===413){finish(false,null,'The photos are too large. Try fewer or smaller photos.');return}
  legacy();
 });
};

/* the photo card: extra photos, the affected part, and what the reader saw */
var _protectView=VIEWS.protect;
VIEWS.protect=function(){
 var h=_protectView();
 if(!PPT.item)return h;
 var tip='<p class="fbx-hint fbx-phototip">For the best reading: a sharp close-up in daylight, the problem filling most of the photo. Add the underside of the leaf or the whole plant as extra photos.</p>';
 h=h.replace('<div class="fbx-f"><label>Upload a photo of the affected part</label>',tip+'<div class="fbx-f"><label>Upload a photo of the affected part</label>');
 if(!PPT.photo)return h;
 var at=h.indexOf('alt="the photo you uploaded"');if(at<0)return h;
 var end=h.indexOf('</div>',at)+6;
 var extra=(PPT.extra||[]).map(function(src,i){return '<div class="fbx-thumb"><img src="'+src+'" alt="extra photo '+(i+2)+'"><button type="button" class="fbx-thumb-x" data-act="ppextradel" data-v="'+i+'" aria-label="Remove this photo">\u00d7</button></div>'}).join('');
 var more=pptPhotos().length<PHOTO_MAX?'<label class="fbx-thumb fbx-thumb-add"><input type="file" accept="image/*" data-act="ppphoto2"><span>+ Add photo</span></label>':'';
 var parts='<div class="fbx-f fbx-partpick"><label>Which part is shown?</label><select data-act="pppart"><option value="">Choose the part</option>'+PARTS.map(function(p){return '<option'+(PPT.part===p?' selected':'')+'>'+esc(p)+'</option>'}).join('')+'</select></div>';
 h=h.slice(0,end)+'<div class="fbx-thumbs">'+extra+more+'</div><p class="fbx-hint" style="margin:4px 0 8px">'+pptPhotos().length+' of '+PHOTO_MAX+' photos.</p>'+parts+h.slice(end);
 h=h.replace('<p class="fbx-hint" style="margin:2px 0 0">The photo is sent to the plant protection reader, which names the closest problems below. It is not saved and not shown to anyone.</p>',
  '<p class="fbx-hint" style="margin:2px 0 0">The photos, the crop, the part and the signs you tick are sent through the AgriHandbook photo reader (or its Base44 backup) to Google Gemini, which compares them with the problems listed for this crop. Farm Box does not keep the photos. Google may keep and review what is sent to its free Gemini service, so leave people and documents out of the frame.</p>');
 if(PPT.ai&&PPT.ai.observed)h=h.replace('<p class="fbx-eyebrow">From your photo</p>','<p class="fbx-eyebrow">From your photo</p><p class="fbx-observed"><b>What the reader saw:</b> '+esc(PPT.ai.observed)+'</p>');
 return h;
};

/* the workbench's plant protection section opens the full tool on the farm's crop */
var _wbBench=guideWorkbench;
guideWorkbench=function(){
 if(WSEC==='protect'){
  var it=curItem();
  if(it&&ppProf(it.n)){
   if(PPT.item!==it.n){PPT.item=it.n;PPT.sym=[];PPT.photo='';PPT.extra=[];PPT.ai=null;PPT.aiErr='';pptSave()}
   var h=_wbBench();
   var cut=h.indexOf('<div class="fbx-wb-body">');
   return (cut>=0?h.slice(0,cut):h)+'<div class="fbx-wb-body fbx-wb-protect">'+VIEWS.protect()+'</div>';
  }
 }
 return _wbBench();
};

root.addEventListener('change',function(ev){
 var t=ev.target,a=t.getAttribute&&t.getAttribute('data-act');
 if(a==='pppart'){PPT.part=t.value;return}
 if(a==='ppphoto2'){
  var f=t.files&&t.files[0];if(!f)return;
  if(pptPhotos().length>=PHOTO_MAX){toast('Three photos is the limit');return}
  toast('Preparing the photo');
  pptShrink(f,function(url){
   if(!url){toast('That file could not be read. Try a jpg or png photo.');return}
   PPT.extra=(PPT.extra||[]).concat([url]).slice(0,PHOTO_MAX-1);PPT.ai=null;PPT.aiErr='';render();toast('Photo added');
  });
 }
});
root.addEventListener('click',function(ev){
 var t=ev.target.closest('[data-act]');if(!t)return;
 var a=t.getAttribute('data-act'),v=t.getAttribute('data-v');
 if(a==='ppextradel'){var i=+v;PPT.extra=(PPT.extra||[]).filter(function(x,j){return j!==i});PPT.ai=null;render();return}
 if(a==='ppdrop'||a==='ppclear'||a==='ppick'){PPT.extra=[];PPT.part='';if(a!=='ppdrop')return;render();return}
});

/* ===== round 8: links to AgriHandbook posts and calculators where they help =====
   The list of posts and pages is read from the site's feed once a day (so new posts show up without an app
   update), with a copy built into the app for first use and offline. */
var SITE='https://www.agrihandbook.com';
var LINKS_KEY='agrihandbook_links_v1';
var LINKS=(function(){try{var c=JSON.parse(localStorage.getItem(LINKS_KEY)||'null');if(c&&c.list&&c.list.length)return c.list}catch(e){}return LINKS_SNAPSHOT})();
(function refreshLinks(){
 try{var c=JSON.parse(localStorage.getItem(LINKS_KEY)||'null');if(c&&c.at&&Date.now()-c.at<864e5)return}catch(e){}
 var got={},need=2;
 function take(kind){return function(d){
  try{(d.feed.entry||[]).forEach(function(x){var u=(x.link||[]).filter(function(l){return l.rel==='alternate'})[0];if(!u)return;
   got[u.href]={t:x.title.$t,u:u.href.replace(SITE,''),l:(x.category||[]).map(function(c){return c.term}),k:kind}})}catch(e){}
  if(--need)return;
  var list=Object.keys(got).map(function(k){return got[k]});
  if(list.length>20){LINKS=list;try{localStorage.setItem(LINKS_KEY,JSON.stringify({at:Date.now(),list:list}))}catch(e){};var c=body.querySelector('.fbx-related');if(c)placeRelated()}
 }}
 ['posts','pages'].forEach(function(kind){
  var cb='__fbxLinks_'+kind;window[cb]=take(kind==='posts'?'post':'page');
  var sc=document.createElement('script');sc.async=true;sc.src=SITE+'/feeds/'+kind+'/summary?alt=json-in-script&max-results=500&callback='+cb;
  document.head.appendChild(sc);
 });
})();

var CROP_ALIASES={paddy:['rice'],rice:['paddy'],chickpea:['gram','bengal gram'],gram:['chickpea'],'bengal gram':['chickpea','gram'],capsicum:['bell pepper'],'bell pepper':['capsicum'],brinjal:['eggplant'],soybean:['soyabean'],soyabean:['soybean'],chilli:['chili','hot pepper'],'napier grass':['napier'],'hybrid napier':['napier']};
function cropWords(name){
 var n=String(name||'').toLowerCase().replace(/\(.*?\)/g,' ').replace(/[^a-z ]+/g,' ').replace(/\s+/g,' ').trim();if(!n)return [];
 var w=[n],first=n.split(' ')[0];
 if(first.length>3&&first!==n)w.push(first);
 (CROP_ALIASES[n]||CROP_ALIASES[first]||[]).forEach(function(a){w.push(a)});
 return w;
}
function hasWord(t,w){return new RegExp('(^|[^a-z])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z]|$)','i').test(t)}
function linkFind(re){return LINKS.filter(function(x){return re.test(x.t)})}
function soilless(){return /hydro|soilless|coco|substrate|nft|dwc|vertical|cea/i.test([F.system,F.br,F.seg,(curSeg()||{}).name].join(' '))}
function cropLinks(crop){
 var w=cropWords(crop);if(!w.length)return {guide:[],mandi:[]};
 var m=function(x){return w.some(function(v){return hasWord(x.t,v)})};
 var guide=LINKS.filter(function(x){return x.k==='post'&&m(x)&&/profit|cultivation|guide|farming/i.test(x.t)});
 /* soil and soilless guides for the same crop: the one that fits the farm first */
 guide.sort(function(a,b){var h=soilless(),ha=/hydropon|soilless|vertical/i.test(a.t),hb=/hydropon|soilless|vertical/i.test(b.t);return (h?(hb-ha):(ha-hb))});
 var mandi=LINKS.filter(function(x){return m(x)&&/prices today/i.test(x.t)});
 return {guide:guide,mandi:mandi};
}
function relatedFor(where,crop){
 var c=cropLinks(crop),out=[],add=function(list,tag){(list||[]).forEach(function(x){if(x&&!out.some(function(o){return o.u===x.u}))out.push({t:x.t,u:x.u,tag:tag})})};
 var calc=function(re){return linkFind(re)};
 var mandiHub=calc(/^mandi prices today/i),schemes=calc(/government schemes and subsidy/i),fert=calc(/fertili[sz]er application/i),pop=calc(/plant population (and spacing )?calculator/i),
     popRec=calc(/recommended plant populations/i),orchard=calc(/orchard planting systems/i),drip=calc(/drip irrigation subsidy calculator/i),kcc=calc(/kisan credit card/i),
     pmfby=calc(/fasal bima/i),hydroCalc=calc(/hydroponic nutrient calculator/i),ec=calc(/feed ec|drain ec/i),hydroMgmt=calc(/nutrient management in hydroponics/i),
     protectPage=calc(/^plant protection:/i),hire=calc(/custom hiring centre/i);
 var fruit=/fruit|pomology|orchard|plantation/i.test([F.br,F.seg,(curSeg()||{}).name].join(' '));
 var hydro=soilless();
 if(where==='dash'){add(c.guide.slice(0,1),'Crop guide');add(c.mandi,'Mandi prices');add(schemes,'Schemes');if(!c.mandi.length)add(mandiHub,'Mandi prices')}
 else if(where==='setup'){add(pop,'Calculator');add(popRec,'Guide');if(fruit)add(orchard,'Guide');add(c.guide.slice(0,1),'Crop guide')}
 else if(where==='units'){add(c.guide.slice(0,1),'Crop guide');add(pop,'Calculator');if(hydro)add(calc(/what hydroponics really costs/i),'Guide')}
 else if(where==='budget'){add(c.guide.slice(0,2),'Cost and profit');add(hydro?hydroCalc:fert,'Calculator');add(drip,'Subsidy');add(kcc,'Credit');add(schemes,'Schemes')}
 else if(where==='expenses'||where==='stock'){add(c.guide.slice(0,1),'Cost and profit');add(hydro?hydroCalc:fert,'Calculator');if(hydro)add(ec,'Guide');add(hire,'Machinery')}
 else if(where==='income'||where==='cost'){add(c.mandi,'Mandi prices');add(mandiHub,'Mandi prices');add(c.guide.slice(0,1),'Cost and profit');add(pmfby,'Insurance')}
 else if(where==='protect'){add(hydro?ec:fert,hydro?'Guide':'Deficiency symptoms');if(hydro)add(hydroMgmt,'Guide');add(protectPage,'Reference');add(c.guide.slice(0,1),'Crop guide');add(pmfby,'Crop insurance')}
 else if(where==='season'){add(c.guide.slice(0,1),'Crop guide');add(hydro?hydroCalc:fert,'Calculator');add(c.mandi,'Mandi prices');add(pmfby,'Insurance')}
 else if(where==='guide'){add(c.guide.slice(0,2),'Crop guide');add(pop,'Calculator');add(hydro?hydroCalc:fert,'Calculator');add(c.mandi,'Mandi prices')}
 return out.slice(0,5);
}
function relatedCard(){
 var where=tab,crop=(curItem()||{}).n||'';
 if(tab==='guides'){if(!curItem())return '';where=WSEC}
 if(tab==='protect'||(tab==='guides'&&WSEC==='protect'))crop=PPT.item||crop;
 if(where==='setup'&&!(F.br))return '';
 if(!{dash:1,setup:1,units:1,budget:1,expenses:1,income:1,stock:1,cost:1,protect:1,guide:1,season:1}[where])return '';
 var list=relatedFor(where,crop);if(!list.length)return '';
 return '<div class="fbx-card fbx-related"><p class="fbx-eyebrow">On AgriHandbook</p><h3 class="fbx-h2" style="margin:2px 0 8px">Read and calculate'+(crop?' for '+esc(crop):'')+'</h3><ul class="fbx-related-list">'+
  list.map(function(x){return '<li><a href="'+esc(SITE+x.u)+'" target="_blank" rel="noopener"><span class="fbx-related-tag">'+esc(x.tag)+'</span><span class="fbx-related-t">'+esc(x.t.split(':')[0])+'</span><span class="fbx-related-go" aria-hidden="true">\u2197</span></a></li>'}).join('')+'</ul></div>';
}
function placeRelated(){
 var old=body.querySelector('.fbx-related');if(old)old.remove();
 var h=relatedCard();if(h)body.insertAdjacentHTML('beforeend',h);
}
var _renderWithLinks=render;
render=function(){_renderWithLinks();placeRelated()};
