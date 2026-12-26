(function(){
/* ===== tab row: fade edges while there are hidden tabs, keep the open tab in view ===== */
var tabs=document.getElementById('fbxTabs');
var app0=document.getElementById('fbx');
if(tabs){
 /* a side fades only while a tab is actually cut off on that side */
 var edges=function(){
  var first=tabs.firstElementChild,last=tabs.lastElementChild;if(!first)return;
  var box=tabs.getBoundingClientRect();
  tabs.classList.toggle('fbx-more-l',first.getBoundingClientRect().left<box.left-1);
  tabs.classList.toggle('fbx-more-r',last.getBoundingClientRect().right>box.right+1);
 };
 var centre=function(){
  var on=tabs.querySelector('.fbx-tab.on');if(!on)return;
  var x=on.offsetLeft-(tabs.clientWidth-on.offsetWidth)/2;
  tabs.scrollTo?tabs.scrollTo({left:Math.max(0,x),behavior:'smooth'}):(tabs.scrollLeft=x);
 };
 tabs.addEventListener('scroll',edges,{passive:true});
 window.addEventListener('resize',edges);
 if(window.MutationObserver)new MutationObserver(function(){centre();setTimeout(edges,350)}).observe(tabs,{attributes:true,subtree:true,attributeFilter:['class']});
 edges();
}

/* ===== empty dashboard: hide the cards that would only show zeros and repeat the same actions ===== */
var fbody=document.getElementById('fbxBody');
function tidyDash(){
 if(!fbody)return;
 var cta=fbody.querySelector('.fbx-cta [data-act="wzstart"]');
 var stats=fbody.querySelectorAll(':scope > .fbx-stats .fbx-stat b');
 if(!cta||!stats.length)return;
 var allZero=[].every.call(stats,function(b){return /^\s*\u20b9?\s*0\s*$/.test(b.textContent)});
 if(!allZero)return;
 [].forEach.call(fbody.children,function(c){
  if(c.classList.contains('fbx-stats')){c.classList.add('fbx-empty-hide');return}
  var h=c.querySelector('h3');var t=h?h.textContent.trim():'';
  if(t==='The season so far'||t==='What needs attention'||t==='Inventory')c.classList.add('fbx-empty-hide');
 });
}
if(fbody&&window.MutationObserver){new MutationObserver(tidyDash).observe(fbody,{childList:true});tidyDash()}

/* ===== long choice lists become a dropdown (phone and desktop) =====
   The app still renders its buttons; they are hidden and the dropdown clicks the chosen one,
   so every choice keeps going through the app's own handlers. */
var PICK_ACTS={sbr:'branch',sseg:'sub-branch',sitem:'',gopen:'item',gseg:'group'};
var PICK_MIN=9;
function pickWord(act,first){
 if(act==='sitem'){var h=fbody&&fbody.querySelector('h3');var m=h&&/^Which\s+(\w+)/.exec(h.textContent);return m?m[1].toLowerCase():'one'}
 return PICK_ACTS[act];
}
function optText(btn){
 var st=btn.querySelector('strong'),sm=btn.querySelector('small');
 var name=(st?st.textContent:btn.childNodes[0]&&btn.childNodes[0].textContent||btn.textContent).trim();
 var extra='';
 if(btn.classList.contains('fbx-dir')){var sp=btn.querySelector('span');extra=sp?sp.textContent.replace(/[^\d]/g,''):'';return name+(extra?' ('+extra+')':'')}
 if(sm){extra=sm.textContent.trim();var cnt=/\u00b7\s*(\d+)\s+\w+\s*$/.exec(extra);if(cnt)return name+' ('+cnt[1]+')'}
 return name;
}
function enhanceLists(){
 if(!fbody)return;
 Object.keys(PICK_ACTS).forEach(function(act){
  var btns=[].filter.call(fbody.querySelectorAll('button[data-act="'+act+'"]'),function(b){return (b.classList.contains('fbx-opt')||b.classList.contains('fbx-dir'))&&!b.closest('.fbx-pickwrap')});
  if(btns.length<PICK_MIN)return;
  var parent=btns[0].parentNode;
  btns=btns.filter(function(b){return b.parentNode===parent});
  if(btns.length<PICK_MIN||parent.querySelector(':scope > .fbx-pickbox[data-for="'+act+'"]'))return;
  var sel=document.createElement('select');sel.className='fbx-picksel';
  var word=pickWord(act);
  var o0=document.createElement('option');o0.value='';o0.textContent='Choose '+(/^[aeiou]/i.test(word)?'an ':'a ')+word;sel.appendChild(o0);
  var group=null,current=-1,hide=[];
  [].forEach.call(parent.children,function(el){
   var nx=el.nextElementSibling,nx2=nx&&nx.matches('p.fbx-hint')?nx.nextElementSibling:null;
   if(el.matches('p.fbx-eyebrow')&&(btns.indexOf(nx)>=0||btns.indexOf(nx2)>=0)){
    group=document.createElement('optgroup');group.label=el.textContent.replace(/\s*\u00b7\s*\d+\s*$/,'');sel.appendChild(group);hide.push(el);return;
   }
   if(el.matches('p.fbx-hint')&&btns.indexOf(el.nextElementSibling)>=0&&el.previousElementSibling&&el.previousElementSibling.matches('p.fbx-eyebrow')){hide.push(el);return}
   var i=btns.indexOf(el);if(i<0)return;
   var o=document.createElement('option');o.value=String(i);o.textContent=optText(el);
   if(el.classList.contains('on')){o.selected=true;current=i}
   (group||sel).appendChild(o);hide.push(el);
  });
  hide.forEach(function(el){el.classList.add('fbx-pick-hidden')});
  var box=document.createElement('div');box.className='fbx-f fbx-pickbox';box.setAttribute('data-for',act);
  var lab=document.createElement('label');lab.textContent=o0.textContent.replace(/^Choose/,'Pick');
  box.appendChild(lab);box.appendChild(sel);
  /* details of the current choice, so nothing the cards showed is lost */
  var info=document.createElement('p');info.className='fbx-pickinfo';
  function showInfo(i){var b=btns[i],sm=b&&b.querySelector('small');info.textContent=sm?sm.textContent.trim():'';info.style.display=info.textContent?'':'none'}
  showInfo(current);
  box.appendChild(info);
  parent.insertBefore(box,btns[0].previousElementSibling&&btns[0].previousElementSibling.classList.contains('fbx-pick-hidden')?btns[0].previousElementSibling:btns[0]);
  sel.addEventListener('change',function(){var i=+sel.value;if(sel.value===''||!btns[i])return;showInfo(i);btns[i].click()});
 });
}
if(fbody&&window.MutationObserver){new MutationObserver(function(){enhanceLists()}).observe(fbody,{childList:true});enhanceLists()}

/* the open tab is mirrored on the app box so the layout can differ by tab */
if(tabs&&app0){var markTab=function(){var on=tabs.querySelector('.fbx-tab.on');if(on)app0.setAttribute('data-tab',on.getAttribute('data-t'))};markTab();
 if(window.MutationObserver)new MutationObserver(markTab).observe(tabs,{attributes:true,subtree:true,attributeFilter:['class']})}

/* ===== backup and restore of the farm data kept in this browser ===== */
var KEYS=['agrihandbook_farmbox_v1','agrihandbook_farmbox_seg_v2'];
var FORMAT='agrihandbook-farmbox-backup';
var app=document.getElementById('fbx');
if(!app)return;
var box=document.createElement('div');
box.className='fbx-data';box.id='fbxData';
box.innerHTML='<h3>Your farm data</h3>'+
 '<p>Saved only on this device. Keep a backup file so clearing the browser or changing phone does not lose it.</p>'+
 '<details class="fbx-privacy"><summary>How Farm Box handles your data</summary>'+
 '<p><b>Stored on this device only.</b> Your farms, setup answers (including the state, district and village or survey number you type), season timelines and harvest records, units, budget, expenses, sales, buyers and vendors, stock and plant protection choices are kept in this browser. There is no account and no copy on any server, so AgriHandbook cannot see them.</p>'+
 '<p><b>Sent only when you use these features:</b></p><ul>'+
 '<li><b>Photo diagnosis.</b> The photos, the crop, the part shown and the signs you tick go to the AgriHandbook photo reader and on to Google Gemini. If the reader is busy, a backup reader hosted on Base44, which also uses Gemini, is used. Farm Box does not keep the photos. Google may keep and review content sent to its free Gemini service to improve its products, so do not photograph people or documents.</li>'+
 '<li><b>Weather.</b> The district and state, or your position if you press Use my location, go to Open-Meteo to get the forecast. The position is not saved.</li>'+
 '<li><b>AgriHandbook links.</b> Once a day the app reads the list of AgriHandbook posts. Nothing about you or your farm is sent.</li></ul>'+
 '<p><b>Soil reports</b> you add are read on this device; only the file name and the values found are kept.</p>'+
 '<p><b>Backup files</b> hold all your farm data in plain text. Keep them private.</p>'+
 '<p><b>Season share links</b> carry that farm\'s season, expenses and sales inside the link itself. Nothing is uploaded, but anyone who has the link, and the app you send it through, can read it.</p>'+
 '<p><b>To delete everything</b>, use Delete on each farm, or clear this site\'s data in your browser settings. Data on www.agrihandbook.com and on app.agrihandbook.com is kept separately.</p>'+
 '<p><a href="https://www.agrihandbook.com/p/privacy-policy.html" target="_blank" rel="noopener">Full privacy policy</a></p></details>'+
 '<div class="fbx-data-row"><button type="button" data-fbx="backup">Download backup</button>'+
 '<label class="fbx-data-btn">Restore from backup<input type="file" accept=".json,application/json" data-fbx="restore"></label></div>'+
 '<div class="fbx-data-msg" role="status"></div>';
app.parentNode.insertBefore(box,app.nextSibling);
var msg=box.querySelector('.fbx-data-msg');
function say(t,ok){msg.textContent=t;msg.className='fbx-data-msg '+(ok?'ok':'bad')}

box.querySelector('[data-fbx="backup"]').addEventListener('click',function(){
 var data={},n=0;
 try{KEYS.forEach(function(k){var v=localStorage.getItem(k);if(v!==null){data[k]=v;n++}})}catch(e){say('This browser is blocking storage, so there is nothing to back up.');return}
 if(!n){say('There is no farm data in this browser yet.');return}
 var d=new Date(),stamp=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 var file=JSON.stringify({format:FORMAT,version:1,created:d.toISOString(),data:data},null,1);
 var url=URL.createObjectURL(new Blob([file],{type:'application/json'}));
 var a=document.createElement('a');a.href=url;a.download='farm-box-backup-'+stamp+'.json';
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(function(){URL.revokeObjectURL(url)},1500);
 say('Backup downloaded. Keep the file somewhere safe.',true);
});

box.querySelector('[data-fbx="restore"]').addEventListener('change',function(ev){
 var input=ev.target,f=input.files&&input.files[0];
 if(!f)return;
 if(f.size>5*1024*1024){say('That file is too large to be a Farm Box backup.');input.value='';return}
 var r=new FileReader();
 r.onerror=function(){say('That file could not be read.');input.value=''};
 r.onload=function(){
  input.value='';
  var b;
  try{b=JSON.parse(r.result)}catch(e){say('That is not a Farm Box backup file.');return}
  if(!b||b.format!==FORMAT||typeof b.data!=='object'||!b.data){say('That is not a Farm Box backup file.');return}
  var keep={},n=0;
  for(var i=0;i<KEYS.length;i++){
   var v=b.data[KEYS[i]];
   if(v===undefined)continue;
   if(typeof v!=='string'){say('The backup file is damaged.');return}
   try{var p=JSON.parse(v);if(!p||typeof p!=='object')throw 0}catch(e){say('The backup file is damaged.');return}
   keep[KEYS[i]]=v;n++;
  }
  if(!n){say('The backup file has no farm data in it.');return}
  if(!confirm('Restore this backup from '+String(b.created||'an unknown date').slice(0,10)+'? It replaces the farm data now in this browser.'))return;
  try{KEYS.forEach(function(k){if(k in keep)localStorage.setItem(k,keep[k]);else localStorage.removeItem(k)})}catch(e){say('This browser would not save the data.');return}
  say('Restored. Reloading Farm Box...',true);
  setTimeout(function(){location.reload()},600);
 };
 r.readAsText(f);
});
})();
