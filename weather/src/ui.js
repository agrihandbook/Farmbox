/* Weather Compass: the page widget. Needs calc.js and crops.js loaded first. */
(function(){
 var WC=window.WC,root=document.getElementById('wc');
 if(!root||!WC)return;
 var BASE=(window.FBX_WX_BASE||'https://farmbox-photo.ramesha-prasanna1994.workers.dev/wx').replace(/\/$/,'');
 var M=WC.MONTHS,MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
 var DAYN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 var S={place:null,fc:null,clim:null,dz:0,tab:'now',mode:'open',irr:false,group:'all',showAll:false,crop:'Tomato',month:null,
  sel:{now:'temp',range:'temp',out:'temp'},range:null,out:null,poly:'next7',busy:0,err:'',results:null,clim_err:'',geoBusy:false,cache:{}};
 var CH={};
 var TABS=[['now','Now','M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z'],
  ['range','Date range','M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z'],
  ['out','Outlook','M3 17l6-6 4 4 8-8M15 7h6v6'],
  ['grow','What can I grow?','M12 21v-9M12 12c0-4 3-7 8-7 0 4-3 7-8 7zM12 15c0-3-2-5-6-5 0 3 2 5 6 5z'],
  ['crop','One crop','M12 3c3 3 5 6 5 9a5 5 0 01-10 0c0-3 2-6 5-9zM12 9v12'],
  ['poly','Polyhouse','M3 20V11l9-7 9 7v9M3 20h18M9 20v-6h6v6']];

 /* ---------- small helpers ---------- */
 var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
 var r1=function(v,d){if(v==null||!isFinite(v))return '\u2013';var m=Math.pow(10,d==null?1:d);return String(Math.round(v*m)/m)};
 var kmh=function(ms){return ms==null?null:ms*3.6};
 var dirTxt=function(d){if(d==null)return '';var n=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];return n[Math.round(d/22.5)%16]};
 var fmtD=function(s){var d=new Date(s+'T00:00:00Z');return DAYN[d.getUTCDay()]+' '+d.getUTCDate()+' '+M[d.getUTCMonth()]};
 var fmtDY=function(s){return s.slice(8,10).replace(/^0/,'')+' '+M[+s.slice(5,7)-1]+' '+s.slice(0,4)};
 var tzOff=function(){return S.fc?S.fc.tz:0};
 var today=function(){return WC.localToday(tzOff())};
 function api(path){
  return fetch(BASE+path).then(function(r){return r.json().catch(function(){return {ok:false,error:'Bad reply'}}).then(function(j){if(!r.ok||j.ok===false)throw new Error(j.error||('Service error '+r.status));return j})});
 }
 function icon(p,s){return '<svg viewBox="0 0 24 24" width="'+(s||16)+'" height="'+(s||16)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>'}
 var LV=['good','watch','act'],LVT=['Good','Watch','Act'];
 function note(rd,label){if(!rd)return '';return '<div class="wc-note wc-'+LV[rd[0]]+'"><b>'+esc(label)+'</b><span>'+esc(rd[1])+'</span></div>'}
 function tile(label,val,unit,sub,lvl){return '<div class="wc-tile'+(lvl!=null?' wc-b'+lvl:'')+'"><div class="wc-tl">'+esc(label)+'</div><div class="wc-tv">'+val+'<small>'+(unit?' '+unit:'')+'</small></div>'+(sub?'<div class="wc-ts">'+sub+'</div>':'')+'</div>'}
 function srcBadge(s){return '<span class="wc-src wc-src-'+s+'">'+(s==='observed'?'Observed':s==='forecast'?'Forecast':'Typical')+'</span>'}
 function bandBadge(score){var b=WC.band(score);return '<span class="wc-band wc-band-'+b.k+'">'+b.label+'</span>'}

 /* ---------- charts: inline SVG, no libraries ---------- */
 function niceRange(lo,hi){if(lo==null||hi==null)return [0,1];if(hi-lo<1e-6){hi=lo+1}var sp=hi-lo,st=Math.pow(10,Math.floor(Math.log10(sp/4))),f=sp/4/st;st*=f<=1?1:f<=2?2:f<=5?5:10;return [Math.floor(lo/st)*st,Math.ceil(hi/st)*st,st]}
 function chart(id,o){
  CH[id]=o;var W=Math.max(300,Math.min(900,(root.clientWidth||600)-32)),H=o.h||210,pl=40,pr=o.bar?38:10,pt=12,pb=o.src?34:24,iw=W-pl-pr,ih=H-pt-pb,n=o.pts.length;
  if(!n)return '<div class="wc-empty">No data for this range.</div>';
  var lo=Infinity,hi=-Infinity;
  o.lines.forEach(function(l){o.pts.forEach(function(p){[p[l.k],l.lo?p[l.lo]:null,l.hi?p[l.hi]:null].forEach(function(v){if(v!=null&&isFinite(v)){if(v<lo)lo=v;if(v>hi)hi=v}})})});
  if(o.zero!=null){lo=Math.min(lo,o.zero);hi=Math.max(hi,o.zero)}
  if(!isFinite(lo)){lo=0;hi=1}
  var nr=niceRange(lo,hi),y0=nr[0],y1=nr[1],st=nr[2]||1;
  var X=function(i){return pl+(n===1?iw/2:i*iw/(n-1))},Y=function(v){return pt+ih-(v-y0)/(y1-y0)*ih};
  var s='<svg class="wc-svg" data-ch="'+id+'" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" role="img" aria-label="'+esc(o.title||'chart')+'">';
  for(var g=y0;g<=y1+st/2;g+=st){var yy=Y(g);s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'" class="wc-grid"/><text x="'+(pl-6)+'" y="'+(yy+3.5)+'" text-anchor="end" class="wc-ax">'+r1(g,st<1?1:0)+'</text>'}
  /* bars on the right axis */
  if(o.bar){
   var bm=0;o.pts.forEach(function(p){if(p[o.bar.k]>bm)bm=p[o.bar.k]});var bn=niceRange(0,bm||1),bmax=bn[1],bw=Math.max(1.5,Math.min(14,iw/n*.7));
   o.pts.forEach(function(p,i){var v=p[o.bar.k];if(v>0){var hh=v/bmax*ih*.55;s+='<rect x="'+(X(i)-bw/2)+'" y="'+(pt+ih-hh)+'" width="'+bw+'" height="'+hh+'" rx="1.5" fill="'+o.bar.c+'" opacity=".55"/>'}});
   s+='<text x="'+(W-pr+4)+'" y="'+(pt+10)+'" class="wc-ax" fill="'+o.bar.c+'">'+esc(o.bar.u||'')+'</text><text x="'+(W-pr+4)+'" y="'+(pt+ih*.45+4)+'" class="wc-ax" fill="'+o.bar.c+'">'+r1(bmax,0)+'</text>';
  }
  if(o.zero!=null&&o.zero>y0&&o.zero<y1)s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+Y(o.zero)+'" y2="'+Y(o.zero)+'" class="wc-zero"/>';
  o.lines.forEach(function(l){
   if(l.lo&&l.hi){var up=[],dn=[];o.pts.forEach(function(p,i){if(p[l.lo]!=null&&p[l.hi]!=null){up.push(X(i)+','+Y(p[l.hi]));dn.unshift(X(i)+','+Y(p[l.lo]))}});if(up.length>1)s+='<polygon points="'+up.concat(dn).join(' ')+'" fill="'+l.c+'" opacity=".12"/>'}
   var d='',pen=false;o.pts.forEach(function(p,i){var v=p[l.k];if(v==null){pen=false;return}d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);pen=true});
   if(d)s+='<path d="'+d+'" fill="none" stroke="'+l.c+'" stroke-width="'+(n>120?1.6:2.2)+'" stroke-linejoin="round" stroke-linecap="round"'+(l.dash?' stroke-dasharray="4 3"':'')+'/>';
  });
  /* x labels */
  var tk=Math.min(n,W<450?4:6),done={};
  for(var t=0;t<tk;t++){var i=tk===1?0:Math.round(t*(n-1)/(tk-1));if(done[i])continue;done[i]=1;s+='<text x="'+X(i)+'" y="'+(pt+ih+14)+'" text-anchor="'+(t===0?'start':t===tk-1?'end':'middle')+'" class="wc-ax">'+esc(o.pts[i].x)+'</text>'}
  if(o.src){var bwid=Math.max(1,iw/n);o.pts.forEach(function(p,i){if(p.src)s+='<rect x="'+(X(i)-bwid/2)+'" y="'+(pt+ih+19)+'" width="'+(bwid+.5)+'" height="5" class="wc-sb wc-sb-'+p.src+'"/>'})}
  s+='<line class="wc-cur" x1="0" x2="0" y1="'+pt+'" y2="'+(pt+ih)+'" style="display:none"/><rect class="wc-hit" x="'+pl+'" y="0" width="'+iw+'" height="'+(H-4)+'" fill="transparent"/></svg>';
  var lg='<div class="wc-leg">'+o.lines.map(function(l){return '<span><i style="background:'+l.c+'"></i>'+esc(l.n)+'</span>'}).join('')+(o.bar?'<span><i style="background:'+o.bar.c+';opacity:.6"></i>'+esc(o.bar.n)+'</span>':'')+(o.src?'<span class="wc-leg-s"><i class="wc-sb-observed"></i>observed<i class="wc-sb-forecast"></i>forecast<i class="wc-sb-typical"></i>typical</span>':'')+'</div>';
  return '<div class="wc-chart">'+s+'<div class="wc-tip" id="wc-tip-'+id+'">Touch or hover the chart for values.</div>'+lg+'</div>';
 }
 function chartMove(e){
  var svg=e.target.closest&&e.target.closest('svg.wc-svg');if(!svg)return;var o=CH[svg.getAttribute('data-ch')];if(!o)return;
  var rc=svg.getBoundingClientRect(),vb=svg.viewBox.baseVal,x=(e.clientX-rc.left)/rc.width*vb.width,pl=40,pr=o.bar?38:10,iw=vb.width-pl-pr,n=o.pts.length;
  var i=n===1?0:Math.max(0,Math.min(n-1,Math.round((x-pl)/iw*(n-1)))),p=o.pts[i],cur=svg.querySelector('.wc-cur'),px=pl+(n===1?iw/2:i*iw/(n-1));
  cur.setAttribute('x1',px);cur.setAttribute('x2',px);cur.style.display='';
  var parts=o.lines.map(function(l){return l.n+' '+r1(p[l.k],l.d==null?1:l.d)+(l.u?' '+l.u:'')}).concat(o.bar&&p[o.bar.k]!=null?[o.bar.n+' '+r1(p[o.bar.k],1)+' '+o.bar.u]:[]);
  var tip=document.getElementById('wc-tip-'+svg.getAttribute('data-ch'));
  if(tip)tip.innerHTML='<b>'+esc(p.full||p.x)+'</b>'+(p.src?' '+srcBadge(p.src):'')+' &nbsp; '+esc(parts.join(' \u00b7 '));
 }

 /* ---------- data loading ---------- */
 function setBusy(d){S.busy+=d;var b=root.querySelector('.wc-bar');if(b)b.style.opacity=S.busy>0?1:0}
 function choose(lat,lon,name,detail){
  S.place={lat:lat,lon:lon,name:name||'',detail:detail||''};S.fc=null;S.clim=null;S.err='';S.clim_err='';S.range=null;S.out=null;S.results=null;S.cache={};S.month=null;
  S.tab=S.tab||'now';render();setBusy(1);
  var q='?lat='+lat.toFixed(4)+'&lon='+lon.toFixed(4);
  api('/forecast'+q).then(function(f){
   S.fc=f;S.place.elev=f.elevation;
   if(S.clim){var C=JSON.parse(JSON.stringify(S.clim.raw));S.dz=f.elevation-C.cell.elevation;S.clim=WC.adjustClimate(C,S.dz);S.clim.raw=C}
   render();
  }).catch(function(e){S.err='Could not load the forecast: '+e.message}).then(function(){setBusy(-1);render()});
  setBusy(1);
  api('/climate'+q).then(function(c){
   var raw=JSON.parse(JSON.stringify(c));S.clim=c;S.clim.raw=raw;
   if(S.fc){S.dz=S.fc.elevation-c.cell.elevation;var a=WC.adjustClimate(JSON.parse(JSON.stringify(raw)),S.dz);a.raw=raw;S.clim=a}
   if(S.place&&!S.place.name)S.place.name='';
  }).catch(function(e){S.clim_err='Could not load the 10-year climate: '+e.message}).then(function(){setBusy(-1);render()});
  if(!name){api('/reverse'+q).then(function(r){if(S.place&&S.place.lat===lat){S.place.name=r.name||'Selected point';S.place.detail=r.detail||'';render()}}).catch(function(){if(S.place&&!S.place.name){S.place.name='Selected point';render()}})}
 }
 function search(){
  var q=(root.querySelector('#wc-q').value||'').trim();if(q.length<2){S.results={err:'Type at least 2 letters.'};render();return}
  var m=q.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if(m&&Math.abs(+m[1])<=90&&Math.abs(+m[2])<=180){choose(+m[1],+m[2],'','');S.results=null;return}
  setBusy(1);S.results={wait:1};render();
  api('/geocode?q='+encodeURIComponent(q)).then(function(j){S.results=j.results&&j.results.length?{list:j.results}:{err:'No place found. Try a nearby town, or type latitude and longitude like 12.97, 77.59.'}}).catch(function(e){S.results={err:'Search failed: '+e.message}}).then(function(){setBusy(-1);render()});
 }
 function locate(){
  if(!navigator.geolocation){S.results={err:'This browser cannot share a location. Type the place name instead.'};render();return}
  S.geoBusy=true;render();
  navigator.geolocation.getCurrentPosition(function(p){S.geoBusy=false;S.results=null;choose(p.coords.latitude,p.coords.longitude,'','')},function(e){S.geoBusy=false;S.results={err:e.code===1?'Location permission was denied. Allow it in the browser, or type the place name.':'Could not get your location. Type the place name instead.'};render()},{enableHighAccuracy:false,timeout:15000,maximumAge:600000});
 }

 /* ---------- building day lists ---------- */
 function fcDays(){
  if(!S.fc)return [];var a=S.fc.daily||[];
  return a.filter(function(d,i){return i===0||d.hours>=12});
 }
 function loadHistory(start,end){
  var key=start+'|'+end;if(S.cache[key])return Promise.resolve(S.cache[key]);
  return api('/history?lat='+S.place.lat.toFixed(4)+'&lon='+S.place.lon.toFixed(4)+'&start='+start+'&end='+end).then(function(j){S.cache[key]=j;return j});
 }
 function makeDays(start,end){
  var t=today(),hs=start,he=end<t?end:t,need=hs<=he;
  var prom=need?loadHistory(hs,he):Promise.resolve({days:[]});
  return prom.then(function(h){
   var hist=(h.days||[]).map(function(d){return S.dz?WC.adjustDay(d,S.dz):d});
   var days=WC.buildRange(start,end,{history:hist,forecast:fcDays(),doy:S.clim?S.clim.doy:null});
   WC.fillET0(days,S.place.lat,S.place.elev||0);
   return {days:days,last:h.lastAvailable||null,cell:h.cell||null};
  });
 }
 function runRange(kind){
  var st=kind==='range'?S.range:S.out;if(!st)return;
  st.busy=true;st.err='';render();setBusy(1);
  makeDays(st.start,st.end).then(function(r){st.days=r.days;st.last=r.last;st.sum=WC.summarize(r.days,{gddBase:10});st.sum.cellElev=r.cell?r.cell.elevation:null}).catch(function(e){st.err=e.message;st.days=null}).then(function(){st.busy=false;setBusy(-1);render()});
 }

 /* ---------- rendering ---------- */
 function placeChip(){
  var p=S.place;if(!p)return '';
  var el=p.elev!=null?' \u00b7 '+Math.round(p.elev)+' m above sea level':'';
  return '<div class="wc-place"><div><b>'+esc(p.name||'Locating\u2026')+'</b><span>'+esc(p.detail||'')+'</span></div><small>'+Math.abs(p.lat).toFixed(2)+'\u00b0'+(p.lat>=0?'N':'S')+' '+Math.abs(p.lon).toFixed(2)+'\u00b0'+(p.lon>=0?'E':'W')+el+'</small></div>';
 }
 function header(){
  var res='';
  if(S.results){
   if(S.results.wait)res='<div class="wc-res"><div class="wc-resmsg">Searching\u2026</div></div>';
   else if(S.results.err)res='<div class="wc-res"><div class="wc-resmsg">'+esc(S.results.err)+'</div></div>';
   else res='<div class="wc-res">'+S.results.list.map(function(x,i){return '<button type="button" data-act="pick" data-i="'+i+'"><b>'+esc(x.name)+'</b><span>'+esc(x.detail)+'</span></button>'}).join('')+'</div>';
  }
  return '<div class="wc-head"><div class="wc-logo">'+icon('M12 2a10 10 0 100 20 10 10 0 000-20zM15.5 8.5l-2 5-5 2 2-5z',26)+'</div><div><div class="wc-kick">AgriHandbook</div><h2>Weather Compass</h2><p>Weather, light and crop fit for any place on Earth.</p></div></div>'+
   '<form class="wc-search" data-act="search" autocomplete="off"><input id="wc-q" type="search" placeholder="Place name, or latitude, longitude" aria-label="Place" value="'+esc(S.q||'')+'"><button class="wc-btn" type="submit">Find</button><button class="wc-btn wc-ghost" type="button" data-act="locate"'+(S.geoBusy?' disabled':'')+'>'+icon('M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',16)+' '+(S.geoBusy?'Locating\u2026':'Use my location')+'</button></form>'+res+'<div class="wc-bar"></div>';
 }
 function tabs(){
  return '<div class="wc-tabs" role="tablist">'+TABS.map(function(t){return '<button type="button" role="tab" class="'+(S.tab===t[0]?'on':'')+'" data-act="tab" data-t="'+t[0]+'">'+icon(t[2],15)+'<span>'+t[1]+'</span></button>'}).join('')+'</div>';
 }
 function sel(name,val,list,extra){return '<select data-act="sel" data-n="'+name+'"'+(extra||'')+'>'+list.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>'}).join('')+'</select>'}
 function switcher(ctx,opts){return '<div class="wc-seg">'+opts.map(function(o){return '<button type="button" data-act="chartsel" data-c="'+ctx+'" data-v="'+o[0]+'" class="'+(S.sel[ctx]===o[0]?'on':'')+'">'+o[1]+'</button>'}).join('')+'</div>'}

 function render(){
  var active=document.activeElement,keep=active&&active.id==='wc-q'?{s:active.selectionStart}:null;
  CH={};
  if(root.querySelector('#wc-q'))S.q=root.querySelector('#wc-q').value;
  var body='';
  if(!S.place)body=welcome();
  else{
   body=placeChip()+(S.err?'<div class="wc-alert">'+esc(S.err)+'</div>':'');
   if(S.fc||S.tab!=='now'){body+=tabs()+'<div class="wc-panel">'+panel()+'</div>'}
   else body+='<div class="wc-loading"><i></i>Loading the forecast\u2026</div>';
  }
  root.innerHTML=header()+body+footer();
  if(keep){var q=root.querySelector('#wc-q');if(q){q.focus();try{q.setSelectionRange(keep.s,keep.s)}catch(e){}}}
 }
 function welcome(){
  var ex=[['Bengaluru',12.9716,77.5946,'Karnataka, India'],['Ludhiana',30.9,75.85,'Punjab, India'],['Shimla',31.1048,77.1734,'Himachal Pradesh, India'],['Nairobi',-1.2921,36.8219,'Kenya'],['Amsterdam',52.3676,4.9041,'Netherlands']];
  return '<div class="wc-welcome"><p>Search a place, or press <b>Use my location</b>. You will see today\u2019s temperature, humidity, wind and light, the weather for any dates you choose, an outlook for the coming days and weeks, the crops that suit the place, and what to change to grow a crop that does not.</p><div class="wc-ex"><span>Try:</span>'+ex.map(function(e,i){return '<button type="button" data-act="ex" data-i="'+i+'">'+e[0]+'</button>'}).join('')+'</div></div>';
 }
 function footer(){
  return '<div class="wc-foot"><p><b>Read this first.</b> Numbers are indicative and for planning, not a guarantee. Weather comes from models on a grid about 50 km wide (corrected for height), so a valley, a hill slope or a polyhouse can differ from them. Observed history is from NASA POWER and lags 3 to 5 days. Light is calculated from cloud cover and sun position. The forecast runs about 9 days; beyond that you see what the same dates were like on average over the last 10 years, not a prediction. Crop needs are draft planning ranges. Soil, water, market and local practice matter just as much: check with your agriculture officer or university.</p>'+
   '<p class="wc-cr">Data: forecast \u00a9 <a href="https://api.met.no/" target="_blank" rel="noopener">MET Norway</a> (CC BY 4.0) \u00b7 history and climate: <a href="https://power.larc.nasa.gov/" target="_blank" rel="noopener">NASA POWER</a> \u00b7 places \u00a9 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. The place you pick (rounded to about 1 km) is sent to these services through our weather relay to fetch the data. It is not stored.</p></div>';
 }
 function panel(){
  switch(S.tab){case 'now':return pNow();case 'range':return pRange('range');case 'out':return pRange('out');case 'grow':return pGrow();case 'crop':return pCrop();case 'poly':return pPoly()}
  return '';
 }
 function needClim(){
  if(S.clim)return '';
  if(S.clim_err)return '<div class="wc-alert">'+esc(S.clim_err)+' Reload the page and try again.</div>';
  return '<div class="wc-loading"><i></i>Loading 10 years of climate for this place. The first time can take up to 20 seconds\u2026</div>';
 }

 /* ----- Now ----- */
 function hourPts(){
  var tz=tzOff();return (S.fc.hourly||[]).map(function(h){var d=new Date(Date.parse(h.t)+tz*36e5),hh=d.getUTCHours();
   return {x:DAYN[d.getUTCDay()]+' '+(hh<10?'0':'')+hh+'h',full:DAYN[d.getUTCDay()]+' '+hh+':00 local',temp:h.temp,rh:h.rh,wind:kmh(h.wind),rad:h.rad,rain:h.rain,cloud:h.cloud}});
 }
 function pNow(){
  var f=S.fc,c=f.current,d0=fcDays()[0]||{},day=WC.fillET0([WC.fromForecast(d0)],S.place.lat,S.place.elev||0)[0];
  var vpd=c.temp!=null&&c.dew!=null?WC.vpdFromDew(c.temp,c.dew):null,tz=tzOff(),lt=new Date(Date.parse(c.time)+tz*36e5);
  var hh=(lt.getUTCHours()<10?'0':'')+lt.getUTCHours()+':'+(lt.getUTCMinutes()<10?'0':'')+lt.getUTCMinutes();
  var rTemp=WC.read.temp(d0.tmax,d0.tmin),rRh=WC.read.rh(c.rh),rVpd=WC.read.vpd(vpd),rLight=c.rad<5?[0,'The sun is down. Plants rest; light matters again after sunrise.']:c.rad<120?[1,'Low light right now ('+r1(c.rad,0)+' W/m\u00b2). Fine for leafy crops; fruiting crops slow down on dull spells.']:c.rad>900?[1,'Intense sun. Heat and sunscald are possible on fruit; shade nets help in a polyhouse.']:[0,'Good light for most crops.'],rWind=WC.read.wind(c.wind,d0.wind10max),rRain=WC.read.rain(d0.rain,1);
  var night=c.rad<5;
  var t='<div class="wc-sub">Latest forecast hour ('+hh+' local time) and today\u2019s outlook. Colour on each tile: green good, amber watch, red act.</div><div class="wc-tiles">'+
   tile('Air temperature',r1(c.temp),'\u00b0C','Feels like '+r1(c.feels)+' \u00b0C \u00b7 today '+r1(d0.tmin,0)+' to '+r1(d0.tmax,0)+' \u00b0C',rTemp?rTemp[0]:null)+
   tile('Relative humidity',r1(c.rh,0),'%','Dew point '+r1(c.dew)+' \u00b0C',rRh?rRh[0]:null)+
   tile('Vapour pressure deficit',r1(vpd,2),'kPa','How hard the air pulls water from leaves',rVpd?rVpd[0]:null)+
   tile('Wind speed',r1(kmh(c.wind),0),'km/h',dirTxt(c.dir)?'From '+dirTxt(c.dir)+' ('+r1(c.dir,0)+'\u00b0) \u00b7 '+r1(c.wind)+' m/s \u00b7 gusts to '+r1(kmh(d0.wind10max),0)+' km/h today':'',rWind?rWind[0]:null)+
   tile('Light intensity',night?'Night':r1(c.rad,0),night?'':'W/m\u00b2',night?'Sun is down; the rest of today adds '+r1(WC.dli(d0.rad),1)+' mol/m\u00b2 (DLI)':(r1(WC.kLux(c.rad),1)+' klux \u00b7 PPFD about '+r1(WC.ppfd(c.rad),0)+' \u00b5mol/m\u00b2/s \u00b7 rest of today '+r1(WC.dli(d0.rad),1)+' mol/m\u00b2'),rLight?rLight[0]:null)+
   tile('Cloud cover',r1(c.cloud,0),'%',c.uvClear!=null?'Clear-sky UV index '+r1(c.uvClear,1)+(d0.uvMax!=null?' (today\u2019s peak '+r1(d0.uvMax,1)+')':''):'')+
   tile('Rain, rest of today',r1(d0.rain),'mm',c.rain1h!=null?'Next hour '+r1(c.rain1h)+' mm':'',rRain?rRain[0]:null)+
   tile('Crop water use, rest of today',r1(day.et0),'mm','Reference evapotranspiration (ET\u2080)')+
   tile('Air pressure',r1(c.pressure,0),'hPa','Sea-level equivalent')+
   '</div>';
  t+='<h3 class="wc-h3">What it means for crops today</h3><div class="wc-notes">'+note(rTemp,'Temperature')+note(rRh,'Humidity')+note(rVpd,'Vapour pressure deficit')+note(rLight,'Light')+note(rWind,'Wind')+note(rRain,'Rain')+'</div>';
  t+='<h3 class="wc-h3">Next 72 hours</h3>'+switcher('now',[['temp','Temperature & rain'],['rh','Humidity'],['wind','Wind'],['light','Light']]);
  var P=hourPts(),sel=S.sel.now;
  if(sel==='temp')t+=chart('n1',{title:'Temperature and rain, next 72 hours',pts:P,lines:[{k:'temp',n:'Temperature',c:'#c8553d',u:'\u00b0C'}],bar:{k:'rain',n:'Rain',c:'#2f7fb8',u:'mm'}});
  else if(sel==='rh')t+=chart('n2',{title:'Relative humidity',pts:P,lines:[{k:'rh',n:'Humidity',c:'#2b7a52',u:'%',d:0}]});
  else if(sel==='wind')t+=chart('n3',{title:'Wind speed',pts:P,lines:[{k:'wind',n:'Wind',c:'#6b5ca5',u:'km/h',d:0}]});
  else t+=chart('n4',{title:'Light',pts:P,lines:[{k:'rad',n:'Sunshine',c:'#c8973f',u:'W/m\u00b2',d:0}]});
  t+='<h3 class="wc-h3">Coming days</h3>'+dayTable(WC.fillET0(fcDays().map(WC.fromForecast),S.place.lat,S.place.elev||0),false);
  return t;
 }

 /* ----- table of days ----- */
 function dayTable(days,csv){
  if(!days.length)return '';
  var step=days.length>150?7:1,rows=[];
  if(step===1)rows=days;else{for(var i=0;i<days.length;i+=step){var ch=days.slice(i,i+step),sm=WC.summarize(ch);rows.push({date:ch[0].date+(ch.length>1?' +'+(ch.length-1)+'d':''),src:ch[0].src,tmax:sm.tmax,tmin:sm.tmin,rh:sm.rh,wind10:sm.wind10,rain:sm.rain,rad:sm.rad,et0:sm.et0})}}
  var h='<div class="wc-tw"><table class="wc-table"><thead><tr><th>Date</th><th>Source</th><th>Max</th><th>Min</th><th>Humidity</th><th>Wind</th><th>Rain</th><th>Light</th><th>ET\u2080</th></tr></thead><tbody>';
  rows.forEach(function(d){h+='<tr><td>'+(step===1?fmtD(d.date):esc(fmtD(d.date.slice(0,10))+d.date.slice(10)))+'</td><td>'+srcBadge(d.src)+'</td><td>'+r1(d.tmax)+'\u00b0</td><td>'+r1(d.tmin)+'\u00b0</td><td>'+r1(d.rh,0)+'%</td><td>'+r1(kmh(d.wind10),0)+'</td><td>'+r1(d.rain)+'</td><td>'+r1(d.rad)+'</td><td>'+r1(d.et0)+'</td></tr>'});
  h+='</tbody></table></div><div class="wc-small">Wind in km/h at 10 m; rain and ET\u2080 in mm per day; light in MJ/m\u00b2 per day'+(step>1?' (weekly averages; rain and ET\u2080 per day)':'')+'.'+(csv?' <button type="button" class="wc-link" data-act="csv" data-c="'+csv+'">Download as CSV</button>':'')+'</div>';
  return h;
 }

 /* ----- Date range and Outlook ----- */
 var PRESETS={
  range:[['Last 7 days',function(t){return [WC.addDays(t,-7),WC.addDays(t,-1)]}],['Last 30 days',function(t){return [WC.addDays(t,-30),WC.addDays(t,-1)]}],['This month',function(t){return [t.slice(0,8)+'01',t]}],['Same month last year',function(t){var y=+t.slice(0,4)-1,m=t.slice(5,7);var e=WC.addDays(y+'-'+m+'-01',27);while(e.slice(5,7)===m)e=WC.addDays(e,1);return [y+'-'+m+'-01',WC.addDays(e,-1)]}],['Past 12 months',function(t){return [WC.addDays(t,-365),WC.addDays(t,-1)]}]],
  out:[7,10,14,30,60,90]
 };
 function pRange(kind){
  var st=S[kind],t=today(),h='';
  if(kind==='range'){
   if(!st)st=S.range={start:WC.addDays(t,-14),end:WC.addDays(t,-1),kind:kind};
   h+='<div class="wc-sub">Pick any dates, past or future (up to about three years). Days with NASA observations are shown as observed, the next days as forecast, and any days in between or beyond as the typical weather for those dates.</div>'+
    '<div class="wc-row"><label>From<input type="date" data-act="date" data-k="start" data-c="range" value="'+st.start+'" min="1990-01-01"></label><label>To<input type="date" data-act="date" data-k="end" data-c="range" value="'+st.end+'" max="'+WC.addDays(t,1100)+'"></label><button class="wc-btn" type="button" data-act="run" data-c="range">Show weather</button></div>'+
    '<div class="wc-chips">'+PRESETS.range.map(function(p,i){return '<button type="button" data-act="preset" data-i="'+i+'">'+p[0]+'</button>'}).join('')+'</div>';
   if(!S.clim&&!st.days)h+=needClimSoft();
  }else{
   if(!st)st=S.out={start:t,end:WC.addDays(t,13),kind:kind,len:14};
   h+='<div class="wc-sub">Starting from the day you choose, the first days (about 9) come from the weather forecast. Days after that are not a forecast: they show what the same dates were like on average over the last 10 years, with the usual range (the shaded band).</div>'+
    '<div class="wc-row"><label>Start<input type="date" data-act="date" data-k="start" data-c="out" value="'+st.start+'" min="'+WC.addDays(t,-1)+'" max="'+WC.addDays(t,365)+'"></label><label>Days ahead<input type="number" min="1" max="366" data-act="len" value="'+st.len+'" inputmode="numeric"></label><button class="wc-btn" type="button" data-act="run" data-c="out">Show outlook</button></div>'+
    '<div class="wc-chips">'+PRESETS.out.map(function(n){return '<button type="button" data-act="olen" data-n="'+n+'" class="'+(st.len===n?'on':'')+'">Next '+n+' days</button>'}).join('')+'</div>';
   if(!S.clim)h+=needClim();
  }
  if(st.busy)return h+'<div class="wc-loading"><i></i>Fetching the weather\u2026</div>';
  if(st.err)h+='<div class="wc-alert">'+esc(st.err)+'</div>';
  if(!st.days)return h+(kind==='range'||S.clim?'<div class="wc-empty">Press the button to see the weather.</div>':'');
  return h+rangeView(kind,st);
 }
 function needClimSoft(){return S.clim_err?'<div class="wc-alert">'+esc(S.clim_err)+'</div>':'<div class="wc-small">The 10-year climate is still loading in the background. It is needed only for future dates.</div>'}
 function rangeView(kind,st){
  var days=st.days,s=st.sum,h='',t=today();
  var by=s.by,parts=[];if(by.observed)parts.push(by.observed+' observed');if(by.forecast)parts.push(by.forecast+' forecast');if(by.typical)parts.push(by.typical+' typical');
  h+='<div class="wc-srcline"><b>'+fmtDY(st.start)+' to '+fmtDY(st.end)+'</b> \u00b7 '+s.n+' days: '+parts.join(', ')+(st.last&&by.typical&&st.start<=st.last?'. NASA data so far reaches '+fmtDY(st.last):'')+'</div>';
  if(by.typical){h+='<div class="wc-alert wc-soft">'+(by.typical===s.n?'None of these days can be forecast yet. ':by.typical+' of these days are \u201ctypical\u201d: ')+'They show the average for the date over the last 10 years, not a prediction. Real weather will differ, so use the shaded band as the normal range.</div>'}
  h+='<div class="wc-tiles">'+
   tile('Temperature',r1(s.tmean),'\u00b0C','Days '+r1(s.tmax)+' \u00b7 nights '+r1(s.tmin)+' \u00b7 extremes '+r1(s.tminAbs)+' to '+r1(s.tmaxAbs))+
   tile('Humidity',r1(s.rh,0),'%','Dew point '+r1(s.dew)+' \u00b0C \u00b7 '+s.humid85+' days at 85 % or more')+
   tile('Vapour pressure deficit',r1(s.vpd,2),'kPa','Average over the days')+
   tile('Light',r1(s.rad),'MJ/m\u00b2/day','Daily light integral about '+r1(s.dli)+' mol/m\u00b2/day')+
   tile('Wind (10 m)',r1(kmh(s.wind10),0),'km/h','Strongest '+r1(kmh(s.wind10max),0)+' km/h \u00b7 '+s.windy10+' windy days')+
   tile('Rain',r1(s.rain,0),'mm',s.rainyDays+' rainy days'+(s.heavyRain?' \u00b7 '+s.heavyRain+' heavy':''))+
   tile('Crop water use',r1(s.et0,0),'mm','ET\u2080 over the period')+
   tile('Water balance',(s.balance>0?'+':'')+r1(s.balance,0),'mm','Rain minus ET\u2080: '+(s.balance>=0?'surplus':'deficit, irrigation needed'),s.balance!=null?(s.balance<-60?1:0):null)+
   tile('Growing degree days',r1(s.gdd,0),'\u00b0C\u00b7d','Base 10 \u00b0C, capped at 30 \u00b0C')+
   (s.soilWet!=null?tile('Root-zone soil wetness',r1(s.soilWet*100,0),'%','Satellite-model estimate, 0 dry to 100 wet'):'')+
   tile('Hot days (35 \u00b0C or more)',s.hot35,'days',s.hot40+' days reach 40 \u00b0C or more',s.hot35>=Math.max(3,s.n*.3)?2:s.hot35?1:0)+
   tile('Cold nights (10 \u00b0C or less)',s.cold10,'nights',s.near0+' nights at 4 \u00b0C or less (frost risk)',s.near0?2:s.cold10>s.n*.4?1:0)+
   '</div>';
  var ctx=kind==='range'?'range':'out',opts=[['temp','Temperature'],['rain','Rain & water use'],['rh','Humidity & VPD'],['light','Light'],['wind','Wind']];
  h+='<h3 class="wc-h3">Charts</h3>'+switcher(ctx,opts)+rangeChart(ctx,days);
  h+='<h3 class="wc-h3">What it means for crops</h3><div class="wc-notes">'+note(WC.read.temp(s.tmax,s.tmin),'Temperature')+note(WC.read.rh(s.rh),'Humidity')+note(WC.read.vpd(s.vpd),'Vapour pressure deficit')+note(WC.read.light(null,s.rad),'Light')+note(WC.read.wind(s.wind10,s.wind10max),'Wind')+note(WC.read.rain(s.rain,s.n),'Rain')+
   (s.balance!=null?note([s.balance<-100?1:0,s.balance<0?'Crops would use about '+r1(s.et0,0)+' mm over these days against '+r1(s.rain,0)+' mm of rain: add about '+r1(-s.balance,0)+' mm by irrigation (about '+r1(-s.balance*10,0)+' cubic metres per hectare).':'Rain ('+r1(s.rain,0)+' mm) covers the crop water use ('+r1(s.et0,0)+' mm). Watch drainage.'],'Water balance'):'')+'</div>';
  h+='<div class="wc-cta"><button type="button" class="wc-btn wc-ghost" data-act="topoly" data-c="'+kind+'">See what this means for a polyhouse</button></div>';
  h+='<h3 class="wc-h3">Day by day</h3>'+dayTable(days,kind);
  return h;
 }
 function aggregate(days){
  var k=Math.max(1,Math.ceil(days.length/160)),out=[];
  for(var i=0;i<days.length;i+=k){var ch=days.slice(i,i+k),sm=WC.summarize(ch),f=ch[0],mn=function(key){var v=ch.map(function(d){return d[key]}).filter(function(x){return x!=null});return v.length?v.reduce(function(a,b){return a+b},0)/v.length:null};
   out.push({x:fmtD(f.date).slice(4),full:fmtD(f.date)+(ch.length>1?' to '+fmtD(ch[ch.length-1].date):''),src:f.src,tmax:sm.tmax,tmin:sm.tmin,tmean:sm.tmean,txlo:mn('txlo'),txhi:mn('txhi'),tnlo:mn('tnlo'),tnhi:mn('tnhi'),rh:sm.rh,vpd:sm.vpd,wind:kmh(sm.wind10),wmax:kmh(sm.wind10max),rain:ch.length>1?sm.rain/ch.length:sm.rain,et0:sm.et0!=null?sm.et0/ch.length:null,rad:sm.rad,dli:sm.dli,k:ch.length})}
  return out;
 }
 function rangeChart(ctx,days){
  var P=aggregate(days),k=P.length&&P[0].k>1,id=ctx+'c',sel=S.sel[ctx],note=k?'<div class="wc-small">Each point is a '+P[0].k+'-day average.</div>':'',typ=days.some(function(d){return d.src==='typical'});
  var c;
  if(sel==='temp')c=chart(id+'1',{title:'Daily temperature',pts:P,src:1,lines:[{k:'tmax',n:'Day max',c:'#c8553d',u:'\u00b0C',lo:typ?'txlo':null,hi:typ?'txhi':null},{k:'tmin',n:'Night min',c:'#2f7fb8',u:'\u00b0C',lo:typ?'tnlo':null,hi:typ?'tnhi':null}]});
  else if(sel==='rain')c=chart(id+'2',{title:'Rain and crop water use',pts:P,src:1,lines:[{k:'et0',n:'Crop water use ET\u2080',c:'#c8973f',u:'mm/day'}],bar:{k:'rain',n:'Rain',c:'#2f7fb8',u:'mm/day'}});
  else if(sel==='rh')c=chart(id+'3',{title:'Humidity',pts:P,src:1,lines:[{k:'rh',n:'Humidity',c:'#2b7a52',u:'%',d:0}]})+chart(id+'3b',{title:'VPD',pts:P,src:1,h:170,lines:[{k:'vpd',n:'VPD',c:'#6b5ca5',u:'kPa',d:2}]});
  else if(sel==='light')c=chart(id+'4',{title:'Light',pts:P,src:1,lines:[{k:'dli',n:'Daily light integral',c:'#c8973f',u:'mol/m\u00b2/day'}]});
  else c=chart(id+'5',{title:'Wind',pts:P,src:1,lines:[{k:'wind',n:'Mean wind',c:'#6b5ca5',u:'km/h',d:0},{k:'wmax',n:'Strongest',c:'#b9577c',u:'km/h',d:0,dash:1}]});
  return c+note;
 }
 function csvOf(kind){
  var st=S[kind];if(!st||!st.days)return;
  var rows=[['date','source','tmax_c','tmin_c','tmean_c','rh_pct','dew_c','vpd_kpa','wind10_ms','rain_mm','solar_mj_m2','dli_mol_m2','et0_mm']];
  st.days.forEach(function(d){rows.push([d.date,d.src,d.tmax,d.tmin,d.tmean,d.rh,d.dew,d.vpd,d.wind10,d.rain,d.rad,d.dli,d.et0].map(function(v){return v==null?'':v}))});
  var blob=new Blob([rows.map(function(r){return r.join(',')}).join('\n')],{type:'text/csv'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='weather-'+(S.place.name||'place').replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'-'+st.start+'-to-'+st.end+'.csv';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);
 }

 /* ----- crop controls ----- */
 function cropControls(){
  return '<div class="wc-row wc-ctl"><label>Growing in'+sel('mode',S.mode,[['open','Open field'],['shade','Under shade net'],['poly','In a polyhouse']])+'</label><label>Water'+sel('irr',S.irr?'1':'0',[['0','Rain only'],['1','Irrigated']])+'</label></div><div class="wc-small">'+esc(WC.MODES[S.mode].note)+(S.mode==='poly'?' Water: a polyhouse crop is always irrigated.':'')+'</div>';
 }
 function pGrow(){
  if(!S.clim)return needClim();
  var key='rank|'+S.mode+'|'+S.irr;if(!S.cache[key])S.cache[key]=WC.rankCrops(S.clim.doy,S.mode,S.irr||S.mode==='poly');
  var all=S.cache[key],groups=['all'].concat(Object.keys(WC.CROPGROUPS).map(function(k){return WC.CROPGROUPS[k]}));
  var list=all.filter(function(r){return S.group==='all'||r.crop.g===S.group});
  var well=all.filter(function(r){return r.best.score>=75}).length,lim=S.showAll?list.length:12,shown=list.slice(0,lim);
  var h='<div class="wc-sub">Which crops match the weather here? Each crop is tested against the last 10 years of weather for this place, planted in every month of the year. This checks the weather only. Soil, water source, markets and local know-how decide the rest.</div>'+cropControls()+
   '<div class="wc-chips wc-groups">'+groups.map(function(g){return '<button type="button" data-act="group" data-g="'+esc(g)+'" class="'+(S.group===g?'on':'')+'">'+(g==='all'?'All crops':esc(g))+'</button>'}).join('')+'</div>'+
   '<div class="wc-srcline"><b>'+well+' of '+all.length+' crops</b> are well suited here in '+WC.MODES[S.mode].label.split(' (')[0].toLowerCase()+(S.mode==='poly'?'':S.irr?' with irrigation':' on rain alone')+'. Best first.</div><div class="wc-cards">';
  shown.forEach(function(r){
   var c=r.crop,b=r.best,why=WC.explain(c,b),short=[why[0]].concat(why.slice(1).filter(function(x){return /limit|frost|irrigation|handles|low side|dry|Humidity|too cool|cold winter/.test(x)}).slice(0,2));
   h+='<div class="wc-card"><div class="wc-ch"><div><b>'+esc(c.n)+'</b><span>'+esc(c.g)+' \u00b7 about '+(c.per?'perennial':c.cyc+' days')+'</span></div>'+bandBadge(b.score)+'</div>'+
    '<div class="wc-meter"><i style="width:'+Math.max(2,b.score)+'%" class="wc-m-'+WC.band(b.score).k+'"></i></div>'+
    '<div class="wc-win"><b>Best time to plant:</b> '+esc(r.window||'\u2013')+'</div><p>'+esc(c.desc)+'</p><p class="wc-why">'+short.map(esc).join(' ')+'</p>'+
    '<button type="button" class="wc-link" data-act="opencrop" data-n="'+esc(c.n)+'">Month-by-month fit and what to change \u2192</button></div>';
  });
  h+='</div>';
  if(!shown.length)h+='<div class="wc-empty">No crops in this group.</div>';
  if(list.length>lim)h+='<div class="wc-cta"><button type="button" class="wc-btn wc-ghost" data-act="more">Show all '+list.length+' crops</button></div>';
  return h;
 }

 /* ----- One crop ----- */
 function pCrop(){
  if(!S.clim)return needClim();
  var c=WC.cropByName(S.crop)||WC.CROPS[0],groups={};
  WC.CROPS.forEach(function(x){(groups[x.g]=groups[x.g]||[]).push(x)});
  var optg=Object.keys(groups).map(function(g){return '<optgroup label="'+esc(g)+'">'+groups[g].map(function(x){return '<option value="'+esc(x.n)+'"'+(x.n===c.n?' selected':'')+'>'+esc(x.n)+'</option>'}).join('')+'</optgroup>'}).join('');
  var irr=S.irr||S.mode==='poly',months=WC.plantingMonths(c,S.clim.doy,S.mode,irr),bestI=0;
  months.forEach(function(m,i){if(m&&(m.score+m.ideal*.9>months[bestI].score+months[bestI].ideal*.9))bestI=i});
  var mi=S.month!=null&&months[S.month]?S.month:bestI,r=months[mi];
  var h='<div class="wc-sub">Choose a crop to see how well this place suits it in each planting month, and what you can do to bring the weather closer to what the crop wants.</div>'+
   '<div class="wc-row wc-ctl"><label class="wc-grow">Crop<select data-act="sel" data-n="crop">'+optg+'</select></label></div>'+cropControls()+
   '<div class="wc-cropbox"><b>'+esc(c.n)+'</b> \u00b7 '+esc(c.g)+'<p>'+esc(c.desc)+'</p>'+(c.tip?'<p><i>Tip:</i> '+esc(c.tip)+'</p>':'')+'</div>';
  h+='<h3 class="wc-h3">Planting month fit</h3><div class="wc-small">Tap a month to see the detail. Score 0 to 100 for a crop planted that month.</div><div class="wc-months">'+months.map(function(m,i){var sc=m?m.score:0,b=WC.band(sc);return '<button type="button" data-act="month" data-m="'+i+'" class="wc-mo wc-m-'+b.k+(i===mi?' on':'')+(i===bestI?' best':'')+'" title="'+b.label+'"><i style="height:'+Math.max(4,sc*.62)+'px"></i><b>'+sc+'</b><span>'+M[i]+'</span></button>'}).join('')+'</div>';
  if(!r)return h;
  var win=WC.windowText(months);
  h+='<div class="wc-verdict wc-v-'+WC.band(r.score).k+'"><div><small>Planted in '+MF[mi]+(mi===bestI?' (best month)':'')+'</small><b>'+WC.band(r.score).label+'</b></div><div class="wc-score">'+r.score+'<span>/100</span></div></div>'+
   '<div class="wc-small">Best planting: <b>'+esc(win||'none')+'</b>'+(S.mode==='poly'&&c.poly===0?' \u00b7 this crop is not usually worth protecting in a polyhouse':'')+'</div>';
  h+='<h3 class="wc-h3">The weather against what the crop needs</h3>'+needsTable(c,r)+'<ul class="wc-why-list">'+WC.explain(c,r).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>';
  var adv=WC.advise(c,r,mi,{irrigated:irr,mode:S.mode});
  h+='<h3 class="wc-h3">What you can do</h3><div class="wc-adv">'+adv.map(function(a){return '<details class="wc-a wc-lv'+a.level+'"'+(a.level===2?' open':'')+'><summary><b>'+esc(a.title)+'</b><span>'+esc(a.gap)+'</span></summary><ul>'+a.steps.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></details>'}).join('')+'</div>';
  /* compare setups */
  var cmp=['open','shade','poly'].map(function(m){var arr=WC.plantingMonths(c,S.clim.doy,m,m==='poly'?true:irr),sc=arr[mi]?arr[mi].score:0,best=Math.max.apply(null,arr.map(function(x){return x?x.score:0}));return {m:m,sc:sc,best:best,win:WC.windowText(arr)}});
  h+='<h3 class="wc-h3">Does protection help?</h3><div class="wc-cmp">'+cmp.map(function(x){return '<div class="wc-cm'+(x.m===S.mode?' on':'')+'"><b>'+esc(WC.MODES[x.m].label.split(' (')[0])+'</b><div class="wc-score sm">'+x.sc+'</div><small>'+MF[mi].slice(0,3)+' planting; best month '+x.best+'</small></div>'}).join('')+'</div><div class="wc-small">Shade net and polyhouse change the temperature, light, humidity and rain the crop feels (see the note above). A polyhouse also needs water on every day, and costs money to build and run.</div>';
  return h;
 }
 function needsTable(c,r){
  function row(label,need,got,lvl){return '<tr class="wc-lv'+lvl+'"><td>'+label+'</td><td>'+need+'</td><td>'+got+'</td></tr>'}
  var rows='';
  rows+=row('Average temperature',c.opt[0]+' to '+c.opt[1]+' \u00b0C',r1(r.tmean)+' \u00b0C',r.tempScore>=.8?0:r.tempScore>=.55?1:2);
  rows+=row('Day heat','below '+c.tmax+' \u00b0C',r1(r.tmax,0)+' \u00b0C average; '+Math.round(r.heatFrac*100)+'% of days too hot',r.heatFrac>.3?2:r.heatFrac>.08?1:0);
  rows+=row('Night cold','above '+c.tmin+' \u00b0C',r1(r.tmin,0)+' \u00b0C average; '+Math.round(r.coldFrac*100)+'% of nights too cold',r.coldFrac>.3||r.frostFrac>.03?2:r.coldFrac>.08?1:0);
  rows+=row('Rain or irrigation',c.rain[0]+' to '+c.rain[1]+' mm',r.rain+' mm of rain'+(r.irrNeed?'; '+r.irrNeed+' mm short':''),r.irrNeed>c.rain[0]*.5&&!S.irr&&S.mode!=='poly'?2:r.irrNeed||r.excess?1:0);
  rows+=row('Sunshine','at least '+c.rad+' MJ/m\u00b2/day',r1(r.rad)+' MJ/m\u00b2/day',r.pen.rad>.03?1:0);
  rows+=row('Humidity','below '+c.rhMax+'%'+(c.rhMin?', above '+c.rhMin+'%':''),r1(r.rh,0)+'%',r.pen.rh>.03?1:0);
  rows+=row('Wind',c.wind===2?'sheltered (easily damaged)':'tolerates normal wind',r1(kmh(r.wind),0)+' km/h average',r.pen.wind?1:0);
  if(!c.per)rows+=row('Warmth to finish the crop',r.gddNeed+' degree-days',r.gdd+' degree-days',r.gddRatio<.7?2:r.gddRatio<.9?1:0);
  if(c.chill)rows+=row('Cold winter (chilling)',c.chill+' months at or below 10 \u00b0C',r.chillMissing?'not enough':'enough',r.chillMissing?2:0);
  return '<div class="wc-tw wc-tall"><table class="wc-table wc-needs"><thead><tr><th>Factor</th><th>Crop wants</th><th>This place</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
 }

 /* ----- Polyhouse ----- */
 function buildFuture(a,b){var d=WC.buildRange(a,b,{history:[],forecast:fcDays(),doy:S.clim?S.clim.doy:null});return WC.fillET0(d,S.place.lat,S.place.elev||0)}
 function pPoly(){
  var opts=[['next7','Next 7 days'],['next14','Next 14 days']];
  if(S.range&&S.range.days)opts.push(['range','My date range']);if(S.out&&S.out.days)opts.push(['out','My outlook']);
  M.forEach(function(m,i){opts.push(['m'+i,'Typical '+MF[i]])});
  if(!S.clim&&/^m\d/.test(S.poly))return needClim();
  var days=null,label='',p=S.poly;
  (function(){if(p==='next7'||p==='next14'){var n=p==='next7'?7:14;days=buildFuture(today(),WC.addDays(today(),n-1));label='the next '+n+' days'}
   else if(p==='range'&&S.range&&S.range.days){days=S.range.days;label='your date range'}
   else if(p==='out'&&S.out&&S.out.days){days=S.out.days;label='your outlook'}
   else if(/^m\d+$/.test(p)){var m=+p.slice(1),a='2023-'+(m<9?'0':'')+(m+1)+'-01';days=WC.fillET0(WC.dateRange(a,WC.addDays(a,29)).map(function(d){return WC.fromClimate(d,S.clim.doy)}),S.place.lat,S.place.elev||0);label='a typical '+MF[m]}
   else{days=buildFuture(today(),WC.addDays(today(),6));label='the next 7 days'}})();
  var s=WC.summarize(days,{gddBase:10}),items=WC.polyhouse(s);
  var h='<div class="wc-sub">How the weather affects a polyhouse or shade-net structure: cooling, heating, humidity, light, wind load and rain. Pick the period you care about.</div><div class="wc-row wc-ctl"><label class="wc-grow">Weather for'+sel('poly',p,opts)+'</label></div>'+
   '<div class="wc-srcline">Based on <b>'+esc(label)+'</b>: days '+r1(s.tmax)+' \u00b0C, nights '+r1(s.tmin)+' \u00b0C, humidity '+r1(s.rh,0)+' %, light '+r1(s.rad)+' MJ/m\u00b2/day, strongest wind '+r1(kmh(s.wind10max),0)+' km/h, rain '+r1(s.rain,0)+' mm.</div><div class="wc-pgrid">';
  items.forEach(function(x){h+='<div class="wc-pi wc-'+LV[x.level]+'"><div><b>'+esc(x.title)+'</b><span class="wc-lvl">'+LVT[x.level]+'</span></div><p>'+esc(x.text)+'</p></div>'});
  h+='</div>';
  if(S.clim)h+=designGuide();
  return h;
 }
 function designGuide(){
  var C=S.clim.monthly,hot=Math.max.apply(null,C.map(function(m){return m.txHot!=null?m.txHot:m.tmax})),cold=Math.min.apply(null,C.map(function(m){return m.tnCold!=null?m.tnCold:m.tmin})),
   rhAvg=C.reduce(function(a,m){return a+(m.rh||0)},0)/12,rain=C.reduce(function(a,m){return a+(m.rain||0)},0),wmax=Math.max.apply(null,C.map(function(m){return m.windMax||0})),
   rhDry=Math.min.apply(null,C.map(function(m){return m.rh||100})),rhWet=Math.max.apply(null,C.map(function(m){return m.rh||0})),rad=C.reduce(function(a,m){return a+(m.rad||0)},0)/12;
  var g=[];
  if(hot>=36&&rhDry<45)g.push(['Hot and dry season','Naturally ventilated structures overheat in the hot months. A fan-and-pad system or fogging works well here because dry air cools by evaporation. Use a 35 to 50 percent shade net or whitewash on the roof in summer. A high roof (gutter 4 to 6 m) also helps.']);
  else if(hot>=34)g.push(['Hot season','A naturally ventilated polyhouse with a tall roof (gutter height 4 m or more), a continuous ridge vent and rolled-up sides is usually enough. Add a removable shade net for the hottest weeks. Vent area should be about 25 to 30 percent of the floor area.']);
  else g.push(['Mild summers','A naturally ventilated structure with roll-up sides and a ridge vent is enough; shade is needed only in the brightest weeks.']);
  if(rhWet>=80)g.push(['Humid or rainy months','Disease pressure is the main risk. Choose a structure with a full ridge vent and tall walls for airflow, use drip irrigation, and ventilate at dawn to clear condensation. Insect nets on the vents cut airflow by 20 to 40 percent, so add vent area to make up for them.']);
  if(rhDry<35)g.push(['Very dry months','Plan for fogging or misting and a wetted floor or mulch; high VPD makes crops close their pores and stop growing.']);
  if(cold<=5)g.push(['Cold nights','Use double-layer film (inflated) or an inner low tunnel, close vents at dusk and keep a heater ready for frost nights. A north wall of brick or insulated panel helps in the cold half of the world. Orient the long axis east-west to catch winter sun.']);
  else if(cold<=12)g.push(['Cool winter nights','A single film holds about 2 to 3 \u00b0C. For tender crops add an inner tunnel on the coldest nights.']);
  if(wmax>=14)g.push(['Strong winds','Design for the local wind speed (ask the supplier for the design wind speed and snow or crop load they used). Use deeper foundations or concrete footings, close-spaced purlins, strong film clamps and wind-break rows of trees 15 to 20 m away. Rolling side screens must be able to close fully.']);
  else g.push(['Wind','Winds are moderate; still check foundation anchors and film clamps each season.']);
  if(rain>=1200)g.push(['Heavy rain','Fit gutters and downpipes sized for peak rain, keep the floor 20 to 30 cm above the ground outside, and dig a drain around the structure.']);
  if(rad>=20)g.push(['Strong light','Use diffusing or UV-stabilised film and keep a shade net for light-sensitive crops (lettuce, capsicum, flowers).']);else if(rad<13)g.push(['Weak light','Use clean, new, clear film, wash the roof, avoid shade net, and keep the structure free of tall neighbours that shade it.']);
  g.push(['Siting and layout','Choose well-drained ground with no tree shade. For a single span, run the long side east-west in cold or high-latitude places; north-south gives more even light in the tropics. Keep a double-door entry to keep out insects and a floor area per bay that you can ventilate (width 8 m or less for natural ventilation).']);
  return '<h3 class="wc-h3">Design notes for this place</h3><div class="wc-small">Rules of thumb from the climate of the last 10 years (hottest typical days '+r1(hot,0)+' \u00b0C, coldest nights '+r1(cold,0)+' \u00b0C, strongest typical wind '+r1(kmh(wmax),0)+' km/h). They are not a structural design: have the structure designed and certified by a qualified supplier or engineer for your site.</div><div class="wc-pgrid">'+g.map(function(x){return '<div class="wc-pi wc-good"><div><b>'+esc(x[0])+'</b></div><p>'+esc(x[1])+'</p></div>'}).join('')+'</div>';
 }

 /* ---------- events ---------- */
 var EX=[['Bengaluru',12.9716,77.5946,'Karnataka, India'],['Ludhiana',30.9,75.85,'Punjab, India'],['Shimla',31.1048,77.1734,'Himachal Pradesh, India'],['Nairobi',-1.2921,36.8219,'Kenya'],['Amsterdam',52.3676,4.9041,'Netherlands']];
 root.addEventListener('submit',function(e){var f=e.target.closest('[data-act="search"]');if(f){e.preventDefault();search()}});
 root.addEventListener('pointermove',chartMove);root.addEventListener('pointerdown',chartMove);
 root.addEventListener('change',function(e){
  var t=e.target,a=t.getAttribute('data-act');if(!a)return;
  if(a==='sel'){var n=t.getAttribute('data-n');if(n==='mode'){S.mode=t.value;if(S.mode==='poly'){}}else if(n==='irr')S.irr=t.value==='1';else if(n==='crop'){S.crop=t.value;S.month=null}else if(n==='poly')S.poly=t.value;S.month=n==='crop'?null:S.month;render()}
  else if(a==='date'){var st=S[t.getAttribute('data-c')];if(st){st[t.getAttribute('data-k')]=t.value;if(st.kind==='out'){st.end=WC.addDays(st.start,(st.len||14)-1)}}}
  else if(a==='len'){var o=S.out;o.len=Math.max(1,Math.min(366,parseInt(t.value,10)||14));o.end=WC.addDays(o.start,o.len-1)}
 });
 root.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]');if(!b||b.tagName==='FORM'||b.tagName==='SELECT'||b.tagName==='INPUT')return;
  var a=b.getAttribute('data-act');
  if(a==='tab'){S.tab=b.getAttribute('data-t');render();var tb=root.querySelector('.wc-tabs');if(tb&&tb.scrollIntoView&&root.getBoundingClientRect().top<-40)tb.scrollIntoView({block:'start',behavior:'smooth'})}
  else if(a==='locate')locate();
  else if(a==='pick'){var x=S.results.list[+b.getAttribute('data-i')];S.results=null;S.q=x.name;choose(x.lat,x.lon,x.name,x.detail)}
  else if(a==='ex'){var z=EX[+b.getAttribute('data-i')];S.q=z[0];choose(z[1],z[2],z[0],z[3])}
  else if(a==='chartsel'){S.sel[b.getAttribute('data-c')]=b.getAttribute('data-v');render()}
  else if(a==='run'){var k=b.getAttribute('data-c'),st=S[k];if(k==='out'){st.len=Math.max(1,Math.min(366,st.len||14));st.end=WC.addDays(st.start,st.len-1)}
   if(!st.start||!st.end||st.end<st.start){st.err='The end date must be on or after the start date.';st.days=null;render();return}
   if(WC.diffDays(st.start,st.end)>1100){st.err='Please pick 3 years or less.';st.days=null;render();return}
   runRange(k)}
  else if(a==='preset'){var p=PRESETS.range[+b.getAttribute('data-i')].f||PRESETS.range[+b.getAttribute('data-i')][1],r=p(today());S.range=S.range||{kind:'range'};S.range.start=r[0];S.range.end=r[1];runRange('range')}
  else if(a==='olen'){var n=+b.getAttribute('data-n');S.out=S.out||{start:today(),kind:'out'};S.out.len=n;S.out.end=WC.addDays(S.out.start,n-1);runRange('out')}
  else if(a==='group'){S.group=b.getAttribute('data-g');S.showAll=false;render()}
  else if(a==='more'){S.showAll=true;render()}
  else if(a==='opencrop'){S.crop=b.getAttribute('data-n');S.month=null;S.tab='crop';render();root.scrollIntoView({behavior:'smooth',block:'start'})}
  else if(a==='month'){S.month=+b.getAttribute('data-m');render()}
  else if(a==='topoly'){S.poly=b.getAttribute('data-c');S.tab='poly';render()}
  else if(a==='csv')csvOf(b.getAttribute('data-c'));
 });
 var rz;window.addEventListener('resize',function(){clearTimeout(rz);var w=root.clientWidth;rz=setTimeout(function(){if(root.clientWidth!==S.w){S.w=root.clientWidth;if(S.place&&(S.tab==='now'||S.tab==='range'||S.tab==='out'))render()}},250)});
 S.w=root.clientWidth;
 render();
 window.WCApp={state:S,choose:choose,render:render};
})();
