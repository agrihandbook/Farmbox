/* Weather Compass: calculations. Plain functions, no page access, so they can be tested alone. */
(function(root){
 var WC=root.WC=root.WC||{};
 var R2=function(v,d){if(v==null||!isFinite(v))return null;var m=Math.pow(10,d==null?1:d);return Math.round(v*m)/m};
 var mean=function(a){a=a.filter(function(v){return v!=null&&isFinite(v)});return a.length?a.reduce(function(s,v){return s+v},0)/a.length:null};
 var sum=function(a){return a.reduce(function(s,v){return s+(v==null||!isFinite(v)?0:v)},0)};
 var max=function(a){a=a.filter(function(v){return v!=null&&isFinite(v)});return a.length?Math.max.apply(null,a):null};
 var min=function(a){a=a.filter(function(v){return v!=null&&isFinite(v)});return a.length?Math.min.apply(null,a):null};
 WC.mean=mean;WC.sum=sum;WC.max=max;WC.min=min;WC.round=R2;

 /* ---- dates (all as YYYY-MM-DD strings, arithmetic in UTC so daylight saving never shifts a day) ---- */
 WC.addDays=function(s,n){var d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 WC.diffDays=function(a,b){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5)};
 WC.doy=function(s){var d=new Date(s+'T00:00:00Z'),y=d.getUTCFullYear(),n=Math.round((d-Date.UTC(y,0,1))/864e5)+1,leap=(y%4===0&&y%100!==0)||y%400===0;return leap&&n>59?n-1:n};
 WC.dateRange=function(a,b){var o=[],n=WC.diffDays(a,b);for(var i=0;i<=n;i++)o.push(WC.addDays(a,i));return o};
 WC.localToday=function(tzHours){return new Date(Date.now()+tzHours*36e5).toISOString().slice(0,10)};
 WC.MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 WC.monthOf=function(s){return +s.slice(5,7)-1};

 /* ---- humidity, vapour pressure deficit ---- */
 WC.esat=function(t){return 0.6108*Math.exp(17.27*t/(t+237.3))};              /* kPa */
 WC.vpd=function(t,rh){return t==null||rh==null?null:WC.esat(t)*(1-rh/100)};      /* kPa */
 WC.vpdFromDew=function(t,dew){return t==null||dew==null?null:Math.max(0,WC.esat(t)-WC.esat(dew))};
 WC.dewPoint=function(t,rh){var a=17.27,b=237.3,g=Math.log(Math.max(rh,1)/100)+a*t/(b+t);return b*g/(a-g)};

 /* ---- light: W/m2 of sunshine to the units growers use ---- */
 WC.kLux=function(w){return w==null?null:w*0.110};                 /* about 110 lux per W/m2 of global radiation */
 WC.ppfd=function(w){return w==null?null:w*2.06};                  /* umol m-2 s-1: 45 percent is PAR, 4.57 umol per J */
 WC.dli=function(mjDay){return mjDay==null?null:mjDay*2.06};       /* mol m-2 day-1 */

 /* ---- reference evapotranspiration, FAO-56 Penman-Monteith, daily, mm ---- */
 WC.ra=function(latDeg,doy){
  var phi=latDeg*Math.PI/180,dr=1+0.033*Math.cos(2*Math.PI/365*doy),dec=0.409*Math.sin(2*Math.PI/365*doy-1.39);
  var x=-Math.tan(phi)*Math.tan(dec),ws=Math.acos(Math.max(-1,Math.min(1,x)));
  return 24*60/Math.PI*0.082*dr*(ws*Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.sin(ws));
 };
 WC.et0=function(d,lat,elev){
  if(d.tmax==null||d.tmin==null||d.rad==null)return null;
  var tm=(d.tmax+d.tmin)/2,u10=d.wind10!=null?d.wind10:(d.wind2!=null?d.wind2/0.748:2),u2=d.wind2!=null?d.wind2:u10*0.748;
  elev=elev||0;
  var P=101.3*Math.pow((293-0.0065*elev)/293,5.26),gam=0.000665*P;
  var es=(WC.esat(d.tmax)+WC.esat(d.tmin))/2;
  var ea=d.dew!=null?WC.esat(d.dew):(d.rh!=null?es*d.rh/100:es*0.6);
  var delta=4098*WC.esat(tm)/Math.pow(tm+237.3,2);
  var doy=WC.doy(d.date),ra=WC.ra(lat,doy),rso=(0.75+2e-5*elev)*ra;
  var rns=0.77*d.rad,sig=4.903e-9;
  var rel=rso>0?Math.min(1,Math.max(0.3,d.rad/rso)):0.5;
  var rnl=sig*(Math.pow(d.tmax+273.16,4)+Math.pow(d.tmin+273.16,4))/2*(0.34-0.14*Math.sqrt(Math.max(ea,0)))*(1.35*rel-0.35);
  var rn=rns-rnl;
  var num=0.408*delta*rn+gam*900/(tm+273)*u2*(es-ea),den=delta+gam*(1+0.34*u2);
  return Math.max(0,num/den);
 };

 /* ---- growing degree days ---- */
 WC.gdd=function(tmax,tmin,base,cap){var hi=Math.min(tmax,cap==null?30:cap),lo=Math.max(tmin,base);return Math.max(0,(hi+lo)/2-base)};


 /* ---- height correction: gridded data describe the average height of a 50 km cell, the farm may be much higher or lower ----
    temperature falls about 6.5 C per km, dew point about 2 C per km; humidity is recomputed from the two */
 WC.lapse=function(dz){return {dT:-0.0065*dz,dD:-0.002*dz}};
 WC.adjustDay=function(d,dz){
  if(!dz||Math.abs(dz)<50)return d;var l=WC.lapse(dz),o={};for(var k in d)o[k]=d[k];
  ['tmax','tmin','tmean','txlo','txhi','tnlo','tnhi','tSkin'].forEach(function(k){if(o[k]!=null)o[k]=R2(o[k]+l.dT)});
  if(o.dew!=null){o.dew=R2(o.dew+l.dD);if(o.tmean!=null)o.rh=R2(Math.min(100,100*WC.esat(o.dew)/WC.esat(o.tmean)),0)}
  if(o.pres!=null)o.pres=R2(o.pres*Math.exp(-dz/8400),1);
  return o;
 };
 WC.adjustClimate=function(C,dz){
  if(!dz||Math.abs(dz)<50||!C)return C;var l=WC.lapse(dz),o=JSON.parse(JSON.stringify(C));
  var rhOf=function(rh,tm){var dew=WC.dewPoint(tm,rh)+l.dD;return Math.min(100,Math.round(100*WC.esat(dew)/WC.esat(tm+l.dT)))};
  o.monthly.forEach(function(m){
   var tm=m.tmean;['tmax','tmin','tmean','txHot','tnCold','txAbs','tnAbs','dew','tSkin'].forEach(function(k){if(m[k]!=null)m[k]=R2(m[k]+(k==='dew'?l.dD:l.dT))});
   if(m.rh!=null&&tm!=null)m.rh=rhOf(m.rh,tm);
   /* day counts shift with the temperature: recount from the shifted mean and a typical spread */
   var sd=3;var cnt=function(mean,thr,above,days){var z=(thr-mean)/sd,p=0.5*(1+erf(z/Math.SQRT2));return R2((above?1-p:p)*days,1)};
   var dm=30;m.hot35=cnt(m.tmax,35,true,dm);m.hot40=cnt(m.tmax,40,true,dm);m.cool10=cnt(m.tmin,10,false,dm);m.near0=cnt(m.tmin,4,false,dm);
  });
  var L=o.doy;for(var i=0;i<365;i++){
   var tm=(L.tx[i]+L.tn[i])/2;
   if(L.rh[i]!=null&&tm!=null)L.rh[i]=rhOf(L.rh[i],tm);
   ['tx','tn','txlo','txhi','tnlo','tnhi'].forEach(function(k){if(L[k][i]!=null)L[k][i]=R2(L[k][i]+l.dT)});
  }
  o.elevationShift=dz;return o;
 };
 function erf(x){var s=x<0?-1:1;x=Math.abs(x);var t=1/(1+0.3275911*x),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);return s*y}

 /* ---- day records ----
    Every day, whatever its source, is turned into the same shape:
    {date,src,tmax,tmin,tmean,rh,dew,wind10,wind10max,rain,rad,cloud,soilWet}   src: observed | forecast | typical */
 WC.fromPower=function(p){return {date:p.date,src:'observed',tmax:p.tmax,tmin:p.tmin,tmean:p.tmean,rh:p.rh,dew:p.dew,wind10:p.wind10,wind10max:p.wind10max,wind2:p.wind2,rain:p.rain,rad:p.rad,cloud:null,soilWet:p.soilWet,tSkin:p.tSkin}};
 WC.fromForecast=function(f){return {date:f.date,src:'forecast',tmax:f.tmax,tmin:f.tmin,tmean:f.tmean,rh:f.rh,dew:f.dew,wind10:f.wind10,wind10max:f.wind10max,rain:f.rain,rad:f.rad,cloud:f.cloud,uvMax:f.uvMax,humidHours:f.humidHours,partial:f.hours<20}};
 WC.fromClimate=function(date,doy){
  var i=WC.doy(date)-1,L=doy;
  return {date:date,src:'typical',tmax:L.tx[i],tmin:L.tn[i],tmean:R2((L.tx[i]+L.tn[i])/2),rh:L.rh[i],dew:null,wind10:L.w[i],wind10max:null,rain:L.rn[i],rainProb:L.rp[i],rad:L.rd[i],cloud:null,soilWet:null,
   txlo:L.txlo[i],txhi:L.txhi[i],tnlo:L.tnlo[i],tnhi:L.tnhi[i]};
 };
 /* Build a day list for any range: observed where NASA data exists, forecast for the next days, otherwise typical for the date. */
 WC.buildRange=function(start,end,src){
  var out=[],obs={},fc={};
  (src.history||[]).forEach(function(d){obs[d.date]=d});
  (src.forecast||[]).forEach(function(d){fc[d.date]=d});
  WC.dateRange(start,end).forEach(function(date){
   if(obs[date])out.push(WC.fromPower(obs[date]));
   else if(fc[date]&&!fc[date].partial&&fc[date].hours>=20)out.push(WC.fromForecast(fc[date]));
   else if(fc[date])out.push(WC.fromForecast(fc[date]));
   else if(src.doy)out.push(WC.fromClimate(date,src.doy));
  });
  return out;
 };
 WC.fillET0=function(days,lat,elev){days.forEach(function(d){d.et0=R2(WC.et0(d,lat,elev),1);d.vpd=d.dew!=null?R2(WC.vpdFromDew(d.tmean,d.dew),2):(d.rh!=null&&d.tmean!=null?R2(WC.vpd(d.tmean,d.rh),2):null);d.dli=R2(WC.dli(d.rad),1)});return days};

 /* ---- summary of a day list ---- */
 WC.summarize=function(days,opt){
  opt=opt||{};var base=opt.gddBase==null?10:opt.gddBase;
  var n=days.length,c=function(f){return days.filter(f).length};
  var by={observed:c(function(d){return d.src==='observed'}),forecast:c(function(d){return d.src==='forecast'}),typical:c(function(d){return d.src==='typical'})};
  var s={
   n:n,by:by,
   tmax:R2(mean(days.map(function(d){return d.tmax}))),tmin:R2(mean(days.map(function(d){return d.tmin}))),tmean:R2(mean(days.map(function(d){return d.tmean}))),
   tmaxAbs:R2(max(days.map(function(d){return d.tmax}))),tminAbs:R2(min(days.map(function(d){return d.tmin}))),
   range:R2(mean(days.map(function(d){return d.tmax!=null&&d.tmin!=null?d.tmax-d.tmin:null}))),
   rh:R2(mean(days.map(function(d){return d.rh})),0),dew:R2(mean(days.map(function(d){return d.dew}))),vpd:R2(mean(days.map(function(d){return d.vpd})),2),
   wind10:R2(mean(days.map(function(d){return d.wind10}))),wind10max:R2(max(days.map(function(d){return d.wind10max}))),
   rain:R2(sum(days.map(function(d){return d.rain})),0),rainyDays:R2(sum(days.map(function(d){return d.rain!=null?(d.src==='typical'?(d.rainProb||0)/100:(d.rain>=1?1:0)):0})),0),
   rad:R2(mean(days.map(function(d){return d.rad}))),dli:R2(mean(days.map(function(d){return d.dli}))),et0:R2(sum(days.map(function(d){return d.et0})),0),
   soilWet:R2(mean(days.map(function(d){return d.soilWet})),2),
   gdd:R2(sum(days.map(function(d){return d.tmax!=null&&d.tmin!=null?WC.gdd(d.tmax,d.tmin,base):0})),0),
   hot35:c(function(d){return d.tmax!=null&&d.tmax>=35}),hot40:c(function(d){return d.tmax!=null&&d.tmax>=40}),
   cold10:c(function(d){return d.tmin!=null&&d.tmin<=10}),near0:c(function(d){return d.tmin!=null&&d.tmin<=4}),
   humid85:c(function(d){return d.rh!=null&&d.rh>=85}),dry30:c(function(d){return d.rh!=null&&d.rh<=30}),
   windy10:c(function(d){return d.wind10max!=null&&d.wind10max>=10}),heavyRain:c(function(d){return d.rain!=null&&d.rain>=50})
  };
  s.balance=s.rain!=null&&s.et0!=null?R2(s.rain-s.et0,0):null;
  return s;
 };

 /* ---- plain-language reading of each parameter: [level, text], level 0 good, 1 watch, 2 act ---- */
 WC.read={
  temp:function(tmax,tmin){
   if(tmax==null)return null;
   if(tmax>=40)return [2,'Extreme heat. Most crops stop growing and flowers and young fruit drop. Shade, irrigate in the evening and avoid spraying in the heat.'];
   if(tmax>=35)return [1,'Hot. Pollen turns sterile in many crops (tomato, chilli, beans, rice at flowering). Keep the soil moist and the canopy cool.'];
   if(tmin!=null&&tmin<=2)return [2,'Frost risk. Frost-tender crops (tomato, chilli, banana, papaya) can be killed. Cover or irrigate before the night.'];
   if(tmin!=null&&tmin<=10)return [1,'Cool nights. Growth slows, and fruit set suffers in warm-season crops. Low tunnels or mulch help.'];
   if(tmax<=15)return [1,'Cold days. Warm-season crops hardly grow; leafy and cool-season crops are fine.'];
   return [0,'Comfortable for most crops.'];
  },
  rh:function(rh,t){
   if(rh==null)return null;
   if(rh>=90)return [2,'Very humid. Leaf wetness lasts long, so blights, mildews and rots spread fast. Improve airflow and avoid evening irrigation.'];
   if(rh>=80)return [1,'Humid. Disease pressure rises, especially in tomato, potato, grape and cucurbits.'];
   if(rh<=30)return [1,'Very dry air. Plants lose water fast and flowers and pollen dry out. Mulch and irrigate more often.'];
   return [0,'A good range for most crops (40 to 75 percent).'];
  },
  vpd:function(v){
   if(v==null)return null;
   if(v<0.4)return [1,'Very low vapour pressure deficit: plants hardly transpire, nutrient flow slows and moulds thrive.'];
   if(v>2.0)return [2,'High vapour pressure deficit: stomata close to save water, growth stalls and leaf edges scorch.'];
   if(v>1.5)return [1,'Rather dry air: watch water supply, especially in polyhouses.'];
   return [0,'In the comfortable band (0.4 to 1.5 kPa); the best growth is at about 0.8 to 1.2.'];
  },
  light:function(w,mj){
   var x=mj!=null?mj:null;
   if(x!=null){
    if(x<8)return [2,'Dull. Very low light slows photosynthesis; fruit crops give small, late yields and diseases rise.'];
    if(x<14)return [1,'Moderate to low light. Fine for leafy and cool-season crops, a limit for fruiting vegetables.'];
    if(x>26)return [1,'Intense sunshine. Heat and sunscald are possible on fruit; shade nets help in a polyhouse.'];
    return [0,'Good light for most crops.'];
   }
   return null;
  },
  wind:function(v,g){
   var x=g!=null?g:v;if(x==null)return null;
   if(x>=17)return [2,'Storm-force wind (over 60 km/h). Tall crops lodge, banana and papaya fall, polyhouse film can tear. Secure structures.'];
   if(x>=10)return [1,'Strong wind (over 36 km/h). It dries leaves, damages flowers and tall crops, and strains polyhouse vents and film.'];
   if(x<=1)return [1,'Almost still air. Humidity builds up around the crop and disease rises; ventilate a polyhouse.'];
   return [0,'Light to moderate wind: good for pollination and for drying leaves.'];
  },
  rain:function(mm,days){
   if(mm==null)return null;
   if(days!=null&&days>=3&&mm/days>=30)return [2,'Very heavy rain. Waterlogging, root rot and washed-out fertiliser. Open the drains.'];
   if(mm>=50)return [2,'Heavy rain: waterlogging and erosion risk.'];
   if(mm>=10)return [1,'Good rain. Skip irrigation and hold back sprays and fertiliser until it dries.'];
   return [0,'Little or no rain.'];
  }
 };

 /* ---- polyhouse and shade-net reading from a summary ---- */
 WC.polyhouse=function(s,ctx){
  ctx=ctx||{};var out=[],add=function(id,title,level,text){out.push({id:id,title:title,level:level,text:text})};
  if(s.tmax!=null){
   if(s.tmax>=36||s.hot35>=Math.max(3,s.n*0.3))add('cool','Cooling',2,'Mean daily maximum '+s.tmax+' \u00b0C'+(s.hot35?' with '+s.hot35+' day'+(s.hot35>1?'s':'')+' at 35 \u00b0C or more':'')+'. Open ridge and side vents fully, use 35 to 50 percent shade net, and add fan-and-pad or fogging where the air is dry. A closed polyhouse would be 5 to 10 \u00b0C hotter than outside.');
   else if(s.tmax>=31)add('cool','Cooling',1,'Warm days ('+s.tmax+' \u00b0C). Keep roof and side vents open from morning and use shade net in the brightest hours.');
   else add('cool','Cooling',0,'Daytime heat is manageable ('+s.tmax+' \u00b0C). Natural ventilation is enough.');
  }
  if(s.tmin!=null){
   if(s.tminAbs!=null&&s.tminAbs<=2)add('heat','Heating and frost',2,'Nights fall to '+s.tminAbs+' \u00b0C. Close vents at dusk, use double film or an inner low tunnel, and keep heating ready for frost-tender crops.');
   else if(s.tmin<=12)add('heat','Heating and frost',1,'Cool nights ('+s.tmin+' \u00b0C on average). Close vents before sunset to hold the day\u2019s heat; an inner tunnel gains 2 to 4 \u00b0C.');
   else add('heat','Heating and frost',0,'Nights stay mild ('+s.tmin+' \u00b0C). No heating needed.');
  }
  if(s.rh!=null){
   if(s.rh>=85||s.humid85>=Math.max(3,s.n*0.4))add('hum','Humidity and condensation',2,'Air is humid ('+s.rh+' percent). Dew drips on leaves at night and disease spreads. Ventilate at dawn, space plants wider, and water by drip rather than overhead.');
   else if(s.rh<=35)add('hum','Humidity and condensation',1,'Dry air ('+s.rh+' percent). Use misting or fogging in the hottest hours and keep the floor wet or mulched.');
   else add('hum','Humidity and condensation',0,'Humidity ('+s.rh+' percent) is in a good range.');
  }
  if(s.dli!=null){
   if(s.rad>=22)add('light','Light and shading',1,'Very bright ('+s.rad+' MJ per m\u00b2 a day, about '+Math.round(s.dli)+' mol outside). Inside a clear film it is still about '+Math.round(s.dli*0.75)+' mol: use shade net on light-sensitive crops such as lettuce, capsicum and flowers.');
   else if(s.rad<12)add('light','Light and shading',1,'Low light ('+s.rad+' MJ per m\u00b2 a day). Use clean, new, clear film, keep the roof washed, avoid shade nets, and prune for light.');
   else add('light','Light and shading',0,'Light is good ('+s.rad+' MJ per m\u00b2 a day). Shade net is only needed for the hottest hours.');
  }
  if(s.wind10max!=null){
   if(s.wind10max>=17)add('wind','Wind load on the structure',2,'Gusts to '+s.wind10max+' m/s ('+Math.round(s.wind10max*3.6)+' km/h). Close roof vents, drop or tie down side screens and check foundation anchors and film clamps before the wind arrives. Structures must be built to the local design wind speed.');
   else if(s.wind10max>=10)add('wind','Wind load on the structure',1,'Winds to '+s.wind10max+' m/s ('+Math.round(s.wind10max*3.6)+' km/h). Keep vents partly closed on the windward side and check that film is tight, since flapping film wears out fast.');
   else add('wind','Wind load on the structure',0,'Winds stay below '+Math.round(Math.max(s.wind10max,5)*3.6)+' km/h. Normal operation.');
  }
  if(s.rain!=null){
   if(s.heavyRain>0||s.rain/Math.max(1,s.n)>=15)add('rain','Rain and drainage',2,'Heavy rain expected or recorded ('+s.rain+' mm). Check gutters and drains around the structure and keep the floor higher than the surroundings.');
   else if(s.rain>=20)add('rain','Rain and drainage',1,'Some rain ('+s.rain+' mm). Clear gutters; rain on the roof does not wet the crop but raises humidity.');
   else add('rain','Rain and drainage',0,'Little rain; irrigation provides all the water. Plan about '+(s.et0!=null?Math.round(s.et0*0.8):'?')+' mm of crop water over this period.');
  }
  return out;
 };

 if(typeof module!=='undefined'&&module.exports)module.exports=WC;
})(typeof window!=='undefined'?window:globalThis);
