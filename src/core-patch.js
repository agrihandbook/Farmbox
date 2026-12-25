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
 var word={setup:'Setting up',dash:'Showing'}[tab]||'Entries go to';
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
 var h=farmStrip()+_dashView2(),c=compareCard();
 if(!c)return h;
 var at='<div class="fbx-stats">';
 return h.indexOf(at)>=0?h.replace(at,c+at):h+c;
};

var _setupView2=VIEWS.setup;
VIEWS.setup=function(){return farmStrip()+_setupView2()};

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
  farmStrip()+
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
