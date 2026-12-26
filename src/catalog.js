/* ===== Catalogue restructure: farm types only in setup, one step to the crop, search, fuller crop data =====
   Data marked DRAFT below was added from general Indian package-of-practice knowledge and needs review. */
(function(){
 function seg(id){for(var i=0;i<SEGMENTS.length;i++)if(SEGMENTS[i].id===id)return SEGMENTS[i];return null}
 function take(fromId,test){var s=seg(fromId);if(!s)return [];var out=[],keep=[];s.items.forEach(function(it){(test(it)?out:keep).push(it)});s.items=keep;return out}
 function addSeg(o){if(!seg(o.id))SEGMENTS.push(o);return seg(o.id)}
 /* new segments split out of mixed ones */
 addSeg({id:'fod',name:'Fodder and Forage',unit:'Crop',blurb:'Fodder crops and perennial grasses for livestock',ic:'leaf',items:take('agro',function(it){return it.g==='fodder'||it.g==='grass'})});
 addSeg({id:'organic',name:'Organic and Natural Farming',unit:'Practice',blurb:'Organic and natural farming methods, biofertilisers and certification',ic:'leaf',items:take('agro',function(it){return it.g==='organic'})});
 addSeg({id:'cea',name:'Protected and Soilless Farming',unit:'System',blurb:'Hydroponic, aquaponic and grow-bag systems',ic:'machine',items:take('eng',function(it){return it.g==='cea'})});
 addSeg({id:'seedprod',name:'Seed Production',unit:'Crop',blurb:'Hybrid and certified seed production and processing',ic:'seed',items:take('seed',function(it){return it.g==='seed'})});

 [['veg','Vegetables'],['hort','Fruits'],['flor','Flowers and ornamentals'],['agro','Field crops'],['live','Livestock'],['forest','Trees and agroforestry'],['mush','Mushrooms']].forEach(function(r){var x=seg(r[0]);if(x)x.name=r[1]});
 /* farm types only; single-segment branches skip the sub-branch step */
 GRPS.length=0;
 [{id:'crop',label:'Field crops',note:'Cereals, pulses, oilseeds, fibre, sugarcane and fodder'},
  {id:'hort',label:'Horticulture',note:'Vegetables, fruits, flowers, spices, plantation and medicinal crops'},
  {id:'animal',label:'Animals and fish',note:'Livestock, poultry and aquaculture'},
  {id:'allied',label:'Allied enterprises',note:'Trees, protected farming, silk, honey, lac, mushrooms, compost and seed'}].forEach(function(g){GRPS.push(g)});
 var keep={};BRANCHES.forEach(function(b){keep[b.id]=b});
 function br(id,name,grp,sub,note,ic){var o=keep[id]||{};return {id:id,name:name,grp:grp,subs:[sub],note:note,ic:ic||o.ic||'leaf',count:0}}
 var FARM=[
  br('agronomy','Field crops','crop','agro','Cereals, millets, pulses, oilseeds, fibre and sugarcane'),
  br('fodder','Fodder and forage','crop','fod','Fodder crops and perennial grasses','leaf'),
  br('vegetables','Vegetables','hort','veg','Fruit vegetables, cucurbits, cole crops, roots and leafy greens','crops'),
  br('fruits','Fruits','hort','hort','Tropical, subtropical and temperate fruit','crops'),
  br('flowers','Flowers and ornamentals','hort','flor','Cut and loose flowers, nursery and ornamental grasses','crops'),
  br('spices','Spices','hort','spice','Pepper, cardamom, turmeric, ginger and tree spices','crops'),
  br('plantation','Plantation crops','hort','plant','Coconut, arecanut, cashew, tea, coffee, rubber and oil palm','crops'),
  br('medicinal','Medicinal and aromatic plants','hort','med','Medicinal herbs and aromatic oil crops','crops'),
  br('animal','Livestock','animal','live','Dairy cattle, buffalo, goat, sheep, pig and rabbit'),
  br('poultry','Poultry','animal','poul','Layers, broilers, desi birds, duck, turkey and quail',(keep.animal||{}).ic),
  br('fisheries','Fisheries and aquaculture','animal','aqua',(keep.fisheries||{}).note||'Freshwater, brackish and marine production'),
  br('forestry','Trees and agroforestry','allied','forest','Timber, farm trees and agroforestry'),
  br('protected','Protected and soilless farming','allied','cea','Hydroponics, aquaponics, grow bags and vertical towers',(keep.engineering||{}).ic),
  br('sericulture','Sericulture','allied','seri',(keep.sericulture||{}).note||'Silk'),
  br('apiculture','Apiculture','allied','api',(keep.apiculture||{}).note||'Bee keeping'),
  br('lac','Lac culture','allied','lac',(keep.lac||{}).note||'Lac'),
  br('mushroom','Mushroom cultivation','allied','mush',(keep.mushroom||{}).note||'Mushrooms'),
  br('vermiculture','Vermicompost','allied','vermi',(keep.vermiculture||{}).note||'Vermicompost'),
  br('seedprod','Seed production','allied','seedprod','Hybrid and certified seed of field and vegetable crops',(keep.breeding||{}).ic)];
 /* reference topics: kept as hidden branches so farms set up on them earlier still open; read in Crop guides */
 var REF=[['ref-landscape','landscape'],['ref-post','post'],['ref-vet','vet'],['ref-soil','soil'],['ref-protection','protection'],['ref-breeding','seed'],['ref-engineering','eng'],['ref-extension','ext'],['ref-organic','organic']].map(function(r){var s=seg(r[1]);return {id:r[0],name:s?s.name:r[1],grp:'ref',subs:[r[1]],note:s?s.blurb||'':'',ic:s&&s.ic||'leaf',count:0,hidden:true}});
 BRANCHES.length=0;FARM.concat(REF).forEach(function(b){BRANCHES.push(b)});
 BRANCHES.forEach(function(b){b.count=b.subs.reduce(function(n,id){var s=seg(id);return n+(s?s.items.length:0)},0)});

 /* display groups (the crop's own group, which decides its protection sheet and questions, is not changed) */
 var FRUIT_DG={Mango:'tropical',Banana:'tropical',Papaya:'tropical',Sapota:'tropical',Jackfruit:'tropical',Pineapple:'tropical',Avocado:'tropical','Dragon fruit':'arid',
  Guava:'subtropical',Pomegranate:'arid','Sweet orange':'citrus','Acid lime':'citrus',Mandarin:'citrus',Grape:'subtropical',Litchi:'subtropical','Custard apple':'arid',Apple:'temperate',Strawberry:'temperate'};
 (seg('hort')||{items:[]}).items.forEach(function(it){if(FRUIT_DG[it.n])it.dg='fr-'+FRUIT_DG[it.n]});
 (seg('spice')||{items:[]}).items.forEach(function(it){it.dg='spice'});
 [['fr-tropical','Tropical fruits'],['fr-subtropical','Subtropical fruits'],['fr-citrus','Citrus'],['fr-arid','Dryland and arid fruits'],['fr-temperate','Temperate fruits'],
  ['spice','Spices'],['plantation','Plantation crops'],['breeding','Breeding methods'],['lac','Lac culture'],['landscape','Landscape practices'],['protection','Plant protection'],['soil','Soil and nutrients'],['vermi','Vermicompost'],['fodder','Fodder crops'],['grass','Perennial grasses']].forEach(function(p){GROUPLABEL[p[0]]=p[1]});

 /* DRAFT: fuller types, spacing and named varieties */
 function find(n){for(var i=0;i<SEGMENTS.length;i++)for(var j=0;j<SEGMENTS[i].items.length;j++)if(SEGMENTS[i].items[j].n===n)return SEGMENTS[i].items[j];return null}
 var TYPES={
  'Tomato':['Hybrid determinate','Hybrid indeterminate','Desi or open pollinated','Cherry tomato','Processing tomato'],
  'Ridge gourd':['Hybrid','Open pollinated'],'Sponge gourd':['Hybrid','Open pollinated'],'Ash gourd':['Round','Long'],
  'Broccoli':['Green','Purple sprouting'],'Knol khol':['Green','Purple'],'Beetroot':['Round','Cylindrical'],'Turnip':['Asiatic','European'],
  'Cabbage':['Early','Mid season','Late','Red cabbage'],'Cluster bean':['Vegetable','Gum (grain)'],'Dolichos bean':['Bush','Pole'],
  'Sweet potato':['Orange flesh','White or cream flesh','Purple flesh'],'Colocasia':['Corm (arvi)','Leaf (patra)'],
  'Coriander':['Leaf','Seed'],'Fenugreek':['Leaf (methi)','Seed'],'Dill':['Leaf','Seed'],'Celery':['Green','Self blanching'],'Spring onion':['Bunching','From bulb onion'],
  'Cucumber':['Parthenocarpic','Open field hybrid','Desi','Pickling (gherkin)'],
  'Pearl millet':['Hybrid','Open pollinated'],'Blackgram':['Kharif','Rabi or summer'],'Lentil':['Small seeded','Bold seeded'],
  'Sesame':['White seeded','Black seeded'],'Safflower':['Spiny','Non spiny'],'Soybean':['Early maturing','Medium maturing'],
  'Bajra fodder':['Single cut','Multi cut'],'Cowpea fodder':['Sole crop','Mixed with cereal fodder'],'Azolla':['Pit','Tank or trough'],
  'Gladiolus':['Cut spike','Corm production'],'Anthurium':['Cut flower','Potted plant'],'Crossandra':['Orange','Yellow'],
  'Turkey':['Broad breasted white','Beltsville small white'],'Guinea fowl':['Pearl','Lavender','White']};
 Object.keys(TYPES).forEach(function(n){var it=find(n);if(!it)return;var have=it.var||[];TYPES[n].forEach(function(t){if(have.indexOf(t)<0&&!have.some(function(h){return h.toLowerCase()===t.toLowerCase()}))have.push(t)});
  /* drop vague placeholders when real types exist */
  it.var=have.filter(function(t){return !(have.length>2&&/^(other|local)$/i.test(t))});it.draft=true});
 var SPACING={'Para grass':'Rooted slips 50 by 50 cm','Rhodes grass':'Rows 40 cm apart, seed or slips','Buffel grass':'Rows 50 cm apart','Anjan grass':'Rows 50 cm apart',
  'Marvel grass':'Slips 50 by 50 cm','Setaria grass':'60 by 30 cm','Congo signal grass':'50 by 30 cm','Deenanath grass':'Rows 30 cm apart','Sudan grass':'Rows 30 cm apart'};
 Object.keys(SPACING).forEach(function(n){var it=find(n);if(it&&!it.sp){it.sp=SPACING[n];it.draft=true}});
 var VARS={
  'Knol khol':[{n:'White Vienna',co:'Open pollinated',t:['open'],f:['Pale green knobs','Early, about 55 to 60 days']},{n:'Purple Vienna',co:'Open pollinated',t:['open'],f:['Purple knobs','Slightly later than White Vienna']}],
  'Dolichos bean':[{n:'Arka Jay',co:'IIHR',t:['open'],f:['Bush type, no staking','Photo insensitive, grows year round']},{n:'Arka Vijay',co:'IIHR',t:['open'],f:['Bush type','Tender pods for fresh market']}],
  'Colocasia':[{n:'Sree Kiran',co:'ICAR-CTCRI',t:['open'],f:['Corm type','Good cooking quality']},{n:'Sree Rashmi',co:'ICAR-CTCRI',t:['open'],f:['Corm type','High yielding']}]};
 Object.keys(VARS).forEach(function(n){var it=find(n);if(it&&!(it.vs&&it.vs.length)){it.vs=VARS[n];it.draft=true}});
})();

/* saved farms set up on the old branches move to the new ones, keeping their crop */
function catSegOfItem(name){
 for(var i=0;i<BRANCHES.length;i++){var b=BRANCHES[i];if(b.hidden)continue;for(var j=0;j<b.subs.length;j++){var s=segById(b.subs[j]);if(s&&s.items.some(function(x){return x.n===name}))return {br:b.id,seg:s.id}}}
 for(var k=0;k<SEGMENTS.length;k++)if(SEGMENTS[k].items.some(function(x){return x.n===name})){var sid=SEGMENTS[k].id;var hb=BRANCHES.filter(function(b){return b.subs.indexOf(sid)>=0})[0];return {br:hb?hb.id:'',seg:sid}}
 return null;
}
function catFix(f){
 if(!f||!f.br)return f;
 var okBr=BRANCHES.some(function(b){return b.id===f.br&&(!f.seg||b.subs.indexOf(f.seg)>=0)});
 var okItem=!f.item||(function(){var b=null;for(var i=0;i<BRANCHES.length;i++)if(BRANCHES[i].id===f.br)b=BRANCHES[i];var sid=f.seg||(b&&b.subs.length===1?b.subs[0]:'');var s=segById(sid);return !!(s&&s.items.some(function(x){return x.n===f.item}))})();
 if(okBr&&okItem)return f;
 var hit=f.item?catSegOfItem(f.item):null;
 if(!hit&&f.seg){var hb=BRANCHES.filter(function(b){return b.subs.indexOf(f.seg)>=0})[0];if(hb)hit={br:hb.id,seg:f.seg}}
 if(hit){f.br=hit.br;f.seg=hit.seg}
 return f;
}
var _farmApplyCat=farmApply;
farmApply=function(e){if(e&&e.f)catFix(e.f);_farmApplyCat(e);catFix(F);fSave()};
catFix(F);

/* search: one box for every crop, animal and enterprise, its types and named varieties */
function catSearch(q){
 q=String(q||'').toLowerCase().trim();if(q.length<2)return [];
 var esc2=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),wordStart=new RegExp('(^|[^a-z])'+esc2);
 var out=[];
 BRANCHES.forEach(function(b){if(b.hidden)return;b.subs.forEach(function(sid){var s=segById(sid);if(!s)return;
  var groupHit=wordStart.test((b.name+' '+b.note+' '+(s.blurb||'')).toLowerCase());
  s.items.forEach(function(it){
   var n=it.n.toLowerCase(),score=0,variant='',why='';
   if(n===q)score=100;else if(n.indexOf(q)===0)score=85;else if(wordStart.test(n))score=70;else if(n.indexOf(q)>=0&&q.length>=4)score=50;
   (it.var||[]).forEach(function(v){var l=v.toLowerCase();if(wordStart.test(l)){var sc=l.indexOf(q)===0?75:60;if(sc>score){score=sc;variant=v;why='type'}}});
   if(!score)(it.vs||[]).some(function(v){if(wordStart.test(String(v.n).toLowerCase())){score=40;why='variety '+v.n;return true}});
   if(!score&&groupHit){score=20;why='group'}
   if(score)out.push({b:b,s:s,it:it,variant:variant,why:why,score:score});
  });
 })});
 if(out.some(function(x){return x.score>=40}))out=out.filter(function(x){return x.score>=40});
 out.sort(function(a,b){return b.score-a.score||a.it.n.localeCompare(b.it.n)});
 return out.slice(0,10);
}
function catSearchCard(){
 var q=root.getAttribute('data-fq')||'',hits=catSearch(q);
 var h='<div class="fbx-card fbx-find"><label class="fbx-find-l" for="fbxFind">What do you grow or raise?</label>'+
  '<input id="fbxFind" data-act="catq" value="'+esc(q)+'" placeholder="Type a crop, animal or type: tomato, cherry, goat, mushroom" autocomplete="off">';
 if(q.trim().length>=2){
  h+=hits.length?'<div class="fbx-find-hits">'+hits.map(function(x){
   return '<button type="button" class="fbx-find-hit" data-act="catpick" data-seg="'+esc(x.s.id)+'" data-v="'+esc(x.it.n)+'" data-var="'+esc(x.variant)+'"><b>'+esc(x.it.n)+(x.variant?' \u00b7 '+esc(x.variant):'')+'</b><small>'+esc(x.b.name)+(x.why&&x.why.indexOf('variety')===0?' \u00b7 '+esc(x.why):'')+'</small></button>'}).join('')+'</div>'
   :'<p class="fbx-hint" style="margin:8px 0 0">Nothing found. Try another name, or pick a group below.</p>';
 }else h+='<p class="fbx-hint" style="margin:6px 0 0">Or pick a group below.</p>';
 return h+'</div>';
}
var _setupCat=VIEWS.setup;
VIEWS.setup=function(){
 var h=_setupCat(),steps=stepList(),onBranch=!curBr()||steps[F.step]==='br';
 if(!onBranch)return h;
 /* after the dark "What are you farming?" panel when it is shown, otherwise after the name bar */
 var mark='<div class="fbx-card"><h3 class="fbx-h2">Or choose a group</h3>',at=h.indexOf(mark);
 if(at<0){var nb=nameBar();at=h.indexOf(nb);if(at>=0)at+=nb.length}
 return at>=0?h.slice(0,at)+catSearchCard()+h.slice(at):catSearchCard()+h;
};
root.addEventListener('input',function(ev){
 var t=ev.target;if(!t.getAttribute||t.getAttribute('data-act')!=='catq')return;
 root.setAttribute('data-fq',t.value);var pos=t.selectionStart;render();
 var n=document.getElementById('fbxFind');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}
});
root.addEventListener('click',function(ev){
 var t=ev.target.closest('[data-act="catpick"]');if(!t)return;
 var sid=t.getAttribute('data-seg'),name=t.getAttribute('data-v'),vr=t.getAttribute('data-var')||'';
 var b=BRANCHES.filter(function(x){return !x.hidden&&x.subs.indexOf(sid)>=0})[0];if(!b)return;
 F.br=b.id;F.seg=sid;F.item=name;F.variant=vr;F.variety='';
 var sl=stepList(),k=vr?'loc':(sl.indexOf('var')>=0?'var':'loc');
 F.step=Math.max(0,sl.indexOf(k));F.reach=F.step;root.removeAttribute('data-fq');fSave();render();window.scrollTo(0,0);
 toast(name+(vr?', '+vr:'')+' selected');
});
