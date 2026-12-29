/* AgriHandbook Protect: the app. Needs kb/*.js and i18n.js loaded first. */
(function(){
 var PK=window.PK,I=window.PI18N,root=document.getElementById('app');
 var API=(window.PROTECT_API||'https://farmbox-photo.ramesha-prasanna1994.workers.dev')+'/protect';
 try{if(/^(127\.0\.0\.1|localhost)$/.test(location.hostname)){var qa=new URLSearchParams(location.search).get('api');if(qa)API=qa+'/protect'}}catch(e){}
 var LSK='agrihandbook-protect-v1';
 var LANGS=[['en','English'],['hi','\u0939\u093f\u0928\u094d\u0926\u0940'],['kn','\u0c95\u0ca8\u0ccd\u0ca8\u0ca1'],['te','\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41'],['ta','\u0ba4\u0bae\u0bbf\u0bb4\u0bcd']];
 var SPEECH={en:'en-IN',hi:'hi-IN',kn:'kn-IN',te:'te-IN',ta:'ta-IN'};
 var SEGORDER=['plant','cattle','smallrum','poultry','pig','fish','bee','silk'];
 var SEGCOL={plant:'#2b7a52',cattle:'#8a5a2b',smallrum:'#a0602f',poultry:'#c0762a',pig:'#b8566b',fish:'#2f7fb8',bee:'#c8973f',silk:'#6b5ca5'};
 var MAXP=3;
 var LOGO='<svg class="ahmark" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="AgriHandbook"><defs><linearGradient id="agLgP" x1="0.15" x2="0.85" y1="0" y2="1"><stop offset="0" stop-color="#E5C07B"></stop><stop offset="1" stop-color="#C8973F"></stop></linearGradient></defs><rect fill="#0F2A21" height="120" rx="26" width="120"></rect><path d="M60 21 C78 36 91 51 91 67 C91 83 77 94 60 94 C43 94 29 83 29 67 C29 51 42 36 60 21 Z" fill="url(#agLgP)"></path><path d="M60 27 L60 103" opacity="0.9" stroke="#0F2A21" stroke-linecap="round" stroke-width="3.2"></path><path d="M60 47 L44 41" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 47 L76 41" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 63 L41 58" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 63 L79 58" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 79 L45 75" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 79 L75 75" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path></svg>';
 var POPULAR=['Paddy','Wheat','Maize','Tomato','Brinjal','Chilli','Okra','Potato','Onion','Cotton','Sugarcane','Groundnut','Soybean','Chickpea','Pigeonpea','Mustard','Banana','Mango','Coconut','Sweet orange','Grape','Cabbage','Cauliflower','Cucumber','Rose','Coffee','Tea','Turmeric'];

 /* ---------- saved data ---------- */
 var SAVE={lang:'en',hist:[],tr:{}};
 try{var raw=localStorage.getItem(LSK);if(raw){var o=JSON.parse(raw);if(o&&typeof o==='object'){SAVE.lang=o.lang||'en';SAVE.hist=o.hist||[];SAVE.tr=o.tr||{}}}}catch(e){}
 if(!localStorage.getItem(LSK)){try{var nl=(navigator.language||'en').slice(0,2);if(I[nl])SAVE.lang=nl}catch(e){}}
 function persist(){try{var s=JSON.stringify(SAVE);if(s.length>4.5e6){SAVE.tr={};s=JSON.stringify(SAVE)}localStorage.setItem(LSK,s)}catch(e){try{SAVE.tr={};localStorage.setItem(LSK,JSON.stringify(SAVE))}catch(e2){}}}

 /* ---------- state ---------- */
 var S={view:'home',step:1,seg:'',subject:'',kind:'',crop:null,signs:{},text:'',ctx:{count:'',days:'',changes:{}},photos:[],part:'',
  res:null,busy:'',err:'',q:'',openGroups:{},lib:{seg:'plant',q:'',only:'',id:''},faSel:'',cropq:'',listening:false,saved:false};
 function resetCase(){S.step=1;S.seg='';S.subject='';S.kind='';S.crop=null;S.signs={};S.text='';S.ctx={count:'',days:'',changes:{}};S.photos=[];S.part='';S.res=null;S.busy='';S.err='';S.cropq='';S.openGroups={};S.saved=false}

 /* ---------- helpers ---------- */
 var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
 var lang=function(){return SAVE.lang};
 function t(k){var d=I[SAVE.lang]||{};if(d[k]!=null)return d[k];var c=SAVE.tr[SAVE.lang+'|ui|'+k];if(c)return c;return I.en[k]!=null?I.en[k]:k}
 /* languages without a built-in screen text (Kannada, Telugu, Tamil) get it translated once, then saved on the device */
 var uiBusy={},TRFAIL=0;
 function ensureUi(){
  var lg=SAVE.lang;if(lg==='en'||uiBusy[lg])return;
  var have=I[lg]||{},keys=Object.keys(I.en).filter(function(k){return have[k]==null&&!SAVE.tr[lg+'|ui|'+k]});
  if(!keys.length)return;uiBusy[lg]=1;
  var batches=[];for(var i=0;i<keys.length;i+=40)batches.push(keys.slice(i,i+40));var left=batches.length;
  var failed=0;
  batches.forEach(function(b){
   post('/translate',{lang:lg,labels:b.map(function(k){return I.en[k]})},45000,function(ok,d){
    if(ok&&d.labels&&d.labels.length===b.length){b.forEach(function(k,j){SAVE.tr[lg+'|ui|'+k]=d.labels[j]});persist()}else failed=1;
    if(--left===0){if(failed){setTimeout(function(){delete uiBusy[lg]},60000)}else delete uiBusy[lg];render()}
   });
  });
 }
 /* text that comes from the knowledge base is English; x() returns a saved translation when there is one */
 function x(s){if(SAVE.lang==='en'||!s)return s;var v=SAVE.tr[SAVE.lang+'|'+s];return v||s}
 function xa(a){return a.map(x)}
 function icon(name,col){
  var P={
   plant:'<path d="M24 41V22" stroke-width="2.6" fill="none"/><path d="M24 24c0-8 6-13 15-13 0 8-6 13-15 13z" /><path d="M24 31c0-6-4-9-12-9 0 6 4 9 12 9z"/>',
   cattle:'<path d="M9 14c-4 0-6-2-6-6 4 0 6 2 6 6zM39 14c4 0 6-2 6-6-4 0-6 2-6 6z"/><path d="M13 13h22l3 14c0 9-6 15-14 15S10 36 10 27z"/><ellipse cx="24" cy="35" rx="8" ry="5.5" fill="#fff" opacity=".9"/><circle cx="20" cy="35" r="1.4"/><circle cx="28" cy="35" r="1.4"/><circle cx="17.5" cy="24" r="1.8"/><circle cx="30.5" cy="24" r="1.8"/>',
   smallrum:'<path d="M14 18c-6-2-8-8-4-11 1 5 5 6 8 6M34 18c6-2 8-8 4-11-1 5-5 6-8 6" stroke-width="2.4" fill="none"/><path d="M15 15h18l3 11c0 8-5 14-12 14S12 34 12 26z"/><path d="M22 40v5M26 40v5" stroke-width="2.4" fill="none"/><circle cx="19.5" cy="25" r="1.7" fill="#fff"/><circle cx="28.5" cy="25" r="1.7" fill="#fff"/>',
   poultry:'<path d="M30 8c2-2 5-1 5 2 2-1 4 1 3 3 2 1 2 4-1 4"/><path d="M12 26c0-8 6-14 14-14 6 0 10 4 10 10 0 11-9 18-19 18-3 0-5-2-5-5z"/><path d="M36 24l7 2-7 3z" fill="#e5c07b"/><circle cx="31" cy="21" r="1.5" fill="#fff"/><path d="M20 44v3M28 44v3" stroke-width="2.4" fill="none"/>',
   pig:'<path d="M11 14c-3-1-4-4-3-7 4 0 6 2 7 5M37 14c3-1 4-4 3-7-4 0-6 2-7 5"/><path d="M12 13h24l4 14c0 9-7 15-16 15S8 36 8 27z"/><ellipse cx="24" cy="31" rx="8" ry="6" fill="#fff" opacity=".9"/><circle cx="21" cy="31" r="1.4"/><circle cx="27" cy="31" r="1.4"/><circle cx="17" cy="22" r="1.7"/><circle cx="31" cy="22" r="1.7"/>',
   fish:'<path d="M5 24c6-9 16-12 25-8l9-6v28l-9-6c-9 4-19 1-25-8z"/><circle cx="14" cy="22" r="1.7" fill="#fff"/>',
   bee:'<ellipse cx="24" cy="29" rx="11" ry="13"/><path d="M13.500 26h21M13 33h22" stroke="#fff" stroke-width="3.2" fill="none"/><ellipse cx="14" cy="14" rx="7" ry="5" opacity=".55" transform="rotate(-25 14 14)"/><ellipse cx="34" cy="14" rx="7" ry="5" opacity=".55" transform="rotate(25 34 14)"/><path d="M20 17l-3-6M28 17l3-6" stroke-width="2" fill="none"/>',
   silk:'<circle cx="10" cy="30" r="5.500"/><circle cx="19" cy="28" r="6"/><circle cx="28.500" cy="28" r="6"/><circle cx="37" cy="24" r="6.500"/><circle cx="39" cy="22" r="1.400" fill="#fff"/><path d="M38 16l2-5" stroke-width="2" fill="none"/>'
  };
  return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="'+col+'" stroke="'+col+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="1">'+(P[name]||'')+'</svg>';
 }
 function ui(p,s){return '<svg viewBox="0 0 24 24" width="'+(s||18)+'" height="'+(s||18)+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>'}
 var UI={camera:'M4 8h3l2-3h6l2 3h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zM12 17a4 4 0 100-8 4 4 0 000 8z',mic:'M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zM6 11a6 6 0 0012 0M12 17v4',alert:'M12 3l10 18H2zM12 10v5M12 18v.5',phone:'M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',home:'M3 11l9-8 9 8M5 9v11h5v-6h4v6h5V9',book:'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13',clock:'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z',info:'M12 11v6M12 7.500v.5M12 3a9 9 0 100 18 9 9 0 000-18z',back:'M15 5l-7 7 7 7',share:'M4 12v7h16v-7M12 3v12M8 7l4-4 4 4',check:'M5 12l5 5 9-10',x:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',search:'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',shield:'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z',trash:'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13'};
 var ic=function(n,s){return ui(UI[n],s)};

 /* ---------- labels shown in the checklists, from the knowledge base plus fixed lists ---------- */
 var SUBJECTS={
  cattle:['Cow (crossbred or exotic)','Cow (desi)','Buffalo','Bullock or bull','Calf under 6 months','Heifer'],
  smallrum:['Goat (adult)','Kid','Sheep (adult)','Lamb'],
  poultry:['Broiler chicken','Layer hen','Desi or backyard chicken','Chicks under 3 weeks','Duck','Quail','Turkey'],
  pig:['Sow or boar','Grower pig','Piglets under 8 weeks'],
  fish:['Rohu, catla, mrigal (carps)','Pangasius','Tilapia','Magur or singhi','Shrimp (vannamei or tiger)','Freshwater prawn','Other fish'],
  bee:['Indian hive bee (Apis cerana)','European bee (Apis mellifera)','Stingless bee'],
  silk:['Mulberry silkworm','Eri silkworm','Tasar or muga silkworm']
 };
 var SAYEX={plant:'For example: tomato leaves are curling and yellow, tiny white flies under the leaves',cattle:'For example: cow stopped eating yesterday, left side is swollen, breathing fast',smallrum:'For example: goat has runny nose and eyes, mouth sores and watery dung',poultry:'For example: many hens have green droppings, gasping and twisted necks',pig:'For example: pigs have high fever, purple ears and are not eating',fish:'For example: fish gasping at the surface at dawn, some floating dead',bee:'For example: dead brood with a sour smell, bees leaving the hive',silk:'For example: worms are swollen, shiny and climbing the tray edge'};
 var COUNTS={plant:['One or a few plants','A patch in the field','Most of the field'],animal:['One animal','A few animals','Many animals','Most or all']};
 var DAYS=['Started today','1 to 3 days','About a week','More than a week'];
 var CHANGES={
  plant:['Heavy rain or flooding lately','Dry spell or heat','Cold nights or frost','Recently sprayed a pesticide or herbicide','Recently applied fertiliser','New seedlings or seed from outside','Neighbouring fields also affected'],
  cattle:['New animal bought or added','Change in feed or fodder','Moved to a new place or pasture','Not vaccinated, or vaccination is overdue','Recent calving','Recent heavy rain or heat','Neighbouring herds also sick','Ticks or flies are plentiful'],
  smallrum:['New animal bought or added','Change in feed or grazing','Recent kidding or lambing','Not vaccinated or dewormed','Heavy rain or cold','Neighbouring flocks also sick'],
  poultry:['New birds added','Change of feed or water','Vaccination missed or late','Very hot or cold weather','Wet litter','Visitors or wild birds near','Neighbouring farms also sick'],
  pig:['New pigs bought','Kitchen waste or swill is fed','Change in feed','Neighbouring farms also sick','Vaccination missed','Very hot weather'],
  fish:['Heavy rain or cloudy days','Sudden temperature change','Fresh seed stocked recently','Heavy feeding lately','Fertiliser or lime added','Water exchanged recently','Neighbouring ponds also affected'],
  bee:['Crops nearby recently sprayed','Little flowering (dearth)','Recently opened or moved','Hive is damp or in shade','New colony or queen added'],
  silk:['Wet or old leaf fed','Hot or humid weather','Rearing house not disinfected','New batch of layings']
 };
 var PARTS={plant:['Leaf','Stem or trunk','Fruit, pod or ear','Flower','Root or base','Whole plant','Other'],cattle:['Whole animal','Head or eyes','Mouth','Udder','Skin','Leg or foot','Dung or urine','Other'],smallrum:['Whole animal','Head or eyes','Mouth','Udder','Skin','Leg or foot','Dung','Other'],poultry:['Whole flock','One bird','Head, comb or eyes','Droppings','Legs','Eggs','Other'],pig:['Whole animal','Skin','Mouth or snout','Droppings','Other'],fish:['The pond','Fish body','Gills','Fins','Other'],bee:['Hive entrance','Frame or brood','Bees','Other'],silk:['Worms','Cocoons','Rearing house','Other']};
 var PTIPS={
  plant:['A sharp close-up of the affected leaf, fruit or stem in daylight','The underside of the leaf','The whole plant, and the field around it'],
  cattle:['The whole animal standing, side view','A close-up of the problem (skin, mouth, udder, eye or foot)','The dung or milk in a clean white cup, if it is the problem'],
  smallrum:['The whole animal standing, side view','A close-up of the problem (skin, mouth, eye or foot)','The lower eyelid pulled down, to show the colour'],
  poultry:['The sick bird, side and head view','A close-up of comb, eyes, mouth or legs','Fresh droppings on a clean sheet'],
  pig:['The whole pig, side view','Close-up of skin, snout or feet','Droppings'],
  fish:['The pond surface and water colour','A fresh sick fish on a white surface, both sides','The gills, opened gently'],
  bee:['The frame with brood','Close-up of the bees or the hive entrance','Any dead brood and the comb pattern'],
  silk:['A close-up of the sick worms on a tray','The bed and leaf','The cocoons']};

 function allLabels(){
  var L=[],seen={},add=function(s){if(s&&!seen[s]){seen[s]=1;L.push(s)}};
  (PK.SIGNS[S.seg]||[]).forEach(function(g){add(g.g);g.t.forEach(function(s){add(s.l)})});
  (SUBJECTS[S.seg]||[]).forEach(add);(COUNTS[S.seg==='plant'?'plant':'animal']||[]).forEach(add);DAYS.forEach(add);(CHANGES[S.seg]||[]).forEach(add);(PARTS[S.seg]||[]).forEach(add);(PTIPS[S.seg]||[]).forEach(add);add(SAYEX[S.seg]);
  return L;
 }
 var pendingTr={};
 function ensureLabels(done){
  if(SAVE.lang==='en')return;
  var lg=SAVE.lang,L=allLabels().filter(function(s){return !SAVE.tr[lg+'|'+s]});
  if(!L.length)return;
  var key=lg+':'+S.seg;if(pendingTr[key])return;pendingTr[key]=1;
  var batches=[];for(var i=0;i<L.length;i+=60)batches.push(L.slice(i,i+60));
  var left=batches.length;
  batches.forEach(function(b){
   post('/translate',{lang:lg,labels:b},45000,function(ok,d){
    if(ok&&d&&d.labels&&d.labels.length===b.length){b.forEach(function(s,j){SAVE.tr[lg+'|'+s]=d.labels[j]});persist()}
    if(--left===0){var k2=key;setTimeout(function(){delete pendingTr[k2]},b&&SAVE.tr[lg+'|'+b[0]]?0:60000);render()}
   });
  });
 }

 /* ---------- network ---------- */
 function post(path,body,ms,cb){
  var tries=0;
  (function go(){
   tries++;
   var xhr=new XMLHttpRequest();xhr.open('POST',API+path,true);xhr.setRequestHeader('content-type','application/json');xhr.timeout=ms;
   var again=function(code,d){if(tries<2&&code!==429&&code!==400&&code!==413){setTimeout(go,1500);return}cb(false,d,code)};
   xhr.onload=function(){var d=null;try{d=JSON.parse(xhr.responseText||'{}')}catch(e){}
    if(xhr.status===200&&d&&d.ok)cb(true,d,200);else again(xhr.status,d)};
   xhr.onerror=function(){again(0,null)};xhr.ontimeout=function(){again(0,null)};
   xhr.send(JSON.stringify(body));
  })();
 }

 /* ---------- photos ---------- */
 function shrink(file,max,q,done){
  var img=new Image(),url=URL.createObjectURL(file);
  img.onload=function(){var w=img.width,h=img.height;if(w>max||h>max){var k=Math.min(max/w,max/h);w=Math.round(w*k);h=Math.round(h*k)}
   var c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);var o='';try{o=c.toDataURL('image/jpeg',q)}catch(e){}URL.revokeObjectURL(url);done(o)};
  img.onerror=function(){URL.revokeObjectURL(url);done('')};img.src=url;
 }

 /* ---------- candidates and matching ---------- */
 var norm=function(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()};
 function pool(){return PK.pool(S.seg,S.crop?S.crop.g:'')}
 function tickedTags(){return Object.keys(S.signs).filter(function(k){return S.signs[k]})}
 var SYN=[[/loose motion|loose stool|diarrh|watery (dung|stool)|runny/,'watery diarrhoea'],[/limp|lame|cannot walk|not walking/,'limping'],[/\bfever|temperature|burning/,'hot'],[/swell|swollen|lump/,'swollen'],[/cough/,'coughing'],[/blister/,'blisters'],[/drool|saliva/,'drooling'],[/not eating|no appetite|off feed|stopped eating/,'will not eat'],[/milk (is )?(down|less|reduced)|less milk/,'fall milk yield'],[/dead|died|death/,'death'],[/gasp|breath/,'breathing'],[/itch|scratch/,'itching']];
 function suggestTags(seg,text){
  var s=(text||'').toLowerCase();if(!s)return [];
  SYN.forEach(function(p){if(p[0].test(s))s+=' '+p[1]});
  var words={};s.split(/[^a-z]+/).forEach(function(w){if(w.length>3)words[w]=1});
  var out=[];
  (PK.SIGNS[seg]||[]).forEach(function(g){g.t.forEach(function(sg){
   var kw=norm(sg.l).split(' ').filter(function(w){return w.length>3&&!/^(with|from|that|this|them|have|more|than|into|many|some|small|large)$/.test(w)});
   var hit=0;kw.forEach(function(w){var stem=w.slice(0,Math.max(4,w.length-2));for(var k in words){if(k.indexOf(stem)===0||stem.indexOf(k.slice(0,Math.max(4,k.length-2)))===0){hit++;break}}});
   if(hit>=2||(kw.length<=2&&hit>=1&&kw.length>0))out.push(sg.t);
  })});
  return out;
 }
 var RED={cattle:'down death bloat fits aggr strain prolapse choke fastbreath',smallrum:'down death bloat fits strainurine prolapse strain',poultry:'death gasp twist',pig:'death many fastbreath',fish:'surface floating',bee:'',silk:'',plant:''};
 function redFlags(){var r=(RED[S.seg]||'').split(' ');return tickedTags().filter(function(t){return r.indexOf(t)>=0})}
 function localRank(){
  var ticked=tickedTags(),P=pool(),set={};P.forEach(function(e){set[e.g+':'+e.id]=1});
  var m=PK.match(S.seg,ticked,{crop:S.crop?S.crop.g:''}).filter(function(r){return set[r.e.g+':'+r.e.id]});
  /* free text: add words as light evidence by name */
  return m;
 }
 var CONF={high:1,medium:.62,low:.34};
 function combine(local,ai){
  var map={};
  local.slice(0,8).forEach(function(r){map[r.e.id]={e:r.e,local:Math.min(1,r.score*1.15),hits:r.hits}});
  if(ai&&ai.matches)ai.matches.forEach(function(m,i){var e=PK.byId[S.seg+':'+m.id];if(!e)return;var o=map[e.id]||(map[e.id]={e:e,local:0,hits:[]});o.ai=CONF[m.confidence]||.3;o.aiWhy=m.why;o.seen=m.seen;o.aiRank=i});
  var arr=[];for(var k in map){var o=map[k],sc;
   if(o.ai!=null&&o.local)sc=Math.min(1,0.55*o.ai+0.45*o.local+0.08);
   else if(o.ai!=null)sc=0.85*o.ai;else sc=0.75*o.local;
   o.score=sc;arr.push(o)}
  arr.sort(function(a,b){return b.score-a.score});
  return arr.slice(0,3);
 }
 function bandOf(sc,both){return sc>=0.72&&both?'strong':sc>=0.5?'likely':'possible'}

 /* ---------- run the diagnosis ---------- */
 function ctxLines(){
  var o=[];
  if(S.ctx.count)o.push('How many affected: '+S.ctx.count);if(S.ctx.days)o.push('Started: '+S.ctx.days);
  Object.keys(S.ctx.changes).filter(function(k){return S.ctx.changes[k]}).forEach(function(k){o.push(k)});
  return o;
 }
 function run(){
  var ticked=tickedTags();
  if(!ticked.length&&!S.photos.length&&!S.text.trim()){S.err=t('need_input');render();return}
  S.err='';S.view='result';S.res={local:localRank(),ai:null,aiState:'wait',final:[],urgency:0};
  S.saved=false;computeRes();render();window.scrollTo(0,0);
  var P=pool();
  var body={seg:S.seg,subject:S.subject||(S.crop?S.crop.n:''),part:S.part,lang:SAVE.lang,
   signs:ticked.map(function(tg){return PK.label(S.seg,tg)}),text:S.text.trim(),context:ctxLines(),images:S.photos.slice(),
   candidates:P.map(function(e){return {id:e.id,n:e.n,k:e.k,d:e.d.slice(0,300),f:(e.o?'reportable':'')+(e.z?(e.o?', ':'')+'zoonotic':'')}})};
  post('/identify',body,60000,function(ok,d,code){
   if(!S.res||S.view!=='result')return;
   if(ok){S.res.ai=d;S.res.aiState='ok'}
   else{S.res.aiState=code===429?'limit':'fail'}
   computeRes();render();ensureEntryTr();saveCase();
  });
  ensureEntryTr();
 }
 function computeRes(){
  var r=S.res;r.final=combine(r.local,r.ai);
  var lvl=0;
  r.final.forEach(function(o,i){if(i<2||o.score>.5){if(o.e.l>lvl)lvl=o.e.l}});
  if(r.final[0]&&r.final[0].e.l===2)lvl=2;
  if(r.ai&&r.ai.urgency==='emergency'&&r.final.length)lvl=2;else if(r.ai&&r.ai.urgency==='soon'&&lvl<1)lvl=1;
  if(redFlags().length&&S.seg!=='plant')lvl=Math.max(lvl,2);
  if(PK.ruleOut&&PK.ruleOut(S.seg,r.final.map(function(o){return o.e.id}),S.crop?S.crop.g:'').length&&lvl<1)lvl=1;
  if(S.seg==='plant')lvl=Math.min(lvl,1);
  r.urgency=lvl;
 }
 function ensureEntryTr(){
  if(SAVE.lang==='en'||!S.res)return;
  if(TRFAIL&&Date.now()-TRFAIL<60000)return;
  var lg=SAVE.lang,items=[];
  S.res.final.forEach(function(o){var e=o.e,k=lg+'|'+e.g+':'+e.id;if(!SAVE.tr[k]&&!pendingTr[k]){pendingTr[k]=1;items.push({id:e.g+':'+e.id,n:e.n,d:e.d,now:e.now,no:e.no,vet:e.vet||'',prev:e.prev,diff:e.diff||''})}});
  if(!items.length)return;
  post('/translate',{lang:lg,items:items},50000,function(ok,d){
   items.forEach(function(i){delete pendingTr[lg+'|'+i.id]});
   if(ok&&d.items){d.items.forEach(function(i){SAVE.tr[lg+'|'+i.id]=i});persist();TRFAIL=0}else TRFAIL=Date.now();
   render();
  });
 }
 function entryText(e){
  if(SAVE.lang==='en'||S.showEn)return {n:e.n,d:e.d,now:e.now,no:e.no,vet:e.vet,prev:e.prev,diff:e.diff,tr:false};
  var tr=SAVE.tr[SAVE.lang+'|'+e.g+':'+e.id];
  if(!tr)return {n:e.n,d:e.d,now:e.now,no:e.no,vet:e.vet,prev:e.prev,diff:e.diff,tr:false,wait:true};
  return {n:tr.n||e.n,d:tr.d||e.d,now:tr.now&&tr.now.length?tr.now:e.now,no:tr.no&&tr.no.length?tr.no:e.no,vet:tr.vet||e.vet,prev:tr.prev&&tr.prev.length?tr.prev:e.prev,diff:tr.diff||e.diff,tr:true};
 }

 /* ---------- saved cases ---------- */
 function saveCase(){
  if(S.saved||!S.res||!S.res.final.length)return;S.saved=true;
  var thumbP=S.photos[0]?new Promise(function(res){var im=new Image();im.onload=function(){var c=document.createElement('canvas');var k=Math.min(1,110/Math.max(im.width,im.height));c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.6))};im.onerror=function(){res('')};im.src=S.photos[0]}):Promise.resolve('');
  thumbP.then(function(th){
   SAVE.hist.unshift({t:Date.now(),seg:S.seg,subject:S.subject||(S.crop?S.crop.n:''),top:S.res.final.map(function(o){return o.e.id}),urg:S.res.urgency,th:th,
    signs:tickedTags().map(function(tg){return PK.label(S.seg,tg)}),text:S.text.trim().slice(0,200)});
   SAVE.hist=SAVE.hist.slice(0,25);persist();
  });
 }
 function shareText(){
  var r=S.res,L=[];L.push('AgriHandbook Protect case');
  L.push((PK.SEGS[S.seg]||{}).name+(S.subject||S.crop?': '+(S.subject||S.crop.n):''));
  var sg=tickedTags().map(function(tg){return PK.label(S.seg,tg)});if(sg.length)L.push('Signs: '+sg.join('; '));
  if(S.text.trim())L.push('Farmer says: '+S.text.trim());ctxLines().forEach(function(c){L.push(c)});
  if(r&&r.final.length){L.push('Possible: '+r.final.map(function(o){return o.e.n}).join(', '));}
  L.push('(A tool suggestion, not a diagnosis. Photos were not included.)');
  return L.join('\n');
 }

 /* ---------- views ---------- */
 function topbar(){
  var back=S.view!=='home';
  return '<header class="top"><div class="top-in">'+(back?'<button class="ibtn" data-act="home" aria-label="'+esc(t('home'))+'">'+ic('back',20)+'</button>':'')+'<a class="logo" href="https://www.agrihandbook.com/" target="_blank" rel="noopener" aria-label="AgriHandbook">'+LOGO+'</a>'+
   '<div class="ttl"><b>AgriHandbook</b><span>Protect</span></div>'+
   '<label class="lang" aria-label="'+esc(t('language'))+'"><select data-act="lang">'+LANGS.map(function(l){return '<option value="'+l[0]+'"'+(l[0]===SAVE.lang?' selected':'')+'>'+l[1]+'</option>'}).join('')+'</select></label></div></header>';
 }
 function nav(){
  var N=[['home','home',t('home')],['firstaid','alert',t('firstaid')],['library','book',t('library')],['cases','clock',t('mycases')],['about','info',t('about')]];
  var cur=S.view==='case'||S.view==='result'?'home':S.view;
  return '<nav class="nav" aria-label="Main">'+N.map(function(n){return '<button data-act="go" data-v="'+n[0]+'" class="'+(cur===n[0]?'on':'')+'">'+ic(n[1],20)+'<span>'+esc(n[2])+'</span></button>'}).join('')+'</nav>';
 }
 function vHome(){
  var h='<section class="hero"><div class="hero-in"><p class="kick">'+esc(t('kick'))+'</p><h1>'+esc(t('tag'))+'</h1><p>'+esc(t('sub'))+'</p></div></section>';
  h+='<button class="sos" data-act="go" data-v="firstaid"><span class="sos-i">'+ic('alert',26)+'</span><span><b>'+esc(t('emergency'))+'</b><small>'+esc(t('emergency_sub'))+'</small></span></button>';
  h+='<h2 class="h2">'+esc(t('start'))+'</h2><div class="tiles">'+SEGORDER.map(function(s){var c=SEGCOL[s];
   return '<button class="tile" data-act="seg" data-v="'+s+'" style="--c:'+c+'"><span class="tile-i">'+icon(PK.SEGS[s].ic==='leaf'?'plant':({cow:'cattle',goat:'smallrum',hen:'poultry',pig:'pig',fish:'fish',bee:'bee',silk:'silk'}[PK.SEGS[s].ic]||'plant'),c)+'</span><span class="tile-t">'+esc(t('seg_'+s))+'</span></button>'}).join('')+'</div>';
  if(SAVE.hist.length){h+='<h2 class="h2">'+esc(t('recent'))+'</h2><div class="list">'+SAVE.hist.slice(0,3).map(histRow).join('')+'</div>'}
  h+=helpCard();
  return h;
 }
 function helpCard(){
  return '<div class="card help"><h3>'+esc(t('help_h'))+'</h3>'+PK.HELP.map(function(x,i){var tr=[t('help_kcc'),t('help_ah'),t('help_vet')][i];return '<div class="hrow"><div><b>'+esc(tr)+'</b>'+(x.d&&i===0?'<small>'+esc(t('help_kcc_d'))+'</small>':'')+(i===1?'<small>'+esc(t('help_ah_d'))+'</small>':'')+'</div>'+(x.v?'<a class="call" href="tel:'+x.v.replace(/\s/g,'')+'">'+ic('phone',16)+' '+esc(x.v)+'</a>':'')+'</div>'}).join('')+'</div>';
 }
 function histRow(h,i){
  var e=PK.byId[h.seg+':'+h.top[0]];
  return '<button class="hrow2" data-act="openhist" data-i="'+SAVE.hist.indexOf(h)+'"><span class="th">'+(h.th?'<img alt="" src="'+h.th+'">':icon(PK.SEGS[h.seg].ic==='leaf'?'plant':({cow:'cattle',goat:'smallrum',hen:'poultry',pig:'pig',fish:'fish',bee:'bee',silk:'silk'}[PK.SEGS[h.seg].ic]),SEGCOL[h.seg]))+'</span><span class="hm"><b>'+esc(e?x(e.n):'')+'</b><small>'+esc(h.subject||t('seg_'+h.seg))+' \u00b7 '+new Date(h.t).toLocaleDateString()+'</small></span>'+(h.urg===2?'<span class="pill red">'+esc(t('urgent'))+'</span>':'')+'</button>';
 }

 /* ----- the case wizard ----- */
 var STEPS=['st_what','st_photos','st_signs','st_facts'];
 function stepper(){return '<ol class="steps" aria-label="Steps">'+STEPS.map(function(k,i){var n=i+1;return '<li class="'+(S.step===n?'on':S.step>n?'done':'')+'"><button data-act="step" data-n="'+n+'"><i>'+(S.step>n?ic('check',14):n)+'</i><span>'+esc(t(k))+'</span></button></li>'}).join('')+'</ol>'}
 function chipSet(list,sel,act,multi){return '<div class="chips">'+list.map(function(s){var on=multi?!!sel[s]:sel===s;return '<button type="button" class="chip'+(on?' on':'')+'" data-act="'+act+'" data-v="'+esc(s)+'" aria-pressed="'+on+'">'+esc(x(s))+'</button>'}).join('')+'</div>'}
 function vCase(){
  var seg=S.seg,col=SEGCOL[seg],h='<div class="casehead" style="--c:'+col+'"><span class="tile-i sm">'+icon(PK.SEGS[seg].ic==='leaf'?'plant':({cow:'cattle',goat:'smallrum',hen:'poultry',pig:'pig',fish:'fish',bee:'bee',silk:'silk'}[PK.SEGS[seg].ic]),col)+'</span><b>'+esc(t('seg_'+seg))+(S.subject||S.crop?' \u00b7 '+esc(x(S.subject)||S.crop.n):'')+'</b></div>'+stepper();
  if(S.step===1){
   if(seg==='plant'){
    h+='<div class="card"><h3>'+esc(t('which_crop'))+'</h3><div class="srch">'+ic('search',18)+'<input id="cropq" type="search" placeholder="'+esc(t('crop_ph'))+'" value="'+esc(S.cropq)+'" autocomplete="off" data-act="cropq"></div>';
    var q=S.cropq.trim().toLowerCase(),L=q?PK.CROPS.filter(function(c){return c.n.toLowerCase().indexOf(q)>=0||(c.a||'').toLowerCase().indexOf(q)>=0}).slice(0,40):POPULAR.map(function(n){return PK.CROPS.filter(function(c){return c.n===n})[0]}).filter(Boolean);
    if(S.crop)h+='<div class="picked">'+esc(S.crop.n)+' <button class="lnk" data-act="clearcrop">'+esc(t('change'))+'</button></div>';
    h+='<div class="chips">'+L.map(function(c){return '<button type="button" class="chip'+(S.crop&&S.crop.n===c.n?' on':'')+'" data-act="crop" data-v="'+esc(c.n)+'">'+esc(c.n)+'</button>'}).join('')+'<button type="button" class="chip" data-act="crop" data-v="">'+esc(t('not_sure'))+'</button></div>';
    if(!L.length)h+='<p class="muted">'+esc(t('no_crop'))+'</p>';
    h+='</div>';
   }else{
    h+='<div class="card"><h3>'+esc(t('which_animal'))+'</h3>'+chipSet(SUBJECTS[seg],S.subject,'subject',false)+'</div>';
   }
   h+='<div class="card"><h3>'+esc(t('which_part'))+'</h3>'+chipSet(PARTS[seg],S.part,'part',false)+'</div>';
  }
  if(S.step===2){
   h+='<div class="card"><h3>'+esc(t('photos_h'))+'</h3><p class="muted">'+esc(t('photos_p'))+'</p><ul class="tips">'+PTIPS[seg].map(function(p){return '<li>'+esc(x(p))+'</li>'}).join('')+'</ul>';
   h+='<div class="thumbs">'+S.photos.map(function(p,i){return '<div class="thumb"><img alt="photo '+(i+1)+'" src="'+p+'"><button class="tx" data-act="delphoto" data-i="'+i+'" aria-label="'+esc(t('remove'))+'">'+ic('x',14)+'</button></div>'}).join('')+
    (S.photos.length<MAXP?'<label class="thumb add"><input type="file" accept="image/*" data-act="photo" multiple>'+ic('camera',26)+'<span>'+esc(t('add_photo'))+'</span></label>':'')+'</div><p class="muted sm">'+S.photos.length+' / '+MAXP+'</p>';
   h+='<p class="note">'+esc(t('photo_priv'))+'</p></div>';
  }
  if(S.step===3){
   h+='<div class="card"><h3>'+esc(t('signs_h'))+'</h3><p class="muted">'+esc(t('signs_p'))+'</p>';
   h+='<div class="say"><textarea id="say" rows="3" placeholder="'+esc(x(SAYEX[seg]))+'" data-act="say">'+esc(S.text)+'</textarea><div class="say-b">'+(window.SpeechRecognition||window.webkitSpeechRecognition?'<button type="button" class="btn ghost sm'+(S.listening?' rec':'')+'" data-act="mic">'+ic('mic',16)+' '+esc(S.listening?t('listening'):t('speak'))+'</button>':'')+
    (SAVE.lang==='en'?'<button type="button" class="btn ghost sm" data-act="suggest">'+esc(t('suggest'))+'</button>':'')+'</div></div></div>';
   var ticked=tickedTags().length;
   h+='<div class="card"><h3>'+esc(t('tick_h'))+(ticked?' <span class="cnt">'+ticked+'</span>':'')+'</h3>';
   (PK.SIGNS[seg]||[]).forEach(function(g,gi){
    var cnt=g.t.filter(function(s){return S.signs[s.t]}).length,open=S.openGroups[gi]!==undefined?S.openGroups[gi]:(gi===0||cnt>0);
    h+='<div class="grp"><button class="gh" data-act="grp" data-i="'+gi+'" aria-expanded="'+open+'"><b>'+esc(x(g.g))+'</b>'+(cnt?'<span class="cnt">'+cnt+'</span>':'')+'<i class="car'+(open?' up':'')+'"></i></button>';
    if(open)h+='<div class="gb">'+g.t.map(function(s){return '<label class="chk'+(S.signs[s.t]?' on':'')+'"><input type="checkbox" data-act="sign" data-v="'+s.t+'"'+(S.signs[s.t]?' checked':'')+'><i></i><span>'+esc(x(s.l))+'</span></label>'}).join('')+'</div>';
    h+='</div>';
   });
   var rf=redFlags();if(rf.length&&seg!=='plant')h+='<div class="alert"><b>'+ic('alert',18)+' '+esc(t('red_h'))+'</b><p>'+esc(t('red_p'))+'</p><button class="btn red sm" data-act="go" data-v="firstaid">'+esc(t('firstaid'))+'</button></div>';
   h+='</div>';
  }
  if(S.step===4){
   h+='<div class="card"><h3>'+esc(t('count_h'))+'</h3>'+chipSet(COUNTS[seg==='plant'?'plant':'animal'],S.ctx.count,'ctxcount',false)+'<h3 class="mt">'+esc(t('days_h'))+'</h3>'+chipSet(DAYS,S.ctx.days,'ctxdays',false)+
    '<h3 class="mt">'+esc(t('changes_h'))+'</h3>'+chipSet(CHANGES[seg],S.ctx.changes,'ctxchange',true)+'</div>';
  }
  if(S.err)h+='<div class="alert"><p>'+esc(S.err)+'</p></div>';
  h+='<div class="bar">'+(S.step>1?'<button class="btn ghost" data-act="prev">'+esc(t('back'))+'</button>':'<button class="btn ghost" data-act="home">'+esc(t('cancel'))+'</button>')+
   (S.step<4?'<button class="btn" data-act="next">'+esc(t('next'))+'</button>':'<button class="btn go" data-act="run">'+esc(t('find'))+'</button>')+'</div>';
  if(S.step<4&&S.step>=2)h+='<div class="skip"><button class="lnk" data-act="run">'+esc(t('find_now'))+'</button></div>';
  return h;
 }

 /* ----- result ----- */
 function vResult(){
  var r=S.res,h='';
  var urg=r.urgency;
  if(urg===2){
   var top=r.final[0],steps=top&&top.e.l===2?entryText(top.e).now.slice(0,3):[];
   h+='<div class="emerg"><div class="em-h">'+ic('alert',24)+'<b>'+esc(t('em_h'))+'</b></div><p>'+esc(S.seg==='plant'?t('em_plant'):t('em_p'))+'</p>'+(S.seg!=='plant'?(steps.length?'<p class="em-s">'+esc(t('em_first'))+'</p><ol>'+steps.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol>':'')+'<button class="btn red" data-act="go" data-v="firstaid">'+esc(t('firstaid'))+'</button>':'')+'</div>';
  }else if(urg===1)h+='<div class="soon">'+ic('clock',18)+' '+esc(t('soon_p'))+'</div>';
  var roTop=PK.ruleOut(S.seg,r.final.map(function(o){return o.e.id}),S.crop?S.crop.g:'');
  if(roTop.length)h+='<div class="notif"><b>'+esc(t('ro_h'))+':</b> '+esc(roTop.map(function(z){return entryText(z.e).n}).join(', '))+'. '+esc(t('ro_short'))+'</div>';
  if(r.final.slice(0,2).some(function(o){return o.e.o}))h+='<div class="notif"><b>'+esc(t('notif_h'))+'</b> '+esc(t('notif_p'))+'</div>';
  if(r.final.slice(0,2).some(function(o){return o.e.z}))h+='<div class="zoo"><b>'+esc(t('zoo_h'))+'</b> '+esc(t('zoo_p'))+'</div>';
  /* status of the AI reader */
  if(r.aiState==='wait')h+='<div class="status"><i class="spin"></i>'+esc(t('checking'))+'</div>';
  else if(r.aiState==='fail')h+='<div class="status warn">'+esc(t('ai_fail'))+'</div>';
  else if(r.aiState==='limit')h+='<div class="status warn">'+esc(t('ai_limit'))+'</div>';
  if(r.ai&&r.ai.quality==='poor')h+='<div class="status warn">'+esc(t('photo_poor'))+'</div>';
  if(r.ai&&r.ai.summary)h+='<div class="card sumry"><h3>'+esc(t('sum_h'))+'</h3><p>'+esc(r.ai.summary)+'</p>'+(r.ai.observed&&S.photos.length?'<p class="muted sm">'+esc(t('observed'))+': '+esc(r.ai.observed)+'</p>':'')+'</div>';
  if(!r.final.length){
   h+='<div class="card"><h3>'+esc(t('none_h'))+'</h3><p>'+esc(r.ai&&r.ai.guess?t('none_guess')+' '+r.ai.guess+'. ':'')+esc(t('none_p'))+'</p></div>';
  }
  var ro=PK.ruleOut(S.seg,r.final.map(function(o){return o.e.id}),S.crop?S.crop.g:'');
  var roH='';ro.forEach(function(ro1){var e=ro1.e,et=entryText(e),keys=e.st.filter(function(tg){return e.sw[tg]>=3}).slice(0,4).map(function(tg){return x(PK.label(S.seg,tg))});
   roH+='<article class="ruleout"><header>'+ic('alert',18)+'<b>'+esc(t('ro_h'))+': '+esc(et.n)+'</b></header><div class="tags">'+(e.o?'<span class="pill red">'+esc(t('reportable'))+'</span>':'')+(e.z?'<span class="pill amber">'+esc(t('zoonotic'))+'</span>':'')+'</div><p>'+esc(t('ro_p'))+'</p>'+(keys.length?'<p><b>'+esc(t('ro_check'))+':</b> '+esc(keys.join('; '))+'</p>':'')+(et.diff?'<p class="muted sm">'+esc(et.diff)+'</p>':'')+'<button class="lnk" data-act="openro" data-id="'+e.id+'">'+esc(t('ro_more'))+'</button></article>'});
  r.final.forEach(function(o,i){h+=matchCard(o,i);if(i===0)h+=roH});
  if(r.ai&&r.ai.guess&&r.final.length)h+='<div class="card"><p>'+esc(t('also_guess'))+' <b>'+esc(r.ai.guess)+'</b>. '+esc(t('also_guess2'))+'</p></div>';
  if(r.ai&&r.ai.ask&&r.ai.ask.length)h+='<div class="card"><h3>'+esc(t('ask_h'))+'</h3><ul class="tips">'+r.ai.ask.map(function(a){return '<li>'+esc(a)+'</li>'}).join('')+'</ul></div>';
  h+='<div class="card acts"><button class="btn" data-act="share">'+ic('share',16)+' '+esc(t('share'))+'</button><button class="btn ghost" data-act="again">'+ic('plus',16)+' '+esc(t('new_case'))+'</button>'+(SAVE.lang!=='en'?'<button class="btn ghost" data-act="toggleen">'+esc(S.showEn?t('show_local'):t('show_en'))+'</button>':'')+'</div>';
  h+=helpCard()+'<p class="disc">'+esc(t('disclaimer'))+'</p>';
  return h;
 }
 function matchCard(o,i){
  var e=o.e,et=entryText(e),both=o.ai!=null&&o.local>0,b=bandOf(o.score,both),sg=o.hits&&o.hits.length?o.hits.map(function(tg){return x(PK.label(S.seg,tg))}):[];
  var h='<article class="match m-'+b+(e.l===2?' red':'')+'"><header><div><span class="rk">'+(i+1)+'</span><h3>'+esc(et.n)+'</h3></div><span class="band b-'+b+'">'+esc(t('b_'+b))+'</span></header>';
  h+='<div class="meter"><i style="width:'+Math.max(8,Math.round(o.score*100))+'%"></i></div><div class="tags">'+(e.o?'<span class="pill red">'+esc(t('reportable'))+'</span>':'')+(e.z?'<span class="pill amber">'+esc(t('zoonotic'))+'</span>':'')+(e.l===2?'<span class="pill red">'+esc(t('urgent'))+'</span>':'')+'<span class="pill">'+esc(kindName(e.k))+'</span></div>';
  if(et.wait&&SAVE.lang!=='en')h+=TRFAIL?'<div class="status warn">'+esc(t('tr_fail'))+' <button class="lnk" data-act="retrytr">'+esc(t('retry'))+'</button></div>':'<div class="status"><i class="spin"></i>'+esc(t('translating'))+'</div>';
  h+='<p>'+esc(et.d)+'</p>';
  var why=[];if(o.aiWhy)why.push(o.aiWhy);if(o.seen)why.push(t('seen')+': '+o.seen);if(sg.length)why.push(t('matches_signs')+': '+sg.slice(0,6).join('; '));
  if(why.length)h+='<div class="why"><b>'+esc(t('why_h'))+'</b>'+why.map(function(w){return '<p>'+esc(w)+'</p>'}).join('')+'</div>';
  h+='<details class="sec" '+(i===0?'open':'')+'><summary>'+esc(t('do_now'))+'</summary><ol>'+et.now.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol></details>';
  if(et.no.length)h+='<details class="sec no"><summary>'+esc(t('dont'))+'</summary><ul>'+et.no.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ul></details>';
  if(et.vet)h+='<details class="sec" '+(i===0&&e.l>=1?'open':'')+'><summary>'+esc(t('call_when'))+'</summary><p>'+esc(et.vet)+'</p></details>';
  if(et.prev.length)h+='<details class="sec"><summary>'+esc(t('prevent'))+'</summary><ul>'+et.prev.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ul></details>';
  if(et.diff)h+='<details class="sec"><summary>'+esc(t('tell_apart'))+'</summary><p>'+esc(et.diff)+'</p></details>';
  return h+'</article>';
 }
 function kindName(k){return t('k_'+k)||k}

 /* ----- first aid ----- */
 function vFirstAid(){
  var h='<div class="emerg soft"><div class="em-h">'+ic('alert',24)+'<b>'+esc(t('fa_h'))+'</b></div><p>'+esc(t('fa_p'))+'</p></div><div class="fa">';
  PK.FIRSTAID.forEach(function(f){
   var tr=SAVE.tr[SAVE.lang+'|'+f.id];var open=S.faSel===f.id,ft=(SAVE.lang!=='en'&&tr)?tr:null;
   h+='<div class="facard'+(open?' open':'')+'"><button class="fah" data-act="fa" data-v="'+f.id+'" aria-expanded="'+open+'"><span><b>'+esc(ft?ft.n:f.n)+'</b><small>'+esc(f.who)+'</small></span><i class="car'+(open?' up':'')+'"></i></button>';
   if(open){var nw=ft&&ft.now&&ft.now.length?ft.now:f.now.split('|'),no=ft&&ft.no&&ft.no.length?ft.no:f.no.split('|');
    h+='<div class="fab"><h4>'+esc(t('do_now'))+'</h4><ol>'+nw.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol><h4>'+esc(t('dont'))+'</h4><ul>'+no.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ul><p class="callw"><b>'+esc(t('call_when'))+':</b> '+esc(ft&&ft.vet?ft.vet:f.call)+'</p></div>'}
   h+='</div>';
  });
  return h+'</div>'+helpCard();
 }
 function ensureFaTr(){
  if(SAVE.lang==='en'||S.view!=='firstaid')return;
  var lg=SAVE.lang,items=PK.FIRSTAID.filter(function(f){return !SAVE.tr[lg+'|'+f.id]&&!pendingTr[lg+'|'+f.id]}).slice(0,4);
  if(!items.length)return;
  items.forEach(function(f){pendingTr[lg+'|'+f.id]=1});
  post('/translate',{lang:lg,items:items.map(function(f){return {id:f.id,n:f.n,d:f.who,now:f.now.split('|'),no:f.no.split('|'),vet:f.call}})},50000,function(ok,d){
   items.forEach(function(f){delete pendingTr[lg+'|'+f.id]});
   if(ok&&d.items){d.items.forEach(function(i){SAVE.tr[lg+'|'+i.id]=i});persist()}
   if(S.view==='firstaid'){render();ensureFaTr()}
  });
 }

 /* ----- library ----- */
 function vLibrary(){
  var L=S.lib,h='<h2 class="h2">'+esc(t('library'))+'</h2><p class="muted">'+esc(t('lib_p'))+'</p>';
  if(L.id){
   var e=PK.byId[L.seg+':'+L.id];
   if(e){var o={e:e,score:0,hits:[]};return '<button class="lnk back" data-act="libback">'+ic('back',16)+' '+esc(t('back'))+'</button>'+matchCard(o,0).replace(/<div class="meter">.*?<\/div>/,'').replace(/<span class="band[^>]*>.*?<\/span>/,'').replace('<span class="rk">1</span>','')}
  }
  h+='<div class="chips seg">'+SEGORDER.map(function(s){return '<button class="chip'+(L.seg===s?' on':'')+'" data-act="libseg" data-v="'+s+'">'+esc(t('seg_'+s))+'</button>'}).join('')+'</div>';
  h+='<div class="srch">'+ic('search',18)+'<input id="libq" type="search" placeholder="'+esc(t('lib_search'))+'" value="'+esc(L.q)+'" data-act="libq" autocomplete="off"></div>';
  h+='<div class="chips"><button class="chip'+(L.only===''?' on':'')+'" data-act="libonly" data-v="">'+esc(t('all'))+'</button><button class="chip'+(L.only==='o'?' on':'')+'" data-act="libonly" data-v="o">'+esc(t('reportable'))+'</button><button class="chip'+(L.only==='z'?' on':'')+'" data-act="libonly" data-v="z">'+esc(t('zoonotic'))+'</button><button class="chip'+(L.only==='l'?' on':'')+'" data-act="libonly" data-v="l">'+esc(t('urgent'))+'</button></div>';
  var q=L.q.trim().toLowerCase();
  var list=PK.E.filter(function(e){return e.g===L.seg&&(!q||(e.n+' '+e.alt.join(' ')+' '+e.d).toLowerCase().indexOf(q)>=0)&&(!L.only||(L.only==='l'?e.l===2:e[L.only]))});
  if(L.seg==='plant'){var keep={};PK.pool('plant','').forEach(function(e){keep[e.id]=1});list=list.filter(function(e){return keep[e.id]})}
  h+='<div class="list">'+list.map(function(e){return '<button class="lrow" data-act="libopen" data-id="'+e.id+'"><span><b>'+esc(e.n)+'</b><small>'+esc(e.d.slice(0,96))+'\u2026</small></span><span class="tags">'+(e.o?'<span class="pill red">'+esc(t('reportable'))+'</span>':'')+(e.l===2?'<span class="pill red">'+esc(t('urgent'))+'</span>':'')+'</span></button>'}).join('')+'</div>';
  if(!list.length)h+='<p class="muted">'+esc(t('lib_none'))+'</p>';
  return h+'<p class="muted sm">'+list.length+' / '+PK.entries(L.seg).length+'</p>';
 }
 function vCases(){
  var h='<h2 class="h2">'+esc(t('mycases'))+'</h2>';
  if(!SAVE.hist.length)return h+'<p class="muted">'+esc(t('no_cases'))+'</p>';
  h+='<div class="list">'+SAVE.hist.map(histRow).join('')+'</div><div class="cta"><button class="btn ghost" data-act="clearhist">'+ic('trash',16)+' '+esc(t('clear_cases'))+'</button></div><p class="muted sm">'+esc(t('cases_note'))+'</p>';
  return h;
 }
 function vAbout(){
  var n=PK.E.length;
  return '<h2 class="h2">'+esc(t('about'))+'</h2><div class="card prose"><p>'+esc(t('about_1'))+'</p><h3>'+esc(t('about_h2'))+'</h3><p>'+esc(t('about_2'))+'</p><h3>'+esc(t('about_h3'))+'</h3><p>'+esc(t('about_3'))+'</p><h3>'+esc(t('about_h4'))+'</h3><p>'+esc(t('about_4'))+'</p><h3>'+esc(t('about_h5'))+'</h3><p>'+esc(t('about_5'))+'</p><p class="muted sm">'+n+' '+esc(t('about_n'))+' \u00b7 DRAFT content: needs review by a veterinarian and a plant protection specialist.</p></div>';
 }

 /* ---------- render ---------- */
 function render(){
  var sx=window.scrollX,sy=window.scrollY,focus=document.activeElement&&document.activeElement.id,pos=null;
  if(focus){try{pos=document.activeElement.selectionStart}catch(e){}}
  var body;
  switch(S.view){case 'case':body=vCase();break;case 'result':body=vResult();break;case 'firstaid':body=vFirstAid();break;case 'library':body=vLibrary();break;case 'cases':body=vCases();break;case 'about':body=vAbout();break;default:body=vHome()}
  root.innerHTML=topbar()+'<main class="main" id="main">'+body+'</main>'+nav();
  ensureUi();
  if(S.view==='case')ensureLabels();
  if(S.view==='firstaid')ensureFaTr();
  if(focus){var el=document.getElementById(focus);if(el){el.focus();if(pos!=null&&el.setSelectionRange)try{el.setSelectionRange(pos,pos)}catch(e){}}}
  window.scrollTo(sx,sy);
 }
 function go(v){S.view=v;if(v==='home'){S.res=null}render();window.scrollTo(0,0)}

 /* ---------- events ---------- */
 root.addEventListener('input',function(e){
  var a=e.target.getAttribute('data-act');
  if(a==='cropq'){S.cropq=e.target.value;render()}
  else if(a==='say')S.text=e.target.value;
  else if(a==='libq'){S.lib.q=e.target.value;render()}
 });
 root.addEventListener('change',function(e){
  var el=e.target,a=el.getAttribute('data-act');if(!a)return;
  if(a==='lang'){SAVE.lang=el.value;persist();render()}
  else if(a==='sign'){S.signs[el.getAttribute('data-v')]=el.checked;render()}
  else if(a==='photo'){
   var files=[].slice.call(el.files||[]).slice(0,MAXP-S.photos.length),n=files.length;if(!n)return;
   files.forEach(function(f){shrink(f,1400,.85,function(d){if(d&&S.photos.length<MAXP)S.photos.push(d);if(--n===0)render()})});
  }
 });
 var rec=null;
 function mic(){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return;
  if(S.listening&&rec){try{rec.stop()}catch(e){}return}
  rec=new SR();rec.lang=SPEECH[SAVE.lang]||'en-IN';rec.interimResults=false;rec.maxAlternatives=1;
  rec.onresult=function(ev){var s=ev.results[0][0].transcript;S.text=(S.text?S.text+' ':'')+s};
  rec.onend=function(){S.listening=false;render()};rec.onerror=function(){S.listening=false;render()};
  S.listening=true;render();try{rec.start()}catch(e){S.listening=false;render()}
 }
 root.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]');if(!b)return;var a=b.getAttribute('data-act'),v=b.getAttribute('data-v');
  if(b.tagName==='SELECT'||b.tagName==='INPUT'||b.tagName==='TEXTAREA')return;
  switch(a){
   case 'home':go('home');break;
   case 'go':if(v==='home')resetCase();go(v);break;
   case 'seg':resetCase();S.seg=v;S.view='case';render();window.scrollTo(0,0);break;
   case 'step':S.step=+b.getAttribute('data-n');render();window.scrollTo(0,0);break;
   case 'next':S.step=Math.min(4,S.step+1);render();window.scrollTo(0,0);break;
   case 'prev':S.step=Math.max(1,S.step-1);render();window.scrollTo(0,0);break;
   case 'crop':S.crop=v?PK.CROPS.filter(function(c){return c.n===v})[0]:{n:'',g:''};S.subject=v||'';if(!v)S.crop=null;render();break;
   case 'clearcrop':S.crop=null;S.subject='';render();break;
   case 'subject':S.subject=S.subject===v?'':v;render();break;
   case 'part':S.part=S.part===v?'':v;render();break;
   case 'ctxcount':S.ctx.count=S.ctx.count===v?'':v;render();break;
   case 'ctxdays':S.ctx.days=S.ctx.days===v?'':v;render();break;
   case 'ctxchange':S.ctx.changes[v]=!S.ctx.changes[v];render();break;
   case 'delphoto':S.photos.splice(+b.getAttribute('data-i'),1);render();break;
   case 'grp':var gi=+b.getAttribute('data-i');var cur=S.openGroups[gi];if(cur===undefined)cur=(gi===0||(PK.SIGNS[S.seg][gi].t.some(function(s){return S.signs[s.t]})));S.openGroups[gi]=!cur;render();break;
   case 'mic':mic();break;
   case 'suggest':S.text=document.getElementById('say').value;suggestTags(S.seg,S.text).forEach(function(tg){S.signs[tg]=true});render();break;
   case 'run':S.text=(document.getElementById('say')||{value:S.text}).value;run();break;
   case 'again':resetCase();go('home');break;
   case 'retrytr':TRFAIL=0;ensureEntryTr();render();break;
   case 'toggleen':S.showEn=!S.showEn;render();break;
   case 'share':var tx=shareText();if(navigator.share){navigator.share({text:tx}).catch(function(){})}else window.open('https://wa.me/?text='+encodeURIComponent(tx),'_blank','noopener');break;
   case 'fa':S.faSel=S.faSel===v?'':v;render();break;
   case 'libseg':S.lib.seg=v;S.lib.id='';render();break;
   case 'libonly':S.lib.only=v;render();break;
   case 'libopen':S.lib.id=b.getAttribute('data-id');S.seg=S.lib.seg;S.crop=null;render();window.scrollTo(0,0);if(SAVE.lang!=='en'){var en=PK.byId[S.lib.seg+':'+S.lib.id];S.res={final:[{e:en}]};ensureEntryTr()}break;
   case 'openro':S.lib.seg=S.seg;S.lib.id=b.getAttribute('data-id');S.lib.q='';S.lib.only='';S.view='library';render();window.scrollTo(0,0);break;
   case 'libback':S.lib.id='';render();break;
   case 'openhist':var hh=SAVE.hist[+b.getAttribute('data-i')];if(hh){S.lib.seg=hh.seg;S.lib.id=hh.top[0];S.lib.q='';S.lib.only='';S.view='library';render();window.scrollTo(0,0)}break;
   case 'clearhist':if(confirm(t('clear_confirm'))){SAVE.hist=[];persist();render()}break;
  }
 });
 root.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.id==='cropq'){e.preventDefault()}});
 if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
 window.ProtectApp={S:S,SAVE:SAVE,render:render,run:run,suggestTags:suggestTags,pool:pool};
 render();
})();
