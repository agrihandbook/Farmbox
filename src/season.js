/* ===== Season tracker: one crop cycle on the open farm, with a dated timeline from the crop template,
   costs logged against operations, harvest record, season results and a share link ===== */
var TK_TYPES={prep:'Field preparation',nursery:'Nursery',sow:'Sowing or planting',irrigate:'Irrigation',weed:'Weeding',fertilise:'Fertiliser',spray:'Spray',scout:'Scouting',care:'Crop care',harvest:'Harvest'};
var TK_CAT={prep:'equipment',nursery:'seeds',sow:'seeds',irrigate:'irrigation',weed:'labour',fertilise:'fertilizer',spray:'chemicals',scout:'chemicals',care:'labour',harvest:'labour'};
var TK_KG={kg:1,quintal:100,tonne:1000};
var TK_UI={edit:'',harvestOpen:false};
function tkDay(s,n){var d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function tkDiff(a,b){return Math.round((new Date(b+'T00:00:00Z')-new Date(a+'T00:00:00Z'))/864e5)}
function tkFmt(s){if(!s)return '';var d=new Date(s+'T00:00:00Z'),m=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];return d.getUTCDate()+' '+m[d.getUTCMonth()]}
function tkWin(o){return o.from===o.to?tkFmt(o.from):tkFmt(o.from)+' to '+tkFmt(o.to)}
function tkTpl(){var it=curItem();return it&&SEASON_TEMPLATES[it.n]?SEASON_TEMPLATES[it.n]:null}
function tk(){return F.trk||null}
function tkStart(){var t=tk();if(!t)return '';var f=t.anchor;(t.ops||[]).forEach(function(o){if(o.from<f)f=o.from});return f}
function tkState(o){
 if(o.status==='done'||o.status==='skipped')return o.status;
 var td=today();if(o.to<td)return 'late';if(o.from<=td)return 'due';return 'upcoming';
}
function tkBegin(anchor){
 var tpl=tkTpl(),it=curItem();
 F.trk={anchor:anchor,crop:it?it.n:'',tpl:tpl?it.n:'',status:anchor>today()?'planned':'active',created:today(),harvest:[],
  ops:(tpl?tpl.ops:[]).map(function(r,i){return {id:uid(),title:r[3],type:r[2],from:tkDay(anchor,r[0]),to:tkDay(anchor,r[1]),note:r[4]||'',status:'open',src:'template'}})};
 fSave();save();
}
function tkSync(){var t=tk();if(!t)return;if(t.status==='planned'&&t.anchor<=today())t.status='active'}
function tkExpenses(){var s=tkStart();return s?S.expenses.filter(function(x){return (x.date||'')>=s}):[]}
function tkIncomes(){var s=tkStart();return s?S.incomes.filter(function(x){return (x.date||'')>=s}):[]}
function tkHarvestKg(){var t=tk();return t?sum(t.harvest||[],function(h){return num(h.qty)*(TK_KG[h.unit]||1)}):0}
function tkSoldKg(){return sum(tkIncomes(),function(i){var u=String(i.qtyUnit||'').toLowerCase();return num(i.qty)*(TK_KG[u]||0)})}
function tkKg(n){return n>=1000?(Math.round(n/100)/10).toLocaleString('en-IN')+' t':Math.round(n).toLocaleString('en-IN')+' kg'}

function tkOpRow(o){
 var st=tkState(o),cls='fbx-op fbx-op-'+st;
 var pill={late:'Late',due:'Due now',upcoming:'',done:'Done',skipped:'Skipped'}[st];
 var h='<div class="'+cls+'"><div class="fbx-op-main"><div class="fbx-op-top"><b>'+esc(o.title)+'</b>'+(pill?'<span class="fbx-op-pill">'+pill+'</span>':'')+'</div>'+
  '<div class="fbx-op-meta">'+esc(tkWin(o))+' \u00b7 '+esc(TK_TYPES[o.type]||'Other')+(o.src==='farmer'?' \u00b7 added by you':'')+'</div>'+
  (o.note?'<div class="fbx-op-note">'+esc(o.note)+'</div>':'');
 if(st==='done')h+='<div class="fbx-op-note">Done '+esc(tkFmt(o.done))+(o.cost?' \u00b7 '+money(o.cost)+' logged':'')+(o.doneNote?' \u00b7 '+esc(o.doneNote):'')+'</div>';
 h+='</div>';
 if(TK_UI.edit===o.id){
  h+='<form class="fbx-op-form" data-act="tkdone" data-id="'+o.id+'"><div class="fbx-grid">'+
   '<div class="fbx-f"><label>Done on</label><input type="date" name="date" value="'+today()+'"></div>'+
   '<div class="fbx-f"><label>Cost, if any</label><input name="cost" inputmode="decimal" placeholder="0"></div>'+
   '<div class="fbx-f"><label>Cost category</label><select name="category">'+Object.keys(CATS).map(function(k){return '<option value="'+k+'"'+(TK_CAT[o.type]===k?' selected':'')+'>'+esc(CATS[k])+'</option>'}).join('')+'</select></div>'+
   '<div class="fbx-f"><label>Note</label><input name="note" placeholder="Optional"></div></div>'+
   '<div class="fbx-actions"><button class="fbx-btn sm" type="submit">Save as done</button><button class="fbx-btn ghost sm" type="button" data-act="tkcancel">Cancel</button></div>'+
   '<p class="fbx-hint" style="margin:6px 0 0">A cost is added to Expenses for this farm.</p></form>';
 }else if(st==='done'||st==='skipped'){
  h+='<div class="fbx-op-btns"><button class="fbx-btn ghost sm" data-act="tkundo" data-id="'+o.id+'">Undo</button></div>';
 }else{
  h+='<div class="fbx-op-btns"><button class="fbx-btn sm" data-act="tkopen" data-id="'+o.id+'">Done</button><button class="fbx-btn ghost sm" data-act="tkskip" data-id="'+o.id+'">Skip</button>'+(o.src==='farmer'?'<button class="fbx-btn ghost sm" data-act="tkdel" data-id="'+o.id+'">Delete</button>':'')+'</div>';
 }
 return h+'</div>';
}
function tkGroups(){
 var t=tk(),td=today(),g={late:[],week:[],next:[],later:[],done:[]};
 (t.ops||[]).slice().sort(function(a,b){return a.from<b.from?-1:a.from>b.from?1:0}).forEach(function(o){
  var st=tkState(o);
  if(st==='done'||st==='skipped')g.done.push(o);
  else if(st==='late')g.late.push(o);
  else if(o.from<=tkDay(td,7))g.week.push(o);
  else if(o.from<=tkDay(td,21))g.next.push(o);
  else g.later.push(o);
 });
 return g;
}
function tkGroup(title,list,empty,open){
 if(!list.length&&!empty)return '';
 var body=list.length?list.map(tkOpRow).join(''):'<div class="fbx-empty" style="padding:10px">'+esc(empty)+'</div>';
 return open===false?'<details class="fbx-opgroup"><summary>'+esc(title)+' <span>'+list.length+'</span></summary>'+body+'</details>':
  '<div class="fbx-opgroup"><p class="fbx-eyebrow">'+esc(title)+(list.length?' \u00b7 '+list.length:'')+'</p>'+body+'</div>';
}
function tkResults(){
 var x=tkExpenses(),i=tkIncomes(),spend=sum(x,function(e){return e.amount}),income=sum(i,function(e){return e.amount});
 var a=parseFloat(F.area)>0?parseFloat(F.area):0,hk=tkHarvestKg(),sk=tkSoldKg(),kg=hk||sk;
 var cats={};x.forEach(function(e){cats[e.category]=(cats[e.category]||0)+num(e.amount)});
 var top=Object.keys(cats).sort(function(p,q){return cats[q]-cats[p]});
 var cell=function(k,v,cls){return '<div class="fbx-stat"><span>'+k+'</span><b'+(cls?' class="'+cls+'"':'')+'>'+v+'</b></div>'};
 var h='<div class="fbx-card"><h3 class="fbx-h2">Season results so far</h3><p class="fbx-hint">From '+esc(tkFmt(tkStart()))+' on this farm'+(a?', '+a+(a===1?' acre':' acres'):'')+'.</p><div class="fbx-stats fbx-tk-stats">'+
  cell('Spent',money(spend))+cell('Cost per acre',a?money(spend/a):'Add area')+cell('Harvested',hk?tkKg(hk):'None yet')+cell('Yield per acre',a&&kg?tkKg(kg/a):'\u2014')+
  cell('Income',money(income))+cell('Cost per kg',kg?money2(spend/kg):'\u2014')+cell('Gross margin',(income-spend<0?'\u2212':'')+money(Math.abs(income-spend)),income-spend<0?'neg':'')+cell('Sold',sk?tkKg(sk):'None yet')+'</div>';
 if(!a)h+='<p class="fbx-hint">Add the area in Farm setup to see cost and yield per acre.</p>';
 if(top.length)h+='<div class="fbx-tk-cats">'+top.map(function(k){var p=spend?Math.round(cats[k]/spend*100):0;return '<div class="fbx-tk-cat"><span>'+esc(CATS[k]||k)+'</span><span class="fbx-tk-bar"><i style="width:'+p+'%"></i></span><b>'+money(cats[k])+'</b></div>'}).join('')+'</div>';
 return h+'</div>';
}
function tkHarvestCard(){
 var t=tk(),list=(t.harvest||[]).slice().sort(function(a,b){return a.date<b.date?1:-1});
 var h='<div class="fbx-card"><h3 class="fbx-h2">Harvest record</h3><p class="fbx-hint">Every pick or cut, by grade. Sales go in Income.</p>'+
  '<form data-act="tkharvest"><div class="fbx-grid"><div class="fbx-f"><label>Date</label><input type="date" name="date" value="'+today()+'"></div>'+
  '<div class="fbx-f"><label>Quantity</label><input name="qty" inputmode="decimal" placeholder="0" required></div>'+
  '<div class="fbx-f"><label>Unit</label><select name="unit"><option value="kg">kg</option><option value="quintal">quintal</option><option value="tonne">tonne</option></select></div>'+
  '<div class="fbx-f"><label>Grade</label><select name="grade"><option>Ungraded</option><option>A</option><option>B</option><option>C</option><option>Reject</option></select></div></div>'+
  '<div class="fbx-actions"><button class="fbx-btn sm" type="submit">Add to harvest</button></div></form>';
 if(list.length){
  var by={};list.forEach(function(r){by[r.grade]=(by[r.grade]||0)+num(r.qty)*(TK_KG[r.unit]||1)});
  h+='<p class="fbx-hint" style="margin:10px 0 4px">Total '+tkKg(tkHarvestKg())+': '+Object.keys(by).map(function(g){return esc(g)+' '+tkKg(by[g])}).join(', ')+'.</p>';
  h+=list.map(function(r){return '<div class="fbx-row"><div><b>'+esc(r.qty)+' '+esc(r.unit)+'</b> <span class="fbx-pill">'+esc(r.grade)+'</span><div class="fbx-meta">'+esc(tkFmt(r.date))+'</div></div><button class="fbx-btn ghost sm" data-act="tkhdel" data-id="'+r.id+'">Remove</button></div>'}).join('');
 }
 return h+'</div>';
}
function tkView(){
 tkSync();
 var it=curItem(),tpl=tkTpl(),t=tk();
 if(!it)return '<div class="fbx-card"><h3 class="fbx-h2">Season timeline</h3><p class="fbx-hint">Pick the crop for this farm in Farm setup first. The timeline is built from it.</p><button class="fbx-btn sm" data-act="dcont">Open Farm setup</button></div>';
 var draft=tpl?'<div class="fbx-note fbx-tk-draft"><b>Draft template.</b> General timings for '+esc(tpl.season)+' in India, from '+(tpl.srcUrl?'<a href="'+esc(tpl.srcUrl)+'" target="_blank" rel="noopener">'+esc(tpl.src)+'</a>':esc(tpl.src))+'. It is a planning aid, not a recommendation for your field: variety, zone and weather change the timing. Check with your Krishi Vigyan Kendra or agriculture officer, and follow the label for any product.</div>':'';
 if(!t){
  return '<div class="fbx-card"><p class="fbx-eyebrow">Season timeline</p><h3 class="fbx-h2" style="margin:2px 0 4px">Start the '+esc(it.n)+' season</h3>'+
   '<p class="fbx-hint">'+(tpl?'Enter the '+esc(tpl.anchor.toLowerCase())+' and Farm Box lays out '+tpl.ops.length+' operations with their dates, from field preparation to harvest. You can change, skip or add to them.':'There is no template for '+esc(it.n)+' yet, so the timeline starts empty and you add your own operations. Templates cover wheat, paddy, maize, cotton, soybean, mustard, sugarcane, tomato, onion, potato, chilli and banana.')+'</p>'+
   '<form data-act="tkbegin"><div class="fbx-f" style="max-width:260px"><label>'+esc(tpl?tpl.anchor:'Sowing or planting date')+'</label><input type="date" name="anchor" value="'+today()+'" required></div>'+
   '<div class="fbx-actions"><button class="fbx-btn" type="submit">Start the season</button></div></form></div>'+draft+tkPastCard();
 }
 var g=tkGroups(),day=tkDiff(t.anchor,today());
 var anchorWord=(tpl?tpl.anchor:'Sowing or planting date').replace(/ date$/,'').toLowerCase();
 var status={planned:'Planned',active:'Active',harvested:'Harvest finished',closed:'Closed'}[t.status]||'Active';
 var h='<div class="fbx-card fbx-tk-head"><div class="fbx-flex" style="justify-content:space-between;align-items:flex-start;gap:10px"><div><p class="fbx-eyebrow">Season timeline \u00b7 '+status+'</p>'+
  '<h3 class="fbx-h2" style="margin:2px 0 2px">'+esc(t.crop||it.n)+(day>=0?', day '+day+' after '+esc(anchorWord):', '+(-day)+' days to '+esc(anchorWord))+'</h3>'+
  '<p class="fbx-hint" style="margin:0">'+esc(tpl?tpl.anchor:'Start date')+': '+esc(tkFmt(t.anchor))+(tpl?' \u00b7 expected harvest around '+esc(tkFmt(tkDay(t.anchor,tpl.days))):'')+'</p></div></div>'+
  '<div class="fbx-tk-count"><span><b>'+g.late.length+'</b> late</span><span><b>'+g.week.length+'</b> this week</span><span><b>'+g.next.length+'</b> next two weeks</span><span><b>'+g.done.length+'</b> done</span></div></div>';
 h+=draft;
 h+='<div class="fbx-card fbx-tk-list">'+
  tkGroup('Late',g.late,'')+tkGroup('This week',g.week,'Nothing due this week.')+tkGroup('Next two weeks',g.next,'')+
  tkGroup('Later',g.later,'',false)+tkGroup('Done and skipped',g.done,'',false)+
  '<details class="fbx-opgroup"><summary>Add your own operation</summary><form data-act="tkadd"><div class="fbx-grid">'+
  '<div class="fbx-f" style="grid-column:1/-1"><label>What</label><input name="title" placeholder="e.g. Second spray for thrips" required></div>'+
  '<div class="fbx-f"><label>Type</label><select name="type">'+Object.keys(TK_TYPES).map(function(k){return '<option value="'+k+'">'+esc(TK_TYPES[k])+'</option>'}).join('')+'</select></div>'+
  '<div class="fbx-f"><label>From</label><input type="date" name="from" value="'+today()+'" required></div>'+
  '<div class="fbx-f"><label>To</label><input type="date" name="to" value="'+today()+'"></div></div>'+
  '<div class="fbx-actions"><button class="fbx-btn sm" type="submit">Add operation</button></div></form></details>'+
  '<details class="fbx-opgroup"><summary>Change the '+esc(anchorWord)+' date</summary><form data-act="tkmove"><div class="fbx-f" style="max-width:260px"><label>New date</label><input type="date" name="anchor" value="'+esc(t.anchor)+'" required></div>'+
  '<div class="fbx-actions"><button class="fbx-btn sm" type="submit">Move unfinished operations</button></div><p class="fbx-hint" style="margin:6px 0 0">Done and skipped operations keep their dates.</p></form></details></div>';
 h+=tkHarvestCard()+tkResults();
 h+='<div class="fbx-card"><h3 class="fbx-h2">Share or close this season</h3>'+
  '<p class="fbx-hint">The share link carries this farm\'s season, expenses and sales inside the link itself, so it can be opened on another phone. Nothing is uploaded, but anyone who has the link can read it, including the app you send it through.</p>'+
  '<div class="fbx-actions"><button class="fbx-btn sm" data-act="tkshare">Make a share link</button>'+
  (t.status==='active'||t.status==='planned'?'<button class="fbx-btn ghost sm" data-act="tkharvested">Harvest finished</button>':'')+
  '<button class="fbx-btn ghost sm" data-act="tkclose">Close season</button></div><div id="fbxShareOut"></div></div>';
 return h+tkPastCard();
}
function tkPastCard(){
 if(!(F.trkPast||[]).length)return '';
 return '<div class="fbx-card fbx-tk-past"><h3 class="fbx-h2">Past seasons on this farm</h3>'+F.trkPast.slice().reverse().map(function(p){return '<div class="fbx-row"><div><b>'+esc(p.crop)+'</b> from '+esc(tkFmt(p.anchor))+' '+esc(String(p.anchor).slice(0,4))+'<div class="fbx-meta">Spent '+money(p.spend)+' \u00b7 harvested '+tkKg(p.kg)+' \u00b7 income '+money(p.income)+(p.area?' \u00b7 '+p.area+' acres':'')+'</div></div></div>'}).join('')+'</div>';
}

/* ---- share link: the farm, compressed into the part of the link after #, which browsers do not send ---- */
function tkB64(bytes){var s='';for(var i=0;i<bytes.length;i+=8192)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function tkUnB64(t){t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';var s=atob(t),b=new Uint8Array(s.length);for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b}
function tkPack(obj,done){
 var raw=new TextEncoder().encode(JSON.stringify(obj));
 if(typeof CompressionStream==='undefined'){done('j'+tkB64(raw));return}
 new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function(b){done('z'+tkB64(new Uint8Array(b)))}).catch(function(){done('j'+tkB64(raw))});
}
function tkUnpack(s,done){
 try{
  var b=tkUnB64(s.slice(1));
  if(s[0]==='j'){done(JSON.parse(new TextDecoder().decode(b)));return}
  if(typeof DecompressionStream==='undefined'){done(null,'This browser cannot open compressed share links. Try Chrome or a newer phone browser.');return}
  new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text().then(function(t){done(JSON.parse(t))}).catch(function(){done(null,'This share link is damaged or incomplete.')});
 }catch(e){done(null,'This share link is damaged or incomplete.')}
}
function tkShare(){
 farmStash();
 var e=farmById(S.active),f=JSON.parse(JSON.stringify(F));delete f.wx;
 var obj={v:1,name:(e&&e.name)||F.name||farmDefaultName(F),f:f,expenses:S.expenses,incomes:S.incomes,budgets:S.budgets,units:S.units};
 tkPack(obj,function(code){
  var url=location.origin+location.pathname+'#s='+code,out=document.getElementById('fbxShareOut');if(!out)return;
  if(url.length>30000){out.innerHTML='<div class="fbx-note">This season is too large for a link ('+Math.round(url.length/1000)+' thousand characters). Use Download backup below instead, and send the file.</div>';return}
  var msg='My '+(F.trk&&F.trk.crop||'farm')+' season on Farm Box: '+url;
  out.innerHTML='<div class="fbx-f" style="margin-top:10px"><label>Share link</label><input readonly value="'+esc(url)+'" onclick="this.select()"></div>'+
   '<div class="fbx-actions"><button class="fbx-btn sm" type="button" data-act="tkcopy">Copy link</button><a class="fbx-btn ghost sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(msg)+'">Send on WhatsApp</a></div>'+
   (url.length>4000?'<p class="fbx-hint">This is a long link. If WhatsApp cuts it, use Copy link or the backup file.</p>':'');
 });
}
var TK_IN=null;
(function(){
 var m=/^#s=([A-Za-z0-9_\-]+)$/.exec(location.hash||'');if(!m)return;
 tkUnpack(m[1],function(obj,err){
  TK_IN=obj&&obj.v===1&&obj.f?obj:{err:err||'This share link could not be read.'};
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  tab='dash';render();
 });
})();
function tkImportCard(){
 if(!TK_IN)return '';
 if(TK_IN.err)return '<div class="fbx-card fbx-draft"><p class="fbx-eyebrow">Shared season</p><p class="fbx-hint" style="margin:4px 0 8px">'+esc(TK_IN.err)+'</p><button class="fbx-btn ghost sm" data-act="tkinno">Close</button></div>';
 var f=TK_IN.f,t=f.trk;
 return '<div class="fbx-card fbx-draft"><p class="fbx-eyebrow">Shared season</p><h3 class="fbx-h2" style="margin:2px 0 4px">'+esc(TK_IN.name||'A farm')+'</h3>'+
  '<p class="fbx-hint" style="margin:0 0 10px">'+esc([f.item,t?'from '+tkFmt(t.anchor):'',(TK_IN.expenses||[]).length+' expenses',(TK_IN.incomes||[]).length+' sales'].filter(Boolean).join(' \u00b7 '))+'. Add it as a new farm on this device? Your own farms are not changed.</p>'+
  '<div class="fbx-flex" style="gap:8px;flex-wrap:wrap"><button class="fbx-btn sm" data-act="tkinyes">Add as a new farm</button><button class="fbx-btn ghost sm" data-act="tkinno">No thanks</button></div></div>';
}

/* ---- this week on the dashboard ---- */
function tkWeekCard(){
 var t=tk();if(!t||t.status==='closed'||!F.done)return '';
 tkSync();var g=tkGroups(),all=g.late.concat(g.week),list=all.slice(0,5);
 var h='<div class="fbx-card fbx-tk-week"><div class="fbx-flex" style="justify-content:space-between;align-items:flex-start;gap:10px"><div><p class="fbx-eyebrow">This week on '+esc(openFarmName())+'</p>'+
  '<h3 class="fbx-h2" style="margin:2px 0 0">'+(all.length?all.length+' to do'+(g.late.length?', '+g.late.length+' of them late':''):'Nothing due this week')+'</h3></div><button class="fbx-btn ghost sm" data-act="go" data-v="season">Open season</button></div>';
 h+=list.map(function(o){var st=tkState(o);return '<div class="fbx-row fbx-tk-row"><div><b>'+esc(o.title)+'</b>'+(st==='late'?' <span class="fbx-op-pill">Late</span>':'')+'<div class="fbx-meta">'+esc(tkWin(o))+'</div></div><button class="fbx-btn sm" data-act="tkquick" data-id="'+o.id+'">Done</button></div>'}).join('');
 if(!list.length&&g.next.length)h+='<p class="fbx-hint" style="margin:6px 0 0">Next: '+esc(g.next[0].title)+', '+esc(tkWin(g.next[0]))+'.</p>';
 if(all.length>list.length)h+='<p class="fbx-hint" style="margin:6px 0 0">'+(all.length-list.length)+' more in the Season tab.</p>';
 return h+'</div>';
}

/* ---- wiring: a Season tab, the workbench section, the dashboard cards ---- */
(function(){
 var tabs=document.getElementById('fbxTabs'),after=tabs&&tabs.querySelector('[data-t="setup"]');
 if(tabs&&!tabs.querySelector('[data-t="season"]')){var b=document.createElement('button');b.className='fbx-tab';b.setAttribute('data-t','season');b.textContent='Season';if(after&&after.nextSibling)tabs.insertBefore(b,after.nextSibling);else tabs.appendChild(b)}
})();
BASE_VIEWS.season=tkView;
VIEWS.season=function(){if(!(S.farms||[]).length&&!F.br)return farmFirstCard();return farmStrip()+tkView()};
WB_SECTIONS.unshift(['season','Season']);
var _dashTk=VIEWS.dash;
VIEWS.dash=function(){var h=_dashTk();return tkImportCard()+tkWeekCard()+h};
function tkOp(id){var t=tk();if(!t)return null;for(var i=0;i<t.ops.length;i++)if(t.ops[i].id===id)return t.ops[i];return null}
function tkSaveAll(){fSave();save();render()}
root.addEventListener('click',function(ev){
 var el=ev.target.closest('[data-act]');if(!el)return;
 var a=el.getAttribute('data-act'),id=el.getAttribute('data-id'),o;
 if(a==='tkopen'){TK_UI.edit=id;render();var f=body.querySelector('.fbx-op-form input[name="cost"]');if(f)f.focus();return}
 if(a==='tkcancel'){TK_UI.edit='';render();return}
 if(a==='tkquick'){TK_UI.edit=id;tab=(tab==='guides'?'guides':'season');if(tab==='guides')WSEC='season';render();var q=body.querySelector('.fbx-op-form');if(q)q.scrollIntoView({block:'center'});return}
 if(a==='tkskip'){o=tkOp(id);if(o){o.status='skipped';o.done=today()}tkSaveAll();toast('Skipped');return}
 if(a==='tkundo'){o=tkOp(id);if(!o)return;if(o.expId){S.expenses=S.expenses.filter(function(x){return x.id!==o.expId});delete o.expId;o.cost=0}o.status='open';delete o.done;delete o.doneNote;tkSaveAll();toast('Marked as not done');return}
 if(a==='tkdel'){if(!confirm('Delete this operation?'))return;var t=tk();t.ops=t.ops.filter(function(x){return x.id!==id});tkSaveAll();return}
 if(a==='tkhdel'){var t2=tk();t2.harvest=(t2.harvest||[]).filter(function(x){return x.id!==id});tkSaveAll();return}
 if(a==='tkharvested'){tk().status='harvested';tkSaveAll();toast('Harvest marked as finished');return}
 if(a==='tkclose'){
  if(!confirm('Close this season? Its timeline is cleared and a summary is kept under Past seasons. Expenses, sales and the harvest totals stay.'))return;
  var t3=tk(),x=tkExpenses(),i=tkIncomes();
  F.trkPast=(F.trkPast||[]).concat([{crop:t3.crop,anchor:t3.anchor,closed:today(),spend:sum(x,function(e){return e.amount}),income:sum(i,function(e){return e.amount}),kg:tkHarvestKg()||tkSoldKg(),area:parseFloat(F.area)||0}]);
  F.trk=null;tkSaveAll();toast('Season closed');return;
 }
 if(a==='tkshare'){tkShare();return}
 if(a==='tkcopy'){var inp=body.querySelector('#fbxShareOut input');if(!inp)return;inp.select();(navigator.clipboard?navigator.clipboard.writeText(inp.value):Promise.reject()).then(function(){toast('Link copied')},function(){try{document.execCommand('copy');toast('Link copied')}catch(e){toast('Select the link and copy it')}});return}
 if(a==='tkinno'){TK_IN=null;render();return}
 if(a==='tkinyes'){
  var d=TK_IN;if(!d||!d.f)return;farmStash();
  var e=farmNewEntry(d.f);e.name=(d.name||'Shared farm')+' (shared)';e.expenses=d.expenses||[];e.incomes=d.incomes||[];e.budgets=d.budgets||[];e.units=d.units||[];
  S.farms=S.farms||[];S.farms.push(e);S.active=e.id;farmApply(e);save();TK_IN=null;tab='season';render();toast('Shared season added as a new farm');return;
 }
});
root.addEventListener('submit',function(ev){
 var f=ev.target,a=f.getAttribute&&f.getAttribute('data-act');if(!a||a.indexOf('tk')!==0)return;
 ev.preventDefault();ev.stopImmediatePropagation();
 var fd=new FormData(f);
 if(a==='tkbegin'){var an=fd.get('anchor');if(!an)return;tkBegin(an);render();toast('Season started');return}
 if(a==='tkdone'){
  var o=tkOp(f.getAttribute('data-id'));if(!o)return;
  var c=num(fd.get('cost'));o.status='done';o.done=fd.get('date')||today();o.doneNote=String(fd.get('note')||'').slice(0,200);
  if(c>0){var ex={id:uid(),date:o.done,desc:o.title,category:fd.get('category')||TK_CAT[o.type]||'other',amount:c,unit:'',vendor:'',method:'',season:S.season,notes:'From the season timeline'};S.expenses.push(ex);o.expId=ex.id;o.cost=c}
  TK_UI.edit='';tkSaveAll();toast(c>0?'Done, '+money(c)+' added to expenses':'Marked as done');return;
 }
 if(a==='tkadd'){var t=tk(),fr=fd.get('from'),to=fd.get('to')||fr;if(to<fr)to=fr;t.ops.push({id:uid(),title:String(fd.get('title')||'').slice(0,120),type:fd.get('type')||'care',from:fr,to:to,note:'',status:'open',src:'farmer'});tkSaveAll();toast('Operation added');return}
 if(a==='tkmove'){var t4=tk(),na=fd.get('anchor');if(!na||na===t4.anchor)return;var dd=tkDiff(t4.anchor,na);t4.ops.forEach(function(x){if(x.status==='open'){x.from=tkDay(x.from,dd);x.to=tkDay(x.to,dd)}});t4.anchor=na;t4.status=na>today()?'planned':'active';tkSaveAll();toast('Moved by '+Math.abs(dd)+' days');return}
 if(a==='tkharvest'){var q=num(fd.get('qty'));if(!(q>0)){toast('Enter the quantity');return}var t5=tk();t5.harvest=(t5.harvest||[]).concat([{id:uid(),date:fd.get('date')||today(),qty:q,unit:fd.get('unit')||'kg',grade:fd.get('grade')||'Ungraded'}]);tkSaveAll();toast('Harvest added');return}
},true);

/* ===== visual refresh: tab icons and a header line for the open farm ===== */
var TAB_ICONS={
 dash:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
 setup:'<path d="M20 4c0 8-5 13-12 13H5c0-8 5-13 12-13z"/><path d="M4 20c2-6 6-9 11-11"/>',
 season:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h3v3H8z"/>',
 units:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
 budget:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18"/><circle cx="16.5" cy="15" r="1.5"/>',
 expenses:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
 income:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 guides:'<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
 protect:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 cost:'<path d="M12 3v18M7 7h10M5 7l-2 6a3 3 0 0 0 6 0zM19 7l-2 6a3 3 0 0 0 6 0z"/>'
};
function tkIcons(){
 var tabs=document.getElementById('fbxTabs');if(!tabs)return;
 [].forEach.call(tabs.querySelectorAll('.fbx-tab'),function(b){
  if(b.querySelector('svg'))return;var k=b.getAttribute('data-t'),p=TAB_ICONS[k];if(!p)return;
  b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>');
 });
}
function tkHero(){
 var h1=root.querySelector('.fbx-hero .fbx-h1'),sub=root.querySelector('.fbx-hero .fbx-hsub');if(!h1)return;
 var box=h1.parentNode,k=box.querySelector('.fbx-hero-kicker');
 if(!k){k=document.createElement('p');k.className='fbx-hero-kicker';box.insertBefore(k,h1)}
 k.textContent='Farm Box \u00b7 Season '+S.season;
 if(!sub)return;
 var it=curItem(),t=tk(),bits=[];
 var nm=(openFarmName()||'').trim(),e=farmById(S.active);
 if(nm)bits.push(nm+(F.br&&!F.done?' (unfinished)':''));
 if(it&&(it.n.toLowerCase()!==nm.toLowerCase()||F.variant))bits.push(it.n+(F.variant?' ('+F.variant+')':''));
 var a=parseFloat(F.area)||0;if(a)bits.push(a+(a===1?' acre':' acres'));
 if(F.district||F.state)bits.push([F.district,F.state].filter(Boolean).join(', '));
 if(t&&t.status!=='closed'){var d=tkDiff(t.anchor,today());bits.push(d>=0?'day '+d+' of the season':(-d)+' days to sowing')}
 var line=bits.join(' \u00b7 ');sub.textContent=bits.length?line:'Costs, income and the season plan for each farm, in one place.';
}
var _renderTheme=render;
render=function(){_renderTheme();tkIcons();tkHero()};
/* arrows drawn as icons, so they show even where the font has no arrow character */
var ARROW_SVG='<svg class="fbx-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
var BACK_SVG='<svg class="fbx-arrow" style="margin:0 .25em 0 0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
function tkArrows(){
 [].forEach.call(root.querySelectorAll('button,a'),function(b){
  if(b.querySelector('.fbx-arrow'))return;
  var w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT,null),n,hit=[];while((n=w.nextNode()))if(/[\u2192\u2190]/.test(n.nodeValue))hit.push(n);
  hit.forEach(function(t){var s=document.createElement('span');s.innerHTML=esc(t.nodeValue).replace(/\s*\u2192/g,ARROW_SVG).replace(/\u2190\s*/g,BACK_SVG);t.parentNode.replaceChild(s,t)});
 });
}
var _renderArrows=render;
render=function(){_renderArrows();tkArrows()};
