/* AgriHandbook Protect: knowledge base engine.
   DRAFT content from general veterinary and plant protection teaching (ICAR institutes, state agricultural and veterinary
   universities, FAO, WOAH). It helps a farmer name a problem and act sensibly. It does not replace a veterinarian or a
   plant protection officer. No drug doses are given for animals on purpose.

   Entry fields (strings may hold several items split by | ; signs are split by spaces, weight after a colon, default 1):
   id  n name  k kind  s signs  d how it looks and what causes it  now first steps  no do not  vet when to get help
   prev prevention  diff how to tell it from look-alikes  l urgency 0 routine, 1 see an expert within a day or two, 2 emergency now
   o 1 = notifiable or reportable disease  z 1 = can pass to people  alt other names  seg (plants only) crop groups it applies to */
(function(root){
 var PK=root.PK=root.PK||{};
 PK.E=[];PK.SIGNS={};PK.SEGS={};PK.FIRSTAID=[];PK.byId={};
 var split=function(v,sep){return typeof v==='string'?v.split(sep).map(function(x){return x.trim()}).filter(Boolean):(v||[])};
 PK.add=function(seg,list){
  list.forEach(function(e){
   e.g=seg;e.l=e.l||0;
   e.now=split(e.now,'|');e.no=split(e.no,'|');e.prev=split(e.prev,'|');e.alt=split(e.alt,'|');
   var sg=split(e.s,' ');e.sw={};e.st=[];
   sg.forEach(function(t){var p=t.split(':'),w=p[1]?+p[1]:1;e.sw[p[0]]=w;e.st.push(p[0])});
   e.sum=0;e.st.forEach(function(t){e.sum+=e.sw[t]});
   if(e.seg)e.seg=split(e.seg,' ');
   PK.E.push(e);PK.byId[seg+':'+e.id]=e;
  });
 };
 /* signs: 'Group: tag=Label; tag=Label || Group2: ...' */
 PK.signs=function(seg,txt){
  PK.SIGNS[seg]=txt.split('||').map(function(g){
   var i=g.indexOf(':'),name=g.slice(0,i).trim();
   return {g:name,t:g.slice(i+1).split(';').map(function(p){var a=p.split('=');return {t:a[0].trim(),l:(a[1]||'').trim()}}).filter(function(x){return x.t})};
  });
 };
 PK.label=function(seg,tag){var G=PK.SIGNS[seg]||[];for(var i=0;i<G.length;i++)for(var j=0;j<G[i].t.length;j++)if(G[i].t[j].t===tag)return G[i].t[j].l;return tag};
 PK.entries=function(seg){return PK.E.filter(function(e){return e.g===seg})};
 /* score entries against ticked signs. Returns [{e,score,hit,miss,pct}] best first. */
 /* entries that apply for a segment (and crop group). A crop-group sheet is dropped when a general sheet already covers the same problem. */
 var sing=function(n){return String(n||'').toLowerCase().replace(/\(.*?\)/g,' ').replace(/[^a-z]+/g,' ').trim().split(' ').map(function(w){if(w.length<4)return w;if(/ies$/.test(w))return w.slice(0,-3)+'y';if(/(ss|us|is)$/.test(w))return w;if(/(xes|ches|shes|sses)$/.test(w))return w.slice(0,-2);return w.replace(/s$/,'')}).join(' ')};
 PK.pool=function(seg,group){
  var list=PK.E.filter(function(e){return e.g===seg&&(seg!=='plant'||!group||!e.seg||!e.seg.length||e.seg.indexOf(group)>=0)});
  if(seg!=='plant')return list;
  var gen=list.filter(function(e){return !e.seg||!e.seg.length}).map(function(e){return sing(e.n)});
  return list.filter(function(e){if(!e.seg||!e.seg.length)return true;var k=sing(e.n);return !gen.some(function(g){return (' '+g+' ').indexOf(' '+k+' ')>=0})});
 };
 PK.match=function(seg,ticked,opt){
  opt=opt||{};var out=[],set={};ticked.forEach(function(t){set[t]=1});
  if(!ticked.length)return out;
  PK.pool(seg,opt.crop).forEach(function(e){
   var hit=0,keyHit=0,hits=[],top=0;
   e.st.forEach(function(t){if(set[t]){hit+=e.sw[t];hits.push(t);if(e.sw[t]>=2)keyHit++;if(e.sw[t]>top)top=e.sw[t]}});
   if(!hit)return;
   var cover=hit/e.sum,explain=hits.length/ticked.length;
   /* coverage of the sheet, how much of what was ticked it explains, and a bonus when a hallmark sign (weight 4 or 5) is ticked */
   var score=0.5*cover+0.4*explain+0.04*keyHit+(top>=4?0.08*(top-3):0);
   out.push({e:e,score:score,hits:hits,cover:cover,explain:explain});
  });
  out.sort(function(a,b){return b.score-a.score||b.e.l-a.e.l});
  return out;
 };
 PK.band=function(r){return r.score>=0.7&&r.hits.length>=3?'strong':r.score>=0.45?'likely':'possible'};
 if(typeof module!=='undefined'&&module.exports)module.exports=PK;
})(typeof window!=='undefined'?window:globalThis);
