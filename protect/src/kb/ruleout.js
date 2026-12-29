/* Dangerous look-alikes. When a result names one of the common problems on the right, and the dangerous one on the left
   is not already in the top three, the app shows it as "also rule out" with the signs that would tell them apart.
   This does not depend on the AI reader, so a missed serious disease is still put in front of the farmer. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.RULEOUT={
  cattle:{lsd:'mange ringworm lice teatpox myiasis pinkeye',fmd:'footrot laminitis teatpox indigestion choke',hs:'calfpneumonia poison heatstroke snakebite',anthrax:'hs blackleg poison snakebite heatstroke',rabies:'choke poison tetanus',brucellosis:'retained repeat lepto',theileriosis:'anaplasmosis surra worms'},
  smallrum:{ppr:'pneumonia orf kiddiarrhoea coccidiosis haemonchus',goatpox:'orf mange',ccpp:'pneumonia'},
  poultry:{ai:'ranikhet cholera heat coryza crd',ranikhet:'crd ib coryza ecoli heat botulism marek'},
  pig:{asf:'csf erysipelas heat pneumonia pigscour',csf:'erysipelas pneumonia pigscour'},
  fish:{wssv:'ahpnd wfs blackgill',eus:'aeromonas argulus'},
  bee:{afb:'efb tsb chalk'},
  plant:{tuta:'leafminer thrips mites phyto leafspot hail snail g_fruit_borer'}
 };
 PK.ruleOut=function(seg,topIds,group){
  var allowed=null;if(seg==='plant'){allowed={};PK.pool('plant',group||'').forEach(function(e){allowed[e.id]=1})}
  var R=PK.RULEOUT[seg]||{},out=[];
  Object.keys(R).forEach(function(d){
   if(topIds.indexOf(d)>=0)return;
   var like=R[d].split(' '),hit=topIds.filter(function(i){return like.indexOf(i)>=0});
   if(allowed&&!allowed[d])return;
   if(hit.length&&PK.byId[seg+':'+d])out.push({e:PK.byId[seg+':'+d],because:hit});
  });
  return out.slice(0,2);
 };
})();
