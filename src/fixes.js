(function(){
/* ===== tab row: fade edges while there are hidden tabs, keep the open tab in view ===== */
var tabs=document.getElementById('fbxTabs');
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

/* ===== backup and restore of the farm data kept in this browser ===== */
var KEYS=['agrihandbook_farmbox_v1','agrihandbook_farmbox_seg_v2'];
var FORMAT='agrihandbook-farmbox-backup';
var app=document.getElementById('fbx');
if(!app)return;
var box=document.createElement('div');
box.className='fbx-data';box.id='fbxData';
box.innerHTML='<h3>Your farm data</h3>'+
 '<p>Saved only on this device. Keep a backup file so clearing the browser or changing phone does not lose it.</p>'+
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
