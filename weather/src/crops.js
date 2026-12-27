/* Weather Compass: crop weather needs and the suitability engine.
   DRAFT planning ranges from general package-of-practice knowledge (ICAR, state agricultural universities and the
   FAO EcoCrop database). They are indicative, not a recommendation for a specific field. Review before relying on them.
   Fields: cyc days from planting to end of harvest (perennials: 365); tb base temperature for growing degree days;
   opt best mean daily temperature range; tmin nights colder than this hurt; tmax days hotter than this hurt;
   frost 1 = damaged by frost; rain mm wanted over the cycle (a year for perennials) from rain or irrigation;
   rad lowest useful mean daily sunshine in MJ per m2; rhMax mean humidity above which disease rises; wind 2 = easily damaged;
   poly 0 not worth protecting, 1 possible, 2 well suited; chill months at or below 10 C needed; dry 1 = needs dry weather at flowering or harvest */
(function(root){
 var WC=root.WC=root.WC||{};
 function C(n,g,cyc,tb,opt,tmin,tmax,frost,rain,rad,rhMax,wind,poly,extra,desc,tip){
  var o={n:n,g:g,cyc:cyc,per:cyc>=365?1:0,tb:tb,opt:opt,tmin:tmin,tmax:tmax,frost:frost,rain:rain,rad:rad,rhMax:rhMax,wind:wind,poly:poly,desc:desc,tip:tip||''};
  for(var k in extra||{})o[k]=extra[k];return o;
 }
 var G={cer:'Cereal',pul:'Pulse',oil:'Oilseed',fib:'Fibre and sugar',veg:'Vegetable',fru:'Fruit',pla:'Plantation and spice',flo:'Flower',med:'Medicinal and aromatic',fod:'Fodder'};
 WC.CROPGROUPS=G;
 WC.CROPS=[
  /* cereals and millets */
  C('Rice (paddy)',G.cer,120,10,[22,32],15,35,1,[1000,2000],12,85,1,0,{},'A warm, wet-season cereal grown in standing water; flowering fails when nights fall below 15 \u00b0C or days pass 35 \u00b0C.','Keep water 2 to 5 cm deep; avoid flowering in the hottest fortnight.'),
  C('Wheat',G.cer,130,5,[12,22],2,32,0,[250,600],12,75,1,0,{},'A cool-season cereal. It needs a cool growing period and warm, dry grain filling; heat above 32 \u00b0C at grain filling cuts yield.','Sow early enough that grain filling ends before the hot spell.'),
  C('Maize',G.cer,110,10,[21,30],10,35,1,[500,900],14,80,1,0,{},'A warm-season cereal that likes full sun; silking is the sensitive stage and fails in heat above 35 \u00b0C or drought.'),
  C('Sorghum (jowar)',G.cer,110,10,[25,32],12,38,1,[400,700],14,80,0,0,{},'A hardy warm-season cereal that copes with heat and dry spells better than maize.'),
  C('Pearl millet (bajra)',G.cer,85,12,[25,35],15,42,1,[300,500],15,75,0,0,{},'One of the most heat- and drought-tolerant cereals; suited to hot, dry places with 300 to 500 mm of rain.'),
  C('Finger millet (ragi)',G.cer,110,10,[20,30],10,35,1,[500,900],13,80,0,0,{},'A hardy millet for moderate rain and warm days; does well on poorer soils.'),
  C('Barley',G.cer,120,4,[12,22],0,30,0,[300,600],12,75,1,0,{},'A cool-season cereal that tolerates cold and some dryness; ripens before wheat.'),
  /* pulses */
  C('Chickpea (gram)',G.pul,110,5,[15,25],4,35,0,[300,600],13,70,1,0,{dry:1},'A cool, dry-season pulse. Rain or high humidity at flowering causes blight and flower drop; heat above 35 \u00b0C at pod filling cuts yield.'),
  C('Pigeonpea (tur)',G.pul,160,12,[20,30],10,38,1,[600,1000],14,80,1,0,{},'A long-duration, deep-rooted pulse for warm places with 600 to 1000 mm of rain.'),
  C('Green gram (moong)',G.pul,70,10,[25,35],12,40,1,[400,600],14,80,0,0,{},'A short, warm-season pulse that fits gaps between crops; heavy rain at maturity spoils pods.'),
  C('Black gram (urd)',G.pul,75,10,[25,35],12,40,1,[400,650],14,80,0,0,{},'A short, warm-season pulse similar to green gram, a little more tolerant of moisture.'),
  C('Lentil (masoor)',G.pul,110,5,[14,23],2,30,0,[300,500],12,70,1,0,{dry:1},'A cool-season pulse that needs cool weather to grow and dry weather to ripen.'),
  /* oilseeds */
  C('Groundnut',G.oil,110,12,[25,30],15,38,1,[500,900],15,80,0,0,{},'A warm-season legume that needs well-spread rain and a dry spell for harvest.'),
  C('Mustard',G.oil,120,5,[14,24],2,30,0,[250,500],13,70,1,0,{},'A cool-season oilseed. Frost at flowering and aphids in humid weather are the main risks; heat above 30 \u00b0C shortens the crop.'),
  C('Soybean',G.oil,100,10,[20,30],12,35,1,[450,800],14,80,1,0,{},'A warm-season legume that needs well-distributed rain and moderate temperatures at pod filling.'),
  C('Sunflower',G.oil,100,6,[20,28],8,35,1,[400,700],16,75,1,0,{},'A sun-loving oilseed, adapted to many seasons if light is strong and the air is not humid at flowering.'),
  C('Sesame',G.oil,90,12,[25,35],15,40,1,[300,600],15,75,0,0,{},'A heat-loving oilseed that tolerates dry spells but not waterlogging.'),
  /* fibre and sugar */
  C('Cotton',G.fib,170,15,[25,32],15,38,1,[600,1000],16,75,1,0,{dry:1},'A long, warm-season crop that needs plenty of sun, and dry, sunny weather at boll opening; heat above 38 \u00b0C sheds bolls.'),
  C('Sugarcane',G.fib,330,15,[25,33],15,40,1,[1100,1800],17,85,1,0,{},'A tall, long-duration crop needing warmth, strong sun and a lot of water; frost kills it and growth stops below 15 \u00b0C.'),
  C('Jute',G.fib,120,15,[24,35],18,38,1,[1000,1800],14,90,0,0,{},'A fibre crop of hot, humid, high-rain regions.'),
  /* vegetables */
  C('Tomato',G.veg,120,10,[18,27],10,34,1,[400,800],14,80,1,2,{},'A warm-season vegetable. Fruit set fails when nights fall below 10 \u00b0C or days pass 34 \u00b0C, and humid weather brings blights.','Choose a heat-tolerant hybrid for hot months and stake plants for airflow.'),
  C('Chilli',G.veg,150,12,[20,30],12,35,1,[600,1250],14,80,1,1,{},'A warm-season vegetable that flowers well at 20 to 30 \u00b0C and drops flowers in heat above 35 \u00b0C.'),
  C('Capsicum (bell pepper)',G.veg,150,12,[18,28],12,33,1,[600,1000],14,80,1,2,{},'A cool-warm vegetable that is sensitive to heat above 33 \u00b0C; it is usually best under shade net or a polyhouse in the plains.'),
  C('Brinjal (eggplant)',G.veg,150,12,[22,32],12,36,1,[500,900],14,80,1,0,{},'A warm-season vegetable that tolerates heat better than tomato but stops growing in cool weather.'),
  C('Okra (bhindi)',G.veg,100,15,[25,35],15,40,1,[400,700],14,85,1,0,{},'A heat-loving vegetable that grows fast in summer and the rainy season.'),
  C('Cucumber',G.veg,80,12,[20,30],12,34,1,[400,700],14,80,1,2,{},'A quick warm-season vegetable that likes warmth with plenty of water; downy mildew spreads in humid weather.'),
  C('Bottle gourd',G.veg,120,14,[24,32],14,38,1,[500,900],14,85,1,0,{},'A warm, humid-weather vine suited to summer and rainy-season planting.'),
  C('Bitter gourd',G.veg,120,15,[24,33],15,38,1,[500,900],14,85,1,0,{},'A warm-season vine that thrives in warm, humid weather.'),
  C('Pumpkin',G.veg,120,12,[20,30],12,36,1,[400,800],15,80,1,0,{},'A warm-season vine that needs space, sun and moderate water.'),
  C('Watermelon',G.veg,90,14,[24,32],14,37,1,[300,500],16,65,1,0,{},'A hot, sunny, dry-air crop; wet or humid weather brings vine diseases and weak sweetness.'),
  C('Muskmelon',G.veg,90,14,[24,32],14,38,1,[300,500],16,65,1,0,{},'A hot, sunny, dry-air crop like watermelon.'),
  C('Cabbage',G.veg,100,4,[15,22],-2,28,0,[350,600],11,85,1,0,{},'A cool-season vegetable. It heads poorly above 28 \u00b0C and tolerates light frost.'),
  C('Cauliflower',G.veg,100,5,[15,20],2,27,0,[350,600],11,85,1,0,{},'A fussy cool-season vegetable that makes curds only in a narrow temperature band, by variety.'),
  C('Broccoli',G.veg,90,4,[15,20],0,27,0,[300,500],11,85,1,0,{},'A cool-season vegetable; heads form well at 15 to 20 \u00b0C.'),
  C('Carrot',G.veg,100,4,[15,21],2,28,0,[300,500],11,80,0,0,{},'A cool-season root crop; roots colour and shape best at 15 to 21 \u00b0C.'),
  C('Radish',G.veg,45,4,[10,20],0,28,0,[200,400],10,80,0,0,{},'A quick cool-season root vegetable.'),
  C('Beetroot',G.veg,70,5,[15,22],2,28,0,[300,500],11,80,0,0,{},'A cool-season root crop that tolerates some heat.'),
  C('Onion',G.veg,130,7,[15,25],5,35,0,[350,700],14,70,1,0,{dry:1},'A cool-season bulb crop that needs dry, warm weather to cure; rain at harvest causes rots.'),
  C('Garlic',G.veg,140,0,[12,24],0,30,0,[300,500],12,70,1,0,{dry:1},'A cool-season bulb crop needing cool weather to grow and dry weather to cure.'),
  C('Potato',G.veg,100,7,[15,20],3,28,1,[400,700],12,85,1,0,{},'A cool-season tuber crop. Tubers form best at 15 to 20 \u00b0C and hardly form above 28 \u00b0C; late blight spreads in cool, humid weather.'),
  C('Sweet potato',G.veg,120,12,[22,30],12,35,1,[500,900],14,80,0,0,{},'A warm-season tuber crop that is tolerant of heat and dry spells.'),
  C('Peas',G.veg,100,4,[10,20],-2,27,0,[300,500],11,80,0,0,{},'A cool-season legume vegetable; heat above 27 \u00b0C ends flowering.'),
  C('French bean',G.veg,70,10,[16,27],8,32,1,[300,500],12,80,0,0,{},'A moderate-temperature legume vegetable; flowers drop in heat.'),
  C('Spinach',G.veg,45,4,[10,22],-4,28,0,[200,400],10,80,0,0,{},'A cool-season leafy vegetable that bolts in heat.'),
  C('Coriander',G.veg,50,5,[15,25],4,30,0,[200,400],10,75,0,0,{},'A cool-season herb that bolts quickly in heat.'),
  C('Lettuce',G.veg,60,4,[12,20],0,26,0,[200,400],10,80,0,2,{},'A cool-season leafy crop that bolts and turns bitter above 26 \u00b0C; best in a cool season or a cooled protected house.'),
  C('Amaranthus (leafy)',G.veg,45,12,[22,32],12,38,1,[250,500],12,85,0,0,{},'A quick warm-season leafy vegetable that tolerates heat and humidity.'),
  /* fruits */
  C('Mango',G.fru,365,10,[24,30],10,42,1,[750,2500],16,85,2,0,{dry:1},'A tropical tree. It needs a dry, cool-to-warm spell to flower, and rain or fog at flowering brings anthracnose and poor fruit set.'),
  C('Banana',G.fru,365,12,[24,32],12,38,1,[1200,2200],14,90,2,1,{rhMin:55,},'A tropical fruit that needs warmth and a lot of water; growth stops below about 15 \u00b0C and wind tears the leaves and topples bunches.','Plant windbreaks and prop bunches in windy places.'),
  C('Papaya',G.fru,365,12,[22,30],12,38,1,[1000,1800],14,85,2,1,{},'A fast tropical fruit that dies in frost and in waterlogging.'),
  C('Guava',G.fru,365,10,[23,30],5,42,1,[1000,2000],14,85,1,0,{},'A hardy fruit tree that tolerates heat, dry spells and light cold.'),
  C('Sapota (chikoo)',G.fru,365,12,[24,32],10,40,1,[1000,2000],14,85,1,0,{},'A warm, humid-region fruit tree that dislikes cold.'),
  C('Pomegranate',G.fru,365,12,[25,35],5,42,1,[500,800],16,65,1,0,{dry:1},'A dry-region fruit that likes hot days and dry weather at fruiting; humid or rainy fruiting causes spots and cracking.'),
  C('Citrus (orange, lime, mandarin)',G.fru,365,10,[20,30],4,38,1,[900,1500],15,80,1,0,{},'A subtropical fruit tree that needs mild winters and enough water; frost damages leaves and fruit.'),
  C('Grape',G.fru,365,10,[20,30],5,38,1,[500,900],16,65,1,0,{dry:1},'A fruit vine for dry, sunny weather during ripening; humidity and rain bring mildews and rot.'),
  C('Apple',G.fru,365,5,[14,24],-5,30,0,[800,1200],14,80,1,0,{chill:2,dorm:1},'A temperate fruit tree that needs a cold winter (about two or more months at or below 10 \u00b0C) to flower and cool summers.'),
  C('Strawberry',G.fru,240,5,[15,25],0,30,0,[400,700],12,75,0,2,{},'A cool-season fruit; it fruits best at 15 to 25 \u00b0C and suffers above 30 \u00b0C.'),
  C('Pineapple',G.fru,365,12,[22,32],12,36,1,[1000,1500],14,85,0,0,{rhMin:55,},'A tropical fruit for warm places with steady rain.'),
  C('Avocado',G.fru,365,8,[20,28],5,35,1,[1000,1800],14,80,1,0,{},'A subtropical fruit tree that dislikes frost and waterlogging.'),
  C('Jackfruit',G.fru,365,10,[22,32],10,40,1,[1000,2000],14,90,1,0,{rhMin:60,},'A tropical tree for warm, humid places.'),
  C('Dragon fruit',G.fru,365,12,[22,32],8,38,1,[500,1000],15,80,0,0,{},'A cactus fruit that tolerates heat and dry spells but not frost or waterlogging.'),
  /* plantation and spices */
  C('Coconut',G.pla,365,15,[25,32],15,38,1,[1000,2500],16,90,0,0,{rhMin:60,},'A palm of warm, humid coasts that needs steady water and sunshine all year.'),
  C('Arecanut',G.pla,365,15,[22,32],12,38,1,[1500,3000],13,90,1,0,{rhMin:70,},'A palm of warm, very humid regions with plenty of rain.'),
  C('Coffee (arabica)',G.pla,365,10,[15,24],8,30,1,[1200,2000],11,85,1,0,{rhMin:65,},'A shade-grown crop of cool highlands; frost and heat above 30 \u00b0C both harm it.'),
  C('Tea',G.pla,365,10,[18,28],10,32,1,[1500,3000],11,90,1,0,{rhMin:75,},'A crop of cool, misty, very wet highlands with acidic soil.'),
  C('Rubber',G.pla,365,18,[25,30],15,36,1,[2000,3000],14,90,1,0,{rhMin:70,},'A tree of hot, rainy, humid regions.'),
  C('Black pepper',G.pla,365,12,[23,32],12,36,1,[2000,3000],14,92,1,0,{rhMin:75,},'A shade-loving vine of warm, very wet and humid places.'),
  C('Cardamom',G.pla,365,10,[18,28],10,32,1,[1500,4000],10,92,1,0,{rhMin:75,},'A shade crop of cool, wet, humid hills.'),
  C('Turmeric',G.pla,240,12,[20,30],12,35,1,[1200,1800],14,85,0,0,{},'A warm, wet-season rhizome crop that tolerates some shade.'),
  C('Ginger',G.pla,240,12,[20,30],12,35,1,[1500,3000],13,90,0,0,{rhMin:65,},'A warm, humid rhizome crop that likes shade and plenty of rain.'),
  C('Cashew',G.pla,365,12,[24,32],12,38,1,[800,2000],16,85,1,0,{dry:1},'A hardy coastal tree that needs a dry spell at flowering.'),
  /* flowers */
  C('Rose',G.flo,365,8,[15,26],5,32,0,[800,1200],14,80,1,2,{},'A flower crop that blooms best in mild weather, and is often grown protected for quality.'),
  C('Marigold',G.flo,120,10,[18,28],8,35,1,[400,700],14,80,1,0,{},'A hardy flower crop for most seasons; heavy rain damages blooms.'),
  C('Chrysanthemum',G.flo,150,8,[15,25],5,32,0,[400,700],12,80,1,1,{},'A flower crop whose flowering is tuned by day length and cool nights.'),
  C('Gerbera',G.flo,365,10,[18,25],10,30,1,[600,1000],14,75,0,2,{},'A protected-house flower for mild climates.'),
  C('Jasmine',G.flo,365,15,[25,35],15,40,1,[600,1000],14,80,0,0,{},'A warm-climate shrub flower that tolerates heat.'),
  /* medicinal and aromatic */
  C('Ashwagandha',G.med,150,12,[20,35],10,40,1,[600,750],15,65,0,0,{dry:1},'A dry-region medicinal root crop that dislikes wet soil.'),
  C('Lemongrass',G.med,365,15,[25,35],12,40,1,[1000,2500],15,85,0,0,{},'An aromatic grass of warm, wet regions with several cuts a year.'),
  C('Aloe vera',G.med,365,12,[20,35],5,42,1,[300,800],16,60,0,0,{},'A drought-hardy succulent that dislikes frost and waterlogging.'),
  C('Tulsi',G.med,120,12,[20,32],10,38,1,[400,800],14,80,0,0,{},'A hardy aromatic herb for warm weather.'),
  /* fodder */
  C('Napier grass',G.fod,365,15,[25,35],12,40,1,[1000,2000],15,90,0,0,{},'A tall perennial fodder grass for warm, wet places with several cuts a year.'),
  C('Berseem',G.fod,150,5,[15,25],2,32,0,[400,700],12,80,0,0,{},'A cool-season fodder legume.'),
  C('Lucerne (alfalfa)',G.fod,365,5,[15,28],-5,36,0,[600,1000],14,70,1,0,{dorm:1},'A perennial fodder legume that needs good drainage.')
 ];
 WC.cropByName=function(n){for(var i=0;i<WC.CROPS.length;i++)if(WC.CROPS[i].n===n)return WC.CROPS[i];return null};

 /* ---- climate modes: how a shade net or polyhouse changes the weather the crop feels ---- */
 WC.MODES={
  open:{label:'Open field',note:'Outside weather.'},
  shade:{label:'Shade net (35 percent)',note:'Typically cuts sunshine by about a third and lowers the hottest days by 1 to 3 \u00b0C.'},
  poly:{label:'Polyhouse (ventilated, with shade and fogging as needed)',note:'Typically keeps nights about 2 to 3 \u00b0C warmer, holds the hottest days 2 \u00b0C below outside when cooled, and keeps rain off the crop. Humidity rises.'}
 };
 function modify(d,mode){
  if(mode==='shade')return {tx:d.tx>28?d.tx-2.5:d.tx-1,tn:d.tn+0.5,txhi:d.txhi>28?d.txhi-2.5:d.txhi-1,tnlo:d.tnlo+0.5,rn:d.rn,rd:d.rd*0.65,rh:Math.min(95,d.rh+3),w:d.w*0.8};
  if(mode==='poly')return {tx:d.tx>=30?d.tx-2:d.tx+3,tn:d.tn+2.5,txhi:d.txhi>=30?d.txhi-2:d.txhi+3,tnlo:d.tnlo+2.5,rn:0,rd:d.rd*0.75,rh:Math.min(95,d.rh+8),w:0.5};
  return d;
 }
 var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};

 /* ---- simulate one crop from one planting day ---- */
 WC.simulate=function(crop,L,start,mode,irrigated){
  var days=crop.per?365:crop.cyc,n=0,ideal=0,sT=0,sd=[],rainEarly=0,gddAcc=0,heat=0,heatEx=0,cold=0,coldEx=0,frost=0,rain=0,rad=0,rh=0,wind=0,txs=0,tns=0,tms=0,i;
  for(i=0;i<days;i++){
   var k=(start-1+i)%365,d=modify({tx:L.tx[k],tn:L.tn[k],txhi:L.txhi[k],tnlo:L.tnlo[k],rn:L.rn[k]||0,rd:L.rd[k],rh:L.rh[k],w:L.w[k]},mode);
   if(d.tx==null||d.tn==null)continue;
   var tm=(d.tx+d.tn)/2,s;
   if(tm>=crop.opt[0]&&tm<=crop.opt[1]){s=1;ideal++}
   else if(tm<crop.tb&&crop.dorm)s=1;
   else if(tm<crop.opt[0])s=clamp((tm-crop.tb)/(crop.opt[0]-crop.tb),0,1);
   else s=clamp(1-(tm-crop.opt[1])/8,0,1);
   if(d.tx>crop.tmax){heat++;heatEx+=d.tx-crop.tmax;s*=Math.max(0.1,1-0.1*(d.tx-crop.tmax))}
   if(d.tn<crop.tmin){cold++;coldEx+=crop.tmin-d.tn;s*=Math.max(0.1,1-0.1*(crop.tmin-d.tn))}
   if(crop.frost&&d.tnlo<=1)frost++;
   else if(!crop.frost&&d.tnlo<=crop.tmin-12)frost++;
   gddAcc+=Math.max(0,Math.min(tm,crop.opt[1]+4)-crop.tb);
   sT+=s;sd.push(s);if(i<30)rainEarly+=d.rn;rain+=d.rn;rad+=d.rd;rh+=d.rh;wind+=d.w;txs+=d.tx;tns+=d.tn;tms+=tm;n++;
  }
  if(!n)return null;
  var prot=mode==='poly',needIrr=!irrigated&&!prot;
  var tempScore=sT/n;
  if(crop.per&&sd.length>120){var best=1,w=0,j;for(j=0;j<sd.length+60;j++){w+=sd[j%sd.length];if(j>=60)w-=sd[(j-60)%sd.length];if(j>=59){var m60=w/60;if(m60<best)best=m60}}tempScore=0.5*tempScore+0.5*best}
  var heatFrac=heat/n,coldFrac=cold/n,frostFrac=frost/n,meanRad=rad/n,meanRh=rh/n,meanWind=wind/n;
  var rainPen=0,irrNeed=Math.max(0,crop.rain[0]-rain),excess=rain>crop.rain[1]?rain-crop.rain[1]:0;
  if(needIrr){if(rain<crop.rain[0])rainPen+=clamp((crop.rain[0]-rain)/crop.rain[0],0,1)*0.6;if(excess>0)rainPen+=clamp(excess/crop.rain[1],0,1)*0.3}
  else if(!prot&&excess>0)rainPen+=clamp(excess/crop.rain[1],0,1)*0.2;
  if(needIrr&&!crop.per&&rainEarly<30)rainPen+=0.35*(1-rainEarly/30);
  rainPen=Math.min(0.85,rainPen);
  var radPen=meanRad<crop.rad?clamp((crop.rad-meanRad)/crop.rad,0,1)*0.6:0;
  var rhPen=meanRh>crop.rhMax?clamp((meanRh-crop.rhMax)/100*3,0,0.3):0;
  var rhLow=crop.rhMin&&meanRh<crop.rhMin?clamp((crop.rhMin-meanRh)/100*3,0,0.45):0;rhPen=Math.max(rhPen,rhLow);
  var windPen=crop.wind===2&&!prot&&meanWind>5?0.1:0;
  var frostPen=clamp(frostFrac*2.5,0,0.8);
  var chillMissing=0;
  if(crop.chill){var mo=0;for(var m=0;m<12;m++){var a=m*30.4,b=(m+1)*30.4,t=0,c=0;for(var q=Math.floor(a);q<b&&q<365;q++){t+=(L.tx[q]+L.tn[q])/2;c++}if(c&&t/c<=10)mo++}chillMissing=mo<crop.chill?1:0}
  var gddNeed=crop.per?0:0.75*crop.cyc*((crop.opt[0]+crop.opt[1])/2-crop.tb),gddRatio=gddNeed?Math.min(1,gddAcc/gddNeed):1,gddFactor=Math.pow(gddRatio,1.5);
  var score=100*gddFactor*tempScore*(1-rainPen)*(1-radPen)*(1-rhPen)*(1-windPen)*(1-frostPen)*(chillMissing?0.35:1);
  return {score:Math.round(clamp(score,0,100)),days:days,tmean:tms/n,tmax:txs/n,tmin:tns/n,heatFrac:heatFrac,heatEx:heat?heatEx/heat:0,coldFrac:coldFrac,coldEx:cold?coldEx/cold:0,frostFrac:frostFrac,
   ideal:ideal/n,gdd:Math.round(gddAcc),gddNeed:Math.round(gddNeed),gddRatio:gddRatio,rain:Math.round(rain),irrNeed:Math.round(irrNeed),excess:Math.round(excess),rad:meanRad,rh:meanRh,wind:meanWind,tempScore:tempScore,chillMissing:chillMissing,
   pen:{rain:rainPen,rad:radPen,rh:rhPen,wind:windPen,frost:frostPen}};
 };
 /* best planting window and a score for each month */
 WC.plantingMonths=function(crop,L,mode,irrigated){
  var out=[];
  for(var m=0;m<12;m++){
   var best=null;
   for(var k=0;k<3;k++){var doy=Math.round(m*30.4+1+k*10),r=WC.simulate(crop,L,doy,mode,irrigated);if(r&&(!best||r.score>best.score)){best=r;best.doy=doy}}
   out.push(best);
  }
  return out;
 };
 var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 WC.windowText=function(months,score){
  var top=Math.max.apply(null,months.map(function(x){return x?x.score:0}));
  var good=[];months.forEach(function(x,i){if(x&&x.score>=Math.max(top-8,1))good.push(i)});
  if(!good.length)return '';
  var runs=[],cur=[good[0]];
  for(var i=1;i<good.length;i++){if(good[i]===good[i-1]+1)cur.push(good[i]);else{runs.push(cur);cur=[good[i]]}}
  runs.push(cur);
  if(runs.length>1&&runs[0][0]===0&&runs[runs.length-1][runs[runs.length-1].length-1]===11){var last=runs.pop();runs[0]=last.concat(runs[0])}
  return runs.map(function(r){return r.length===1?MN[r[0]]:MN[r[0]]+' to '+MN[r[r.length-1]]}).join(' and ');
 };
 WC.band=function(score){return score>=75?{k:'well',label:'Well suited'}:score>=55?{k:'care',label:'Suited with care'}:score>=35?{k:'adjust',label:'Possible with changes'}:{k:'no',label:'Not suited'}};

 /* rank every crop for a place */
 WC.rankCrops=function(L,mode,irrigated){
  return WC.CROPS.filter(function(c){return mode!=='poly'||c.poly>=1}).map(function(c){
   var months=WC.plantingMonths(c,L,mode,irrigated),best=null;
   months.forEach(function(x,i){if(x&&(!best||x.score+x.ideal*0.9>best.score+best.ideal*0.9)){best=x;best.month=i}});
   return {crop:c,months:months,best:best,window:WC.windowText(months)};
  }).filter(function(r){return r.best}).sort(function(a,b){return (b.best.score+b.best.ideal*0.9)-(a.best.score+a.best.ideal*0.9)});
 };

 /* why a crop does or does not fit: a few plain sentences from the simulation */
 WC.explain=function(crop,r){
  var t=[];
  t.push('During growth the average temperature is '+Math.round(r.tmean)+' \u00b0C (the crop likes '+crop.opt[0]+' to '+crop.opt[1]+' \u00b0C), with days near '+Math.round(r.tmax)+' \u00b0C and nights near '+Math.round(r.tmin)+' \u00b0C.');
  if(r.heatFrac>0.08)t.push('About '+Math.round(r.heatFrac*100)+' percent of days run above the crop\u2019s heat limit of '+crop.tmax+' \u00b0C.');
  if(r.coldFrac>0.08)t.push('About '+Math.round(r.coldFrac*100)+' percent of nights fall below its cold limit of '+crop.tmin+' \u00b0C.');
  if(r.frostFrac>0.01)t.push('Frost or near-frost nights are likely'+(crop.frost?', and this crop is frost-tender.':'.'));
  if(r.rain<crop.rain[0])t.push('Rain over the crop is about '+r.rain+' mm against '+crop.rain[0]+' to '+crop.rain[1]+' mm wanted, so about '+r.irrNeed+' mm must come from irrigation.');
  else if(r.rain>crop.rain[1])t.push('Rain over the crop is about '+r.rain+' mm, above the '+crop.rain[1]+' mm it handles well: plan drainage and disease control.');
  else t.push('Rain over the crop is about '+r.rain+' mm, within the '+crop.rain[0]+' to '+crop.rain[1]+' mm wanted.');
  if(r.pen.rad>0.03)t.push('Sunshine is on the low side ('+r.rad.toFixed(1)+' MJ per m\u00b2 a day against about '+crop.rad+' wanted).');
  if(r.pen.rh>0.03)t.push(crop.rhMin&&r.rh<crop.rhMin?'The air is too dry: humidity averages '+Math.round(r.rh)+' percent and this crop wants at least '+crop.rhMin+' percent.':'Humidity averages '+Math.round(r.rh)+' percent, above the '+crop.rhMax+' percent where disease picks up.');
  if(r.gddRatio<0.9)t.push('The season is too cool to finish this crop: it collects about '+r.gdd+' growing degree days against about '+r.gddNeed+' needed.');
  if(r.chillMissing)t.push('This fruit needs a cold winter to flower and the place does not get one.');
  return t;
 };

 /* what to do about each gap */
 WC.advise=function(crop,r,month,ctx){
  var a=[],add=function(level,title,gap,steps){a.push({level:level,title:title,gap:gap,steps:steps})};
  if(r.heatFrac>0.08){
   var ex=r.heatEx.toFixed(1);
   add(r.heatFrac>0.3?2:1,'Heat',Math.round(r.heatFrac*100)+' percent of days above '+crop.tmax+' \u00b0C (by about '+ex+' \u00b0C on those days)',[
    'Move planting so flowering and fruiting miss the hottest weeks (the month chart shows the best months).',
    'Use shade net of 35 to 50 percent over the crop in the hottest hours; it typically lowers leaf and air temperature by 1 to 3 \u00b0C.',
    'Mulch the soil (straw or film) and irrigate by drip in the early morning or evening to keep roots cool.',
    'In a polyhouse open the ridge and side vents fully, whitewash or shade the roof, and use fogging or fan-and-pad when the air is dry.',
    'Choose heat-tolerant varieties or hybrids bred for your season.']);
  }
  if(r.coldFrac>0.08||r.frostFrac>0.01){
   add(r.frostFrac>0.03?2:1,r.frostFrac>0.01?'Cold and frost':'Cold nights',Math.round(r.coldFrac*100)+' percent of nights colder than '+crop.tmin+' \u00b0C'+(r.frostFrac>0.01?', with frost risk on some nights':''),[
    'Delay planting until nights stay above '+crop.tmin+' \u00b0C, or plant earlier so the sensitive stage finishes before the cold.',
    'Low plastic tunnels or crop covers gain 2 to 4 \u00b0C on a clear night; a polyhouse gains about 2 to 3 \u00b0C.',
    'Irrigate lightly the evening before a cold night: wet soil releases heat, and light smoke or straw covers help against frost.',
    'Mulch with straw or dark film, and plant in a sheltered spot away from cold hollows.']);
  }
  if(r.irrNeed>0&&!ctx.irrigated)add(r.irrNeed>crop.rain[0]*0.5?2:1,'Not enough rain',r.rain+' mm of rain against '+crop.rain[0]+' to '+crop.rain[1]+' mm wanted',[
    'Install drip irrigation and plan about '+r.irrNeed+' mm of added water over the crop (it needs about '+Math.round(r.irrNeed*10)+' cubic metres per hectare).',
    'Mulch to cut evaporation and add a farm pond or rainwater harvesting for the dry months.',
    'Choose a short-duration or drought-tolerant variety and time sowing with the first good rains.']);
  else if(r.irrNeed>0)add(1,'Water to supply','About '+r.irrNeed+' mm must be supplied by irrigation over the crop',['Plan drip and a reliable water source; mulch to save water.']);
  if(r.excess>0&&ctx.mode!=='poly')add(r.excess>crop.rain[1]*0.4?2:1,'Too much rain',r.rain+' mm of rain, above the '+crop.rain[1]+' mm the crop handles well',[
    'Grow on raised beds or ridges and open field drains so water never stands around roots.',
    'Use a rain shelter or polyhouse for high-value crops, and drip rather than overhead irrigation.',
    'Space plants wider, stake or trellis them for airflow and use disease-tolerant varieties.',
    'Shift sowing so ripening and harvest fall in drier weeks.']);
  if(r.pen.rad>0.03)add(1,'Low sunshine',r.rad.toFixed(1)+' MJ per m\u00b2 a day against about '+crop.rad+' wanted',[
    'Plant in full sun, away from shade and with rows running so plants do not shade each other.',
    'Use wider spacing, prune for light, and in a polyhouse use clean new clear film and no shade net.',
    'Reflective (silver) mulch raises light on the lower leaves.']);
  if(r.pen.rh>0.03)add(1,'High humidity and disease',Math.round(r.rh)+' percent average humidity (disease rises above '+crop.rhMax+')',[
    'Space plants wider, stake and prune for airflow, and water by drip in the morning so leaves dry quickly.',
    'In a polyhouse ventilate at dawn to clear dew, and keep vents open on dry days.',
    'Use disease-tolerant varieties and follow a preventive spray plan on the product label.']);
  if(crop.rhMin&&r.rh<crop.rhMin)add(2,'Air too dry',Math.round(r.rh)+' percent average humidity against at least '+crop.rhMin+' wanted',['Grow under shade trees or a shade net and add a windbreak so moist air stays around the crop.','Mulch heavily and irrigate often; misting or fogging helps in a polyhouse.','Consider a more drought-tolerant crop for this place.']);
  if(crop.wind===2&&r.wind>5)add(1,'Wind','Winds average '+r.wind.toFixed(1)+' m/s',['Plant windbreak trees or screens on the windward side (they shelter about ten times their height).','Prop or stake tall plants and bunches, and keep rows in line with the wind.']);
  if(r.gddRatio<0.9)add(r.gddRatio<0.7?2:1,'Season too cool to finish the crop',r.gdd+' growing degree days against about '+r.gddNeed+' needed',['Choose a shorter-duration variety, or start the crop in a nursery and transplant to save about three weeks.','Use a polyhouse or low tunnels, and black or clear mulch, to add warmth.','Plant on a sunny, south-facing, sheltered site and pick the warmest start date.']);
  if(r.chillMissing)add(2,'No cold winter','This fruit needs about '+crop.chill+' months at or below 10 \u00b0C to flower',['Choose a low-chill variety bred for warm climates, or a different fruit.','Where such varieties exist, rest-breaking practices may help, but results are uncertain: ask your horticulture officer.']);
  if(!a.length)a.push({level:0,title:'Good match',gap:'The weather fits this crop in this window.',steps:['Follow the normal package of practices for your variety and soil.']});
  return a;
 };
 if(typeof module!=='undefined'&&module.exports)module.exports=WC;
})(typeof window!=='undefined'?window:globalThis);
