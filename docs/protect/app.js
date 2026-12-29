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

/* Cattle and buffalo (dairy, draught, calves). DRAFT. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.SEGS.cattle={name:'Cattle and buffalo',ic:'cow'};
 PK.signs('cattle',
 'General: dull=Dull, standing apart, will not eat; fever=Feels very hot or shivering; weak=Weak, wobbly or tires quickly; down=Lying down and cannot get up; thin=Losing condition or thin; dehyd=Sunken eyes, dry nose, dry skin; death=Sudden death with no earlier signs||'+
 'Belly and dung: bloat=Left flank swollen tight like a drum; scour=Watery diarrhoea; bloodydung=Blood or mucus in the dung; costive=Little or no dung, hard dry dung; norum=Not chewing the cud; drool=Drooling saliva; choke=Gagging, stretched neck, saliva after feed||'+
 'Breathing: cough=Coughing; nasal=Discharge from the nose; fastbreath=Fast or laboured breathing, mouth open; noisy=Grunting or noisy breathing; throat=Swollen throat, brisket or dewlap||'+
 'Udder and milk: udhot=Udder hot, swollen, hard or painful; clots=Clots, flakes, pus or watery milk; bloodmilk=Blood in the milk; milkdrop=Sudden fall in milk yield; teatsores=Sores, scabs or warts on the teats||'+
 'Skin and coat: nodules=Firm round lumps all over the skin; itch=Itching, rubbing, hair loss; ticks=Ticks on the body; ringw=Round grey scaly patches; maggots=Wound with maggots; crackle=Hot painful swelling that crackles under the skin; wound=Open wound or bleeding; lumpy=Soft or hard swelling of the jaw or neck||'+
 'Mouth, feet and legs: mouthbl=Blisters or raw patches in the mouth or on the tongue; footbl=Blisters or sores on the feet, between the toes; lame=Limping; footswell=Swollen foot with foul smell; hoofgrow=Overgrown or cracked hooves; stiff=Stiff muscles, lockjaw, tail stiff, third eyelid showing||'+
 'Eyes: eyecloud=Watering, cloudy or blue-white eye; pale=Pale gums and eyelids; yellow=Yellow eyes or gums||'+
 'Nerves and behaviour: stagger=Staggering or wobbling; fits=Fits, trembling or convulsions; aggr=Unusual aggression, bellowing, drooling; paralysed=Hind legs paralysed or dragging; headpress=Head pressing, circling or blind||'+
 'Breeding and calves: abort=Abortion; retained=Afterbirth not passed after 12 hours; vdisch=Foul discharge from the vagina; strain=Straining but no calf comes; prolapse=Womb or vagina pushed out; repeat=Not coming on heat or repeat breeding; calfweak=Newborn calf weak, will not suckle; navel=Swollen painful navel in a calf; pica=Licking soil, chewing bones or wood; redurine=Red or coffee-coloured urine; calfdiar=Calf with diarrhoea and weakness');
 PK.add('cattle',[
 {id:'bloat',n:'Bloat (ruminal tympany)',k:'emergency',s:'bloat:4 fastbreath:2 drool:1 norum:1 dull:1 down:1',l:2,
  d:'Gas trapped in the rumen after eating wet green legumes (berseem, lucerne), too much grain, or from a choke or blocked gullet. The left flank swells and the animal can die within hours from pressure on the lungs.',
  now:'Keep the animal standing and walking gently; do not let it lie down|Call the veterinarian at once|While waiting, drench with 250 to 500 ml of edible oil (groundnut, mustard or sesame) for an adult animal, which breaks the froth|Rub and press the left flank in circles|Hold a stick in the mouth with cloth ties behind the teeth so it chews and salivates',
  no:'Do not give large volumes of water or force-feed|Do not give a dose of anything if the animal cannot swallow: liquid goes into the lungs',
  vet:'Always an emergency. A vet can pass a stomach tube or use a trocar to release gas and give anti-bloat medicine.',
  prev:'Wilt legumes for some hours before feeding|Feed dry fodder first, green legumes after|Introduce grain slowly|Never turn hungry animals into a lush legume field',
  diff:'Bloat swells the LEFT side. A swollen right side with a pinging sound or a lot of dung loss points to other gut problems; ask the vet.'},
 {id:'milkfever',n:'Milk fever (low blood calcium)',k:'metabolic',s:'down:3 weak:2 stagger:2 fits:1 costive:1 norum:1 dull:1',l:2,
  d:'Blood calcium falls around calving in high-yielding cows and buffaloes. The animal first trembles, staggers, then lies down with its neck turned back to the flank. It is not truly a fever and the body feels cool.',
  now:'Call the veterinarian immediately: calcium is given by slow injection into the vein and the animal usually gets up within hours|Keep the cow upright on her chest (propped with straw bales) so she does not bloat|Keep her warm, on soft dry bedding|Do not give anything by mouth if she cannot swallow',
  no:'Do not give calcium by mouth to a cow that cannot swallow|Do not milk out the udder completely in the first days after calving',
  vet:'Always an emergency. Untreated cows die within a day. Cows that get milk fever once often get it again.',
  prev:'Balanced dry-cow ration, low in calcium and with proper magnesium|Do not feed free-choice calcium to dry cows|Ask the vet about oral calcium products for the day of calving',
  diff:'Cows that are down and unresponsive to calcium may have other problems (injury, mastitis, ketosis, magnesium shortage); ask the vet.'},
 {id:'ketosis',n:'Ketosis (acetonaemia)',k:'metabolic',s:'milkdrop:3 thin:2 norum:2 dull:1 stagger:1 fits:1 costive:1',l:1,
  d:'In the first weeks after calving, a high-yielding cow uses body fat faster than she can burn it. Appetite and milk fall, she loses weight fast, the breath and milk smell sweet like nail polish, and some cows stagger or lick and chew wildly.',
  now:'Call the veterinarian: dextrose and other treatment is needed|Offer good palatable feed in small, frequent meals|Make sure fresh clean water is available',
  no:'Do not starve the cow or cut concentrate suddenly',
  vet:'Within a day. Left alone it drags down yield and fertility.',
  prev:'Dry cows should not be over-fat|Increase concentrate slowly in late pregnancy|Feed quality roughage and a mineral mixture after calving|Treat other diseases promptly',
  diff:'Looks like indigestion or mastitis. A sweet smell on the breath, urine or milk points to ketosis.'},
 {id:'downer',n:'Downer cow',k:'emergency',s:'down:4 weak:1 dull:1',l:2,
  d:'A cow that cannot rise for more than a few hours. Causes include milk fever, injury after a hard calving, nerve damage, mastitis, poisoning and low potassium. Muscles die if she stays flat.',
  now:'Call the veterinarian the same day|Move her to a soft, dry, non-slip bed such as deep straw or sand; turn her every 3 to 4 hours|Prop her on her chest with bales so she does not bloat|Give clean water within reach and offer feed|Lifting with hip clamps is a last resort and only for short periods',
  no:'Do not drag her on concrete|Do not leave her lying in one position|Do not hit or electrically shock her to make her rise',
  vet:'Same day. The longer she is down, the lower the chance she recovers.',
  prev:'Treat milk fever and calving problems fast|Provide non-slip floors|Do not use rough handling around calving',
  diff:'See also milk fever, calving injury and poisoning.'},
 {id:'fmd',n:'Foot and mouth disease (FMD)',k:'disease',s:'mouthbl:4 footbl:4 drool:3 fever:2 lame:2 milkdrop:2 dull:1 teatsores:1 norum:1',l:2,o:1,
  alt:'Khurpaka Muhpaka|Khurha-Muhha',
  d:'A very contagious virus disease of cattle, buffalo, goats, sheep and pigs. High fever, then blisters in the mouth, on the tongue and between the toes. Heavy drooling, smacking of the lips, lameness and a sharp fall in milk. Calves can die suddenly.',
  now:'Isolate sick animals in a separate shed and keep them away from other herds|Report to the nearest veterinary hospital or the district animal husbandry officer: FMD is reportable|Wash the mouth with a mild cool solution of potash (potassium permanganate, light pink) or alum water, and the feet with a mild antiseptic; keep feet dry and clean|Give soft, easy feed and clean water|Ask the vet about antibiotics for secondary infection and about fly control on foot wounds',
  no:'Do not let people and vehicles go between infected and healthy sheds|Do not sell or move animals|Do not use common water troughs for sick and healthy animals',
  vet:'Call the vet the same day. The disease is notifiable; state vaccination campaigns are run every six months.',
  prev:'Vaccinate on the government schedule (usually every six months in India)|Keep new animals separate for two weeks|Disinfect shed, vehicles and boots with sodium carbonate (washing soda) or a labelled disinfectant',
  diff:'Mouth blisters with no feet signs can be bluetongue, bovine papular stomatitis, or vesicular stomatitis. Report it anyway.'},
 {id:'lsd',n:'Lumpy skin disease (LSD)',k:'disease',s:'nodules:5 fever:2 milkdrop:2 nasal:1 throat:1 lame:1 footswell:1 dull:1',l:1,o:1,
  d:'A viral disease spread mainly by biting flies, mosquitoes and ticks. Firm, round, raised lumps 1 to 5 cm across appear on the skin of the whole body after a fever. Lymph nodes swell. The legs and brisket may swell and the cow goes lame. Milk drops, bulls may become infertile, pregnant cows may abort.',
  now:'Separate the sick animals and keep them in a fly-proof shade|Call the veterinarian; LSD is reportable in India|The vet can give antibiotics for secondary infection, anti-inflammatory medicine and wound care for the lumps|Clean open sores gently with an antiseptic and protect from flies|Offer soft feed and plenty of water|Control flies and ticks in and around the shed',
  no:'Do not move or sell animals during an outbreak|Do not use the same needles and equipment on healthy animals|Do not feed the milk of sick animals to calves unboiled',
  vet:'Same day. A vaccine (goat pox vaccine or the LSD vaccine) is used in outbreak areas as directed by the state.',
  prev:'Vaccinate when the vaccine is offered|Reduce flies, mosquitoes and ticks: drain stagnant water, use fly traps, keep sheds clean|Quarantine new animals',
  diff:'Lumps can be mistaken for ringworm, warts, insect bites or cowpox/buffalopox (lesions mainly on the teats and udder).'},
 {id:'hs',n:'Haemorrhagic septicaemia (HS, galghotu)',k:'emergency',s:'fever:3 throat:4 fastbreath:3 drool:2 dull:2 death:3 norum:1',l:2,o:1,
  alt:'Galghotu|Gal ghotu',
  d:'A bacterial disease that strikes with the first monsoon rains, mainly in buffalo and cattle. High fever, swollen painful throat and brisket, drooling, noisy breathing, and death within 24 hours if untreated. Often several animals die.',
  now:'Call the veterinarian right now: a quick antibiotic injection can save the animal|Keep the animal calm and in shade|Isolate the sick, and keep healthy animals away from the area',
  no:'Do not wait to see if it improves overnight|Do not drag the carcass; bury it deep with lime',
  vet:'Immediate emergency.',
  prev:'Vaccinate every year before the rains (the HS vaccine is given by the animal husbandry department)|Avoid stress, overcrowding and wet conditions',
  diff:'Anthrax also causes sudden death with fever: do not cut open an animal that died suddenly. Blackleg swells the muscle of the leg or shoulder and crackles.'},
 {id:'blackleg',n:'Black quarter (blackleg)',k:'emergency',s:'crackle:5 lame:3 fever:3 dull:2 death:3 footswell:1',l:2,o:1,
  d:'A bacterial disease of young cattle (6 months to 2 years) in good condition, mostly in the rainy season. A hot, painful swelling of the thigh, shoulder or rump that crackles when pressed and later turns cold and painless. Death in 12 to 48 hours.',
  now:'Call the veterinarian at once: penicillin treatment works only in the very early hours|Isolate the sick|Do not open the carcass: burn or bury it deep (about two metres) with lime',
  no:'Do not skin or cut the dead animal: the spores live in the soil for years',
  vet:'Immediate emergency.',
  prev:'Vaccinate young stock before the rains (BQ vaccine, often combined with HS)|Bury carcasses properly',
  diff:'Anthrax and HS also cause sudden death. Only blackleg gives crackling gas swelling in the muscle.'},
 {id:'anthrax',n:'Anthrax',k:'emergency',s:'death:5 fever:2 bloodydung:1 dull:1 fastbreath:1 fits:1',l:2,o:1,z:1,
  d:'A bacterial disease with sudden death, often with blood-stained discharge from the nose, mouth or back passage and a carcass that does not stiffen. Spores live in the soil for decades. People can be infected through cuts or by eating the meat.',
  now:'Do NOT cut open or skin an animal that died suddenly with no cause|Call the veterinarian and the district animal husbandry office immediately; the disease is notifiable|Cover the carcass and keep dogs, pigs and birds away|Bury it deep (about two metres) with plenty of quicklime or burn it, without opening|Wash hands with soap; anyone with a skin sore that turns black should see a doctor the same day',
  no:'Never eat the meat or drink the milk of the animal|Never open the carcass: it spreads spores',
  vet:'Immediate emergency, and a human health risk.',
  prev:'Vaccinate animals in anthrax areas every year|Avoid grazing on known anthrax pasture in the rains',
  diff:'Sudden death can also be lightning, snakebite, poisoning, HS or blackleg. Ask the vet to test blood from the ear or a swab, without opening the carcass.'},
 {id:'rabies',n:'Rabies',k:'emergency',s:'aggr:5 drool:3 paralysed:2 stagger:2 headpress:1 fits:1 weak:1',l:2,o:1,z:1,
  d:'A deadly viral disease passed by the bite of a rabid dog, jackal, fox or mongoose. Animals may bellow, show aggression or sexual excitement, drool, be unable to swallow, and then become paralysed. Death within 3 to 7 days.',
  now:'Keep away from the saliva. Do NOT put your hand in the mouth of a drooling animal|Tie or confine the animal safely and call the veterinarian|Anyone bitten or scratched, or whose cut touched saliva, must wash the wound for 15 minutes with soap and running water and go to a hospital the same day for post-exposure vaccine|Report to the animal husbandry office',
  no:'Do not try to give a drench or look into the throat as if it is choking|Do not use the milk of the animal',
  vet:'Immediate emergency and a human health risk.',
  prev:'Vaccinate dogs and valuable animals bitten in rabies areas|Control stray dogs',
  diff:'Choke, poisoning, milk fever and other nervous disease are more common. Treat all drooling, aggressive animals with caution until the vet says otherwise.'},
 {id:'brucellosis',n:'Brucellosis',k:'disease',s:'abort:5 retained:3 repeat:1 vdisch:1 lame:1',l:1,o:1,z:1,
  d:'A bacterial disease of cattle, buffalo, goats and sheep that causes abortion in the last third of pregnancy, retained afterbirth, infertility and swollen joints. The germ is in the afterbirth, discharges and raw milk, and passes to people as undulant fever.',
  now:'Isolate the aborting animal and clean and disinfect the shed|Wear gloves to handle the aborted calf, afterbirth and bedding; bury or burn them with lime|Call the veterinarian: blood tests confirm the cause|Boil milk before use',
  no:'Do not handle afterbirth or calf with bare hands|Do not drink raw milk from affected animals',
  vet:'Within a day or two; the herd should be tested.',
  prev:'Vaccinate female calves 4 to 8 months old (Brucella S19 vaccine, done by the vet)|Keep a closed herd or test new animals|Do not use bulls from untested herds',
  diff:'Other causes of abortion include trichomoniasis, leptospirosis, fungal infection, heat stress and poisoning.'},
 {id:'mastitis',n:'Mastitis (udder infection)',k:'disease',s:'udhot:4 clots:4 milkdrop:3 fever:1 bloodmilk:1 dull:1',l:1,alt:'Thanaila',
  d:'Infection or inflammation of the udder, usually from bacteria entering through the teat canal after milking. Clinical mastitis shows hot, swollen, painful quarters and clots, flakes, watery or bloody milk. Subclinical mastitis shows no change in the udder but the milk cell count is high and yield drops.',
  now:'Strip the infected quarter out gently by hand as often as possible (every 2 to 3 hours) and discard the milk, away from the other animals|Call the veterinarian: the right antibiotic depends on the germ, and the milk has a withdrawal period after treatment|Apply a cold compress to a hot quarter and keep the cow on clean dry bedding|Milk the infected cows last and dip the teats after milking|Run a cup test on all cows (California mastitis test)',
  no:'Do not pour the milk on the floor of the shed: it spreads the infection|Do not use machine or hand milking with rough pulling|Do not sell or drink milk during the antibiotic withdrawal period',
  vet:'Within a day. Acute mastitis with fever and a dull cow, or a black or blue quarter (gangrene), is an emergency.',
  prev:'Wash and dry teats before milking, dip after|Clean, dry bedding and a clean milking place|Dry cow therapy as advised by the vet|Cull cows with chronic mastitis',
  diff:'Hard udder without heat can be old mastitis, tissue scarring or udder oedema around calving.'},
 {id:'theileriosis',n:'Theileriosis (tropical or Mediterranean)',k:'disease',s:'fever:4 pale:3 ticks:3 norum:1 dull:2 weak:2 milkdrop:2 thin:1 yellow:1',l:1,
  d:'A blood parasite spread by ticks, especially in crossbred and exotic cattle in warm areas. Persistent high fever (40 to 42 C) for days, swollen lymph glands near the shoulder and the back of the udder, pale or yellow gums, weakness, fall in milk. Death in severe cases within 1 to 2 weeks.',
  now:'Call the veterinarian: the earlier the specific medicine, the better|Provide shade, clean water and soft feed|Check the body, ears, groin and under the tail for ticks and apply a labelled acaricide to the animal and shed',
  no:'Do not wait for the fever to pass by itself|Do not give iron or tonic as a cure',
  vet:'Within a day; the vet confirms by a blood smear.',
  prev:'Control ticks with regular, correct acaricide spraying or dipping, and rotation of products|Vaccinate crossbred calves if a vaccine is offered locally|Keep the shed free of cracks where ticks hide',
  diff:'Babesiosis gives red urine; anaplasmosis gives anaemia and jaundice without red urine; trypanosomosis gives intermittent fever and thin animals. A blood smear tells them apart.'},
 {id:'babesiosis',n:'Babesiosis (tick fever, red water)',k:'disease',s:'redurine:5 fever:3 pale:3 yellow:2 weak:2 ticks:3 dull:2 norum:1',l:2,
  d:'A blood parasite carried by ticks that destroys red blood cells. High fever, dark red or coffee-coloured urine, pale and yellow gums, weakness and rapid breathing. It can kill in 2 to 3 days.',
  now:'Call the veterinarian quickly: specific injections and sometimes a blood transfusion are needed|Keep the animal in shade, give water and offer soft feed|Remove ticks and treat the herd with a labelled acaricide',
  no:'Do not force-walk the animal|Do not delay treatment',
  vet:'Emergency; usually treated the same day.',
  prev:'Regular tick control|Keep new animals separate and check them for ticks',
  diff:'Red urine can also come from kidney stones, urinary infection, bracken poisoning and post-parturient haemoglobinuria (low phosphorus).'},
 {id:'anaplasmosis',n:'Anaplasmosis',k:'disease',s:'pale:4 yellow:3 fever:3 weak:3 thin:2 ticks:2 norum:1 milkdrop:2',l:1,
  d:'A tick- and fly-borne blood disease that causes anaemia with fever, jaundice, pale gums and weakness without red urine. Adult cattle suffer most.',
  now:'Call the vet for a blood test and treatment|Provide shade, rest and clean water|Control ticks and biting flies',
  no:'Do not stress or run the animal',
  vet:'Within a day.',
  prev:'Tick and fly control; use clean needles for each animal',
  diff:'Babesiosis gives red urine, theileriosis swollen glands, worms give pale gums with bottle jaw.'},
 {id:'surra',n:'Trypanosomosis (surra)',k:'disease',s:'fever:3 thin:3 pale:2 weak:3 milkdrop:2 abort:1 dull:2 eyecloud:1',l:1,
  d:'A blood parasite carried by biting flies (Tabanus, Stomoxys). Fever that comes and goes, progressive thinness, anaemia, weakness, swelling of legs and brisket, sometimes nervous signs and corneal opacity. Common in buffalo and horses; in buffalo it may be mild.',
  now:'Call the veterinarian for a blood smear and specific treatment|Control flies in the shed|Provide good feed and rest',
  no:'Do not use the same needle on several animals',
  vet:'Within a day or two.',
  prev:'Fly control, clean needles, avoid grazing near watering places at peak fly times',
  diff:'Theileriosis, anaplasmosis, malnutrition and worms also cause thinness and anaemia.'},
 {id:'bef',n:'Three-day sickness (bovine ephemeral fever)',k:'disease',s:'fever:3 lame:3 stiff:2 weak:2 milkdrop:3 nasal:1 drool:1 down:1 norum:1',l:1,
  d:'A viral disease spread by biting insects in the warm wet season. Sudden high fever, stiffness and lameness shifting from leg to leg, drooling, nasal discharge and a sharp fall in milk. Most animals recover in 3 days, but heavy animals may go down.',
  now:'Give shade, clean water and soft feed|Call the vet: anti-inflammatory medicine helps, and calcium is sometimes needed in cows that go down|Keep the down animal on soft bedding and turn it',
  no:'Do not force a stiff animal to walk far',
  vet:'Within a day if the animal is down or not drinking.',
  prev:'Insect control, vaccination where available',
  diff:'FMD gives mouth and foot blisters; LSD gives skin nodules; babesiosis gives red urine.'},
 {id:'ringworm',n:'Ringworm (fungal skin disease)',k:'disease',s:'ringw:5 itch:2',l:0,z:1,
  d:'A fungus that causes round, grey, scaly, hairless patches, usually on the face, neck and around the eyes of calves and young stock. It spreads to other animals and to people.',
  now:'Isolate affected animals and clean the shed|Wash the patches with a mild antiseptic soap, remove crusts gently, and apply a labelled antifungal as told by the vet|Wear gloves and wash hands after handling|Improve feed, sunlight and ventilation',
  no:'Do not share brushes, ropes and blankets between animals|Do not scrape to bleeding',
  vet:'If it spreads widely or does not improve in two weeks.',
  prev:'Sunlight and dry bedding, good nutrition|Disinfect brushes and walls',
  diff:'Mange itches intensely and gives thick crusts; lumpy skin disease gives raised firm nodules.'},
 {id:'mange',n:'Mange (itch mites)',k:'parasite',s:'itch:4 ringw:1 thin:1',l:0,
  d:'Tiny mites burrow into the skin and cause intense itching, hair loss, thick wrinkled crusts and a rough coat, usually starting at the neck, tail head and legs. Spreads between animals by contact.',
  now:'Separate affected animals|Call the vet or follow the labelled treatment from your veterinary dispensary: injections or washes are given at set intervals, and the shed must be cleaned too|Wash the animal in the sun and brush off crusts',
  no:'Do not use waste engine oil or kerosene on the skin|Do not treat only one animal in a group',
  vet:'When it spreads or the animal is thin.',
  prev:'Clean sheds, treat all in-contact animals, avoid contact with new animals',
  diff:'Lice give itching but you can see them; ringworm gives round patches without intense itch.'},
 {id:'lice',n:'Lice and ticks (external parasites)',k:'parasite',s:'itch:3 ticks:4 thin:1 pale:1',l:0,
  d:'Lice live in the coat and on the skin, ticks cling to the ears, neck, groin and under the tail. They cause itching, a rough coat, weight loss, anaemia and spread blood diseases.',
  now:'Spray or wash with a labelled acaricide or louse treatment on the animal and the shed, following the instructions and keeping to the safe milk withdrawal|Remove ticks by pulling straight out with tweezers close to the skin|Treat the cracks and walls where ticks hide|Repeat after 10 to 14 days',
  no:'Do not use cooking oil mixed with kerosene or pesticide meant for crops on animals|Do not exceed the label strength',
  vet:'If the animals are anaemic or have fever.',
  prev:'Strategic tick control through the year; rotate acaricide groups to avoid resistance',
  diff:'Mange itches more with crusts; ringworm has round patches.'},
 {id:'myiasis',n:'Maggot wound (myiasis)',k:'injury',s:'maggots:5 wound:3 fever:1',l:1,
  d:'Flies lay eggs on a wound, navel or soiled skin, and the maggots eat the tissue. The wound smells and grows.',
  now:'Clean the wound with antiseptic solution, remove all maggots with forceps, and apply a labelled fly-repellent wound dressing|Call the vet for antibiotics and anti-tetanus protection if the wound is deep|Keep the animal in a clean covered shed',
  no:'Do not leave maggots: they will keep eating|Do not pour kerosene or strong chemicals into the wound',
  vet:'Same day if the wound is deep or the animal is dull.',
  prev:'Treat all wounds early, keep navels clean after birth, control flies',
  diff:'Foot rot and abscesses also smell; look for maggots.'},
 {id:'footrot',n:'Foot rot and foul-in-the-foot',k:'disease',s:'lame:4 footswell:4 fever:1 footbl:1 hoofgrow:1',l:1,
  d:'Bacterial infection between the toes after wet muddy conditions or injury: sudden lameness, swelling of the foot above the hoof, a crack between the toes with foul smell and pus.',
  now:'Move to a dry, clean floor|Clean the foot with water, remove dirt and dead tissue, and apply an antiseptic|Call the vet for a long-acting antibiotic|Footbaths of copper sulphate (as advised by the vet or labelled) help the herd',
  no:'Do not keep the animal standing in mud or manure',
  vet:'Within a day if there is fever or the animal will not bear weight.',
  prev:'Dry floors, trim hooves, footbath, avoid walking on stones',
  diff:'FMD has mouth blisters too; laminitis affects several feet with warm hooves and no foul smell.'},
 {id:'laminitis',n:'Laminitis, hoof overgrowth and hoof cracks',k:'metabolic',s:'lame:3 hoofgrow:4 footswell:1',l:0,
  d:'Inflammation inside the hoof, often after grain overfeeding or acidosis, or from long hoof growth on hard or wet floors. The animal stands with its back arched and walks gingerly.',
  now:'Correct the diet: more roughage, less grain|Trim the hooves and keep them on a soft clean floor|Ask the vet for pain medicine and a hoof trimmer',
  no:'Do not push an animal that is hobbling to walk on hard roads',
  vet:'If lame for more than 2 days.',
  prev:'Regular hoof trimming, balanced diet, soft dry floor',
  diff:'Foot rot has a swollen foot and foul smell.'},
 {id:'acidosis',n:'Grain overload and acidosis',k:'emergency',s:'scour:3 bloat:2 weak:3 norum:3 dehyd:2 down:2 lame:1 dull:2',l:2,
  d:'After eating a large quantity of rice, wheat, maize or sorghum grain, the rumen becomes acid. Signs: belly pain, watery foul diarrhoea, weakness, dehydration, staggering, and death within a day.',
  now:'Call the veterinarian at once|Offer clean water and nothing else until the vet advises; the vet may use rumen buffers or empty the rumen|Do not allow more grain',
  no:'Do not force-feed or give a purgative drench|Do not give large amounts of water if the animal is weak',
  vet:'Emergency, within hours.',
  prev:'Lock feed stores, introduce grain over 2 to 3 weeks, feed grain in small meals with roughage',
  diff:'Bloat swells the left flank; poisoning has several animals suddenly down.'},
 {id:'hardware',n:'Hardware disease (traumatic reticulitis)',k:'disease',s:'norum:3 milkdrop:3 dull:2 fever:1 costive:1 bloat:1 stiff:1',l:1,
  d:'A nail, wire or other sharp object swallowed with feed pierces the stomach wall. The cow goes off feed, milk falls, she stands with an arched back and grunts when pressed behind the ribs.',
  now:'Call the vet: a magnet and surgery may be needed|Rest the animal and keep it on easy feed',
  no:'Do not give purgatives|Do not use a big drench',
  vet:'Within a day.',
  prev:'Keep metal out of feed and bedding, magnets for valuable cows (given by the vet), do not feed from the roadside',
  diff:'Looks like indigestion or ketosis; the grunt on pressing the lower chest is typical.'},
 {id:'indigestion',n:'Indigestion (ruminal atony)',k:'metabolic',s:'norum:4 costive:2 dull:2 milkdrop:2 bloat:1',l:0,
  d:'Rumen movements slow after a sudden change in feed, poor fodder, stale feed, or other disease. The animal stops chewing the cud, eats little, and passes little dung.',
  now:'Offer good green fodder and clean water|Keep the animal active in a calm place|Ask the vet for a rumen stimulant|Give 100 g of jaggery with 50 g of salt in water only if it is drinking',
  no:'Do not push large drenches into a dull animal',
  vet:'If no improvement in 24 to 48 hours or the animal has fever.',
  prev:'Change feed slowly, avoid mouldy fodder',
  diff:'If it is persistent it may be hardware disease, ketosis or liver fluke.'},
 {id:'choke',n:'Choke (blocked gullet)',k:'emergency',s:'choke:5 drool:4 bloat:2 fastbreath:1',l:2,
  d:'A piece of potato, radish, mango stone, turnip or other hard fruit lodges in the gullet. Saliva pours out, the animal coughs, stretches its neck, and gas builds up so that the left flank swells.',
  now:'Call the veterinarian immediately|Keep the head forward and low; massage the neck gently along the gullet toward the mouth|Do not drench: liquids go into the lungs|If bloated, follow the first aid for bloat only under the vet',
  no:'Do not push a stick down the throat|Do not give a drench',
  vet:'Emergency.',
  prev:'Cut potato, radish, mango and other hard roots into small pieces',
  diff:'Rabies also gives drooling but with aggression or paralysis.'},
 {id:'calfscour',n:'Calf diarrhoea (scours)',k:'disease',s:'calfdiar:4 scour:4 dehyd:3 weak:3 calfweak:2 down:1',l:1,
  d:'Common in calves under 3 weeks, from E. coli, rotavirus, coronavirus, cryptosporidium or overfeeding. The main danger is dehydration and acid build-up, which kills quickly.',
  now:'Keep feeding milk in smaller, more frequent meals and give an oral rehydration solution between feeds (a packet mixed with clean water, or 1 litre of boiled water with 1 teaspoon of salt and 4 tablespoons of sugar)|Keep the calf warm and dry|Separate the sick calf|Call the vet if the calf is weak, has sunken eyes, or has not eaten for 12 hours',
  no:'Do not stop milk completely for more than a short time|Do not give antibiotics without advice|Do not give tablets meant for adult animals',
  vet:'Same day if the calf is down, cold, or sunken-eyed: it may need fluids by injection.',
  prev:'Colostrum within 2 hours of birth (10% of body weight in the first 12 hours)|Clean calving pens and clean feeding buckets|Vaccinate the dam if the vet advises',
  diff:'Bloody scour in older calves suggests coccidiosis; worms and nutritional scour also occur.'},
 {id:'coccidiosis',n:'Coccidiosis in calves',k:'disease',s:'bloodydung:5 scour:3 calfdiar:2 weak:2 dehyd:2 thin:1',l:1,
  d:'A protozoan infection of calves 3 weeks to 6 months old in crowded, dirty yards. Dung with blood and mucus, straining, loss of weight.',
  now:'Isolate sick calves on a clean dry floor|Call the vet for anticoccidial medicine|Give fluids and keep calves warm',
  no:'Do not keep sick calves in a damp pen',
  vet:'Within a day.',
  prev:'Clean dry pens, avoid overcrowding, keep feed and water free of dung',
  diff:'Worms and bacterial dysentery give similar dung.'},
 {id:'calfpneumonia',n:'Calf pneumonia',k:'disease',s:'cough:3 nasal:3 fastbreath:4 fever:3 calfweak:1 dull:2 noisy:2',l:1,
  d:'Infection of the lungs in calves, often after cold, damp, crowded and draughty housing. Fever, runny nose, cough, fast breathing, and refusal of milk.',
  now:'Move to a warm, dry, ventilated shed without direct draught|Call the vet for antibiotics and anti-inflammatory medicine|Keep drinking water and milk available',
  no:'Do not drench a coughing calf',
  vet:'Same day if breathing is laboured.',
  prev:'Good colostrum, clean air, avoid overcrowding, vaccinate if advised',
  diff:'Worm lungworm infection gives a deep cough in older calves.'},
 {id:'navel',n:'Navel ill (omphalitis) and joint ill',k:'disease',s:'navel:5 fever:2 calfweak:3 lame:2 dull:1',l:1,
  d:'Bacteria enter through the navel cord of a newborn calf. The navel is swollen, hot and painful, may drip pus, and the infection can spread to the joints.',
  now:'Clean the navel with antiseptic and dip it in tincture of iodine as soon as possible after birth|Call the vet for antibiotics if swollen, hot or the calf is weak|Keep the calf on clean dry bedding',
  no:'Do not squeeze an abscess',
  vet:'Same day.',
  prev:'Clean calving area, dip navel in iodine within an hour of birth, colostrum',
  diff:'Navel hernia is soft, painless and reducible.'},
 {id:'worms',n:'Gastrointestinal worms',k:'parasite',s:'thin:3 scour:2 pale:2 calfdiar:1 weak:1 pica:1',l:0,
  d:'Roundworms, tapeworms and other parasites in the stomach and intestines, especially in calves and grazing animals. Poor growth, rough coat, pot belly, diarrhoea, pale gums.',
  now:'Collect a dung sample and take it to the veterinary dispensary for a worm egg count|Deworm with a labelled dewormer as advised by the vet, with the right dose for body weight|Move animals to clean pasture and keep the shed and water clean',
  no:'Do not deworm everyone every month without testing|Do not use a dose guessed by eye',
  vet:'If weak, anaemic or if calves die.',
  prev:'Deworm on a schedule advised by the vet|Rotate pastures, keep calf pens clean',
  diff:'Liver fluke gives bottle jaw; tick fever gives fever.'},
 {id:'fluke',n:'Liver fluke (fascioliasis)',k:'parasite',s:'thin:3 pale:2 throat:2 scour:2 milkdrop:2 weak:2',l:0,
  d:'A flatworm picked up from snails on wet pastures and from water plants. Weight loss, anaemia, a soft swelling under the jaw (bottle jaw), diarrhoea, and low milk.',
  now:'Take dung to the vet for a fluke egg test|Give a labelled flukicide as the vet advises|Keep animals off swampy pasture and canal edges',
  no:'Do not use a general dewormer that does not kill flukes',
  vet:'If thin, anaemic, or bottle jaw.',
  prev:'Drain wet pasture, do not feed raw water plants, strategic treatment before and after the rains',
  diff:'Worms and anaplasmosis also give anaemia.'},
 {id:'pinkeye',n:'Pinkeye (infectious keratoconjunctivitis)',k:'disease',s:'eyecloud:5 fever:1',l:1,
  d:'A bacterial infection spread by flies and dust, with watering, squinting and a blue-white cloud on the eye surface. The cornea may ulcerate.',
  now:'Keep the animal in a shaded shed to cut sunlight and flies|Call the vet for antibiotic eye ointment or injection|Wash the face with clean water, not eye drops from a pharmacy with steroids unless the vet says so',
  no:'Do not put sand, salt or chilli in the eye',
  vet:'Within a day or two.',
  prev:'Fly and dust control',
  diff:'Vitamin A deficiency and eye worm also cause cloudiness.'},
 {id:'tetanus',n:'Tetanus (lockjaw)',k:'emergency',s:'stiff:5 fits:2 down:1 drool:1',l:2,
  d:'The tetanus spores enter a deep wound (castration, dehorning, navel, calving wound). The muscles go rigid: the jaw locks, the tail stands stiff, the third eyelid shows and the animal falls with spasms.',
  now:'Call the veterinarian immediately: antitoxin, antibiotics and sedatives|Keep the animal in a quiet, dark, comfortable shed with water within reach|Clean the wound',
  no:'Do not use loud noise or rough handling',
  vet:'Emergency.',
  prev:'Clean instruments for castration and dehorning, clean calving, tetanus toxoid as advised',
  diff:'Milk fever and magnesium shortage can also cause stiffness and falls.'},
 {id:'poison',n:'Poisoning (plants, chemicals, spoiled feed)',k:'emergency',s:'fits:3 stagger:3 drool:3 scour:2 bloat:1 dull:2 death:3 fastbreath:2 weak:2',l:2,
  d:'Common causes are sorghum or maize shoots (cyanide), urea overfeeding, nitrate-rich fodder, oleander, castor, lantana, pesticide-treated crops, snail baits, rat poison and mouldy feed. Several animals may be affected at once with sudden signs.',
  now:'Call the veterinarian right away and tell them what the animal may have eaten|Remove the suspect feed or plant and move the animals away|Keep the animal calm and quiet; keep a sample of the feed or plant and the container|If the poison is a pesticide on the skin, wash with soap and water',
  no:'Do not make the animal vomit or give home remedies|Do not allow others to eat from the same feed',
  vet:'Emergency.',
  prev:'Do not graze young sorghum (under 60 cm) or wilted cherry leaves|Keep pesticides and rodent baits locked away|Store feed dry and discard mouldy feed',
  diff:'Infectious disease usually has fever. Poisoning often strikes several animals at once and suddenly.'},
 {id:'snakebite',n:'Snakebite',k:'emergency',s:'stagger:2 weak:3 drool:2 fastbreath:2 wound:1 down:2',l:2,
  d:'Sudden swelling at a bite on the head, muzzle or leg, weakness, drooling, trembling and difficult breathing, depending on the snake.',
  now:'Keep the animal calm and still and call the veterinarian right now: antivenom works only if given early|Keep the bitten limb below heart level where possible|Move the animal gently to a safe place',
  no:'Do not cut the bite, suck, tie a tight tourniquet or apply chemicals|Do not run the animal',
  vet:'Emergency.',
  prev:'Clear brush and rubbish around sheds; keep feed stores free of rats',
  diff:'Other causes of sudden weakness include milk fever and poisoning.'},
 {id:'heatstroke',n:'Heat stress and heat stroke',k:'emergency',s:'fastbreath:4 drool:2 dull:2 weak:2 milkdrop:3 down:1 fever:2',l:2,
  d:'In hot weather, high-yielding and exotic cows and buffalo breathe fast with open mouth, drool, stand in the shade or water, and may collapse. Milk and fertility fall in the weeks after.',
  now:'Move to shade with moving air and wet the body and legs with cool (not ice) water and run a fan|Give cool clean water freely|Call the vet if the animal is down or its breath rate is very high',
  no:'Do not drive or handle the animal in the heat of the day',
  vet:'Immediate if collapsed.',
  prev:'Roof insulation, fans and sprinklers, wallowing for buffalo, feeding in the cool hours, more water and electrolytes',
  diff:'Fever diseases and pneumonia also cause fast breathing.'},
 {id:'dystocia',n:'Difficult calving (dystocia)',k:'emergency',s:'strain:5 weak:1 dull:1',l:2,
  d:'The cow strains for more than 1 to 2 hours after the water bag has appeared with no progress, or the calf is wrongly positioned.',
  now:'Call the veterinarian early; do not wait|Keep the cow calm and clean the area|If you are trained, wash your hands and arms well and check the position gently, otherwise leave it to the vet',
  no:'Do not pull with force or with a vehicle|Do not use dirty hands or ropes|Do not allow many people to pull',
  vet:'Emergency if no progress in 1 to 2 hours after straining begins.',
  prev:'Good body condition, avoid early breeding of heifers, use a suitable bull for heifers',
  diff:'False labour can occur before the cervix opens.'},
 {id:'prolapse',n:'Prolapse of the womb or vagina',k:'emergency',s:'prolapse:5 strain:2',l:2,
  d:'The womb (after calving) or the vagina (before calving) is pushed out. A womb prolapse is an emergency because of bleeding and shock.',
  now:'Call the veterinarian immediately|Keep the tissue clean and moist: wrap it in a clean wet sheet; raise the hindquarters if possible|Keep the cow standing or on her chest, not rolling|Prevent others from stepping on it',
  no:'Do not push it back with dirty hands or force|Do not allow the cow to strain: it pushes the tissue further',
  vet:'Immediate emergency.',
  prev:'Avoid forced traction at calving, fix calcium and mineral problems',
  diff:'A swelling of the vulva before calving is normal.'},
 {id:'retained',n:'Retained afterbirth and uterine infection (metritis)',k:'disease',s:'retained:5 vdisch:4 fever:2 milkdrop:2 dull:1 repeat:1',l:1,
  d:'The afterbirth is not passed within 12 hours of calving, or a foul-smelling discharge follows. Common after abortion, hard calving and low selenium or calcium.',
  now:'Call the vet: do not pull the afterbirth|Keep the cow clean and well fed; clean the tail and hindquarters|Follow the vet\u2019s course of antibiotic and uterine treatment',
  no:'Do not tie weights to the hanging membranes|Do not pull it out by hand',
  vet:'Within a day. Fever, dullness or no appetite is more urgent.',
  prev:'Clean calving, balanced minerals including selenium and vitamin E, treat milk fever',
  diff:'Normal discharge is a little reddish without bad smell for a few days.'},
 {id:'repeat',n:'Repeat breeding and no heat (infertility)',k:'metabolic',s:'repeat:5 pica:2 thin:2 vdisch:1',l:0,
  d:'Causes include poor feeding, mineral shortage (phosphorus, copper, zinc), uterine infection, missed heat detection, wrong timing of insemination and worms.',
  now:'Record heat dates and signs; breed 12 hours after the first standing heat|Feed enough green fodder, energy and 50 to 100 g of area-specific mineral mixture daily|Ask the vet to check the uterus and ovaries and do a deworming|Check for infection (discharge)',
  no:'Do not give hormone shots without a vet\u2019s examination',
  vet:'If not pregnant after three services.',
  prev:'Balanced feeding, mineral mixture, deworming, record keeping, good heat detection',
  diff:'Brucellosis and uterine infection also cause breeding trouble.'},
 {id:'mineral',n:'Mineral deficiency and pica',k:'metabolic',s:'pica:5 thin:2 repeat:2 milkdrop:1 weak:1',l:0,
  d:'Animals lick soil, walls, urine, chew bones or wood, grow slowly, have a rough dull coat, and have breeding problems. Common causes are phosphorus, copper, zinc and sodium shortage.',
  now:'Give an area-specific mineral mixture daily (the amount on the packet, often 30 to 50 g for an adult)|Give a salt lick block and clean water|Feed green fodder and some concentrate|Check for worms',
  no:'Do not give iron tonics without a vet\u2019s advice',
  vet:'If the animals do not improve in a month.',
  prev:'Mineral mixture year round, area-specific|Soil and fodder balanced',
  diff:'Worms and stomach problems also lead to poor growth.'},
 {id:'teatpox',n:'Teat sores: cowpox, buffalopox, warts',k:'disease',s:'teatsores:5 udhot:1 milkdrop:1',l:0,z:1,
  d:'Sores, blisters, scabs or warts on the teats and udder. Buffalopox and cowpox are viral and spread by the milker\u2019s hands to other animals and to people.',
  now:'Milk affected animals last and wash hands; wear gloves|Clean the teats gently with warm water and apply a soothing antiseptic or teat ointment|Call the vet to confirm and to prevent mastitis|Use teat dip after milking',
  no:'Do not milk roughly or squeeze scabs off|Do not use the same towel for all animals',
  vet:'If the sores are many, deep, or mastitis follows.',
  prev:'Good milking hygiene, isolation of sick animals',
  diff:'FMD also shows teat blisters, but with mouth and feet blisters and fever.'},
 {id:'lumpyjaw',n:'Lumpy jaw and wooden tongue (actinomycosis)',k:'disease',s:'lumpy:5 drool:2 norum:1 thin:1',l:1,
  d:'A hard, painless swelling of the jaw bone (actinomycosis) or a hard swollen tongue (actinobacillosis) after injury from stalks and thorns.',
  now:'Call the vet: some cases respond to specific medicines early|Feed soft food and keep the animal comfortable',
  no:'Do not cut or lance the swelling',
  vet:'Within days.',
  prev:'Avoid harsh stalks, thorny feed',
  diff:'Tooth problems, abscess, tuberculosis of lymph nodes.'},
 {id:'tb',n:'Tuberculosis',k:'disease',s:'thin:4 cough:3 fever:1 milkdrop:1 lumpy:1',l:0,o:1,z:1,
  d:'A slow bacterial disease. Chronic cough, progressive thinness despite good feed, swollen lymph nodes, sometimes udder lumps. Can pass to people through raw milk and close contact.',
  now:'Call the vet for a tuberculin test|Isolate the suspect animal|Boil milk before drinking',
  no:'Do not drink raw milk from a suspect animal|Do not mix a suspect animal with others',
  vet:'Within a week; test the herd.',
  prev:'Test and remove positive animals; pasteurise or boil milk; avoid contact with infected wildlife',
  diff:'Chronic pneumonia, worms and Johne\u2019s disease also cause thinness.'},
 {id:'vita',n:'Vitamin A deficiency and night blindness',k:'metabolic',s:'eyecloud:2 stagger:2 thin:1 repeat:1',l:0,
  d:'In dry seasons without green fodder, animals show night blindness, watery or cloudy eyes, rough coat and weak calves.',
  now:'Feed green fodder or carrots and give a vitamin A supplement as the vet advises|Offer mineral mixture',
  no:'Do not overdose vitamins by injection without advice',
  vet:'If eyes are cloudy or the animal is blind.',
  prev:'Green fodder or silage all year, mineral and vitamin mixture',
  diff:'Pinkeye has a painful, watering eye and flies.'},
 {id:'lepto',n:'Leptospirosis',k:'disease',s:'abort:3 redurine:3 fever:2 yellow:2 milkdrop:3 pale:1',l:1,z:1,
  d:'A bacterial disease spread by rat and wild animal urine and by stagnant water. Fever, red or dark urine, jaundice, abortion and a sudden milk drop ("flabby udder").',
  now:'Call the vet for antibiotics and a blood test|Isolate sick animals, wear gloves to handle urine, abortions and bedding|Control rats and keep animals out of stagnant water',
  no:'Do not drink milk from sick animals without boiling',
  vet:'Within a day.',
  prev:'Rodent control, drained pastures and vaccination if available',
  diff:'Babesiosis also gives red urine but with ticks and fever.'},
 {id:'bvd',n:'Calf weakness and failure of colostrum',k:'metabolic',s:'calfweak:5 calfdiar:1 navel:1',l:1,
  d:'A newborn calf that is weak, cold, will not suckle or stand within 2 hours. Common reasons are low colostrum, a hard birth, and prematurity.',
  now:'Dry and warm the calf, clear the mouth and nose, and help it to suckle colostrum within the first 2 hours|If it cannot suckle, call the vet to feed by tube|Dip the navel in iodine',
  no:'Do not force milk into the mouth of a calf that cannot swallow: it will go into the lungs',
  vet:'Same day if not suckling by 6 hours.',
  prev:'Good dry cow feeding, clean calving, colostrum within 2 hours',
  diff:'Navel ill and scours begin later.'},
 {id:'milkedema',n:'Udder oedema and teat injury',k:'injury',s:'udhot:2 teatsores:1 milkdrop:1 wound:2',l:0,
  d:'Swelling of the udder around calving, or injury from a hoof, thorn or machine.',
  now:'Gently massage a swollen udder with warm water and milk out; keep the udder clean and call the vet for deep wounds|Avoid hard bedding',
  no:'Do not milk roughly',
  vet:'If swelling is hot, hard, or the milk is abnormal.',
  prev:'Soft dry bedding, careful milking',
  diff:'Mastitis has hot, painful quarters and abnormal milk.'}
 ]);
})();

/* Goats and sheep. DRAFT. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.SEGS.smallrum={name:'Goat and sheep',ic:'goat'};
 PK.signs('smallrum',
 'General: dull=Dull, standing apart, will not eat; fever=Feels very hot or shivering; weak=Weak, wobbly or tires quickly; down=Lying down and cannot get up; thin=Losing condition or thin; dehyd=Sunken eyes, dry nose; death=Sudden death with no earlier signs; many=Many animals sick together||'+
 'Belly and dung: bloat=Left side swollen tight; scour=Watery diarrhoea; bloodydung=Blood in the dung; costive=No dung or hard dry pellets; drool=Drooling; norum=Not chewing the cud; strainurine=Straining to pass urine, dribbling, kicking at belly||'+
 'Breathing and head: cough=Coughing; nasal=Discharge from the nose; fastbreath=Fast or laboured breathing; noisy=Noisy breathing; mouthscabs=Scabs and sores around lips, nose and mouth; mouthulcer=Ulcers or erosions in the mouth and gums; eyecloud=Watering or cloudy eye; throat=Swelling under the jaw (bottle jaw)||'+
 'Skin and coat: pox=Pox-like pimples, scabs on skin, udder or under the tail; abscess=Lumps or abscesses under the skin or in glands; itch=Itching, wool or hair loss; ticks=Ticks or lice seen; maggots=Wound with maggots or fly strike; wound=Open wound; ringw=Round scaly patches||'+
 'Feet and legs: lame=Limping; footswell=Swollen foot, foul smell between toes; kneel=Walking on knees, stiff legs; stiff=Stiff muscles, lockjaw||'+
 'Nerves: stagger=Staggering; fits=Fits, trembling, tongue out; circle=Circling, head pressing or blind; paralysed=Hind legs paralysed||'+
 'Blood: pale=Pale eyelids and gums (check the lower eyelid); yellow=Yellow eyes or gums||'+
 'Breeding and young: abort=Abortion; retained=Afterbirth not passed; vdisch=Foul vaginal discharge; udhot=Udder hot, hard or painful; clots=Clots or watery milk; kidweak=Weak newborn kid or lamb; kiddiar=Diarrhoea in kid or lamb; prolapse=Womb or vagina pushed out; strain=Straining but no kid or lamb; ');
 PK.add('smallrum',[
 {id:'ppr',n:'Peste des petits ruminants (PPR, goat plague)',k:'disease',s:'fever:3 nasal:3 mouthulcer:4 scour:3 cough:2 fastbreath:2 dull:2 many:2 eyecloud:2 mouthscabs:2 death:1',l:2,o:1,
  d:'A very contagious virus disease of goats and sheep. High fever, runny eyes and nose that turn thick and crusted, mouth sores, foul smelling diarrhoea, pneumonia, and many deaths, especially in kids and lambs.',
  now:'Separate sick animals at once and stop selling or moving animals|Call the veterinarian; PPR is reportable|Clean eyes and nose with a clean damp cloth; give soft feed, clean water and shade|The vet can give antibiotics against secondary infection',
  no:'Do not mix new animals with the flock|Do not share feed bowls or water troughs',
  vet:'Same day: a flock can lose many animals in a week.',
  prev:'Vaccinate all goats and sheep over 3 months (PPR vaccine protects for years, free under the state programme)|Quarantine new animals for 2 to 3 weeks',
  diff:'Pneumonia and enterotoxaemia look similar; goat pox gives skin lesions; FMD gives foot blisters.'},
 {id:'goatpox',n:'Goat pox and sheep pox',k:'disease',s:'pox:5 fever:3 nasal:2 eyecloud:1 dull:2 many:2 mouthscabs:2 udhot:1',l:2,o:1,
  d:'A viral disease with fever, then red spots that turn into raised nodules and scabs on hairless skin, around the eyes, lips, udder and under the tail. Lambs and kids may die. Spreads by contact and contaminated bedding.',
  now:'Isolate sick animals and report to the veterinarian|Keep sores clean with mild antiseptic and protect from flies|Offer soft feed and water|The vet can treat secondary infection',
  no:'Do not sell or move animals|Do not pull off scabs',
  vet:'Same day.',
  prev:'Vaccinate on schedule in outbreak areas; quarantine new animals',
  diff:'Orf has sores on lips and nose only; mange gives itch and hair loss.'},
 {id:'orf',n:'Orf (contagious ecthyma, sore mouth)',k:'disease',s:'mouthscabs:5 mouthulcer:2 pox:1 udhot:1 kidweak:1',l:0,z:1,
  d:'A viral disease of lambs and kids with crusty sores around the lips, nostrils and sometimes the teats of the dam. People handling the animals can get painful sores on the hands.',
  now:'Isolate affected young animals|Apply soothing antiseptic or a vet-prescribed ointment to the sores and keep them clean|Offer soft feed|Wear gloves and wash hands',
  no:'Do not touch the sores with bare hands',
  vet:'If the animal cannot suckle or eat.',
  prev:'Vaccination where advised; avoid thorny feed',
  diff:'Pox gives lesions on body skin; PPR gives diarrhoea and runny eyes.'},
 {id:'enterotoxaemia',n:'Enterotoxaemia (overeating disease, pulpy kidney)',k:'emergency',s:'death:4 scour:2 fits:3 bloat:2 down:2 dull:2',l:2,
  d:'A toxin from Clostridium bacteria multiplies after sudden rich feed or a lot of grain or green fodder. Fit, well-grown animals die suddenly, or have colic, diarrhoea, fits and paddling.',
  now:'Call the vet immediately; antitoxin and antibiotics help only early|Stop all concentrates and green feed; give dry fodder|Keep the rest of the flock on dry fodder',
  no:'Do not drench a convulsing animal',
  vet:'Emergency.',
  prev:'Vaccinate the flock twice a year (ET vaccine)|Increase grain slowly over 2 weeks|Avoid sudden diet change',
  diff:'Poisoning and heat stress cause sudden death.'},
 {id:'pneumonia',n:'Pneumonia and respiratory disease',k:'disease',s:'cough:3 nasal:3 fastbreath:4 fever:3 noisy:2 dull:2 weak:1',l:1,
  d:'Infection of the lungs from cold, damp, crowding, stress and transport. Fever, cough, fast and laboured breathing, discharge from the nose, and fall in appetite.',
  now:'Move to a dry, draught-free but ventilated shed|Call the vet for antibiotics and anti-inflammatory medicine|Give shade, clean water and soft feed',
  no:'Do not drench a coughing animal|Do not keep animals in damp, crowded pens',
  vet:'Same day if breathing is laboured.',
  prev:'Dry ventilated housing, avoid stress, deworm, vaccinate where advised',
  diff:'PPR and CCPP also cause pneumonia.'},
 {id:'ccpp',n:'Contagious caprine pleuropneumonia (CCPP)',k:'disease',s:'cough:4 fastbreath:4 fever:3 nasal:2 noisy:2 many:2 dull:2',l:2,o:1,
  d:'A bacterial lung disease of goats with severe cough, laboured breathing, high fever, standing with head stretched out and rapid spread through the flock.',
  now:'Isolate sick goats and call the vet immediately; CCPP responds to specific antibiotics given early|Keep the shed dry and ventilated',
  no:'Do not mix sick and healthy goats|Do not buy goats from unknown flocks',
  vet:'Same day.',
  prev:'Vaccinate in endemic areas, quarantine new animals',
  diff:'Ordinary pneumonia spreads more slowly.'},
 {id:'haemonchus',n:'Barber pole worm (haemonchosis, anaemia)',k:'parasite',s:'pale:4 throat:4 thin:2 weak:3 scour:1 dull:1 down:1 death:1',l:1,
  d:'A blood-sucking stomach worm that thrives in warm wet weather. Pale eyelids, bottle jaw, weakness, dark dung, rapid loss of condition, and sudden deaths of young animals.',
  now:'Check the lower eyelid colour with the FAMACHA chart; pale pink or white means treat now|Call the vet or dispensary for a dung egg count and a dewormer by body weight|Give iron-rich feed, green fodder and water|Move animals from the wet pasture',
  no:'Do not deworm the whole flock regularly without testing|Do not use the same dewormer repeatedly',
  vet:'Within a day for pale eyelids or bottle jaw.',
  prev:'Targeted deworming based on eyelid colour and dung tests|Rotate grazing, avoid overgrazing wet pastures|Raise browse feed',
  diff:'Liver fluke also gives bottle jaw; tick fever gives fever.'},
 {id:'coccidiosis',n:'Coccidiosis in kids and lambs',k:'disease',s:'kiddiar:4 scour:3 bloodydung:3 weak:2 dehyd:2 thin:1',l:1,
  d:'A gut parasite of young animals in crowded dirty pens: watery or bloody diarrhoea, straining, weakness and poor growth.',
  now:'Separate sick young and move them to a clean dry area|Call the vet for an anticoccidial treatment|Give oral rehydration fluids|Clean feed and water troughs',
  no:'Do not leave feed on the floor|Do not overcrowd the pen',
  vet:'Within a day.',
  prev:'Clean dry pens, raised feeders, avoid overcrowding',
  diff:'Worms, E. coli scour and enterotoxaemia look similar.'},
 {id:'bloat',n:'Bloat',k:'emergency',s:'bloat:5 fastbreath:2 drool:1 dull:2 down:1 norum:1',l:2,
  d:'Gas trapped in the rumen after lush legumes, wet green fodder, a sudden diet change or choking. The left side swells tight.',
  now:'Keep the animal standing and walk it gently|Massage the left flank|Give a drench of a small amount of edible oil if the animal can swallow, and call the vet quickly|Move off lush pasture',
  no:'Do not drench a weak animal that cannot swallow|Do not let it lie down',
  vet:'Emergency.',
  prev:'Do not turn hungry animals into lush legumes; wilt fodder; introduce slowly',
  diff:'Enterotoxaemia and acidosis can also swell the belly.'},
 {id:'urinary',n:'Urinary stones (urolithiasis) in male goats and sheep',k:'emergency',s:'strainurine:5 dull:2 bloat:1 weak:1 fits:1',l:2,
  d:'Mineral stones block the urine tube in male animals fed high grain. The animal strains, dribbles or cannot pass urine, kicks at its belly, and the bladder may burst.',
  now:'Call the veterinarian immediately: surgery or a catheter may be needed|Stop concentrate feed; give plenty of water|Keep the animal quiet',
  no:'Do not delay: a blocked animal dies in 1 to 3 days|Do not give a drench',
  vet:'Emergency.',
  prev:'Keep the calcium to phosphorus ratio in the feed near 2:1, add salt, give clean water and limit grain|Avoid castrating young males too early',
  diff:'Colic and tetanus also cause belly pain.'},
 {id:'pregtox',n:'Pregnancy toxaemia and hypocalcaemia',k:'metabolic',s:'down:3 weak:3 dull:2 norum:2 stagger:2 costive:1 fits:1 thin:1',l:2,
  d:'In late pregnancy, especially with twins or triplets, a doe or ewe cannot eat enough. She goes off feed, wobbles, lies down, and may have fits. Low calcium can occur around kidding.',
  now:'Call the veterinarian immediately: glucose and calcium are given by injection|Offer palatable feed and warm water; keep her warm and out of the sun|Do not give grain after a long fast',
  no:'Do not wait: a doe that is down dies within 2 to 3 days',
  vet:'Emergency.',
  prev:'Feed well in the last six weeks of pregnancy, keep body condition moderate, avoid overweight|Check twin-bearing does and feed more',
  diff:'Poisoning, listeriosis and tetanus also cause weakness.'},
 {id:'mastitis',n:'Mastitis in goats and sheep',k:'disease',s:'udhot:4 clots:4 fever:1 dull:1 kidweak:1',l:1,
  d:'Infection of the udder: hot, hard or purple udder, thickened or bloody milk, and fall in milk, kids losing weight. Acute forms are serious.',
  now:'Strip the udder gently by hand and discard the milk|Call the vet for antibiotics|Keep bedding clean|Hand-feed the kid with milk from the healthy half if safe',
  no:'Do not allow kids to suck from an infected half',
  vet:'Same day if the udder is black or blue or the doe is dull.',
  prev:'Clean milking and bedding, dry-off care, teat dipping',
  diff:'Normal engorgement before kidding is not painful or clotted.'},
 {id:'footrot',n:'Foot rot and foot scald',k:'disease',s:'lame:4 footswell:4 kneel:2 fever:1',l:1,
  d:'Bacterial infection between the toes in wet muddy conditions: severe lameness, a swollen foot with foul smell, separation of the hoof horn, grazing on the knees.',
  now:'Trim away loose hoof, clean the foot and apply an antiseptic or a zinc sulphate footbath as the vet advises|Move the flock to dry ground|Treat with antibiotic injection as the vet prescribes',
  no:'Do not keep animals in wet ground|Do not trim into live tissue',
  vet:'If many animals are lame or the animal is off feed.',
  prev:'Dry floors, footbaths, regular trimming, quarantine of new animals',
  diff:'FMD gives mouth blisters; injuries give lameness in a single foot only.'},
 {id:'cla',n:'Caseous lymphadenitis (abscess disease)',k:'disease',s:'abscess:5 thin:1 cough:1',l:0,z:1,
  d:'Firm abscesses in the lymph glands of the neck, shoulder and flank that burst with thick green-white pus and spread to other animals. Rarely, they affect the lungs and internal organs.',
  now:'Isolate the affected animal|Let the abscess ripen; the vet lances it, drains the pus into a bucket, flushes with an antiseptic and burns or buries the pus|Wear gloves',
  no:'Do not lance an abscess in the open pen|Do not allow pus to fall on the floor',
  vet:'When abscesses are large or many.',
  prev:'Clean shearing and injection equipment, quarantine new stock, vaccinate if advised',
  diff:'Tooth abscess and TB can also give lumps.'},
 {id:'mange',n:'Mange, lice and ticks',k:'parasite',s:'itch:4 ticks:3 ringw:1 thin:1 pale:1',l:0,
  d:'Itching, hair or wool loss and crusts in mange; lice and ticks cause rough coat, anaemia and restlessness.',
  now:'Wash or spray all animals with a labelled acaricide or the treatment from the vet and clean the shed|Repeat after 10 to 14 days',
  no:'Do not use waste oil or crop pesticide on animals',
  vet:'If not improving in 2 weeks.',
  prev:'Treat new animals, clean sheds, regular dipping where advised',
  diff:'Orf and ringworm have different patterns of sores.'},
 {id:'flystrike',n:'Fly strike and maggot wounds',k:'injury',s:'maggots:5 wound:3 dull:1',l:1,
  d:'Blowflies lay eggs on wounds, dung-soiled wool or skin and the maggots eat the flesh.',
  now:'Clip the area, remove maggots, clean and apply a labelled fly-repellent dressing|Call the vet for antibiotics and tetanus protection for deep wounds',
  no:'Do not leave maggots|Do not use strong chemicals in the wound',
  vet:'Same day for large wounds.',
  prev:'Treat wounds early, dock and crutch wool, control flies',
  diff:'Foot rot and abscess also smell.'},
 {id:'tetanus',n:'Tetanus',k:'emergency',s:'stiff:5 fits:2 kneel:1 down:1 drool:1',l:2,
  d:'Spores enter a deep wound (castration, docking, birth). Stiff muscles, locked jaw, stiff legs and tail, and spasms.',
  now:'Call the vet immediately: antitoxin and antibiotics|Keep the animal in a quiet dark shed with water and soft feed|Clean the wound',
  no:'Do not use rough handling or loud noise',
  vet:'Emergency.',
  prev:'Clean instruments, tetanus vaccination in the flock (often combined with ET vaccine)',
  diff:'Polioencephalomalacia and hypocalcaemia can also cause stiffness.'},
 {id:'polio',n:'Polioencephalomalacia (thiamine deficiency)',k:'metabolic',s:'stagger:3 circle:3 fits:3 down:2 dull:2',l:2,
  d:'Following a high grain diet, change of feed, or heavy worm burden, animals become blind, press their head, circle, and may have fits with the head thrown back.',
  now:'Call the vet at once: thiamine (vitamin B1) injections work if given early|Remove grain and give hay and water|Keep the animal in a quiet place',
  no:'Do not wait',
  vet:'Emergency.',
  prev:'Slow feed changes, roughage, deworming',
  diff:'Listeriosis, tetanus, lead poisoning and rabies have overlapping signs.'},
 {id:'abortion',n:'Abortion in goats and sheep',k:'disease',s:'abort:5 retained:2 vdisch:2 fever:1',l:1,z:1,
  d:'Causes include brucellosis, chlamydia, toxoplasmosis, Q fever, infection, poor nutrition, stress and poisoning. Some can infect people, especially pregnant women.',
  now:'Isolate the aborting animal and bury or burn the afterbirth and foetus with lime|Wear gloves and wash hands; keep pregnant women away|Call the vet to collect samples|Disinfect the pen',
  no:'Do not handle the foetus with bare hands|Do not feed the afterbirth to dogs',
  vet:'Within a day, especially if more than one animal aborts.',
  prev:'Vaccinate against brucellosis and chlamydia where available|Test and quarantine new animals|Good feed',
  diff:'A single abortion may be an accident; several is an outbreak.'},
 {id:'kiddiarrhoea',n:'Diarrhoea and weakness in kids and lambs',k:'disease',s:'kiddiar:5 dehyd:3 weak:3 kidweak:2 scour:2',l:1,
  d:'Causes: infection (E. coli, rotavirus), cold, overfeeding or poor colostrum. Dehydration kills fast.',
  now:'Give oral rehydration solution between milk feeds|Keep the young warm and dry|Check the colostrum intake and call the vet if the kid is down, cold or very weak',
  no:'Do not stop all milk|Do not give antibiotics without advice',
  vet:'Same day if the kid is weak.',
  prev:'Colostrum within hours after birth, clean kidding pen, dry bedding',
  diff:'Coccidiosis is older kids with blood in the dung.'},
 {id:'heat',n:'Heat stress',k:'emergency',s:'fastbreath:4 drool:2 weak:2 dull:2 down:1',l:2,
  d:'Panting, open-mouth breathing, drooling and collapse in very hot weather, especially in exotic and wool breeds.',
  now:'Move to shade, wet the body with cool water, give cool water to drink|Call the vet for a collapsed animal',
  no:'Do not handle animals in the heat of the day',
  vet:'Immediate if collapsed.',
  prev:'Shade, ventilation, water, grazing in the cool hours',
  diff:'Pneumonia and poisoning cause fast breathing too.'},
 {id:'poison',n:'Poisoning',k:'emergency',s:'fits:3 stagger:3 drool:3 scour:2 bloat:1 dull:2 death:3 fastbreath:2 many:2',l:2,
  d:'Common sources: oleander, castor, lantana, sorghum shoots, wilted wild cherry, plastic and pesticide-treated crops, and spoiled feed.',
  now:'Call the vet immediately and say what the flock could have eaten|Remove the suspect feed and animals from the area|Keep a sample of the feed or plant|Keep affected animals quiet',
  no:'Do not make animals vomit or give home remedies',
  vet:'Emergency.',
  prev:'Know poisonous plants in your area; keep pesticide containers locked up',
  diff:'Infectious disease is more gradual and has fever.'},
 {id:'lamb',n:'Difficult birth and prolapse',k:'emergency',s:'strain:5 prolapse:4 weak:1',l:2,
  d:'The doe or ewe strains without progress, or the vagina or womb is pushed out.',
  now:'Call the vet early|Keep the animal calm and the prolapsed tissue clean and moist (wrap in a clean wet cloth)|Raise the hindquarters if possible',
  no:'Do not pull with force or ropes|Do not use dirty hands',
  vet:'Emergency.',
  prev:'Good body condition, do not breed too young',
  diff:'Straining can be a bladder stone problem in males only.'},
 {id:'cupoison',n:'Copper poisoning in sheep',k:'poisoning',s:'yellow:4 pale:2 weak:3 down:2 dull:2 death:2 many:1',l:2,
  d:'Sheep are very sensitive to copper. Feed meant for goats or cattle, copper-rich mineral mixtures or copper-treated pasture cause a sudden crisis: jaundice, dark red urine, weakness and death within days, often weeks after the exposure.',
  now:'Call the vet immediately|Stop all copper-containing feed and minerals at once|Provide shade, water and rest',
  no:'Do not feed cattle or goat mineral mixtures, concentrates or blocks to sheep|Do not stress the flock',
  vet:'Emergency.',
  prev:'Use a sheep-specific mineral mixture, check the label for copper|Keep sheep away from copper sprays and treated timber',
  diff:'Leptospirosis, haemonchosis and other poisonings also cause pale or yellow signs.'},
 {id:'cu',n:'Copper, selenium and mineral deficiency',k:'metabolic',s:'kidweak:3 paralysed:2 thin:2 kneel:1 stagger:2 abort:1',l:0,
  d:'Weak or stiff newborns, wobbling gait, poor growth and faded coats. Copper shortage in sheep and goats, selenium shortage in kids with stiff muscles. Too much copper kills sheep.',
  now:'Ask the vet about a mineral mixture that is correct for your area and species|Do not give goat mineral mixtures high in copper to sheep',
  no:'Do not give copper supplements to sheep without veterinary advice',
  vet:'Within a few days.',
  prev:'Area-specific mineral blocks',
  diff:'Tetanus and infectious abortion cause related signs.'}
 ]);
})();

/* Poultry: chickens (broiler, layer, desi), ducks, quail, turkey. DRAFT. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.SEGS.poultry={name:'Poultry',ic:'hen'};
 PK.signs('poultry',
 'Flock: many=Many birds sick, spreading fast; death=Sudden deaths (more than usual); huddle=Huddled, ruffled feathers, sleepy; offfeed=Not eating or drinking; thin=Poor growth, thin or uneven flock; chicks=Chicks under 3 weeks||'+
 'Breathing and head: gasp=Gasping, open-mouth breathing; sneeze=Sneezing, nasal discharge; rattle=Rattling or gurgling breath, snicking; facial=Swollen face or eyes; foamy=Foamy or watery eyes; mouthplaque=Cheesy yellow patches in mouth or throat; combpale=Pale comb; combblue=Blue or dark comb and wattles; wattle=Swollen wattles or head, bleeding under the skin||'+
 'Droppings: whitewash=White watery or chalky droppings; green=Green or greenish watery droppings; bloodydrop=Bloody droppings; sulphur=Yellow or sulphur-colour foamy droppings; undigested=Undigested feed in droppings; pasty=Pasted vent (droppings stuck to the vent)||'+
 'Nerves and legs: twist=Twisted neck, circling or backward falling; paralysis=Paralysis, one leg forward and one back (splits); curled=Curled toes, walking on hocks; tremor=Trembling, wobbly head; wingdrop=Drooping wings; limp=Weak legs, swollen hock or joints, lameness; lame=Bent or crooked legs in a growing bird||'+
 'Skin, feathers and parasites: pox=Scabby wart-like lumps on comb, face and legs; lice=Lice, mites or red mites seen; featherpeck=Feather pecking, bare patches, cannibalism; blister=Blister on the breast or hocks||'+
 'Laying hens: eggdrop=Sudden drop in egg production; softegg=Soft, thin, rough or misshapen eggs; prolapse=Vent swollen or pushed out; abdswell=Swollen water-filled belly; fatty=Very fat hen, pale comb, found dead; ');
 PK.add('poultry',[
 {id:'ranikhet',n:'Newcastle disease (Ranikhet)',k:'disease',s:'many:3 death:3 gasp:3 rattle:2 green:3 twist:4 paralysis:2 eggdrop:2 huddle:2 wingdrop:2 wattle:1',l:2,o:1,
  alt:'Ranikhet',
  d:'A very contagious virus disease. Birds are sleepy, with greenish watery droppings, gasping and rattling breath, then twisting of the neck, paralysis of legs or wings, drop in eggs and large numbers of deaths in 3 to 5 days.',
  now:'Isolate sick birds at once and stop selling or moving birds, eggs, crates and manure|Report to the veterinarian or the animal husbandry office|There is no cure; support birds with clean water and shade, and the vet can help with secondary infection|Burn or bury dead birds deep with lime|Disinfect sheds and equipment',
  no:'Do not sell or give away sick or dead birds|Do not allow visitors, vehicles and wild birds to enter|Do not mix new birds',
  vet:'Same day.',
  prev:'Vaccinate on the schedule (RD F1 or Lasota on day 5 to 7, boosters, and RD R2B in layers and breeders)|Biosecurity: foot dips, clean water, restrict visitors',
  diff:'Avian influenza has swollen wattles and sudden deaths with blue comb; IB gives mainly breathing signs; fowl cholera gives swollen wattles with green watery droppings.'},
 {id:'ai',n:'Avian influenza (bird flu)',k:'disease',s:'death:5 many:3 combblue:3 wattle:3 facial:2 huddle:2 green:1 gasp:2 offfeed:2 eggdrop:2',l:2,o:1,z:1,
  d:'A virus disease that can kill nearly all birds of a flock in 1 to 3 days. Signs: sudden deaths, swollen head and face, blue comb and wattles, bleeding on the shanks, drop in feed intake and eggs. Some strains infect people.',
  now:'Treat as an emergency: report at once to the veterinary office or the district animal husbandry department; the disease is notifiable|Isolate the shed, restrict movement of people, vehicles and birds; avoid touching sick or dead birds with bare hands|Wear gloves, mask and boots when handling; wash and change clothes after|Do not move or sell anything until the authorities allow it|Follow official instructions for culling and disposal',
  no:'Never sell, eat or give away sick or dead birds or eggs from the flock|Do not take a sick bird to a market or another farm|Do not bury carcasses in a way that stray dogs or wild birds can get at them',
  vet:'Immediate emergency and a public health concern: anyone with fever or cough after contact should see a doctor.',
  prev:'Strong biosecurity, no contact with wild birds or ducks, clean water, farm entry controls',
  diff:'Newcastle disease and fowl cholera have similar signs; only a lab test tells them apart.'},
 {id:'gumboro',n:'Gumboro disease (infectious bursal disease)',k:'disease',s:'whitewash:3 huddle:3 many:2 offfeed:2 featherpeck:1 chicks:2 death:2 thin:1',l:1,
  d:'A virus that attacks the immune system of chicks of 3 to 6 weeks. Whitish watery droppings, ruffled feathers, picking at the vent, rapid spread, and deaths. Survivors are weak and get other diseases.',
  now:'Call the vet to confirm and for supportive treatment|Give electrolytes and vitamins, keep the shed warm and the litter dry|Clean and disinfect between batches',
  no:'Do not use antibiotics alone: they do not treat viruses|Do not place new chicks on old litter',
  vet:'Same day if deaths rise.',
  prev:'Vaccinate on the schedule (IBD vaccine days 10 to 14 and 21 to 24 as per local advice)|Clean-out and rest between batches',
  diff:'Coccidiosis has bloody droppings; Newcastle has nervous signs.'},
 {id:'marek',n:'Marek\u2019s disease',k:'disease',s:'paralysis:5 wingdrop:2 thin:2 combpale:1 limp:1',l:0,
  d:'A herpesvirus disease of birds 6 to 20 weeks old: paralysis of one or both legs with one leg stretched forward and the other back, drooping wing, and thinness. Tumours may be found at death.',
  now:'Remove and cull the affected birds|Keep the rest in a clean, dry shed|Call the vet to confirm|Follow a good clean-out between batches',
  no:'Do not treat with antibiotics or keep paralysed birds',
  vet:'When losses are high.',
  prev:'Vaccinate chicks on the day of hatch (Marek\u2019s vaccine)|Brood chicks apart from older birds',
  diff:'Newcastle gives twisted neck and breathing signs; vitamin deficiency gives curled toes.'},
 {id:'fowlpox',n:'Fowl pox',k:'disease',s:'pox:5 mouthplaque:3 eggdrop:1 thin:1 foamy:1',l:0,
  d:'A virus spread by mosquitoes and contact. Scabby, wart-like lumps on the comb, wattles, face and legs (dry form), or yellow cheesy patches in the mouth and throat (wet form) that make eating difficult.',
  now:'Isolate affected birds and keep them in a clean shed|Dab the scabs with a mild antiseptic such as iodine, without tearing them|Give vitamins and soft feed|Control mosquitoes|Call the vet for secondary infection',
  no:'Do not pull off scabs by force',
  vet:'If birds cannot eat or many are affected.',
  prev:'Vaccinate (fowl pox vaccine by wing web) where the disease is common|Mosquito control',
  diff:'Vitamin A deficiency and trichomoniasis give mouth lesions.'},
 {id:'coryza',n:'Infectious coryza (swollen head)',k:'disease',s:'facial:5 foamy:3 sneeze:3 rattle:1 offfeed:1 eggdrop:2',l:1,
  d:'A bacterial disease of adult and growing birds causing swollen face, sticky nasal discharge with a foul smell, closed eyes and drop in eggs.',
  now:'Isolate the sick birds|Call the vet for the right antibiotic (sulpha drugs and others)|Improve ventilation and cleanliness|Clean waterers daily',
  no:'Do not keep birds of different ages together|Do not keep carrier birds',
  vet:'Within a day or two.',
  prev:'All-in all-out management, vaccination where the disease is common, closed flock',
  diff:'Fowl cholera and CRD also have facial or breathing signs.'},
 {id:'crd',n:'Chronic respiratory disease (CRD, mycoplasma)',k:'disease',s:'rattle:4 sneeze:3 gasp:2 foamy:2 thin:2 eggdrop:1 many:1',l:1,
  d:'Slowly spreading infection with rattling breath, sneezing, foamy eyes, poor growth, and lowered egg production, worse with dust, ammonia and stress.',
  now:'Call the vet for antibiotic treatment and a diagnosis|Improve ventilation, reduce dust and ammonia, and keep litter dry|Reduce stress and overcrowding',
  no:'Do not use the same antibiotic again and again without veterinary advice',
  vet:'Within a few days.',
  prev:'Mycoplasma-free chicks, good ventilation, biosecurity, vaccination where used',
  diff:'Infectious bronchitis and Newcastle disease are more sudden.'},
 {id:'ib',n:'Infectious bronchitis',k:'disease',s:'sneeze:3 rattle:3 gasp:2 softegg:4 eggdrop:3 chicks:1 huddle:1',l:1,
  d:'A virus that causes breathing signs in chicks and egg-quality problems in layers: sudden drop in eggs, soft, thin or rough shells, watery egg white.',
  now:'Support with vitamins and electrolytes and keep the shed warm and well ventilated|Call the vet to confirm and to treat secondary infection|Isolate new birds',
  no:'Do not rely on antibiotics alone',
  vet:'Within a few days.',
  prev:'Vaccination on schedule, biosecurity',
  diff:'Newcastle disease has more severe nervous signs; calcium shortage gives soft shells without breathing signs.'},
 {id:'cocci',n:'Coccidiosis',k:'disease',s:'bloodydrop:5 sulphur:2 huddle:3 whitewash:1 thin:2 offfeed:2 chicks:2 combpale:1 death:1 many:1',l:1,
  d:'A gut parasite of chicks and growing birds on damp litter, with bloody or brown droppings, ruffled feathers, pale comb, and weight loss.',
  now:'Call the vet for an anticoccidial medicine in drinking water|Keep litter dry; remove wet litter and clean waterers|Give vitamin K and A supplement as the vet advises',
  no:'Do not overcrowd or let litter get wet',
  vet:'Same day if deaths occur.',
  prev:'Dry litter, coccidiostat in starter feed or vaccination, avoid overcrowding',
  diff:'Necrotic enteritis and other bacterial infections can also cause bloody droppings.'},
 {id:'cholera',n:'Fowl cholera',k:'disease',s:'death:3 green:3 wattle:3 combblue:2 limp:2 gasp:2 huddle:2 offfeed:2 many:2',l:1,
  d:'A bacterial disease of adult birds: sudden deaths, swollen wattles, greenish or yellow watery droppings, fever, and swollen joints in chronic cases.',
  now:'Isolate sick birds and call the vet: antibiotics (sulpha drugs and others) work if started early|Burn or bury dead birds deep|Disinfect the shed and water',
  no:'Do not allow rats, wild birds and visitors',
  vet:'Same day.',
  prev:'Vaccination where the disease occurs, pest and rodent control, biosecurity',
  diff:'Newcastle and bird flu have similar signs, so laboratory testing may be needed.'},
 {id:'pullorum',n:'Pullorum and fowl typhoid (salmonellosis)',k:'disease',s:'whitewash:4 chicks:3 pasty:3 huddle:3 death:3 combpale:1 limp:1',l:1,z:1,
  d:'Bacteria pass from the hen to the egg and chick: chicks have white pasty vent, sleepiness and die in 1 to 3 weeks. Adults get pale combs and greenish diarrhoea.',
  now:'Isolate sick chicks and keep them warm; call the vet for antibiotics|Clean and disinfect the brooder|Wash hands after handling birds',
  no:'Do not use eggs from known infected hens for hatching',
  vet:'Same day if chicks are dying.',
  prev:'Buy chicks from pullorum-free hatcheries, hatchery hygiene, clean water',
  diff:'Omphalitis and E. coli infection of chicks have similar signs.'},
 {id:'ecoli',n:'Colibacillosis (E. coli infection)',k:'disease',s:'rattle:2 chicks:2 huddle:2 whitewash:2 death:2 abdswell:1 offfeed:1',l:1,
  d:'A common secondary infection caused by dirty housing, poor ventilation, dusty or wet litter and viral disease: respiratory signs, inflammation of the air sacs, and chick death.',
  now:'Call the vet for a culture and sensitivity test to pick an antibiotic|Clean the shed and improve ventilation|Remove wet litter and clean waterers',
  no:'Do not use antibiotics without veterinary guidance',
  vet:'Within a day or two.',
  prev:'Hygiene, clean drinking water, good ventilation',
  diff:'CRD, IB and Newcastle have similar signs.'},
 {id:'aspergillosis',n:'Aspergillosis (brooder pneumonia)',k:'disease',s:'gasp:4 chicks:3 rattle:2 huddle:2 death:2',l:1,
  d:'Mould spores from damp litter, spoiled grain or incubators cause gasping and many deaths in chicks under 3 weeks.',
  now:'Remove and replace damp, mouldy litter and feed|Call the vet|Clean and disinfect the incubator and brooder',
  no:'Do not reuse mouldy litter or feed',
  vet:'Within a day.',
  prev:'Dry litter, store grain dry, disinfect incubators',
  diff:'Gumboro and pneumonia have similar breathing signs.'},
 {id:'aflatoxin',n:'Mycotoxicosis (aflatoxin and mould in feed)',k:'poisoning',s:'thin:3 combpale:1 eggdrop:2 offfeed:2 death:1 huddle:1 bloodydrop:1',l:1,
  d:'Mouldy maize, groundnut cake and other feed contain toxins that damage the liver. Poor growth, weak legs, bruising, drop in eggs and deaths, and lowered immunity.',
  now:'Stop the suspect feed, replace with fresh clean feed and send a sample for testing|Ask the vet about toxin binders and liver support|Store feed dry',
  no:'Do not feed mouldy or damp feed',
  vet:'Within a few days.',
  prev:'Buy tested feed ingredients, store in dry places, use mould inhibitors in the rainy season',
  diff:'Gumboro and many infectious diseases look the same.'},
 {id:'heat',n:'Heat stress',k:'emergency',s:'gasp:4 wingdrop:3 death:3 offfeed:2 huddle:1 eggdrop:2 softegg:2',l:2,
  d:'In very hot weather birds pant with open beaks, hold wings away from the body, drink more and eat less. Many birds, especially heavy broilers, can die in a day.',
  now:'Increase ventilation, open sides, run fans and fogger or sprinkler on the roof|Give cool clean water with electrolytes and vitamin C|Feed at the cool times of the day and do not handle birds in the heat|Reduce stocking density|Call the vet if many birds are collapsing',
  no:'Do not handle, vaccinate or move birds during peak heat',
  vet:'If many are dying.',
  prev:'Insulated roof, shade, ventilation and lower density, cool water',
  diff:'Newcastle disease and bird flu also cause gasping and deaths, but with other signs.'},
 {id:'softegg',n:'Soft shells and poor egg quality (calcium and vitamin D shortage)',k:'metabolic',s:'softegg:5 eggdrop:1 limp:1',l:0,
  d:'Thin, rough or soft shells from calcium or vitamin D3 shortage, heat, old hens, or viral disease.',
  now:'Check the feed for calcium (3.5 to 4% in layer feed) and vitamin D3, offer shell grit or limestone separately|Give cool water and reduce heat|Call the vet if the problem is sudden and with breathing signs',
  no:'Do not overfeed calcium to growing pullets',
  vet:'If eggs fall below normal and shells stay poor.',
  prev:'Quality layer feed, shell grit, heat control',
  diff:'IB and egg drop syndrome also cause thin shells.'},
 {id:'prolapse',n:'Vent prolapse, cannibalism and feather pecking',k:'disease',s:'prolapse:5 featherpeck:3 blister:1',l:1,
  d:'In laying hens, the oviduct prolapses after laying too early, too large an egg, fatty hens or injury, and other hens peck at it. Feather pecking and cannibalism come from crowding, bright light, boredom, low protein or salt.',
  now:'Remove the affected hen and isolate her; wash the prolapsed tissue with warm saline and replace it gently, or call the vet|Reduce light intensity and crowding, give more feeders and perches|Check protein and salt in the feed',
  no:'Do not leave hens with prolapse among the flock: others will peck them to death',
  vet:'If prolapse repeats.',
  prev:'Light control, correct body weight at the start of lay, enough space, good feed, beak trimming where advised',
  diff:'Egg peritonitis and internal laying also cause abdominal signs.'},
 {id:'ascites',n:'Ascites (water belly) and sudden death in fast-growing broilers',k:'metabolic',s:'abdswell:5 gasp:2 combblue:2 death:2 thin:1',l:0,
  d:'Fast-growing broilers kept in cold or poorly ventilated sheds, at high altitude or on high-energy feed develop heart failure and a water-filled belly.',
  now:'Improve ventilation and avoid chilling the chicks|Control feed intake and growth rate in the first weeks|Call the vet for advice',
  no:'Do not overfeed energy-dense feed in cold weather',
  vet:'If more than 1 to 2% of the flock is affected.',
  prev:'Good air quality and a slower early growth programme',
  diff:'Heart disease and liver problems can also cause belly swelling.'},
 {id:'litter',n:'Lice, mites and red mites',k:'parasite',s:'lice:5 thin:1 combpale:2 huddle:1 eggdrop:1',l:0,
  d:'Lice and mites live on the skin and feathers and in cracks of the shed; red mites feed at night, causing anaemia, pale combs, restlessness and falling egg production.',
  now:'Treat birds and the shed with a labelled product and repeat after 7 to 10 days|Dust bath with dry ash and sulphur helps backyard flocks|Clean cracks and perches; check at night with a torch',
  no:'Do not use crop pesticides on birds or in nest boxes',
  vet:'If birds are pale and weak.',
  prev:'Regular shed cleaning, dust baths, treating new birds',
  diff:'Anaemia from worms or poor feed also gives a pale comb.'},
 {id:'worms',n:'Intestinal worms',k:'parasite',s:'thin:3 whitewash:1 combpale:2 undigested:1 eggdrop:1 undigested:1',l:0,
  d:'Roundworms and tapeworms steal feed and cause poor growth, weak birds, pale comb and drop in eggs, mostly in free-range and backyard birds.',
  now:'Deworm all birds with a labelled poultry dewormer as the vet advises, and repeat as advised|Clean the litter and keep the run dry',
  no:'Do not deworm with sheep or cattle medicines without veterinary advice',
  vet:'If birds are thin and weak.',
  prev:'Regular deworming (every 2 to 3 months in backyard birds), clean yards',
  diff:'Coccidiosis gives bloody droppings.'},
 {id:'rickets',n:'Rickets, leg weakness and curled toe paralysis (vitamin and mineral deficiencies)',k:'metabolic',s:'curled:4 limp:3 lame:3 thin:2 chicks:1',l:0,
  d:'Curled toes point to riboflavin (B2) deficiency; bent legs and soft bones to calcium, phosphorus or vitamin D3 shortage; slipped tendon (perosis) to manganese and choline shortage.',
  now:'Check the feed formula for vitamins and minerals and replace with a good-quality ration|Give a vitamin supplement and avoid slippery floors|Cull badly affected birds',
  no:'Do not make feed at home without a balanced formula',
  vet:'If many chicks are affected.',
  prev:'Quality balanced feed, correct premixes, good litter',
  diff:'Marek\u2019s gives splits and paralysis in older birds.'},
 {id:'botulism',n:'Botulism (limberneck)',k:'poisoning',s:'paralysis:4 wingdrop:3 death:2 many:1 huddle:1',l:1,
  d:'Birds eat maggots from rotting carcasses or spoiled feed and water: floppy neck and wings, weakness, and deaths.',
  now:'Remove carcasses and rotting waste and clean the area|Provide clean water; the vet may advise an antitoxin or supportive care|Move birds away from the contaminated area',
  no:'Do not allow birds to scavenge dead animals',
  vet:'Within a day.',
  prev:'Prompt disposal of dead birds, clean wet areas',
  diff:'Marek\u2019s disease has a slower course.'},
 {id:'duckplague',n:'Duck plague and duck virus hepatitis',k:'disease',s:'death:4 many:3 twist:1 paralysis:1 chicks:1 bloodydrop:1 huddle:2 offfeed:2',l:2,o:1,
  d:'Virus diseases of ducks. Duck plague causes sudden deaths, bloody discharge from the vent, droopiness and drop in eggs. Duck virus hepatitis kills ducklings under 3 weeks within hours with spasms.',
  now:'Isolate sick ducks and report to the vet|Keep ducks off shared ponds|Vaccinate healthy ducks as the vet advises|Bury or burn dead birds with lime',
  no:'Do not allow free movement of ducks to common water bodies|Do not sell sick ducks',
  vet:'Same day.',
  prev:'Vaccination on schedule, closed flock, clean water',
  diff:'Fowl cholera, avian influenza and botulism have similar signs.'},
 {id:'ae',n:'Avian encephalomyelitis (epidemic tremor)',k:'disease',s:'tremor:5 chicks:3 paralysis:2 limp:1 eggdrop:1',l:1,
  d:'A virus of chicks of 1 to 3 weeks: trembling of the head and neck, wobbling, then paralysis. Breeder hens may drop eggs for a week or two.',
  now:'Cull badly affected chicks and call the vet|Keep the rest warm and well fed|Clean and disinfect between batches',
  no:'Do not use medicines expecting a cure: it is a virus',
  vet:'Within a few days.',
  prev:'Vaccinate the breeder flock before lay; buy chicks from vaccinated breeders',
  diff:'Newcastle disease causes breathing signs; vitamin E deficiency also causes a head tremor.'},
 {id:'fatty',n:'Fatty liver syndrome in layers',k:'metabolic',s:'fatty:5 combpale:2 eggdrop:2 death:1 abdswell:1',l:0,
  d:'Overweight hens in hot weather suddenly die with a pale comb or stop laying; the liver is large and fatty.',
  now:'Check the feed energy and calcium; avoid overfeeding and keep hens cool|Give choline and vitamin E supplements as the nutritionist advises|Reduce body weight with a balanced layer ration',
  no:'Do not feed extra grain or kitchen scraps to layers',
  vet:'If deaths continue.',
  prev:'Controlled energy intake, heat control, regular body-weight checks',
  diff:'Heat stress and infectious diseases also kill hens suddenly.'},
 {id:'omphalitis',n:'Chick weakness, pasted vent and navel infection',k:'disease',s:'chicks:3 pasty:5 huddle:3 offfeed:2 death:1',l:1,
  d:'Chicks with an unhealed navel, pasted vent, weak and chilled in the first days.',
  now:'Keep the brooder at the correct temperature (about 32 to 35 C in week one), clean the vents gently with warm water, and give electrolytes and vitamins|Call the vet if deaths exceed 1%',
  no:'Do not chill chicks or overheat them',
  vet:'If mortality is high.',
  prev:'Clean hatchery and brooder, correct temperature, clean water',
  diff:'Pullorum and E. coli infection cause similar signs.'}
 ]);
})();

/* Pigs. DRAFT. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.SEGS.pig={name:'Pigs',ic:'pig'};
 PK.signs('pig',
 'General: many=Many pigs sick or dying together; death=Sudden deaths; fever=High fever, shivering, huddling; offfeed=Not eating; thin=Poor growth or thin; weak=Weak, wobbly or down; pale=Pale skin or gums||'+
 'Skin: redpatch=Diamond-shaped or square raised red patches; purple=Purple or blue-red skin on ears, belly, legs; haemorrhage=Red spots or bruising on the skin; greasy=Greasy brown crusts; itch=Intense itching, scratching, thick crusts; ears=Ear tips dark or sore||'+
 'Breathing and gut: cough=Coughing; fastbreath=Fast or laboured breathing; scour=Diarrhoea; bloodydung=Bloody diarrhoea; vomit=Vomiting; costive=Constipation||'+
 'Eyes and nerves: eyegum=Eye discharge, gummy eyes; stagger=Staggering, hind legs weak; fits=Fits, paddling, tremors; shiver=Newborn piglets shivering; lame=Lameness, swollen joints; mouthbl=Blisters on snout, mouth or feet||'+
 'Breeding and sows: abort=Abortion, stillbirths or mummified piglets; milkless=Sow has no milk or is dull after farrowing; udhot=Hot hard udder; farrowdead=Piglets weak or dying within days; prolapse=Rectal or vaginal prolapse; tongue=Measly white cysts under the tongue (seen at slaughter or in the meat)');
 PK.add('pig',[
 {id:'asf',n:'African swine fever (ASF)',k:'disease',s:'death:4 many:4 fever:3 purple:3 haemorrhage:3 offfeed:3 abort:2 bloodydung:2 vomit:1',l:2,o:1,
  d:'A very contagious and almost always fatal virus disease of pigs (no vaccine and no cure). High fever, loss of appetite, purple or red skin on the ears, belly and legs, bloody diarrhoea, abortion and deaths in 1 to 10 days. It does not infect people. It has spread across North-East India and other states.',
  now:'Report immediately to the district veterinary officer: ASF is notifiable and the authorities will lead culling and disinfection|Stop all movement of pigs, pork, feed, people and vehicles to and from the farm|Do not sell or slaughter sick pigs; do not feed them to others|Wear separate boots and clothes, wash hands, and disinfect with a labelled disinfectant or 2% sodium hydroxide where advised',
  no:'Never feed swill or kitchen waste, especially if it contains pork|Never sell sick or dead pigs or pork|Do not buy pigs from outside',
  vet:'Immediate emergency and government report.',
  prev:'Strict biosecurity, no swill feeding, closed herd, fencing against wild boars, disinfection of vehicles and boots, quarantine of any new pig',
  diff:'Classical swine fever, erysipelas, salmonella and PRRS look the same; only a lab test can tell them apart.'},
 {id:'csf',n:'Classical swine fever (hog cholera)',k:'disease',s:'fever:3 many:3 purple:3 haemorrhage:3 eyegum:2 scour:2 costive:1 stagger:2 abort:2 death:2 offfeed:2',l:2,o:1,
  d:'A virus disease with high fever, huddling, loss of appetite, gummy eyes, constipation then diarrhoea, purple skin patches, staggering and many deaths. Sows abort or have weak piglets.',
  now:'Isolate sick pigs and report to the veterinarian; the disease is notifiable|Provide clean water and shade|Stop all movement; disinfect pens',
  no:'Do not sell sick pigs or pork|Do not feed swill',
  vet:'Same day.',
  prev:'Vaccinate all pigs (CSF vaccine, as advised by the department of animal husbandry)|Biosecurity',
  diff:'African swine fever looks the same but vaccination protects only against CSF.'},
 {id:'fmd',n:'Foot and mouth disease in pigs',k:'disease',s:'mouthbl:4 lame:3 fever:2 offfeed:2 many:2',l:2,o:1,
  d:'Blisters on the snout, in the mouth and on the feet and teats, with lameness and loss of appetite. Piglets can die suddenly.',
  now:'Isolate sick pigs and report to the vet|Keep floors clean and dry; soft feed and water',
  no:'Do not move animals|Do not share equipment',
  vet:'Same day.',
  prev:'Vaccinate on the programme, biosecurity',
  diff:'Vesicular diseases look the same.'},
 {id:'erysipelas',n:'Swine erysipelas (diamond skin disease)',k:'disease',s:'redpatch:5 fever:3 lame:2 offfeed:2 death:2 abort:1',l:1,z:1,
  d:'A bacterial disease with sudden high fever and square or diamond-shaped raised red patches on the skin, stiffness and swollen joints. Chronic cases show swollen joints and heart disease.',
  now:'Call the vet: penicillin works well when given early|Keep the pig in cool shade with water; isolate',
  no:'Do not delay treatment|Wear gloves: people can get a skin infection',
  vet:'Same day.',
  prev:'Vaccinate breeding stock, clean pens',
  diff:'CSF and ASF have purple patches and many deaths.'},
 {id:'pneumonia',n:'Pneumonia and respiratory disease',k:'disease',s:'cough:4 fastbreath:4 fever:2 offfeed:2 thin:2',l:1,
  d:'Coughing and laboured breathing, usually from poor ventilation, dust and ammonia, crowding and weather changes. Often involves mycoplasma and bacteria.',
  now:'Improve ventilation and reduce dust and ammonia|Call the vet for antibiotic therapy|Provide clean water and reduce stocking density',
  no:'Do not keep pigs in a damp, closed and crowded shed',
  vet:'Within a day or two.',
  prev:'Ventilation, all-in all-out, vaccination where advised',
  diff:'Swine flu gives a sudden outbreak with fever.'},
 {id:'pigscour',n:'Piglet diarrhoea (scours)',k:'disease',s:'scour:5 weak:3 shiver:1 farrowdead:2 thin:1',l:1,
  d:'Common in the first weeks: from E. coli, rotavirus, coccidia, cold, and a sow with no milk. The risk is dehydration and chill.',
  now:'Keep piglets warm (creep heat around 30 to 32 C in week one) and dry|Give oral rehydration fluid|Call the vet for the right antibiotic|Make sure the sow has milk',
  no:'Do not allow chilling or wet floors',
  vet:'Same day if many piglets are affected.',
  prev:'Clean farrowing pens, colostrum, dry floors, vaccination of sows where advised',
  diff:'TGE and ASF also give diarrhoea.'},
 {id:'anaemia',n:'Anaemia of suckling piglets (iron deficiency)',k:'metabolic',s:'pale:4 thin:3 weak:2 shiver:1',l:0,
  d:'Piglets reared on concrete or without soil lack iron: pale skin, rough coat, fast breathing, poor growth.',
  now:'Give an iron injection or oral iron within 3 days of birth (as advised by the vet) and provide clean soil or iron supplement|Repeat if advised',
  no:'Do not give iron more than the label dose',
  vet:'If piglets are pale and weak.',
  prev:'Iron injection on days 2 to 3, creep feed',
  diff:'Worms and mange also slow growth.'},
 {id:'mange',n:'Mange and lice',k:'parasite',s:'itch:5 greasy:2 ears:2 thin:1',l:0,
  d:'Intense scratching, rubbing against walls, thick crusts on ears and the skin, hair loss and slow growth.',
  now:'Treat all pigs and sows with a labelled treatment (injection or wash) as the vet advises and repeat after 2 weeks|Clean and disinfect the pens',
  no:'Do not use crop pesticide or waste oil',
  vet:'If widespread.',
  prev:'Treat sows before farrowing, treat new pigs, clean pens',
  diff:'Greasy pig disease has a brown greasy exudate.'},
 {id:'worms',n:'Worms (roundworm, whipworm, lungworm)',k:'parasite',s:'thin:4 cough:2 scour:1 pale:1',l:0,
  d:'Common in pigs reared on dirty floors or in soil: poor growth, pot belly, rough coat.',
  now:'Deworm with a labelled pig dewormer as advised, repeating on schedule|Keep the floor clean and dry|Collect a dung sample for testing',
  no:'Do not use cattle or goat dewormers without advice',
  vet:'If thin and weak.',
  prev:'Deworm sows before farrowing and piglets at 6 to 8 weeks|Clean pens',
  diff:'Poor feed also causes slow growth.'},
 {id:'cysticercosis',n:'Pork tapeworm and cysticercosis (measly pork)',k:'disease',s:'tongue:5',l:0,z:1,
  d:'White rice-like cysts are found in the tongue and muscles of infected pigs that have eaten human faeces carrying tapeworm eggs. People who eat undercooked pork can get tapeworm; people who swallow eggs can get brain cysts.',
  now:'Do not sell or eat the meat: take the carcass to the veterinary or meat inspector|Treat people in the household for tapeworm; build a latrine so that pigs cannot reach human waste|Cook pork thoroughly',
  no:'Do not allow pigs to roam and scavenge near human waste',
  vet:'Report to the meat inspector.',
  prev:'Latrines, pig confinement, meat inspection, thorough cooking',
  diff:'Other cysts are less common.'},
 {id:'heat',n:'Heat stress',k:'emergency',s:'fastbreath:4 weak:2 offfeed:2 death:2 purple:1 abort:1',l:2,
  d:'Pigs have few sweat glands. In hot weather they pant, lie in their dung and can die suddenly. Sows may abort or have stillbirths.',
  now:'Wet the pigs with cool water and give shade and a wallow or sprinkler|Increase ventilation and drinking water|Feed in the cool hours|Call the vet if pigs are down',
  no:'Do not handle or move pigs in the heat of the day|Do not splash very cold water on a hot, collapsed pig',
  vet:'If pigs are down.',
  prev:'Shade, insulated roof, sprinklers, clean water',
  diff:'Fever diseases give high temperature and loss of appetite.'},
 {id:'mma',n:'Sow milk shortage and udder infection (MMA)',k:'disease',s:'milkless:5 udhot:3 fever:2 farrowdead:3 scour:1 offfeed:2',l:1,
  d:'After farrowing the sow has fever, a hard hot udder, little or no milk and starving piglets.',
  now:'Call the vet for treatment with antibiotics and an oxytocin or anti-inflammatory as prescribed|Give plenty of water and fibre feed to prevent constipation|Foster the piglets or give piglet milk replacer',
  no:'Do not let the piglets starve',
  vet:'Same day.',
  prev:'Clean farrowing pen, feed fibre in late gestation, avoid obesity',
  diff:'Starvation can also come from poor feeding.'},
 {id:'salt',n:'Salt poisoning and water deprivation',k:'poisoning',s:'fits:4 stagger:3 weak:2 offfeed:1',l:2,
  d:'Pigs fed salty swill or restricted water show fits, blindness, staggering and paddling after water is given again.',
  now:'Give water in small sips repeatedly rather than a large amount; call the vet|Remove the salty feed',
  no:'Do not allow free access to a large amount of water suddenly',
  vet:'Emergency.',
  prev:'Clean water always, avoid salty swill',
  diff:'Infectious meningitis also causes fits.'},
 {id:'rectal',n:'Rectal or vaginal prolapse',k:'injury',s:'prolapse:5 costive:1 scour:1',l:1,
  d:'The rectum or the vagina is pushed out after straining from diarrhoea, constipation, coughing or late pregnancy. The tissue turns red then dark.',
  now:'Keep the tissue clean and moist with clean wet cloths and call the vet the same day: it may be replaced and stitched|Separate the pig from others who may bite it|Treat the cause (diarrhoea, coughing, constipation)',
  no:'Do not push dry, dirty tissue back|Do not leave the pig with others',
  vet:'Same day.',
  prev:'Fibre in the feed, treat diarrhoea early, avoid overcrowding',
  diff:'A swelling of the vulva before farrowing is normal.'},
 {id:'greasy',n:'Greasy pig disease and skin infection',k:'disease',s:'greasy:5 itch:1 thin:1',l:0,
  d:'A bacterial skin infection causing greasy, brown, sticky exudate and a bad smell, mostly in piglets.',
  now:'Wash with a mild antiseptic and call the vet for antibiotics|Clean pens and remove sharp objects',
  no:'Do not keep piglets on rough, wet floors',
  vet:'If widespread.',
  prev:'Clean pens, trim teeth of piglets properly, avoid abrasive floors',
  diff:'Mange itches intensely.'}
 ]);
})();

/* Fish and prawn (freshwater carp, pangasius, tilapia, magur, shrimp, freshwater prawn). DRAFT. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.SEGS.fish={name:'Fish and prawn',ic:'fish'};
 PK.signs('fish',
 'Pond and behaviour: surface=Gasping at the surface or pond edge, mostly at dawn; floating=Dead fish floating in numbers; lethargic=Sluggish, swimming slowly or hanging at the surface; rubbing=Rubbing on walls and bottom, flashing; offfeed=Not feeding; many=Many fish affected; coldsnap=Sudden change in temperature or rain just before||'+
 'Water: green=Water bright green, scum or foul smell; brown=Water turned brown, black or clear and lifeless; smell=Rotten egg smell from the pond mud; lowdo=Heavy feeding, leftover feed or crowded pond||'+
 'Skin and fins: ulcer=Red ulcers or open sores on the body; whitespots=Small white spots like salt on skin and fins; cottony=Cotton-like grey or white growth on skin; finrot=Frayed or rotting fins and tail; lice=Flat round parasites on the body (Argulus) or worm sticking out (Lernaea); popeye=Swollen belly with raised scales (dropsy); bulge=Bulging eyes; haemorrhage=Red patches or bleeding at the fin bases||'+
 'Gills: palegill=Pale, white or eroded gills; blackgill=Black or brown gills; mucus=Excess mucus||'+
 'Prawn and shrimp: whitespot=White spots on the shell of shrimp or prawn and red body colour; emptygut=Empty gut and pale or shrunken hepatopancreas; whitefaeces=White faeces strings floating; softshell=Soft shell, slow moulting or dead on pond bottom; blackspot=Black spots or gill discolouration; redbody=Red body or red tail');
 PK.add('fish',[
 {id:'lowdo',n:'Low oxygen (oxygen depletion) and fish kill',k:'emergency',s:'surface:5 floating:3 lethargic:2 many:3 green:2 brown:2 lowdo:2 smell:1 coldsnap:2 offfeed:1',l:2,
  d:'Fish crowd at the surface at dawn, gulping air, after cloudy weather, algal bloom die-off, overfeeding, or heavy stocking. Dead fish float after the oxygen drops to near zero.',
  now:'Start aerators or paddlewheels at once; if you have none, splash water, run a pump to circulate or add fresh water|Stop feeding for a day or more|Remove dead fish|If it follows rain or bloom, avoid disturbing the mud|Call the fisheries officer if deaths continue',
  no:'Do not feed fish that are gasping|Do not use chemicals or lime in the early morning at low oxygen',
  vet:'Call the fisheries extension officer if it repeats.',
  prev:'Aerators at night and at dawn, do not overstock or overfeed, keep the plankton bloom moderate, use probiotics and check dissolved oxygen',
  diff:'Gill disease and ammonia also cause gasping, but oxygen deficiency strikes at dawn in many fish at once.'},
 {id:'ammonia',n:'Ammonia, nitrite and poor water quality',k:'disease',s:'lethargic:3 surface:2 palegill:1 blackgill:2 offfeed:2 smell:3 lowdo:3 many:2 mucus:1',l:1,
  d:'Overfeeding and heavy stocking raise ammonia and nitrite. Fish are sluggish, with red gills or brown blood and slow feeding.',
  now:'Stop feeding and exchange 20 to 30% of the water, aerate, and test the water for pH, ammonia, nitrite and dissolved oxygen|Remove dead fish and uneaten feed|Use probiotics as advised',
  no:'Do not add lime or chemicals without a test',
  vet:'Within a few days if fish continue to die.',
  prev:'Feed by appetite, correct stocking density, regular water testing, aeration',
  diff:'Disease often shows lesions; water problems cause many fish to be sluggish together.'},
 {id:'eus',n:'Epizootic ulcerative syndrome (EUS)',k:'disease',s:'ulcer:5 many:3 lethargic:2 haemorrhage:2 offfeed:2 coldsnap:2',l:1,o:1,
  d:'A fungus-bacteria-virus syndrome of fresh and brackish water fish (catla, rohu, snakehead, magur). Red spots then deep ulcers on the body, mostly after the monsoon or in cool weather.',
  now:'Report to the fisheries office|Apply lime as advised (about 200 to 600 kg per hectare, half as quick lime) and improve water quality|Treat the pond with a labelled disinfectant or herbal treatment as the fisheries officer advises|Remove dead and sick fish and bury them with lime',
  no:'Do not release water from an infected pond to other ponds|Do not sell or move sick fish',
  vet:'Fisheries officer the same week.',
  prev:'Pond preparation with lime, avoid stress and sudden temperature shifts, good water quality, avoid stocking in the cold months',
  diff:'Bacterial ulcers and parasites can look similar.'},
 {id:'aeromonas',n:'Bacterial haemorrhagic septicaemia and dropsy (Aeromonas)',k:'disease',s:'haemorrhage:4 ulcer:3 popeye:3 bulge:2 lethargic:2 many:2 offfeed:2 floating:1',l:1,
  d:'Common bacterial infection after stress and poor water: red patches, swollen belly with raised scales, bulging eyes and fin erosion.',
  now:'Improve water quality, aerate, and reduce feeding|Ask the fisheries officer or aquaculture vet for a suitable treatment based on a diagnosis|Remove dead fish',
  no:'Do not use antibiotics without advice: residues and resistance matter',
  vet:'Within days.',
  prev:'Lower stocking, handle carefully, probiotics, regular lime and water testing',
  diff:'EUS has deeper ulcers.'},
 {id:'argulus',n:'Fish lice (Argulus) and anchor worm (Lernaea)',k:'parasite',s:'lice:5 rubbing:3 ulcer:1 offfeed:1 lethargic:1',l:0,
  d:'Flat, round fish lice or thin whitish worms anchored in the skin cause rubbing, restlessness, sores and poor growth.',
  now:'Treat the pond with a labelled antiparasitic as the fisheries officer advises|Sun-dry and lime the pond between crops|Remove loose parasites by hand in small ponds',
  no:'Do not use pesticides meant for crops in the pond',
  vet:'If a pond is heavily infested.',
  prev:'Pond drying and liming between crops, avoid mixing new fish without quarantine',
  diff:'White spot has tiny spots rather than larger parasites.'},
 {id:'ich',n:'White spot disease in fish (Ichthyophthirius)',k:'disease',s:'whitespots:5 rubbing:3 lethargic:2 offfeed:2 coldsnap:2 mucus:1',l:1,
  d:'A parasite that shows as small white spots like salt on the skin, fins and gills, mostly in cool water and in crowded tanks.',
  now:'Raise the water temperature slightly if in a tank and treat as the fisheries expert advises (salt bath or labelled treatment)|Improve water quality|Remove dead fish',
  no:'Do not mix new fish with sick ones',
  vet:'Within days.',
  prev:'Quarantine new fish, avoid cold stress',
  diff:'Shrimp white spot virus gives white spots on the shell.'},
 {id:'saprolegnia',n:'Fungal infection (Saprolegnia)',k:'disease',s:'cottony:5 ulcer:1 coldsnap:2',l:0,
  d:'Cotton-like growth on skin, fins and eggs after injury, rough handling or cold water.',
  now:'Improve water quality, avoid handling stress, and treat as per the fisheries officer\u2019s advice (salt baths are used in small tanks)|Remove dead fish and eggs',
  no:'Do not handle fish roughly',
  vet:'If widespread.',
  prev:'Gentle handling, good water quality',
  diff:'Columnaris has grey-white patches on the gills and body.'},
 {id:'finrot',n:'Tail and fin rot, columnaris, gill rot',k:'disease',s:'finrot:5 palegill:3 mucus:2 lethargic:1 ulcer:1',l:0,
  d:'Bacterial erosion of fins and tail and, in warm water with poor quality, a rotting gill.',
  now:'Improve water and reduce stocking|Treat as advised by the fisheries officer|Remove dead fish and uneaten feed',
  no:'Do not overfeed or overcrowd',
  vet:'If more than a few fish are affected.',
  prev:'Clean pond bottom, lime, aeration, gentle handling',
  diff:'Parasites and ammonia also damage the gills.'},
 {id:'bloom',n:'Algal bloom, pH swing and green scum',k:'disease',s:'green:5 surface:2 floating:1 lowdo:1 lethargic:1',l:1,
  d:'Very dense green water or blue-green scum grows in nutrient-rich ponds. Oxygen is high in the afternoon but drops at night and dawn, and some blue-greens produce toxins.',
  now:'Stop fertilising and reduce feeding|Exchange part of the water and aerate through the night|Ask the fisheries officer about safe bloom control; do not use copper sulphate in soft water without advice',
  no:'Do not add manure or fertiliser to a bloomed pond',
  vet:'If fish are dying.',
  prev:'Control fertiliser and feed, keep plankton moderate (secchi disc depth 30 to 40 cm)',
  diff:'Low oxygen follows bloom crashes.'},
 {id:'wssv',n:'White spot syndrome virus (shrimp)',k:'disease',s:'whitespot:5 redbody:3 lethargic:3 many:3 offfeed:3 surface:2 floating:2',l:2,o:1,
  d:'A virus disease of shrimp and prawn: white spots on the shell, red body, sluggish movement, empty gut, and heavy mortality within 3 to 10 days.',
  now:'Stop water exchange and report at once to the fisheries or aquaculture authority|Do not harvest and transport panic stock without advice; follow the instructions for safe disposal|Disinfect equipment and keep birds and crabs out',
  no:'Do not release pond water or dead shrimp to other ponds or canals|Do not sell stock from an affected pond without official advice',
  vet:'Immediate: report to the fisheries department.',
  prev:'PCR-tested seed, bird fencing, crab fencing, reservoir pond and water disinfection, probiotics, stable temperature and salinity',
  diff:'Dead shrimp on the bottom with empty gut and pale organs suggest EMS/AHPND; white faeces suggests WFS.'},
 {id:'ahpnd',n:'Early mortality syndrome (EMS/AHPND) in shrimp',k:'disease',s:'emptygut:5 lethargic:3 softshell:3 many:3 floating:1 offfeed:3',l:2,
  d:'A bacterial disease in the first 30 to 45 days after stocking: empty gut, pale or shrunken hepatopancreas, soft shell, slow growth and mass mortality.',
  now:'Stop feeding if shrimp are not eating; improve aeration and reduce stocking if possible|Call the aquaculture extension officer and send samples for PCR|Disinfect equipment',
  no:'Do not use antibiotics without a diagnosis|Do not move water or shrimp',
  vet:'Same day.',
  prev:'Healthy PCR-negative seed, clean pond bottom, reduce organic load, probiotics, biosecurity',
  diff:'WSSV shows white spots and red body.'},
 {id:'wfs',n:'White faeces syndrome and gut problems in shrimp',k:'disease',s:'whitefaeces:5 offfeed:2 softshell:1',l:1,
  d:'White faeces floating at the surface, poor growth and loss of appetite in shrimp ponds.',
  now:'Reduce feed, increase aeration, remove floating faeces and check the water quality|Ask the aquaculture officer about probiotic and gut health programmes',
  no:'Do not overfeed',
  vet:'Within days.',
  prev:'Good feed quality, avoid overfeeding, balanced plankton, clean pond bottom',
  diff:'Fungal and parasite infections also affect the gut.'},
 {id:'blackgill',n:'Black gill and shell disease (shrimp)',k:'disease',s:'blackgill:4 blackspot:4 softshell:2 smell:2 lowdo:2',l:1,
  d:'Dirty ponds with a lot of organic matter and low oxygen cause black or brown gills and spots on the shell.',
  now:'Improve aeration, exchange water if the quality of the source is good, and remove sludge|Ask the aquaculture officer for advice',
  no:'Do not overfeed',
  vet:'Within days.',
  prev:'Pond bottom management, aeration, probiotics, avoid overfeeding',
  diff:'WSSV has white spots.'},
 {id:'gasbubble',n:'Poor mud, hydrogen sulphide and ammonia gas',k:'disease',s:'smell:5 surface:2 lethargic:2 many:2 blackgill:1 lowdo:2',l:1,
  d:'A black, smelly pond bottom releases toxic hydrogen sulphide, especially after algae die-off or heavy feeding.',
  now:'Aerate strongly, avoid disturbing the mud, and exchange water|Drain and dry the pond and remove sludge between crops|Ask the officer about safe oxidising products',
  no:'Do not stir the mud with a net or boat when fish are gasping',
  vet:'If fish are dying.',
  prev:'Pond drying, sludge removal, liming, aeration',
  diff:'Low oxygen alone does not give a rotten egg smell.'}
 ]);
})();

/* Honey bees (Apis cerana indica, Apis mellifera) and silkworm. DRAFT. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.SEGS.bee={name:'Honey bees',ic:'bee'};
 PK.signs('bee',
 'Colony: weakcol=Colony weak or shrinking; absconded=Bees left the hive; deadfront=Many dead or crawling bees in front of the hive; noqueen=No queen or eggs; robbing=Fighting and robbing at the entrance; nofly=Bees cannot fly, crawling on the ground, trembling; aggressive=Bees unusually aggressive||'+
 'Brood: patchy=Patchy, scattered brood; sunken=Sunken, greasy, perforated cappings; ropy=Brood turns brown and stringy ("ropy") with a foul glue-like smell; sacs=Larvae die and look like sacs of watery fluid, head tip raised; chalk=Hard white or grey chalk-like mummies; deformed=Deformed or crippled bees, small wings, bees dragged out||'+
 'Pests: varroa=Reddish-brown mites on bees or in brood; webs=Webs, tunnels and moth larvae in the comb; ants=Ants, wasps or hornets at the hive; dysentery=Brown spotting of faeces on the hive front; lizard=Birds, lizards or frogs near the hive');
 PK.add('bee',[
 {id:'afb',n:'American foulbrood',k:'disease',s:'ropy:5 sunken:3 patchy:3 weakcol:2',l:2,o:1,
  d:'A spore-forming bacterial disease (mainly in Apis mellifera) in which capped brood cells are sunken, dark and perforated. A matchstick pushed into a dead larva draws out a brown rope up to 2 cm long. The smell is like glue. Spores last for decades.',
  now:'Report to the beekeeping or horticulture extension office: the disease is notifiable|Isolate the colony and stop exchanging combs and equipment|Burn the infected colony and frames with the bees, or follow official instructions; do not feed honey from the colony to others|Clean tools with a flame',
  no:'Do not move frames between colonies|Do not feed honey from unknown sources',
  vet:'Same day.',
  prev:'Regular inspection of the brood, use of clean comb, equipment hygiene, buy bees from certified sources',
  diff:'European foulbrood does not form a long rope; sacbrood larvae look like watery sacs.'},
 {id:'efb',n:'European foulbrood',k:'disease',s:'patchy:3 sunken:1 ropy:2 weakcol:2 sacs:1',l:1,
  d:'A bacterial disease that kills young unsealed larvae, which turn yellow-brown, twist in the cell and smell sour. No long rope forms.',
  now:'Requeen weak colonies and give a boost with sugar syrup and pollen|Replace old comb|Call the beekeeping extension officer',
  no:'Do not feed colonies with honey of unknown source',
  vet:'Within a few days.',
  prev:'Strong colonies, good nutrition, comb change',
  diff:'American foulbrood is on sealed brood and gives a rope.'},
 {id:'tsb',n:'Sacbrood virus (Thai sacbrood virus in Apis cerana)',k:'disease',s:'sacs:5 patchy:3 weakcol:3 absconded:2 deformed:1 deadfront:1',l:1,
  d:'A virus that devastates Indian hive bee (Apis cerana) colonies in many states. Larvae fail to pupate, turn into watery sacs with a raised pointed head and are dragged out by the workers. Colonies get weak and may abscond.',
  now:'Remove frames with infected brood and burn them|Keep colonies strong: unite weak colonies and give sugar syrup and pollen|Requeen with a queen from a resistant strain|Report to the beekeeping extension officer',
  no:'Do not move combs from infected colonies|Do not use antibiotics: they do not work against a virus',
  vet:'Within a few days.',
  prev:'Use resistant strains, avoid moving infected colonies, keep colonies strong, give clean feed',
  diff:'American foulbrood has a rope; chalkbrood has hard white mummies.'},
 {id:'chalk',n:'Chalkbrood',k:'disease',s:'chalk:5 patchy:1',l:0,
  d:'A fungus that mummifies larvae into white or grey hard chalk-like pieces, found on the floor and at the hive entrance, mostly in damp weather and weak colonies.',
  now:'Give the hive sun and air, raise the hive off the ground, remove mummified brood|Keep the colony strong and requeen weak colonies|Replace old comb',
  no:'Do not keep hives in damp shaded places',
  vet:'If it keeps coming back.',
  prev:'Dry, sunny locations, strong colonies, regular comb change',
  diff:'Stonebrood is rare.'},
 {id:'varroa',n:'Varroa mite',k:'parasite',s:'varroa:5 deformed:4 weakcol:3 deadfront:1 absconded:1',l:1,
  d:'A mite that feeds on bees and brood of Apis mellifera. Deformed wings, small bees, spotty brood, weak colonies and crippled bees at the entrance.',
  now:'Count mites: sticky board or sugar shake test|Treat using an approved method, for example organic acids (formic or oxalic acid) or thymol-based product as per the label and the extension officer|Remove drone brood in spring|Treat all colonies in the apiary at the same time',
  no:'Do not use pesticides meant for crops or cattle in a hive|Do not treat during the main honey flow, with honey supers on, unless the label allows',
  vet:'Within days.',
  prev:'Regular monitoring, drone brood trapping, rotate treatments, resistant stock',
  diff:'Viruses and pesticide poisoning also cause deformities.'},
 {id:'nosema',n:'Nosema and dysentery',k:'disease',s:'dysentery:5 weakcol:2 deadfront:2 nofly:2',l:0,
  d:'A gut parasite of adult bees, worse in cold, wet weather: brown faecal streaks on the hive front, weak colonies, and spring dwindling.',
  now:'Move the hive to a sunny, dry place; give clean sugar syrup and replace old comb|Keep the colony strong|Ask the extension officer about treatment',
  no:'Do not feed fermented honey|Do not keep hives in damp shade',
  vet:'If colonies are dwindling.',
  prev:'Sunny dry apiaries, replace old comb, clean water',
  diff:'Pesticide poisoning kills many bees quickly in front of the hive.'},
 {id:'waxmoth',n:'Wax moth',k:'pest',s:'webs:5 weakcol:2 absconded:1',l:0,
  d:'Moth larvae tunnel into the combs, leaving webs and frass and destroying stored combs and weak colonies.',
  now:'Keep colonies strong, remove webs and larvae by hand and close cracks|Store spare combs in a sealed box with sulphur fumigation per guidance or freeze them for 2 days|Reduce hive space for weak colonies',
  no:'Do not store comb in damp, dark places|Do not use mothballs inside the hive',
  vet:'No, but act quickly.',
  prev:'Strong colonies, reduce hive size when the colony is small, store combs sealed',
  diff:'Ants and wasps attack the colony.'},
 {id:'ants',n:'Ants, wasps, hornets and predators',k:'pest',s:'ants:5 robbing:2 lizard:3 absconded:1 weakcol:1',l:0,
  d:'Ants, wasps, hornets, birds and lizards attack bees and brood, and can force a colony to abscond.',
  now:'Stand hive legs in water or oil cups and clear grass around the hive|Reduce the entrance size|Trap and destroy wasps and hornets and remove nests nearby (with protective gear)|Move the apiary if necessary',
  no:'Do not use insecticides near the hives',
  vet:'No.',
  prev:'Clean apiary, legs in cups, reduced entrances, strong colonies',
  diff:'Robbing by other bees is a battle at the entrance with dead bees.'},
 {id:'pesticide',n:'Pesticide poisoning of bees',k:'poisoning',s:'deadfront:5 nofly:4 aggressive:2 weakcol:2 deformed:1',l:1,
  d:'Many bees found dead and twitching in front of the hive after nearby crops were sprayed. Forager bees die and brood is unattended.',
  now:'Move the colonies away from sprayed fields if possible and provide clean water and sugar syrup|Cover the hive entrance or close the hive during spraying hours|Talk to neighbouring farmers about spraying times|Report to the agriculture department',
  no:'Do not spray crops in flower when bees are foraging',
  vet:'If many colonies are affected.',
  prev:'Agree on spraying at dusk with neighbours, use bee-safe products, move hives during sprays',
  diff:'Nosema and viruses kill slowly.'},
 {id:'queenless',n:'Queenless or failing colony and absconding',k:'disease',s:'noqueen:5 weakcol:3 absconded:3 aggressive:1 patchy:1',l:0,
  d:'No eggs, no young brood, a roaring sound and bees losing numbers. Absconding is caused by dearth of flowers, pests, smoke, disturbance, heat and old combs.',
  now:'Check for eggs and young brood; if absent, introduce a new queen or unite the colony with a strong one|Provide sugar syrup and pollen substitute in a dearth|Give shade and water',
  no:'Do not open a weak colony too often',
  vet:'No.',
  prev:'Keep strong colonies, feed in a dearth, give shade, manage pests, replace old queens',
  diff:'Disease patterns of the brood suggest foulbrood or virus.'}
 ]);

 PK.SEGS.silk={name:'Silkworm',ic:'silk'};
 PK.signs('silk',
 'Worms: many=Many worms sick; offleaf=Worms refuse to eat, dull; swollen=Swollen, shiny, milky skin that bursts; soft=Soft limp body, vomiting, foul smell; hard=Hard dried or powdered bodies, white or green powder; black=Black spots or scars on the body; dwarf=Small uneven worms, slow growth; wander=Worms wandering, climbing the edges||'+
 'Cocoons and house: maggots=Maggots coming out of cocoons or holes in cocoons; ants=Ants in the rearing house; poorcocoon=Thin or weak cocoons, many double cocoons');
 PK.add('silk',[
 {id:'grasserie',n:'Grasserie (nuclear polyhedrosis)',k:'disease',s:'swollen:5 offleaf:2 wander:3 many:2',l:1,
  d:'A virus disease: swollen, shiny, restless worms that climb the tray edges and burst with milky fluid.',
  now:'Remove and burn sick worms and the bed without delay|Disinfect the rearing house, trays and tools with a labelled disinfectant (for example formalin or bleaching powder), as the sericulture officer advises|Wash hands and tools between trays',
  no:'Do not throw dead worms in the open or feed them to animals',
  vet:'Call the sericulture extension officer.',
  prev:'Use disease-free layings, disinfect before rearing, keep correct temperature and humidity',
  diff:'Flacherie has a soft limp body.'},
 {id:'flacherie',n:'Flacherie',k:'disease',s:'soft:5 offleaf:3 many:2 dwarf:1',l:1,
  d:'Bacterial and viral infection from poor-quality or wet leaf and bad temperature: loose bodies, vomiting and foul smell.',
  now:'Remove and burn the sick worms, give good clean leaf, keep the house well ventilated and dry|Disinfect the house between batches|Ask the extension officer about bed disinfectants',
  no:'Do not feed wet or old leaf',
  vet:'Call the extension officer.',
  prev:'Quality leaf, good hygiene, correct temperature and humidity',
  diff:'Pebrine causes small uneven worms with black spots.'},
 {id:'pebrine',n:'Pebrine',k:'disease',s:'black:4 dwarf:4 poorcocoon:2 offleaf:2',l:1,
  d:'A protozoan disease passed through eggs: small, uneven worms, black spots, and poor cocoons.',
  now:'Destroy infected batches and remove all litter|Check mother moths under a microscope (the seed producer does this)|Disinfect the house',
  no:'Do not use layings from an infected source',
  vet:'Call the extension officer.',
  prev:'Buy disease-free layings from a registered seed producer',
  diff:'Grasserie and flacherie act quickly.'},
 {id:'muscardine',n:'Muscardine (fungal disease)',k:'disease',s:'hard:5 many:2 offleaf:1',l:1,
  d:'A fungus that turns worms hard and covered with white, green or yellow powder.',
  now:'Burn the dead worms and bed and keep the room dry and well ventilated|Dust the bed with a labelled bed disinfectant as the extension officer advises',
  no:'Do not keep wet humid rearing houses',
  vet:'Call the extension officer.',
  prev:'Lower humidity, disinfect houses and trays, avoid wet leaf',
  diff:'Grasserie bursts with milky fluid.'},
 {id:'uzi',n:'Uzi fly',k:'pest',s:'maggots:5 black:3 poorcocoon:2',l:0,
  d:'A fly lays eggs on the worm; maggots emerge from the cocoon.',
  now:'Install Uzi nets on the windows and doors of the rearing house|Hand-pick and destroy infected worms and use Uzicide as advised',
  no:'Do not leave the house open during rearing',
  vet:'No.',
  prev:'Uzi nets, hygiene',
  diff:'Black spots without maggots suggest pebrine.'},
 {id:'ants',n:'Ants and other pests in the rearing house',k:'pest',s:'ants:5 many:1',l:0,
  d:'Ants and other pests take worms from the tray.',
  now:'Stand the rearing stand legs in water or oil cups and clean the house|Close the cracks and wipe the trays',
  no:'Do not use insecticides near worms or leaf',
  vet:'No.',
  prev:'Clean house, legs in cups',
  diff:'Disease causes dull, sick worms.'}
 ]);
})();

/* Crops and trees: problems that come to many crops, plus the sign checklist. DRAFT.
   Product names are examples only: use a product registered for the crop in India (CIB&RC), follow the label, the safe waiting
   period before harvest and the advice of your agriculture officer or KVK. Always start with scouting and non-chemical steps. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.SEGS.plant={name:'Crops and trees',ic:'leaf'};
 PK.signs('plant',
 'On the leaves: yellow_old=Older (lower) leaves turning yellow; yellow_young=Youngest leaves pale or yellow; interveinal=Yellow between the veins, veins stay green; pale_all=Whole plant pale green; spots=Spots or patches; rings=Spots with rings (target pattern); waterspot=Water-soaked or greasy patches; holes=Holes or chewed edges; mine=Thin winding (snake-like) white trails in the leaf; blotch=Irregular patches (blotches) of papery, see-through leaf; frassmine=Dark grains of droppings (frass) inside the mines; webtip=Growing tip or leaves webbed or folded with droppings; curl=Leaves curling, cupping or rolling; crinkle=Crinkled, puckered or mosaic pattern; powder=White powder on the leaf; downy=Grey or purple fuzz under the leaf; rust=Orange or brown powdery pustules; scorch=Dry brown edges or tips; honeydew=Sticky shine or black sooty coating; speckle=Fine pale speckles or silvering; web=Fine webbing; redpurple=Red or purple colour||'+
 'On stems and roots: wilt=Wilts in the day, recovers at night; wiltperm=Whole plant wilts and dies; stunt=Stunted, slow growth; dieback=Tips or branches dying back; ooze=Gum, ooze or cankers on the stem; borehole=Holes in stem with sawdust or frass; collarrot=Rot or lesions at the base of the stem; damping=Seedlings collapsing; cut=Plants cut off at the base; galls=Knots or galls on roots; rootrot=Brown or rotten roots; patchy=Damage in patches in the field; vascular=Brown streaks inside the cut stem||'+
 'Flowers, fruit and grain: fruitrot=Fruit rotting; fruitholes=Holes or grubs in fruit; pinhole=Tiny pinholes on fruit, often near the stalk; stemmine=Mines or holes in the stem or growing tip; fruitspots=Spots, scabs or sunken patches on fruit; fruitdrop=Flowers or young fruit dropping; crack=Fruit cracking or splitting; blossomend=Dark sunken patch at the fruit tip; deformed=Misshapen fruit or leaves; whiteear=White, empty or chaffy ears and panicles; mouldgrain=Mouldy or discoloured grain; poorset=Many flowers but poor fruit set||'+
 'Insects and animals you can see: aphids=Clusters of small soft insects; whitefly=Tiny white flies under leaves; caterpillar=Caterpillars or droppings; beetle=Beetles or fat grubs in the soil; mealy=White cottony masses; scale=Hard brown bumps on stems or fruit; ants=Ants climbing the plant; hopper=Small jumping hoppers; termite=Termites or mud tubes; rodent=Rat, bird, monkey or animal damage; snail=Slime trails, snails or slugs||'+
 'Special problems: bolting=Flowering too early (bolting) or small premature heads; lodged=Crop fallen over; redleaf=Leaves turning red early; budrot=Bud or spear leaf rotting with a foul smell; lowquality=Low oil, low quality or no flower buds; sunscald=White papery sun-scorched patch; capmould=Mould, bubbles or patches on mushroom cap or bed; flies=Small flies around the beds; turfpatch=Brown or straw-coloured patches in turf or lawn; leaffold=Leaves folded and glued with white streaks; bugs=Sucking bugs on shoots and ears');
 var ALL=[
 {id:'n_def',n:'Nitrogen deficiency',k:'nutrient',s:'yellow_old:3 pale_all:3 stunt:2',l:0,
  d:'Older lower leaves turn evenly pale green to yellow, starting at the tip and moving along the midrib; growth is slow and thin.',
  now:'Confirm with a soil test and check the last fertiliser date|Apply nitrogen (urea, a compost or a split dose) according to the crop recommendation, in 2 to 3 splits and irrigate afterwards|Foliar spray of 1 to 2% urea gives a quick response in an emergency|Check for waterlogging and root damage that block uptake',
  no:'Do not add large single doses of urea|Do not apply on dry, hot soil',
  prev:'Soil test based fertiliser plan, organic manure, legumes in rotation, green manure',
  diff:'Waterlogging, root rot and nematodes also cause yellow lower leaves. Check roots.'},
 {id:'p_def',n:'Phosphorus deficiency',k:'nutrient',s:'redpurple:4 stunt:3 pale_all:1',l:0,
  d:'Dark green or purple-red older leaves, thin stems, and poor root growth and flowering. Often in cold soils or acid and alkaline soils.',
  now:'Soil test; apply phosphate (single super phosphate or DAP) as per the recommendation near the roots|Use phosphate-solubilising bacteria with organic manure|Correct soil pH if the soil is acid or alkaline',
  no:'Do not broadcast phosphate on the surface of dry soil',
  prev:'Soil test, basal phosphorus, farmyard manure',
  diff:'Cold weather can also make young plants turn purple temporarily.'},
 {id:'k_def',n:'Potassium deficiency',k:'nutrient',s:'scorch:4 yellow_old:2 fruitdrop:1 poorset:1',l:0,
  d:'Older leaves show yellow or brown scorched edges and tips with a green centre; fruit are small and poor in quality, and stems are weak.',
  now:'Soil test; apply muriate or sulphate of potash as per the recommendation|Foliar spray of 1% potassium nitrate or sulphate of potash during fruiting|Mulch and add organic manure',
  no:'Do not apply potash in large dose with chloride-sensitive crops without advice (potato, tobacco, grape: use sulphate of potash)',
  prev:'Balanced NPK, compost',
  diff:'Salt burn and drought also scorch edges.'},
 {id:'mg_def',n:'Magnesium deficiency',k:'nutrient',s:'interveinal:5 yellow_old:2',l:0,
  d:'Yellow between the veins of older leaves, the veins staying green. Often in acid, sandy or high-potash soils, and in banana, citrus, tomato, cotton and others.',
  now:'Soil test; apply magnesium sulphate (Epsom salt) to the soil, or spray 1 to 2% magnesium sulphate on the leaves|Apply lime that contains magnesium (dolomite) in acid soil',
  no:'Do not over-apply potash which blocks magnesium',
  prev:'Balanced fertiliser, dolomite in acid soils',
  diff:'Iron deficiency shows on young leaves.'},
 {id:'fe_def',n:'Iron deficiency (lime-induced chlorosis)',k:'nutrient',s:'interveinal:5 yellow_young:4',l:0,
  d:'The youngest leaves are yellow or almost white between green veins. Common in high-pH, calcareous or waterlogged soils.',
  now:'Spray 0.5% ferrous sulphate with a few drops of lemon juice or a chelated iron product on the leaves, repeating every 7 to 10 days|Apply iron to the soil with organic manure|Improve drainage and correct pH|Avoid heavy phosphate',
  no:'Do not overwater',
  prev:'Organic matter, correct drainage and pH',
  diff:'Zinc, manganese and sulphur deficiency also affect young leaves.'},
 {id:'zn_def',n:'Zinc deficiency (khaira in rice, white bud in maize)',k:'nutrient',s:'yellow_young:3 interveinal:2 stunt:3 crinkle:1 rust:1',l:0,
  d:'Stunted plants with pale or whitish young leaves, brown rusty spots on rice leaves (khaira), pale bands in maize leaves, and short internodes.',
  now:'Spray 0.5% zinc sulphate with 0.25% lime on the foliage, repeating once after 7 to 10 days|Apply zinc sulphate to the soil as advised by the soil test (often 20 to 25 kg per hectare in rice)',
  no:'Do not mix zinc sulphate spray with phosphate sprays',
  prev:'Zinc sulphate in zinc-poor soils, organic manure',
  diff:'Iron deficiency usually starts at the very top.'},
 {id:'b_def',n:'Boron deficiency',k:'nutrient',s:'deformed:3 dieback:3 crack:2 poorset:3 stunt:1',l:0,
  d:'Growing tips die, young leaves are thick and distorted, flowers drop and fruit crack or are hollow (cauliflower brown curds, hollow heart, cracked fruit).',
  now:'Spray 0.2 to 0.3% borax or a boron product, once|Add boron to the soil only on the advice of a soil test: the safe margin is small',
  no:'Do not exceed the recommended rate: boron is toxic at higher levels',
  prev:'Soil test, boron in deficient soils and for susceptible crops',
  diff:'Calcium deficiency and virus also distort young leaves.'},
 {id:'ca_def',n:'Calcium deficiency and blossom end rot',k:'nutrient',s:'blossomend:5 scorch:1 curl:1 crack:1',l:0,
  d:'A dark, leathery, sunken patch at the blossom end of tomato, capsicum and watermelon; tip burn in cabbage and lettuce; bitter pit in apple. Usually caused by uneven watering and poor calcium movement, not just a low calcium soil.',
  now:'Keep soil moisture steady with drip and mulch|Calcium nitrate or calcium chloride sprays (0.5%) on young fruit|Avoid excess nitrogen and ammonium fertiliser|Check soil pH',
  no:'Do not water in extremes: flood then dry',
  prev:'Even irrigation, mulch, balanced feeding',
  diff:'Fruit borer holes and fruit rots also blacken fruit.'},
 {id:'s_def',n:'Sulphur deficiency',k:'nutrient',s:'yellow_young:4 pale_all:3 stunt:2',l:0,
  d:'Young leaves pale yellow with general light colour, slow growth; common in oilseeds, pulses and onion in light soils.',
  now:'Apply gypsum, elemental sulphur or single super phosphate as per the recommendation|Foliar spray of wettable sulphur or 0.2% ferrous sulphate may help',
  no:'Do not rely on high-analysis fertiliser without sulphur on sulphur-poor soil',
  prev:'Gypsum, SSP in oilseed and pulse crops',
  diff:'Nitrogen deficiency begins on older leaves.'},
 {id:'waterlog',n:'Waterlogging and poor drainage',k:'weather',s:'yellow_old:3 wilt:2 wiltperm:2 rootrot:3 patchy:3 stunt:2 collarrot:1',l:0,
  d:'After heavy rain or flooding, plants in low spots turn yellow, wilt although the soil is wet, roots turn brown and slimy, and plants die in patches.',
  now:'Drain the field immediately and open furrows|Hoe the soil gently when it is workable and add a split dose of nitrogen when the field is drained|Spray a protective fungicide on the stem base and roots (drench) as per the label to limit root rot|Replant gaps when conditions allow',
  no:'Do not apply fertiliser on standing water',
  prev:'Raised beds, ridges, drains, avoid heavy soils',
  diff:'Fusarium wilt shows brown streaks inside the stem; waterlogged roots rot at the base.'},
 {id:'drought',n:'Drought and water stress',k:'weather',s:'wilt:4 scorch:3 fruitdrop:2 stunt:1 curl:1',l:0,
  d:'Leaves roll or droop, then scorch at the edges. Flowers and young fruit drop.',
  now:'Irrigate at the critical stages (flowering and fruit set) and in the cool hours|Mulch with straw or plastic and use drip|Spray 1% potassium nitrate or kaolin to reduce stress, and avoid fertiliser until relief',
  no:'Do not apply nitrogen heavily on a wilted crop',
  prev:'Mulch, drip, water harvesting, drought-tolerant varieties, sowing dates',
  diff:'Root rot and wilt also give wilting.'},
 {id:'heat',n:'Heat stress and sunscald',k:'weather',s:'scorch:3 fruitdrop:3 poorset:3 fruitspots:2 curl:1 wilt:1',l:0,
  d:'Above about 35 to 38 C many crops shed flowers, produce poor pollen and scald exposed fruit and leaves with white or tan papery patches.',
  now:'Irrigate in the early morning or evening and mulch|Shade net of 30 to 50% in the hottest hours for vegetables and nurseries|Whitewash exposed trunks and fruit with kaolin or lime',
  no:'Do not spray pesticides in the heat of the day',
  prev:'Planting dates, heat-tolerant varieties, shade and mulch',
  diff:'Fungal fruit rots and borers may also damage fruit.'},
 {id:'frost',n:'Frost and cold injury',k:'weather',s:'scorch:3 dieback:3 waterspot:3 wilt:1',l:0,
  d:'After a cold clear night young leaves look water-soaked, then turn brown or black, and tender shoots die.',
  now:'Irrigate lightly in the evening before expected frost, and cover nurseries with plastic or straw|Prune the dead tips only after the cold ends|Give a balanced feed to promote new growth',
  no:'Do not prune immediately after frost: wait for regrowth to show what is dead',
  prev:'Windbreaks, smoke or covers on frosty nights, planting dates',
  diff:'Disease also blackens leaves but the damage is not uniform.'},
 {id:'salt',n:'Soil salinity and sodicity',k:'weather',s:'scorch:4 stunt:3 patchy:3 yellow_old:1 wilt:1',l:0,
  d:'White crust on the soil, patchy poor growth, scorched leaf tips and edges, and poor germination.',
  now:'Test soil and water for salinity (EC, pH, ESP)|Leach with good water and install drainage; apply gypsum on sodic soils as per the soil test|Use salt-tolerant crops and varieties|Mulch and add organic matter',
  no:'Do not irrigate with saline water without leaching',
  prev:'Good drainage, gypsum, organic matter, test the irrigation water',
  diff:'Potassium shortage scorches older leaf edges but without a salt crust.'},
 {id:'herbicide',n:'Herbicide injury (2,4-D, glyphosate, drift)',k:'chemical',s:'curl:4 crinkle:3 deformed:4 patchy:3 yellow_young:2 stunt:2',l:0,
  d:'Twisted, strapped, cupped or narrow leaves, curling stems and a pattern that follows the wind or sprayer track; many plants affected at once.',
  now:'Stop further spraying and rinse the sprayer thoroughly with detergent and water|Irrigate and apply a balanced feed to help recovery|Ask the supplier and the agriculture officer whether replanting is needed',
  no:'Do not use the same sprayer for herbicide and crop spray without full cleaning|Do not spray in wind',
  prev:'Separate sprayers, spray only in still air, avoid neighbouring sensitive crops, keep buffer',
  diff:'Virus disease affects scattered plants, not whole patches.'},
 {id:'phyto',n:'Spray burn (pesticide or fertiliser phytotoxicity)',k:'chemical',s:'spots:3 scorch:4 fruitspots:2 holes:1',l:0,
  d:'Brown burn spots or marks on leaves and fruit within a few days of spraying, especially after overdose, tank mixes or spraying in strong sun.',
  now:'Wash the plants with clean water if recent|Irrigate and give a balanced nutrition spray|Stop spraying that mix and spray at the correct dose and in the cool hours',
  no:'Do not mix many chemicals in the tank|Do not spray in the midday sun',
  prev:'Follow the label dose, avoid copper and sulphur in hot weather, test on a few plants first',
  diff:'Fungal spots are in rings or irregular patterns, not along the spray pattern.'},
 {id:'hail',n:'Hail and wind damage',k:'weather',s:'holes:3 spots:2 fruitspots:2 dieback:1',l:0,
  d:'Torn leaves and bruised fruit after a hailstorm; wounds invite fungal and bacterial infection.',
  now:'Spray a protective fungicide and a bactericide within 24 to 48 hours of the storm|Feed with foliar nutrition and calcium|Remove broken shoots and prune cleanly',
  no:'Do not overwater damaged crops',
  prev:'Hail nets in orchards and polyhouses, insurance (PMFBY) and early scouting',
  diff:'Caterpillar damage shows frass.'},
 {id:'nematode',n:'Root-knot nematodes',k:'pest',s:'galls:5 stunt:3 yellow_old:2 wilt:2 patchy:3',l:0,
  d:'Swollen knots or galls on roots (they cannot be rubbed off like nitrogen nodules in legumes), stunted yellow plants that wilt in the day, in patches in sandy soils.',
  now:'Uproot a few plants to look at the roots|Solarise the soil in summer with clear plastic for 4 to 6 weeks|Apply neem cake, organic manures and biological agents (Pochonia, Paecilomyces, Trichoderma)|Rotate with cereals, marigold or sesbania|Use resistant varieties and nematode-free nursery|Use a registered nematicide as a last resort and only as labelled',
  no:'Do not move soil or seedlings from infected fields',
  prev:'Clean nursery soil, crop rotation, resistant varieties, solarisation',
  diff:'Legume root nodules are round and rub off; nematode galls are part of the root.'},
 {id:'termite',n:'Termites',k:'pest',s:'termite:5 wiltperm:3 cut:2 patchy:2',l:0,
  d:'Mud tubes on stems, hollowed roots and stem bases, sudden wilting of plants in dry spells, especially in sugarcane, groundnut, wheat, maize and young trees.',
  now:'Destroy termite mounds and queen where possible|Apply neem cake or farmyard manure that is fully rotted|Use a registered termiticide only as your agriculture officer recommends for the crop, and follow the label|Irrigate to flush termites and keep the soil moist',
  no:'Do not add raw undecomposed manure',
  prev:'Well-rotted manure, deep ploughing, destroying mounds, treated seed',
  diff:'Root rot, white grub and cutworm also kill plants at the base.'},
 {id:'whitegrub',n:'White grub',k:'pest',s:'beetle:5 wiltperm:3 patchy:3 cut:2 stunt:1',l:0,
  d:'Fat white C-shaped grubs in the soil eat roots; plants wilt and can be pulled out easily. Adult beetles come out after the first rains and feed on neem and ber trees at night.',
  now:'Dig around plants to find grubs and collect them|Hand collect the adult beetles on the trees at night and use light traps at the start of the rains|Use biological agents (Metarhizium, Beauveria) and registered soil treatments as per the label|Plough deeply in summer to expose grubs',
  no:'Do not delay: grubs can destroy a crop in a few weeks',
  prev:'Summer ploughing, light traps, community control, seed treatment',
  diff:'Termites build mud tubes; nematodes cause galls.'},
 {id:'cutworm',n:'Cutworm',k:'pest',s:'cut:5 damping:2 caterpillar:3 patchy:1',l:0,
  d:'Seedlings are cut at the soil level at night. Fat grey-brown caterpillars curl up when disturbed and hide in the soil by day.',
  now:'Dig around damaged seedlings to find caterpillars|Scatter poison baits in the evening (rice bran with jaggery and a registered insecticide as per label), or use neem cake|Light traps for adult moths|Replant gaps',
  no:'Do not apply insecticide in the daytime on the leaves; the caterpillars are in the soil',
  prev:'Deep ploughing, clean field, weed control, sow after earthing up',
  diff:'Damping off leaves a collapsing seedling with rot; cutworm cuts it cleanly.'},
 {id:'faw',n:'Fall armyworm',k:'pest',s:'holes:4 caterpillar:5 patchy:1',seg:'cereal fodder grass cane',l:0,
  d:'Caterpillars with an inverted Y on the head and four dark spots on the tail segment eat the whorl of maize, sorghum and other grasses, leaving window panes, ragged holes and sawdust-like frass.',
  now:'Scout 5% of plants weekly; treat when 5% of seedlings or 10% of whorls are infested|Put sand with a little lime or ash in the whorl in the early stage|Release Trichogramma or use Bt, neem seed kernel extract (5%), Metarhizium or Beauveria|Use a registered insecticide such as emamectin benzoate, spinetoram or chlorantraniliprole in the whorl early in the morning or at dusk, rotating products',
  no:'Do not use the same insecticide repeatedly|Do not spray after the tassel stage; hand pick instead',
  prev:'Timely sowing, intercropping with pulses, pheromone traps, community action, early scouting',
  diff:'Stem borer leaves dead heart and boreholes, not a damaged whorl full of frass.'},
 {id:'locust',n:'Grasshoppers and locusts',k:'pest',s:'holes:4 hopper:2 patchy:2',l:0,
  d:'Plants eaten from the edges and the leaf area stripped away, with large insects jumping up when you walk through.',
  now:'Collect or trap grasshoppers in the early morning when they are sluggish|Spray neem or a registered insecticide on the field edges where they gather|Report locust swarms to the local plant protection office immediately',
  no:'Do not delay in the case of swarms',
  prev:'Plough the soil in summer to destroy eggs, watch advisories',
  diff:'Caterpillars leave droppings and are not jumping.'},
 {id:'rodent',n:'Rats, birds and other animal damage',k:'pest',s:'rodent:5 cut:1 patchy:1 holes:1',l:0,
  d:'Cut tillers or eaten grain, burrows on the bunds, droppings and tracks.',
  now:'Community rat control: trap, use burrow fumigation or baits as per local guidance (zinc phosphide baits with pre-baiting)|Remove weeds and bund cover; use owl perches|Bird scarers and nets for fruit; fence for wild animals',
  no:'Do not use poison baits near children and animals|Do not use banned poisons',
  prev:'Clean bunds, early community control, store grain safely',
  diff:'Insect damage leaves frass and no tooth marks.'},
 {id:'snail',n:'Snails and slugs',k:'pest',s:'snail:5 holes:3',l:0,
  d:'Irregular holes in leaves and silvery slime trails, worst in wet weather on seedlings and vegetables.',
  now:'Hand pick in the evening and early morning|Use bran or jaggery traps under a wet sack, and keep the field clean|Metaldehyde-free options such as iron phosphate baits as per label',
  no:'Do not leave wet rubbish and boards around the beds',
  prev:'Clean fields, drainage, copper strips on nursery trays',
  diff:'Caterpillar droppings are dark pellets.'},
 {id:'aphids',n:'Aphids',k:'pest',s:'aphids:5 curl:3 honeydew:3 stunt:1 ants:2',l:0,
  d:'Clusters of soft green, black or brown insects on tender shoots and under leaves; curled and sticky leaves; ants and sooty mould follow.',
  now:'Wash with a strong jet of water, or spray neem oil (3 to 5 ml per litre) or soap solution|Encourage ladybird beetles and lacewings; do not spray early|Yellow sticky traps for winged forms|Use a registered systemic insecticide only if the numbers are above the threshold, rotating products',
  no:'Do not spray broad-spectrum products which kill natural enemies|Do not over-fertilise with nitrogen',
  prev:'Weed control, balanced nitrogen, reflective mulch, resistant varieties',
  diff:'Whitefly are tiny flying insects that fly when the plant is shaken.'},
 {id:'whitefly',n:'Whitefly',k:'pest',s:'whitefly:5 honeydew:3 yellow_old:1 curl:1 crinkle:1',l:0,
  d:'Tiny white winged insects flutter up when the plant is shaken; nymphs on the underside suck sap, causing yellowing, honeydew and sooty mould. They also spread virus diseases.',
  now:'Yellow sticky traps (about 10 per acre in vegetables)|Neem oil, fish oil rosin soap, or Verticillium lecanii|Remove and destroy infected plants early in a virus crop, and use insect-proof nets in the nursery|Rotate registered insecticides only when the numbers rise',
  no:'Do not use the same product repeatedly|Do not leave infected plants in the field',
  prev:'Virus-free seedlings under net, reflective mulch, weed removal, border crops of maize',
  diff:'Aphids are wingless clusters and do not fly up in a cloud.'},
 {id:'thrips',n:'Thrips',k:'pest',s:'speckle:4 curl:3 scorch:2 fruitspots:1 poorset:1 deformed:1',l:0,
  d:'Tiny slender insects that rasp the leaf and flower, giving silvery streaks, black dots, upward leaf curling and scarred fruit. They also carry virus (bud necrosis, tospovirus).',
  now:'Blue sticky traps|Spray neem oil or spinosad as per label, early in the crop|Keep the crop watered and remove weeds|Remove infected plants if a virus is spreading',
  no:'Do not overuse synthetic pyrethroids that flare up thrips',
  prev:'Reflective mulch, border crops, weed control, resistant varieties',
  diff:'Mites give fine webbing; viruses give mosaic.'},
 {id:'mites',n:'Spider mites and yellow mites',k:'pest',s:'speckle:5 web:4 curl:2 scorch:1 yellow_young:1',l:0,
  d:'Tiny pests on the underside of leaves: fine speckles, bronzing, webbing, and downward curling or leathery leaves (broad and yellow mites). Worst in hot, dry weather.',
  now:'Check the underside with a hand lens|Spray water forcefully on leaf undersides and keep humidity up|Neem oil, sulphur (not in hot weather) or a labelled miticide such as abamectin or spiromesifen, with rotation|Remove badly infected leaves',
  no:'Do not spray sulphur in the heat above 35 C|Do not use insecticides that flare up mites',
  prev:'Irrigation and humidity, natural enemies, avoid dust',
  diff:'Thrips have no webbing; virus mosaic does not respond to miticides.'},
 {id:'mealybug',n:'Mealybugs',k:'pest',s:'mealy:5 honeydew:3 ants:3 stunt:1 curl:1',l:0,
  d:'White waxy cottony masses on shoots, leaves and fruit, with sticky honeydew, black sooty mould and ants. Papaya mealybug is a serious pest.',
  now:'Scrape and remove clusters; spray soap solution, neem oil or a vegetable oil emulsion|Release natural enemies such as Acerophagus papayae and Cryptolaemus|Control ants|Spray a registered insecticide only on heavy infestations with the labelled coverage',
  no:'Do not allow ants to farm the mealybugs',
  prev:'Clean planting material, weed removal, natural enemies',
  diff:'Scale insects are hard-shelled; whitefly fly.'},
 {id:'scale',n:'Scale insects',k:'pest',s:'scale:5 honeydew:3 ants:2 dieback:1 stunt:1',l:0,
  d:'Small hard or waxy bumps on stems, leaves and fruit that do not wipe off easily; sticky honeydew and sooty mould.',
  now:'Scrub off with a brush and soapy water, prune badly infested twigs|Spray horticultural or neem oil to smother, applied thoroughly|Natural enemies and a registered insecticide if heavy',
  no:'Do not spray on hot days',
  prev:'Pruning, ants control, clean planting material',
  diff:'Mealybugs are soft and powdery.'},
 {id:'leafminer',n:'Serpentine leaf miner (Liriomyza)',k:'pest',s:'mine:5 speckle:2',l:0,alt:'American serpentine leaf miner|Liriomyza trifolii',
  d:'Larvae of a tiny yellow-and-black fly feed inside the leaf and leave a THIN, WINDING, snake-like white trail that slowly gets wider. A fine dark line of droppings runs along the trail. The adult female also makes many tiny pale feeding punctures on the leaf. It mines leaves only, never the fruit or stem. Common on tomato, beans, cucurbits, chrysanthemum, gerbera and many vegetables.',
  now:'Pick off and destroy badly mined leaves|Yellow sticky traps for the adult flies|Spray neem seed kernel extract (5%) or neem oil on young leaves|Use a registered systemic insecticide only if young plants are heavily mined, following the label',
  no:'Do not use broad-spectrum sprays again and again: they kill the small wasps that control this pest',
  prev:'Raise clean seedlings under insect net|Remove weeds and crop residue|Avoid excess nitrogen',
  diff:'Serpentine leaf miner: thin wandering trails that do not open into wide blotches, on leaves only. Tomato leaf miner (Tuta absoluta): wide, irregular, papery see-through BLOTCHES with dark droppings piled inside, plus holes in fruit, stems and the growing tip. On tomato, blotch mines mean Tuta.'},
 {id:'tuta',n:'Tomato leaf miner (Tuta absoluta)',k:'pest',s:'blotch:5 frassmine:4 pinhole:3 stemmine:3 webtip:2 caterpillar:1 mine:1 fruitholes:1',seg:'solanum rootbulb',l:1,
  alt:'South American tomato pinworm|Tuta|Tomato pinworm|Phthorimaea absoluta',
  d:'A small moth whose caterpillars eat inside tomato leaves and make wide, IRREGULAR BLOTCH mines: patches of leaf turn white, papery and see-through, with dark droppings inside. Mines join up and leaves dry out. Caterpillars also bore into the growing tip, stems and fruit, leaving pinholes, often near the stalk, and rot. Caterpillars are cream to greenish or pinkish, up to 8 mm, with a dark band behind the head. Adults are grey-brown moths about 6 mm long that fly at dawn and dusk. It spreads fast and can destroy a tomato crop. It also attacks potato, brinjal and nightshade weeds. It has spread across India since 2014.',
  now:'Pick and destroy all mined leaves, damaged tips and infested fruit in a closed bag, then bury or burn them. Do not leave them in the field|Hang Tuta pheromone traps: 2 to 4 per acre to watch for the moth, or 15 to 20 per acre for mass trapping, and change the lure as the label says|In a polyhouse, use 40 to 50 mesh insect net on vents, a double door, and light or water traps|Spray neem seed kernel extract (5%) or Bacillus thuringiensis while caterpillars are small, and release egg parasitoids (Trichogramma) where available|If damage keeps rising, spray an insecticide registered for Tuta on tomato in India, as your agriculture officer or KVK advises. Rotate products from different groups and keep to the waiting period before harvest|After harvest, uproot and destroy the old crop and remove nightshade weeds',
  no:'Do not spray the same insecticide again and again: Tuta quickly becomes resistant|Do not leave infested plant waste or culled fruit lying in or near the field|Do not bring seedlings from an infested nursery|Do not grow tomato after tomato without a break',
  vet:'Tell your agriculture officer or KVK the same week if mines are spreading or fruit is being bored. Early control saves the crop.',
  prev:'Seedlings raised under insect net|Pheromone traps from transplanting|Crop rotation and a break between tomato crops|Remove nightshade weeds|Mulch, and keep field edges clean',
  diff:'Tomato leaf miner (Tuta) makes wide papery BLOTCHES with dark droppings inside, and also bores fruit, stems and tips. Serpentine leaf miner (Liriomyza) makes only thin winding trails on leaves. Fruit borer (Helicoverpa) makes large round holes in fruit, not leaf mines.'},
 {id:'borer',n:'Stem and shoot borers',k:'pest',s:'borehole:5 dieback:4 wiltperm:2 whiteear:2 caterpillar:2',l:0,
  d:'Holes and frass in stems and shoots; central shoot of young plants dies ("dead heart") and ears turn white and chaffy (white ear), seen in rice, maize, sugarcane, sorghum, brinjal and tree crops.',
  now:'Remove and destroy dead hearts and bored shoots|Use pheromone traps and release Trichogramma egg parasitoids|Spray a registered insecticide (for example chlorantraniliprole or a granular product) at the threshold, directed at the base|Cut stubble and destroy residues after harvest',
  no:'Do not delay removing bored shoots: larvae move on',
  prev:'Resistant varieties, clean cultivation, egg parasitoids, timely planting',
  diff:'Fusarium wilt shows brown streaks without boreholes.'},
 {id:'fruitfly',n:'Fruit fly',k:'pest',s:'fruitholes:4 fruitdrop:3 fruitrot:3',l:0,
  d:'Puncture marks on ripening fruit, maggots inside, fruit rots and drops, in mango, guava, cucurbits, citrus, tomato and others.',
  now:'Collect and bury or burn all fallen and infested fruit weekly|Methyl eugenol or cue-lure traps (about 8 per acre) and bait sprays|Bag fruit and plough the soil to expose pupae',
  no:'Do not leave dropped fruit on the ground',
  prev:'Orchard hygiene, traps, early harvest, bagging',
  diff:'Fruit borers leave a hole with frass.'},
 {id:'hoppers',n:'Jassids, leafhoppers and planthoppers',k:'pest',s:'hopper:4 scorch:3 curl:2 yellow_old:1 patchy:2 honeydew:1',l:0,
  d:'Small jumping insects that suck sap: leaf edges yellow then brown (hopper burn), leaves curl, and in rice, patches dry up (hopper burn).',
  now:'Check the underside, and in rice the base of tillers|Neem oil or a registered insecticide at the threshold|Drain the rice field for a few days and avoid heavy nitrogen|Use light traps and resistant varieties',
  no:'Do not use broad-spectrum products repeatedly: they cause resurgence',
  prev:'Resistant varieties, balanced nitrogen, wider spacing',
  diff:'Potassium deficiency scorches edges without hoppers.'},
 {id:'damping',n:'Damping off of seedlings',k:'disease',s:'damping:5 collarrot:3 wiltperm:1',l:0,
  d:'Seedlings rot at the soil level and fall over in nursery beds, in wet cold soil and crowded conditions. Fungi (Pythium, Rhizoctonia, Phytophthora).',
  now:'Reduce watering and thin the seedlings; improve drainage and air|Drench the nursery with a registered fungicide (for example metalaxyl or copper oxychloride) or Trichoderma|Re-sow in treated, well-drained soil',
  no:'Do not overwater or over-crowd|Do not use soil from an earlier infected bed',
  prev:'Raised beds, seed treatment with Trichoderma or thiram, sterilised or solarised soil, avoid deep sowing',
  diff:'Cutworms cut the stems cleanly with caterpillars present.'},
 {id:'fusarium',n:'Fusarium wilt and vascular wilts',k:'disease',s:'wiltperm:4 vascular:5 yellow_old:3 wilt:2 stunt:1',l:0,
  d:'Yellowing starting on one side or lower leaves, wilting that does not recover, and brown streaks inside the lower stem when you cut it. Common in tomato, banana, cotton, pigeonpea, chickpea and cucurbits. The fungus lives in the soil for years.',
  now:'Remove and destroy wilted plants, including roots|Drench the base of neighbouring plants with a registered fungicide (carbendazim or copper oxychloride) or Trichoderma and Pseudomonas|Improve drainage and avoid injuring roots|Rotate with non-host crops for 3 to 4 years',
  no:'Do not move soil, water or tools from infected plots|Do not replant the same crop in the infected spot',
  prev:'Resistant varieties, grafting on resistant rootstock, clean seed, seed treatment, solarisation',
  diff:'Bacterial wilt gives milky ooze from a cut stem placed in water; root rot gives rotten roots without vascular streaks.'},
 {id:'bwilt',n:'Bacterial wilt',k:'disease',s:'wiltperm:5 wilt:2 vascular:3 ooze:2 collarrot:1',l:0,
  d:'Sudden, complete wilting of green plants (no yellowing first). A cut piece of stem hung in clear water releases milky white threads. Common in tomato, brinjal, chilli, capsicum, potato and ginger.',
  now:'Remove and destroy wilted plants with surrounding soil|Drench with a copper compound or a bleaching powder solution at the recommended strength, and improve drainage|Rotate with cereals for 3 years; use resistant varieties and grafted seedlings|Disinfect tools',
  no:'Do not irrigate from infected plots to others|Do not follow with another solanaceous crop',
  prev:'Resistant rootstock, raised beds, lime in acid soils, rotation, clean tools, clean water',
  diff:'Fusarium wilt yellows slowly with brown streaks and no milky ooze.'},
 {id:'rootrot',n:'Root rot, collar rot and foot rot',k:'disease',s:'collarrot:4 rootrot:4 wiltperm:2 wilt:2 yellow_old:2 patchy:2 ooze:1',l:0,
  d:'The base of the stem and roots turn brown, soft and rotten in wet soil: yellowing and wilting, and plants fall over. Caused by Phytophthora, Pythium, Rhizoctonia, Sclerotium and others.',
  now:'Improve drainage and stop overwatering|Remove and destroy affected plants; scrape lesions on tree trunks and paint with a copper paste (Bordeaux paste)|Drench the base with a registered fungicide (metalaxyl, copper oxychloride, or Trichoderma)',
  no:'Do not pile soil around the stem base|Do not irrigate in a way that wets the trunk',
  prev:'Raised beds, tolerant rootstocks, avoid deep planting, Trichoderma with organic manure',
  diff:'Waterlogging gives similar signs on large patches after floods.'},
 {id:'powdery',n:'Powdery mildew',k:'disease',s:'powder:5 curl:1 stunt:1 crack:1',l:0,
  d:'White powdery coating on leaves, stems and young fruit, in dry, cool or moderately warm weather with humid nights. Leaves yellow and dry.',
  now:'Spray wettable sulphur (not in hot weather above 35 C) or a registered fungicide such as hexaconazole, penconazole or azoxystrobin, rotating products|Spray neem oil or a potassium bicarbonate solution early|Remove badly affected leaves and thin the canopy',
  no:'Do not use sulphur on cucurbits that are sensitive, or in hot weather|Do not apply the same fungicide group repeatedly',
  prev:'Resistant varieties, spacing, airflow, balanced nitrogen',
  diff:'Downy mildew has fuzz under the leaf and yellow patches above.'},
 {id:'downy',n:'Downy mildew',k:'disease',s:'downy:5 spots:2 yellow_old:2 waterspot:1',l:0,
  d:'Yellow angular or pale patches on the upper side of leaves with grey, purple or white fuzz underneath after cool, humid, cloudy weather. Common in grape, cucurbits, onion, millet and brassica.',
  now:'Remove infected leaves and thin the canopy|Spray a protective fungicide (copper oxychloride or mancozeb) and a systemic one (metalaxyl or cymoxanil mixes, or fosetyl-Al) as per label, alternating|Avoid late evening irrigation',
  no:'Do not use overhead irrigation in humid weather|Do not overuse one fungicide group',
  prev:'Resistant varieties, spacing and airflow, clean seed',
  diff:'Powdery mildew coats the upper surface in dry weather.'},
 {id:'rust',n:'Rust',k:'disease',s:'rust:5 spots:1 scorch:1',l:0,
  d:'Orange, yellow, brown or black powdery pustules on leaves and stems that rub off on fingers, in wheat, groundnut, soybean, coffee, beans and others.',
  now:'Spray a registered fungicide (propiconazole, tebuconazole or mancozeb) at the first pustules, repeating after 10 to 14 days|Remove badly infected leaves|Use resistant varieties and timely sowing',
  no:'Do not wait: rust spreads by wind spores in a few days',
  prev:'Resistant varieties, early sowing, removal of volunteer hosts',
  diff:'Bird-eye and leaf spots have a defined centre and no powder.'},
 {id:'leafspot',n:'Fungal leaf spots and blights',k:'disease',s:'spots:4 rings:3 waterspot:1 yellow_old:1 scorch:1',l:0,
  d:'Brown or black spots, often with rings and a yellow halo (Alternaria, Cercospora, Septoria and others), that join and burn the leaf in humid or rainy weather.',
  now:'Remove and destroy badly infected leaves, avoid overhead irrigation, and thin the plants|Spray a protective fungicide (mancozeb or copper oxychloride) and rotate with a registered systemic one (azoxystrobin, difenoconazole) if the weather stays wet|Balanced nutrition and mulch',
  no:'Do not water the leaves in the evening|Do not spray fungicide without reading the label and the waiting period',
  prev:'Clean seed, rotation, resistant varieties, field hygiene',
  diff:'Bacterial spots are angular, water-soaked and greasy and with no fungal rings.'},
 {id:'blight',n:'Late blight (potato and tomato)',k:'disease',s:'waterspot:4 spots:3 downy:2 fruitrot:2 dieback:1',seg:'solanum rootbulb',l:1,
  d:'Water-soaked, greasy dark patches on leaves, stems and fruit within days of cool, wet and cloudy weather, with white fuzz on the underside in the morning. Whole fields can collapse in a week.',
  now:'Start protective fungicide sprays before wet weather (mancozeb or chlorothalonil), then switch to systemic mixes (cymoxanil, metalaxyl, dimethomorph, fenamidone) as per the label and alternate|Destroy infected plants and tubers; do not leave culled potatoes in a heap|Improve airflow and avoid overhead irrigation',
  no:'Do not delay: an infected field loses leaves in 3 to 5 days|Do not use one chemical alone for repeated sprays',
  prev:'Resistant varieties, clean seed tubers, early planting, hill up potatoes, timely forecast-based sprays',
  diff:'Early blight has defined target-like rings and starts on old leaves.'},
 {id:'anthracnose',n:'Anthracnose and fruit rots',k:'disease',s:'fruitspots:4 spots:3 dieback:3 fruitrot:3 rings:1',l:0,
  d:'Dark sunken spots on fruit that enlarge into rot, black lesions on leaves and dieback of shoots, worse in warm, humid weather: chilli, mango, banana, papaya, beans and others.',
  now:'Prune and burn dead twigs, remove infected fruit|Spray a registered fungicide (carbendazim, azoxystrobin, mancozeb or copper oxychloride) at flowering and fruiting, per label|Harvest on time, and handle fruit with care',
  no:'Do not leave infected fruit on the ground or on the plant|Do not spray close to harvest beyond the waiting period',
  prev:'Clean seed and treatment, resistant varieties, orchard hygiene, avoid overhead irrigation',
  diff:'Bacterial spots are water-soaked, not sunken.'},
 {id:'bacterial',n:'Bacterial leaf spot and blight',k:'disease',s:'waterspot:4 spots:3 fruitspots:2 scorch:1 ooze:1',l:0,
  d:'Small angular, water-soaked or greasy spots that turn brown or black with a yellow halo, spreading in splashing rain; in rice, yellow-streaked leaves drying from tip (bacterial leaf blight).',
  now:'Remove infected leaves and avoid working in wet plants|Spray copper oxychloride (2.5 to 3 g per litre) with streptocycline in the dose given by the extension officer, as per label|Drain rice fields and avoid excess nitrogen|Use disease-free seed',
  no:'Do not work in the field when the leaves are wet|Do not use antibiotics more than the labelled rate',
  prev:'Clean seed, resistant varieties, rotation, balanced nitrogen',
  diff:'Fungal leaf spots show rings or fungal growth.'},
 {id:'virus',n:'Virus diseases (mosaic, leaf curl)',k:'disease',s:'crinkle:5 curl:4 stunt:4 yellow_young:2 deformed:2 poorset:2 whitefly:2 aphids:1 patchy:0',l:0,
  d:'Light and dark green mosaic or mottling, puckered or blistered leaves, small crinkled and curled leaves at the top, stunted plants and poor fruit. Viruses are carried by whitefly, aphids and thrips, and also on hands, tools and seed. There is no cure.',
  now:'Remove and destroy infected plants early, bagged without shaking|Control the insects that carry the virus (whitefly, aphids, thrips) with neem, sticky traps and a registered product if needed|Wash hands and tools with soap and water between plants|Use virus-free seedlings raised under net|Rogue weeds that harbour the virus',
  no:'Do not keep infected plants for seed or cuttings|Do not expect fungicides or antibiotics to cure it',
  prev:'Resistant varieties, insect-proof nursery, early roguing, border crops, reflective mulch',
  diff:'Herbicide injury occurs in patches or following spray lines; mites cause curling on the underside with speckles.'},
 {id:'sooty',n:'Sooty mould',k:'disease',s:'honeydew:5',l:0,
  d:'A black coating on leaves and fruit that grows on honeydew excreted by sucking insects (aphids, whitefly, scale, mealybug).',
  now:'Control the sucking insects that are the cause|Wash the leaves with a starch or soap solution (1% starch or maida paste) and water to flake off the mould|Control ants',
  no:'Do not spray fungicide alone: the mould returns if the insects stay',
  prev:'Insect control, pruning for airflow',
  diff:'Leaf spots do not wipe off.'},
 {id:'canker',n:'Canker, gummosis and dieback',k:'disease',s:'ooze:5 dieback:4 collarrot:2 wilt:1 scorch:1',l:0,
  d:'Sunken lesions, gum or ooze from the trunk and branches, bark cracking and branch dieback in citrus, mango, stone fruit, cashew and others.',
  now:'Prune dead and cankered branches well below the lesion and burn them, disinfecting the secateurs|Scrape the diseased bark and paint a copper-based paste (Bordeaux paste) on the cuts|Drench the base of the tree and improve drainage|Feed and irrigate for recovery',
  no:'Do not prune in wet weather|Do not wound the trunk with tools or lawn mowers',
  prev:'Avoid injuries, good drainage, protective pastes after pruning',
  diff:'Insect borers have sawdust holes.'},
 {id:'grainmould',n:'Grain mould, ear rots and mycotoxins',k:'disease',s:'mouldgrain:5 fruitrot:1 whiteear:1',l:0,
  d:'Pink, black or green mould on cobs, panicles and stored grain, after rain at grain filling or harvest. Some moulds make toxins (aflatoxin).',
  now:'Harvest at maturity and dry the grain quickly to about 12 to 14% moisture (about 8% for groundnut)|Do not feed or sell mouldy grain|Store clean grain in dry bags, off the floor|A registered fungicide spray at grain filling may reduce mould in sorghum as per the label',
  no:'Do not feed visibly mouldy grain to animals or children|Do not store damp grain',
  prev:'Resistant varieties, timely harvest, rapid drying, clean stores, correct moisture',
  diff:'Insects in stored grain are visible.'},
 {id:'whiteear',n:'Poor grain filling and chaffy panicles',k:'weather',s:'whiteear:4 poorset:3 fruitdrop:1',l:0,
  d:'Empty, white or chaffy panicles and ears. Causes include heat or cold at flowering, drought, stem borer (white ear), blast fungus (neck), and nutrient shortage.',
  now:'Check the stem for borer damage and the neck for rot|Match the planting date so that flowering misses heat or cold|Ensure irrigation at flowering and a balanced fertiliser, including potash',
  no:'Do not skip irrigation at flowering',
  prev:'Planting date, variety, irrigation, potash',
  diff:'Borer damage has a bored stem.'},
 {id:'parasitic',n:'Parasitic weeds (Cuscuta, Striga, Orobanche) and weed pressure',k:'weed',s:'patchy:3 stunt:3 yellow_old:1 wilt:1',l:0,
  d:'Yellow golden threads wrapped around plants (dodder, Cuscuta); purple-pink flowering weeds around cereal roots (Striga); broomrape on tomato and mustard roots. Other weeds such as Parthenium and Lantana smother crops.',
  now:'Hand-pull the weed before seeds set and burn it, cutting the infested crop patch in the case of dodder|Rotate with a non-host crop and use certified, clean seed|Apply a registered herbicide at the right time as per label; never spray in flower',
  no:'Do not allow weed seed to ripen|Do not move seed or manure from infested fields',
  prev:'Clean seed, rotation, hand weeding early, mulch, early planting',
  diff:'Nutrient deficiency has no visible weed parasite.'},
 {id:'blossomdrop',n:'Flower and fruit drop (poor set)',k:'weather',s:'fruitdrop:5 poorset:4 deformed:1',l:0,
  d:'Many flowers drop or fail to set because of heat, cold, rain at flowering, drought, high nitrogen, low bee activity, or boron shortage.',
  now:'Keep soil moisture steady and avoid high nitrogen|Provide shade net in heat and avoid spraying during flowering|Hand-pollinate or install bee boxes in crops that need pollination|Boron and calcium sprays if the soil is deficient',
  no:'Do not spray pesticides in the morning when bees are working',
  prev:'Planting date, pollinators, moderate feeding',
  diff:'Thrips damage leaves scarred flowers.'}
 ];
 ALL.forEach(function(e){e.seg=e.seg||''});
 PK.add('plant',ALL);
})();

/* Crop-group problem sheets carried over from Farm Box (DRAFT). Sign tags were derived from the text by tools_gen_groups.js. */
(function(){var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');PK.add('plant',[{"id":"g_fruit_borer","n":"Fruit borer","k":"pest","s":"holes:2 borehole:2 fruitholes:2 caterpillar","seg":"solanum","d":"Round holes in the fruit with frass at the entry hole and a grub inside.","now":"Pheromone traps, hand pick, HaNPV, or emamectin benzoate as per label","l":0},
{"id":"g_whitefly","n":"Whitefly","k":"pest","s":"yellow_old:2 honeydew:2 whitefly:2","seg":"solanum","d":"Adults and nymphs under the leaf, yellowing, sticky honeydew and sooty mould.","now":"Yellow sticky traps, neem oil, rotate modes of action, remove infected plants","l":0},
{"id":"g_thrips","n":"Thrips","k":"pest","s":"curl:2 speckle:2","seg":"solanum","d":"Silvery streaks and upward curling leaves, scarred flowers.","now":"Blue sticky traps, spinosad as per label, keep the crop watered","l":0},
{"id":"g_mite","n":"Mite","k":"pest","s":"speckle:2 web:2","seg":"solanum","d":"Fine stippling, bronzing and webbing under the leaf.","now":"Water the undersides, sulphur or a specific acaricide, avoid dusty dry conditions","l":0},
{"id":"g_early_blight","n":"Early blight","k":"disease","s":"yellow_old:2 spots:2 rings:2","seg":"solanum","d":"Brown spots with concentric rings on lower leaves, yellow halo, leaf drop.","now":"Remove affected leaves, mancozeb or azoxystrobin, stake and avoid overhead irrigation","l":0},
{"id":"g_late_blight","n":"Late blight","k":"disease","s":"waterspot:2 powder:2 downy:2","seg":"solanum","d":"Water soaked greasy patches with white mould on the underside in cool wet weather.","now":"Destroy affected plants at once, protect with chlorothalonil or metalaxyl, improve airflow","l":0},
{"id":"g_powdery_mildew","n":"Powdery mildew","k":"disease","s":"curl:2 powder:2","seg":"solanum","d":"White powder on leaves and stems, leaves curl and dry.","now":"Sulphur or a strobilurin, thin the canopy, water in the morning","l":0},
{"id":"g_bacterial_wilt","n":"Bacterial wilt","k":"disease","s":"holes:2 wilt:2 wiltperm:2","seg":"solanum","d":"Sudden wilting of the whole plant while leaves stay green, brown stem when cut.","now":"Pull and destroy the plant, rotate away from solanums for three years, graft where available","l":0},
{"id":"g_blossom_end_rot","n":"Blossom end rot","k":"disorder","s":"blossomend:2","seg":"solanum","d":"Sunken black leathery patch at the fruit tip.","now":"Calcium movement problem from uneven watering: keep soil moisture steady","l":0},
{"id":"g_fruit_cracking","n":"Fruit cracking","k":"disorder","s":"crack:2","seg":"solanum","d":"Radial or circular cracks on ripening fruit.","now":"Even irrigation and shade in hot spells, harvest at the right stage","l":0},
{"id":"g_sunscald","n":"Sunscald","k":"disorder","s":"","seg":"solanum","d":"White papery patch on the exposed shoulder.","now":"Keep the canopy healthy, use shade net in summer","l":0},
{"id":"g_fruit_fly","n":"Fruit fly","k":"pest","s":"fruitrot:2 fruitholes:2 fruitdrop:2","seg":"cucurbit","d":"Puncture marks on the fruit, maggots inside, fruit rots and drops.","now":"Bait traps with methyl eugenol, bag the fruit, collect and destroy fallen fruit","l":0},
{"id":"g_red_pumpkin_beetle","n":"Red pumpkin beetle","k":"pest","s":"holes:2 beetle:2","seg":"cucurbit","d":"Leaves and flowers chewed into holes, heavy in the seedling stage.","now":"Hand pick, ash or neem dust on seedlings, remove crop residue","l":0},
{"id":"g_aphid","n":"Aphid","k":"pest","s":"curl:2 honeydew:2 stunt:2 aphids","seg":"cucurbit","d":"Clusters on the growing tip, curling and stunting, honeydew.","now":"Neem oil or imidacloprid as per label, encourage ladybird beetles","l":0},
{"id":"g_mite_2","n":"Mite","k":"pest","s":"speckle:2 web:2","seg":"cucurbit","d":"Stippling and bronzing, webbing on the underside.","now":"Water the undersides, acaricide rotation, avoid dry dusty conditions","l":0},
{"id":"g_downy_mildew","n":"Downy mildew","k":"disease","s":"yellow_old:2 downy:2","seg":"cucurbit","d":"Angular yellow patches on the upper leaf, grey mould below, leaves dry.","now":"Improve airflow, metalaxyl or cymoxanil, avoid evening irrigation","l":0},
{"id":"g_powdery_mildew_2","n":"Powdery mildew","k":"disease","s":"powder:2","seg":"cucurbit","d":"White powder on both surfaces, leaves turn brittle.","now":"Sulphur or a strobilurin, keep the canopy open","l":0},
{"id":"g_fusarium_wilt","n":"Fusarium wilt","k":"disease","s":"yellow_old:2 wilt:2 vascular:2","seg":"cucurbit","d":"One vine wilts, yellowing from the base, brown vascular tissue.","now":"Destroy the vine, rotate, use resistant varieties","l":0},
{"id":"g_mosaic_virus","n":"Mosaic virus","k":"disease","s":"crinkle:2 deformed:2","seg":"cucurbit","d":"Mottled light and dark green, blistered leaves, deformed fruit.","now":"Control the vector aphid or whitefly, remove infected vines","l":0},
{"id":"g_bitter_fruit","n":"Bitter fruit","k":"disorder","s":"deformed:2","seg":"cucurbit","d":"Fruit tastes bitter and deforms.","now":"Moisture stress and high temperature during setting, keep water even","l":0},
{"id":"g_poor_fruit_set","n":"Poor fruit set","k":"disorder","s":"poorset:2","seg":"cucurbit","d":"Flowers open but fruit does not set.","now":"Low bee activity or too high a night temperature, hand pollinate","l":0},
{"id":"g_diamondback_moth","n":"Diamondback moth","k":"pest","s":"holes:2 caterpillar:2","seg":"brassica","d":"Small holes in leaves, wriggling larvae when touched.","now":"Bt, neem, rotate chemistry, avoid continuous pyrethroids","l":0},
{"id":"g_aphid_2","n":"Aphid","k":"pest","s":"yellow_old:2 curl:2 aphids:2","seg":"brassica","d":"Clusters on the underside, curling and yellowing.","now":"Neem oil, ladybirds, wash with a strong jet","l":0},
{"id":"g_cabbage_butterfly_larva","n":"Cabbage butterfly larva","k":"pest","s":"holes:2 borehole:2 caterpillar:2","seg":"brassica","d":"Large holes and green frass in the head.","now":"Hand pick, Bt as per label","l":0},
{"id":"g_cutworm","n":"Cutworm","k":"pest","s":"collarrot:2 cut:2","seg":"brassica","d":"Seedlings cut at the collar at night.","now":"Deep ploughing, light traps, bait","l":0},
{"id":"g_clubroot","n":"Clubroot","k":"disease","s":"wilt:2 stunt:2 deformed:2","seg":"brassica","d":"Swollen distorted roots, wilting in the day, stunted plants.","now":"Lime to raise pH, rotate away for four years, improve drainage","l":0},
{"id":"g_black_rot","n":"Black rot","k":"disease","s":"yellow_old:2","seg":"brassica","d":"V-shaped yellow patches at the leaf margin, black veins.","now":"Hot water seed treatment, rotate, remove debris","l":0},
{"id":"g_alternaria_leaf_spot","n":"Alternaria leaf spot","k":"disease","s":"spots:2 rings:2","seg":"brassica","d":"Dark concentric spots on older leaves.","now":"Mancozeb, remove affected leaves","l":0},
{"id":"g_tipburn","n":"Tipburn","k":"disorder","s":"scorch:2","seg":"brassica","d":"Brown scorched margins on inner leaves.","now":"Calcium movement, even irrigation, avoid excess nitrogen","l":0},
{"id":"g_buttoning","n":"Buttoning","k":"disorder","s":"","seg":"brassica","d":"Small premature heads.","now":"Cold stress or nitrogen shortage in the seedling stage","l":0},
{"id":"g_aphid_3","n":"Aphid","k":"pest","s":"curl:2 aphids:2","seg":"leafy","d":"Clusters on the underside and growing tip, curling.","now":"Neem oil, strong water jet, ladybirds","l":0},
{"id":"g_leaf_miner","n":"Leaf miner","k":"pest","s":"mine:2","seg":"leafy","d":"Winding pale mines inside the leaf.","now":"Remove mined leaves, yellow sticky traps, neem","l":0},
{"id":"g_cutworm_2","n":"Cutworm","k":"pest","s":"cut:2","seg":"leafy","d":"Seedlings cut at the base.","now":"Light traps, deep ploughing, hand pick at night","l":0},
{"id":"g_thrips_2","n":"Thrips","k":"pest","s":"curl:2 speckle:2","seg":"leafy","d":"Silvery streaks, curled leaf edges.","now":"Blue sticky traps, spinosad as per label","l":0},
{"id":"g_damping_off","n":"Damping off","k":"disease","s":"waterspot:2 collarrot:2 damping:2","seg":"leafy","d":"Seedlings collapse at the collar with a water soaked rot.","now":"Clean trays, avoid overwatering, Trichoderma, better airflow","l":0},
{"id":"g_downy_mildew_2","n":"Downy mildew","k":"disease","s":"yellow_old:2 downy:2","seg":"leafy","d":"Yellow patches on the upper leaf, grey growth below in humid weather.","now":"Ventilate, reduce leaf wetness, metalaxyl","l":0},
{"id":"g_bacterial_leaf_spot","n":"Bacterial leaf spot","k":"disease","s":"yellow_old:2 spots:2 waterspot:2","seg":"leafy","d":"Water soaked spots turning brown with a yellow halo.","now":"Avoid overhead water, copper as per label, rotate","l":0},
{"id":"g_tipburn_2","n":"Tipburn","k":"disorder","s":"scorch:2","seg":"leafy","d":"Brown margins on the inner leaves.","now":"Calcium and even moisture, avoid sudden growth flushes","l":0},
{"id":"g_bolting","n":"Bolting","k":"disorder","s":"","seg":"leafy","d":"Sudden flower stalk before harvest.","now":"Heat or day length stress, choose the right season","l":0},
{"id":"g_onion_thrips","n":"Onion thrips","k":"pest","s":"curl:2 speckle:2 stunt:2","seg":"rootbulb","d":"Silvery streaks, curled leaf tips, stunted bulbs.","now":"Blue sticky traps, spinosad, keep the crop well watered","l":0},
{"id":"g_root_maggot","n":"Root maggot","k":"pest","s":"yellow_old:2","seg":"rootbulb","d":"Tunnels in the root and bulb, yellowing tops.","now":"Rotate, avoid fresh manure, soil drenching as per label","l":0},
{"id":"g_cutworm_3","n":"Cutworm","k":"pest","s":"","seg":"rootbulb","d":"Seedlings cut at soil level.","now":"Light traps, deep ploughing","l":0},
{"id":"g_purple_blotch","n":"Purple blotch","k":"disease","s":"yellow_old:2 spots:2 redpurple:2","seg":"rootbulb","d":"Purple centred spots with a yellow halo on leaves.","now":"Mancozeb or propiconazole, remove debris","l":0},
{"id":"g_basal_rot","n":"Basal rot","k":"disease","s":"yellow_old:2","seg":"rootbulb","d":"Yellowing tops, brown rot at the base of the bulb.","now":"Rotate, treat seed, avoid excess nitrogen late","l":0},
{"id":"g_smut","n":"Smut","k":"disease","s":"mouldgrain:2","seg":"rootbulb","d":"Black streaks in the leaves and bulb scales.","now":"Seed treatment, rotate for three years","l":0},
{"id":"g_bolting_2","n":"Bolting","k":"disorder","s":"","seg":"rootbulb","d":"Flower stalk before the bulb is ready.","now":"Transplant at the right size and season","l":0},
{"id":"g_split_bulbs","n":"Split bulbs","k":"disorder","s":"crack:2","seg":"rootbulb","d":"Bulbs split into two.","now":"Late nitrogen and uneven watering","l":0},
{"id":"g_pod_borer","n":"Pod borer","k":"pest","s":"holes:2 borehole:2 fruitholes:2 caterpillar","seg":"legume","d":"Holes in pods with a grub inside, frass.","now":"Pheromone traps, HaNPV, hand pick","l":0},
{"id":"g_aphid_4","n":"Aphid","k":"pest","s":"curl:2 honeydew:2 aphids:2","seg":"legume","d":"Clusters on the growing tip, curling, honeydew.","now":"Neem oil, ladybirds","l":0},
{"id":"g_whitefly_2","n":"Whitefly","k":"pest","s":"yellow_old:2 honeydew:2 whitefly:2","seg":"legume","d":"Adults under the leaf, yellowing, sooty mould.","now":"Yellow sticky traps, neem, rotate chemistry","l":0},
{"id":"g_jassid","n":"Jassid","k":"pest","s":"yellow_old:2 curl:2 stunt:2 hopper","seg":"legume","d":"Upward curling leaf margins, yellowing, stunting.","now":"Neem, keep the field free of alternate hosts","l":0},
{"id":"g_yellow_mosaic","n":"Yellow mosaic","k":"disease","s":"yellow_old:2 spots:2 crinkle:2 stunt","seg":"legume","d":"Bright yellow patches on the leaf, stunting.","now":"Control whitefly, use resistant varieties, remove infected plants","l":0},
{"id":"g_powdery_mildew_3","n":"Powdery mildew","k":"disease","s":"powder:2","seg":"legume","d":"White powder on the leaves.","now":"Sulphur, keep the canopy open","l":0},
{"id":"g_root_rot","n":"Root rot","k":"disease","s":"wilt:2 rootrot:2","seg":"legume","d":"Wilting patches, brown roots, plants pull out easily.","now":"Drainage, Trichoderma, rotate","l":0},
{"id":"g_flower_drop","n":"Flower drop","k":"disorder","s":"fruitdrop:2","seg":"legume","d":"Flowers drop without setting pods.","now":"Heat or moisture stress, a light irrigation at flowering helps","l":0},
{"id":"g_stem_borer","n":"Stem borer","k":"pest","s":"dieback:2 borehole:2 whiteear:2","seg":"cereal","d":"Dead heart in the seedling stage, white ear later.","now":"Light traps, Trichogramma cards, clip the tips at transplanting","l":0},
{"id":"g_leaf_folder","n":"Leaf folder","k":"pest","s":"","seg":"cereal","d":"Leaves folded and glued, white streaks.","now":"Neem, release of Trichogramma, avoid excess nitrogen","l":0},
{"id":"g_brown_plant_hopper","n":"Brown plant hopper","k":"pest","s":"scorch:2 patchy:2 hopper:2","seg":"cereal","d":"Hopper burn in patches, insects at the water line.","now":"Drain the field, keep alleys, rotate chemistry","l":0},
{"id":"g_fall_armyworm","n":"Fall armyworm","k":"pest","s":"holes:2 borehole:2 caterpillar:2","seg":"cereal","d":"Ragged holes in the whorl with moist frass.","now":"Scout the whorl, Bt or emamectin as per label, hand pick in small plots","l":0},
{"id":"g_blast","n":"Blast","k":"disease","s":"spots:2","seg":"cereal","d":"Spindle shaped spots with a grey centre on the leaf, neck rot.","now":"Balanced nitrogen, tricyclazole as per label","l":0},
{"id":"g_bacterial_leaf_blight","n":"Bacterial leaf blight","k":"disease","s":"yellow_old:2 waterspot:2 wilt:2","seg":"cereal","d":"Water soaked yellow streaks from the leaf tip, wilting.","now":"Drain the field, avoid clipping injury, use resistant varieties","l":0},
{"id":"g_sheath_blight","n":"Sheath blight","k":"disease","s":"spots:2","seg":"cereal","d":"Irregular greenish grey lesions on the sheath.","now":"Reduce density, validamycin or hexaconazole as per label","l":0},
{"id":"g_rust","n":"Rust","k":"disease","s":"rust:2","seg":"cereal","d":"Orange brown pustules on the leaf surface.","now":"Resistant varieties, propiconazole at first sign","l":0},
{"id":"g_khairi_or_leaf_tip_drying","n":"Khairi or leaf tip drying","k":"disorder","s":"dieback:2 patchy:2","seg":"cereal","d":"Leaf tips dry in patches.","now":"Zinc or sulphur deficiency, confirm with the soil test","l":0},
{"id":"g_lodging","n":"Lodging","k":"disorder","s":"","seg":"cereal","d":"Crop falls over before harvest.","now":"Excess nitrogen and high density, split the dose","l":0},
{"id":"g_pod_borer_2","n":"Pod borer","k":"pest","s":"holes:2 borehole:2 fruitholes:2","seg":"pulse","d":"Holes in pods and shrivelled seed.","now":"Pheromone traps, HaNPV, hand pick","l":0},
{"id":"g_aphid_5","n":"Aphid","k":"pest","s":"curl:2 honeydew:2 aphids:2","seg":"pulse","d":"Clusters on the tip, curling, honeydew.","now":"Neem, ladybirds","l":0},
{"id":"g_bruchid","n":"Bruchid","k":"pest","s":"holes:2","seg":"pulse","d":"Round holes in stored seed.","now":"Sun dry the seed, airtight storage, neem leaf in the bin","l":0},
{"id":"g_jassid_2","n":"Jassid","k":"pest","s":"yellow_old:2 curl:2 hopper:2","seg":"pulse","d":"Curling and yellowing.","now":"Neem, remove alternate hosts","l":0},
{"id":"g_wilt","n":"Wilt","k":"disease","s":"wilt:2 vascular:2","seg":"pulse","d":"Patches of wilting plants with brown vascular tissue.","now":"Rotate, Trichoderma seed treatment, resistant varieties","l":0},
{"id":"g_yellow_mosaic_2","n":"Yellow mosaic","k":"disease","s":"yellow_old:2 crinkle:2 stunt:2","seg":"pulse","d":"Yellow mottling and stunting.","now":"Control whitefly, remove infected plants","l":0},
{"id":"g_powdery_mildew_4","n":"Powdery mildew","k":"disease","s":"powder:2","seg":"pulse","d":"White powder on leaves and pods.","now":"Sulphur at first sign","l":0},
{"id":"g_flower_drop_2","n":"Flower drop","k":"disorder","s":"fruitdrop:2","seg":"pulse","d":"Flowers abort in a heat spell.","now":"A light irrigation and a protective spray of micronutrients","l":0},
{"id":"g_mustard_aphid","n":"Mustard aphid","k":"pest","s":"curl:2 honeydew:2 aphids:2","seg":"oilseed","d":"Dense colonies on the shoot and pod, curling, sooty mould.","now":"Neem, spray at the economic threshold, encourage ladybirds","l":0},
{"id":"g_pod_borer_3","n":"Pod borer","k":"pest","s":"holes:2 borehole:2 fruitholes:2 caterpillar","seg":"oilseed","d":"Holes in pods with frass.","now":"Pheromone traps, HaNPV","l":0},
{"id":"g_painted_bug","n":"Painted bug","k":"pest","s":"","seg":"oilseed","d":"Sucking damage on the shoot, white and black adults.","now":"Clean cultivation, remove alternate hosts","l":0},
{"id":"g_whitefly_3","n":"Whitefly","k":"pest","s":"yellow_old:2 honeydew:2 whitefly:2","seg":"oilseed","d":"Yellowing, sooty mould, virus spread.","now":"Sticky traps, neem, rotate chemistry","l":0},
{"id":"g_alternaria_blight","n":"Alternaria blight","k":"disease","s":"spots:2 rings:2","seg":"oilseed","d":"Dark concentric spots on leaf and pod.","now":"Mancozeb, rotate, remove debris","l":0},
{"id":"g_white_rust","n":"White rust","k":"disease","s":"rust:2","seg":"oilseed","d":"White raised pustules on the leaf underside.","now":"Metalaxyl, resistant varieties","l":0},
{"id":"g_sclerotinia_rot","n":"Sclerotinia rot","k":"disease","s":"waterspot:2","seg":"oilseed","d":"Water soaked stem rot with white cottony growth.","now":"Wider spacing, airflow, rotate","l":0},
{"id":"g_lodging_2","n":"Lodging","k":"disorder","s":"","seg":"oilseed","d":"Tall crop falls over.","now":"Reduce nitrogen, sow at the right time","l":0},
{"id":"g_pink_bollworm","n":"Pink bollworm","k":"pest","s":"caterpillar:2","seg":"fibre","d":"Rosetted flowers and a larva inside the boll.","now":"Pheromone traps, timely sowing, terminate the crop on time","l":0},
{"id":"g_whitefly_4","n":"Whitefly","k":"pest","s":"yellow_old:2 honeydew:2 whitefly:2","seg":"fibre","d":"Yellowing, honeydew, sooty mould, virus spread.","now":"Sticky traps, neem, avoid excess nitrogen","l":0},
{"id":"g_jassid_3","n":"Jassid","k":"pest","s":"curl:2 hopper:2","seg":"fibre","d":"Curling and reddening of leaf margins.","now":"Neem, rotate chemistry","l":0},
{"id":"g_thrips_3","n":"Thrips","k":"pest","s":"speckle:2 stunt:2","seg":"fibre","d":"Silvery leaf scars, stunted plants.","now":"Seed treatment, foliar spray as per label","l":0},
{"id":"g_wilt_2","n":"Wilt","k":"disease","s":"wilt:2 vascular:2","seg":"fibre","d":"Patches of wilting with brown vascular tissue.","now":"Resistant varieties, rotate, Trichoderma","l":0},
{"id":"g_leaf_spot","n":"Leaf spot","k":"disease","s":"spots:2","seg":"fibre","d":"Brown angular spots.","now":"Mancozeb, remove debris","l":0},
{"id":"g_root_rot_2","n":"Root rot","k":"disease","s":"rootrot:2","seg":"fibre","d":"Plants collapse, roots brown and rotted.","now":"Drainage, rotation","l":0},
{"id":"g_reddening","n":"Reddening","k":"disorder","s":"","seg":"fibre","d":"Leaves turn red prematurely.","now":"Nitrogen and magnesium shortage, confirm with the soil test","l":0},
{"id":"g_square_drop","n":"Square drop","k":"disorder","s":"fruitdrop:2","seg":"fibre","d":"Flower buds drop.","now":"Heat and moisture stress, timely irrigation","l":0},
{"id":"g_early_shoot_borer","n":"Early shoot borer","k":"pest","s":"dieback:2 borehole:2 caterpillar:2","seg":"cane","d":"Dead heart in young shoots, frass at the base.","now":"Trash mulching, light traps, release Trichogramma","l":0},
{"id":"g_top_borer","n":"Top borer","k":"pest","s":"dieback:2 borehole:2","seg":"cane","d":"Bunchy top, dead heart in older cane.","now":"Remove affected shoots, Trichogramma, avoid excess nitrogen","l":0},
{"id":"g_woolly_aphid","n":"Woolly aphid","k":"pest","s":"aphids:2","seg":"cane","d":"White woolly colonies under the leaf.","now":"Remove and destroy affected leaves, conserve natural enemies","l":0},
{"id":"g_pyrilla","n":"Pyrilla","k":"pest","s":"honeydew:2","seg":"cane","d":"Nymphs and adults on the underside, honeydew and sooty mould.","now":"Neem, conserve natural enemies, remove trash","l":0},
{"id":"g_red_rot","n":"Red rot","k":"disease","s":"redpurple:2","seg":"cane","d":"Reddish discolouration of the internal tissue with a sour smell.","now":"Destroy the clump, use healthy seed setts, rotate","l":0},
{"id":"g_smut_2","n":"Smut","k":"disease","s":"mouldgrain:2","seg":"cane","d":"Black whip from the growing point.","now":"Remove the whip with a bag over it, use clean setts","l":0},
{"id":"g_wilt_3","n":"Wilt","k":"disease","s":"wilt:2","seg":"cane","d":"Drying from the top, hollow stem.","now":"Healthy setts, drainage, rotation","l":0},
{"id":"g_waterlogging_yellowing","n":"Waterlogging yellowing","k":"disorder","s":"yellow_old:2 stunt:2","seg":"cane","d":"Pale leaves and poor growth in low patches.","now":"Open drains before the monsoon","l":0},
{"id":"g_fruit_fly_2","n":"Fruit fly","k":"pest","s":"fruitholes:2","seg":"fruit","d":"Punctured fruit with maggots inside, early drop.","now":"Bait traps, bag the fruit, collect and destroy fallen fruit","l":0},
{"id":"g_mealybug","n":"Mealybug","k":"pest","s":"honeydew:2 mealy:2","seg":"fruit","d":"White cottony patches on the shoot and fruit, sooty mould.","now":"Remove and destroy affected shoots, neem, conserve predators","l":0},
{"id":"g_scale_insect","n":"Scale insect","k":"pest","s":"yellow_old:2 honeydew:2 scale:2","seg":"fruit","d":"Hard bumps on the stem and leaf, yellowing, sooty mould.","now":"Oil spray, prune the affected parts","l":0},
{"id":"g_mite_3","n":"Mite","k":"pest","s":"speckle:2","seg":"fruit","d":"Stippling and bronzing of leaves.","now":"Water the canopy, acaricide rotation","l":0},
{"id":"g_anthracnose","n":"Anthracnose","k":"disease","s":"spots:2","seg":"fruit","d":"Sunken dark spots on the fruit that enlarge in storage.","now":"Prune for airflow, copper or a strobilurin, careful harvest","l":0},
{"id":"g_powdery_mildew_5","n":"Powdery mildew","k":"disease","s":"powder:2","seg":"fruit","d":"White powder on new growth and flowers.","now":"Sulphur, prune the canopy","l":0},
{"id":"g_gummosis_or_foot_rot","n":"Gummosis or foot rot","k":"disease","s":"ooze:2 collarrot:2","seg":"fruit","d":"Gum at the collar, bark rot, slow decline.","now":"Raise the graft union above soil, improve drainage, metalaxyl drench","l":0},
{"id":"g_bacterial_canker","n":"Bacterial canker","k":"disease","s":"yellow_old:2 spots:2 waterspot:2 ooze fruitdrop","seg":"fruit","d":"Water soaked spots with a yellow halo, fruit drop.","now":"Copper, prune in dry weather, avoid overhead irrigation","l":0},
{"id":"g_fruit_drop","n":"Fruit drop","k":"disorder","s":"fruitdrop:2","seg":"fruit","d":"Heavy drop of small fruit.","now":"Moisture stress or a nutrient gap, a light irrigation and a micronutrient spray","l":0},
{"id":"g_sunburn","n":"Sunburn","k":"disorder","s":"scorch:2","seg":"fruit","d":"Bleached patch on the exposed side.","now":"Shade the trunk and fruit, keep the canopy healthy","l":0},
{"id":"g_alternate_bearing","n":"Alternate bearing","k":"disorder","s":"rings:2","seg":"fruit","d":"A heavy year followed by a light one.","now":"Thin the crop in the heavy year and keep nutrition even","l":0},
{"id":"g_tea_mosquito_bug","n":"Tea mosquito bug","k":"pest","s":"spots:2 dieback:2","seg":"plantation","d":"Sucking damage on the shoot, brown lesions, dieback.","now":"Shade management, neem, spray as per label","l":0},
{"id":"g_pollu_beetle_on_pepper","n":"Pollu beetle on pepper","k":"pest","s":"holes:2 borehole:2 caterpillar:2 beetle","seg":"plantation","d":"Holes in the berries with frass.","now":"Remove affected spikes, neem, timely harvest","l":0},
{"id":"g_scale_insect_2","n":"Scale insect","k":"pest","s":"honeydew:2 scale:2","seg":"plantation","d":"Bumps on the stem and leaf, sooty mould.","now":"Oil spray, prune","l":0},
{"id":"g_thrips_4","n":"Thrips","k":"pest","s":"curl:2 speckle:2","seg":"plantation","d":"Silvery leaf scars, curled leaf margins.","now":"Blue sticky traps, spinosad as per label","l":0},
{"id":"g_quick_wilt_phytophthora","n":"Quick wilt (Phytophthora)","k":"disease","s":"yellow_old:2 spots:2 wilt:2 collarrot","seg":"plantation","d":"Sudden wilting with black lesions at the collar, yellowing leaves.","now":"Improve drainage, metalaxyl drench, remove infected vines","l":0},
{"id":"g_bud_rot","n":"Bud rot","k":"disease","s":"","seg":"plantation","d":"Rotten bud with a foul smell, spear leaf falls.","now":"Remove and destroy the affected crown, Bordeaux mixture","l":0},
{"id":"g_leaf_spot_2","n":"Leaf spot","k":"disease","s":"yellow_old:2 spots:2","seg":"plantation","d":"Brown spots with a yellow halo.","now":"Copper spray in the wet season","l":0},
{"id":"g_root_rot_3","n":"Root rot","k":"disease","s":"rootrot:2","seg":"plantation","d":"Slow decline, brown roots, sparse canopy.","now":"Drainage, Trichoderma, organic matter","l":0},
{"id":"g_chlorosis","n":"Chlorosis","k":"disorder","s":"yellow_old:2","seg":"plantation","d":"Pale leaves with green veins.","now":"Iron or zinc shortage in high pH soil, foliar correction","l":0},
{"id":"g_dieback","n":"Dieback","k":"disorder","s":"dieback:2","seg":"plantation","d":"Twigs dry from the tip.","now":"Moisture stress and a nutrient gap","l":0},
{"id":"g_thrips_5","n":"Thrips","k":"pest","s":"speckle:2 deformed:2","seg":"flower","d":"Scarred and deformed flowers, silvery streaks on the leaf.","now":"Blue sticky traps, spinosad as per label","l":0},
{"id":"g_aphid_6","n":"Aphid","k":"pest","s":"curl:2 aphids:2","seg":"flower","d":"Clusters on the bud and tip, curling.","now":"Neem oil, ladybirds","l":0},
{"id":"g_mite_4","n":"Mite","k":"pest","s":"speckle:2 web:2","seg":"flower","d":"Stippling and webbing on the underside.","now":"Acaricide rotation, raise humidity","l":0},
{"id":"g_caterpillar","n":"Caterpillar","k":"pest","s":"holes:2 caterpillar:2","seg":"flower","d":"Holes in buds and leaves.","now":"Hand pick, Bt as per label","l":0},
{"id":"g_botrytis_blight","n":"Botrytis blight","k":"disease","s":"downy:2","seg":"flower","d":"Grey fuzzy mould on flowers in cool humid weather.","now":"Ventilate, remove affected flowers, avoid evening watering","l":0},
{"id":"g_powdery_mildew_6","n":"Powdery mildew","k":"disease","s":"powder:2","seg":"flower","d":"White powder on leaves and stems.","now":"Sulphur, keep airflow","l":0},
{"id":"g_root_rot_4","n":"Root rot","k":"disease","s":"wilt:2 rootrot:2","seg":"flower medicinal forestry","d":"Wilting with brown roots.","now":"Clean media, avoid overwatering, Trichoderma","l":0},
{"id":"g_blind_shoots","n":"Blind shoots","k":"disorder","s":"","seg":"flower","d":"Shoots with no flower bud.","now":"Low light or a cold spell, prune and feed","l":0},
{"id":"g_bent_neck","n":"Bent neck","k":"disorder","s":"wilt:2","seg":"flower","d":"Flower head droops before harvest.","now":"Calcium and even moisture, harvest at the right stage","l":0},
{"id":"g_fall_armyworm_2","n":"Fall armyworm","k":"pest","s":"holes:2 borehole:2 caterpillar:2","seg":"fodder","d":"Ragged whorl feeding with moist frass.","now":"Scout the whorl, Bt or hand pick in small plots","l":0},
{"id":"g_aphid_7","n":"Aphid","k":"pest","s":"curl:2 aphids:2","seg":"fodder","d":"Clusters on the tip and underside, curling.","now":"Neem, cut rather than spray near harvest","l":0},
{"id":"g_stem_borer_2","n":"Stem borer","k":"pest","s":"dieback:2 borehole:2","seg":"fodder","d":"Dead heart in the stem.","now":"Light traps, cut and remove affected stems","l":0},
{"id":"g_leaf_spot_3","n":"Leaf spot","k":"disease","s":"spots:2","seg":"fodder","d":"Brown elongated spots on the leaf.","now":"Cut early, avoid overhead irrigation","l":0},
{"id":"g_rust_2","n":"Rust","k":"disease","s":"rust:2","seg":"fodder grass ograss","d":"Orange pustules on the leaf.","now":"Cut at the right stage, rotate","l":0},
{"id":"g_root_rot_5","n":"Root rot","k":"disease","s":"wilt:2 rootrot:2","seg":"fodder","d":"Patches of wilting with brown roots.","now":"Drainage, rotate","l":0},
{"id":"g_nitrate_accumulation","n":"Nitrate accumulation","k":"disorder","s":"","seg":"fodder","d":"Lush dark growth after heavy nitrogen.","now":"Do not graze or feed within ten days of a nitrogen dose","l":0},
{"id":"g_prussic_acid_risk","n":"Prussic acid risk","k":"disorder","s":"wilt:2","seg":"fodder","d":"Sudden wilting after stress in sorghum type fodder.","now":"Never feed wilted or frosted fodder sorghum","l":0},
{"id":"g_fall_armyworm_3","n":"Fall armyworm","k":"pest","s":"holes:2 borehole:2 caterpillar:2","seg":"grass","d":"Ragged whorl feeding, moist frass.","now":"Scout young stands, Bt, hand pick in small plots","l":0},
{"id":"g_aphid_8","n":"Aphid","k":"pest","s":"aphids:2","seg":"grass","d":"Clusters on the leaf underside.","now":"Neem, cut before spraying near harvest","l":0},
{"id":"g_termite","n":"Termite","k":"pest","s":"termite:2","seg":"grass","d":"Patches of drying grass with soil tunnels.","now":"Destroy mounds, keep the stand vigorous","l":0},
{"id":"g_leaf_spot_4","n":"Leaf spot","k":"disease","s":"spots:2","seg":"grass ograss medicinal forestry","d":"Brown spots on the leaf.","now":"Cut and remove affected growth","l":0},
{"id":"g_smut_3","n":"Smut","k":"disease","s":"mouldgrain:2","seg":"grass","d":"Black spore masses in the flower head.","now":"Remove the head before it opens, clean seed","l":0},
{"id":"g_waterlogging_yellowing_2","n":"Waterlogging yellowing","k":"disorder","s":"yellow_old:2 spots:2","seg":"grass","d":"Pale yellow patches in low spots.","now":"Open drains, choose a tolerant species","l":0},
{"id":"g_white_grub","n":"White grub","k":"pest","s":"caterpillar:2 beetle:2","seg":"turf","d":"Patches lift like a carpet, grubs in the root zone.","now":"Deep watering, entomopathogenic nematodes, drench as per label","l":0},
{"id":"g_armyworm","n":"Armyworm","k":"pest","s":"holes:2 patchy:2 caterpillar:2","seg":"turf","d":"Chewed blades in patches at night.","now":"Cut and remove clippings, light trap","l":0},
{"id":"g_ants","n":"Ants","k":"pest","s":"ants:2","seg":"turf","d":"Mounds and loose soil at the base.","now":"Drench the mounds, keep the surface firm","l":0},
{"id":"g_dollar_spot","n":"Dollar spot","k":"disease","s":"spots:2","seg":"turf","d":"Small pale patches with a bleached centre.","now":"Reduce leaf wetness, balanced nitrogen, fungicide as per label","l":0},
{"id":"g_brown_patch","n":"Brown patch","k":"disease","s":"","seg":"turf","d":"Circular brown patches in humid weather.","now":"Improve airflow, avoid evening irrigation","l":0},
{"id":"g_fairy_ring","n":"Fairy ring","k":"disease","s":"rings:2","seg":"turf","d":"Rings of darker grass with mushrooms.","now":"Deep aeration, wetting agent","l":0},
{"id":"g_scald","n":"Scald","k":"disorder","s":"","seg":"turf","d":"Straw coloured patch after mowing low in heat.","now":"Raise the cut height in summer","l":0},
{"id":"g_aphid_9","n":"Aphid","k":"pest","s":"aphids:2","seg":"ograss","d":"Clusters on the plumes and leaf.","now":"Water jet, neem","l":0},
{"id":"g_mite_5","n":"Mite","k":"pest","s":"speckle:2","seg":"ograss","d":"Stippling and dull colour.","now":"Raise humidity, acaricide as per label","l":0},
{"id":"g_flop","n":"Flop","k":"disorder","s":"","seg":"ograss","d":"Stems fall open.","now":"Reduce nitrogen, divide and replant","l":0},
{"id":"g_aphid_10","n":"Aphid","k":"pest","s":"aphids:2","seg":"agrass","d":"Clusters on the new shoot.","now":"Neem, water jet","l":0},
{"id":"g_termite_2","n":"Termite","k":"pest","s":"termite:2","seg":"agrass","d":"Drying clumps with soil tunnels.","now":"Destroy mounds, keep the clump vigorous","l":0},
{"id":"g_stem_borer_3","n":"Stem borer","k":"pest","s":"dieback:2 borehole:2","seg":"agrass","d":"Dead heart in the shoot.","now":"Cut and remove affected shoots","l":0},
{"id":"g_leaf_blight","n":"Leaf blight","k":"disease","s":"","seg":"agrass","d":"Brown patches spreading from the tip.","now":"Cut back after harvest, improve airflow","l":0},
{"id":"g_root_rot_6","n":"Root rot","k":"disease","s":"yellow_old:2 rootrot:2","seg":"agrass","d":"Yellowing clumps with brown roots.","now":"Drainage, avoid waterlogging","l":0},
{"id":"g_oil_yield_drop","n":"Oil yield drop","k":"disorder","s":"","seg":"agrass","d":"Pale leaf and low oil content.","now":"Harvest at the right stage, keep nutrition even","l":0},
{"id":"g_aphid_11","n":"Aphid","k":"pest","s":"aphids:2","seg":"medicinal","d":"Clusters on the tip and flower.","now":"Neem, water jet","l":0},
{"id":"g_mite_6","n":"Mite","k":"pest","s":"speckle:2 web:2","seg":"medicinal","d":"Stippling and webbing.","now":"Raise humidity, acaricide as per label","l":0},
{"id":"g_caterpillar_2","n":"Caterpillar","k":"pest","s":"holes:2 caterpillar:2","seg":"medicinal","d":"Chewed leaves.","now":"Hand pick, Bt","l":0},
{"id":"g_powdery_mildew_7","n":"Powdery mildew","k":"disease","s":"powder:2","seg":"medicinal","d":"White powder on the leaf.","now":"Sulphur, keep the canopy open","l":0},
{"id":"g_oil_content_drop","n":"Oil content drop","k":"disorder","s":"","seg":"medicinal","d":"Low essential oil in the harvest.","now":"Harvest at the right stage of the day and dry in shade","l":0},
{"id":"g_sciarid_fly","n":"Sciarid fly","k":"pest","s":"","seg":"mushroom","d":"Small flies around the beds, maggots in the compost.","now":"Yellow sticky traps, keep the beds clean, pasteurise properly","l":0},
{"id":"g_mite_7","n":"Mite","k":"pest","s":"","seg":"mushroom","d":"Brown sunken patches on the cap and stem.","now":"Clean the growing room, use fresh spawn","l":0},
{"id":"g_nematode","n":"Nematode","k":"pest","s":"patchy:2","seg":"mushroom","d":"Poor pinning and patchy flushes.","now":"Pasteurise the compost, steam the room between crops","l":0},
{"id":"g_green_mould_trichoderma","n":"Green mould (Trichoderma)","k":"disease","s":"","seg":"mushroom","d":"Green patches on the compost and casing.","now":"Improve hygiene, lower humidity, remove affected bags","l":0},
{"id":"g_wet_bubble","n":"Wet bubble","k":"disease","s":"","seg":"mushroom","d":"White bloated patches on the cap.","now":"Reduce humidity, improve airflow, remove affected bags","l":0},
{"id":"g_brown_blotch","n":"Brown blotch","k":"disease","s":"spots:2","seg":"mushroom","d":"Brown spots on the cap from water droplets.","now":"Do not water the caps directly, improve airflow","l":0},
{"id":"g_long_stem_small_cap","n":"Long stem, small cap","k":"disorder","s":"","seg":"mushroom","d":"Stretched stems with tiny caps.","now":"Too much carbon dioxide: ventilate more","l":0},
{"id":"g_dry_bubble","n":"Dry bubble","k":"disorder","s":"","seg":"mushroom","d":"Dry greyish patches on the cap.","now":"Lower humidity and improve air exchange","l":0},
{"id":"g_termite_3","n":"Termite","k":"pest","s":"dieback:2 termite:2","seg":"forestry","d":"Soil tunnels on the stem, hollowed wood, dieback.","now":"Destroy mounds, keep the pit weed free, drench as per label","l":0},
{"id":"g_defoliator_caterpillar","n":"Defoliator caterpillar","k":"pest","s":"holes:2 caterpillar:2","seg":"forestry","d":"Sudden heavy leaf loss.","now":"Hand pick in small blocks, Bt, conserve birds","l":0},
{"id":"g_borer","n":"Borer","k":"pest","s":"holes:2 borehole:2","seg":"forestry","d":"Sawdust at the base and holes in the stem.","now":"Remove affected trees, keep the tree vigorous","l":0},
{"id":"g_aphid_on_new_flush","n":"Aphid on new flush","k":"pest","s":"curl:2 honeydew:2 aphids:2","seg":"forestry","d":"Curling new leaves, honeydew.","now":"Neem, encourage predators","l":0},
{"id":"g_damping_off_in_nursery","n":"Damping off in nursery","k":"disease","s":"collarrot:2 damping:2","seg":"forestry","d":"Seedlings collapse at the collar.","now":"Clean beds, Trichoderma, avoid overwatering","l":0},
{"id":"g_chlorosis_on_alkaline_soil","n":"Chlorosis on alkaline soil","k":"disorder","s":"yellow_old:2","seg":"forestry","d":"Pale leaves with green veins.","now":"Iron and zinc correction, add organic matter","l":0}]);})();

/* Sign tags for sheets whose text had no recognisable sign words. */
(function(){var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
var T={g_sunscald:'sunscald:3 scorch:1',g_buttoning:'bolting:3 deformed:1',g_bolting:'bolting:4',g_bolting_2:'bolting:4',g_leaf_folder:'leaffold:4 caterpillar:1',g_lodging:'lodged:5',g_lodging_2:'lodged:5',g_painted_bug:'bugs:4 whiteear:1',g_reddening:'redleaf:5 redpurple:1',g_bud_rot:'budrot:5',
 g_blind_shoots:'lowquality:3 poorset:1',g_nitrate_accumulation:'pale_all:0 redleaf:0',g_brown_patch:'turfpatch:4 patchy:2',g_scald:'turfpatch:4 scorch:1',g_flop:'lodged:3 stunt:1',g_leaf_blight:'spots:2 scorch:2 dieback:1',g_oil_yield_drop:'lowquality:3 pale_all:2',g_oil_content_drop:'lowquality:4',
 g_sciarid_fly:'flies:5',g_mite_7:'capmould:2 spots:1',g_green_mould_trichoderma:'capmould:4',g_wet_bubble:'capmould:5 deformed:1',g_long_stem_small_cap:'capmould:2 deformed:2',g_dry_bubble:'capmould:5',g_cutworm_3:'cut:5 caterpillar:1'};
Object.keys(T).forEach(function(id){var e=PK.byId['plant:'+id];if(!e)return;e.st=[];e.sw={};e.sum=0;T[id].split(' ').forEach(function(t){var p=t.split(':'),w=+p[1];e.sw[p[0]]=w;e.st.push(p[0]);e.sum+=w});if(!e.sum){e.sum=1}});
})();

/* Crops and trees that can be picked in Protect, with the crop group that decides which sheet applies. Generated by tools_gen_crops.js from Farm Box. */
(function(){var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');PK.CROPS=[{"n":"Acid lime","g":"fruit","a":"nimbu lemon"},{"n":"Agri-silviculture system","g":"forestry","a":""},{"n":"Aloe vera","g":"medicinal","a":""},{"n":"Amaranthus","g":"leafy","a":""},{"n":"Anjan grass","g":"grass","a":""},{"n":"Anthurium","g":"flower","a":""},{"n":"Apple","g":"fruit","a":"seb"},{"n":"Arecanut","g":"plantation","a":"supari betel nut"},{"n":"Ash gourd","g":"cucurbit","a":""},{"n":"Ashwagandha","g":"medicinal","a":""},{"n":"Avocado","g":"fruit","a":""},{"n":"Azolla","g":"fodder","a":""},{"n":"Bajra fodder","g":"fodder","a":""},{"n":"Bamboo","g":"forestry","a":""},{"n":"Banana","g":"fruit","a":"kela vazhai"},{"n":"Barley","g":"cereal","a":""},{"n":"Beetroot","g":"rootbulb","a":""},{"n":"Berseem","g":"fodder","a":""},{"n":"Bitter gourd","g":"cucurbit","a":"karela"},{"n":"Black pepper","g":"plantation","a":"kali mirch"},{"n":"Blackgram","g":"pulse","a":"urad black gram"},{"n":"Blue fescue","g":"ograss","a":""},{"n":"Bottle gourd","g":"cucurbit","a":"lauki dudhi"},{"n":"Brinjal","g":"solanum","a":"eggplant aubergine baingan vankaya badane"},{"n":"Broccoli","g":"brassica","a":""},{"n":"Buffel grass","g":"grass","a":""},{"n":"Button mushroom","g":"mushroom","a":""},{"n":"Cabbage","g":"brassica","a":"patta gobi"},{"n":"Capsicum","g":"solanum","a":"bell pepper shimla mirch"},{"n":"Cardamom","g":"plantation","a":"elaichi"},{"n":"Carnation","g":"flower","a":""},{"n":"Carpet grass","g":"turf","a":""},{"n":"Carrot","g":"rootbulb","a":"gajar"},{"n":"Cashew","g":"plantation","a":"kaju"},{"n":"Castor","g":"oilseed","a":"arandi"},{"n":"Casuarina","g":"forestry","a":""},{"n":"Cauliflower","g":"brassica","a":"phool gobi"},{"n":"Celery","g":"leafy","a":""},{"n":"Centipede grass","g":"turf","a":""},{"n":"Chickpea","g":"pulse","a":"gram chana bengal gram"},{"n":"Chilli","g":"solanum","a":"mirchi chili pepper menasinakayi"},{"n":"Chrysanthemum","g":"flower","a":""},{"n":"Cinnamon","g":"plantation","a":""},{"n":"Citronella","g":"agrass","a":""},{"n":"Cluster bean","g":"legume","a":""},{"n":"Cocoa","g":"plantation","a":""},{"n":"Coconut","g":"plantation","a":"nariyal thengai"},{"n":"Coffee","g":"plantation","a":"kaapi"},{"n":"Colocasia","g":"rootbulb","a":""},{"n":"Congo signal grass","g":"grass","a":""},{"n":"Coriander","g":"leafy","a":"dhaniya cilantro kothimbir"},{"n":"Cotton","g":"fibre","a":"kapas"},{"n":"Cowpea","g":"legume","a":"lobia"},{"n":"Cowpea fodder","g":"fodder","a":""},{"n":"Crossandra","g":"flower","a":""},{"n":"Cucumber","g":"cucurbit","a":"kheera"},{"n":"Custard apple","g":"fruit","a":""},{"n":"Deenanath grass","g":"grass","a":""},{"n":"Dill","g":"leafy","a":""},{"n":"Dolichos bean","g":"legume","a":""},{"n":"Doob grass","g":"turf","a":""},{"n":"Dragon fruit","g":"fruit","a":""},{"n":"Eucalyptus","g":"forestry","a":""},{"n":"Fenugreek","g":"leafy","a":""},{"n":"Finger millet","g":"cereal","a":"ragi mandua"},{"n":"Fountain grass","g":"ograss","a":""},{"n":"French bean","g":"legume","a":"beans"},{"n":"Garlic","g":"rootbulb","a":"lehsun"},{"n":"Geranium","g":"medicinal","a":""},{"n":"Gerbera","g":"flower","a":""},{"n":"Ginger","g":"plantation","a":"adrak"},{"n":"Gladiolus","g":"flower","a":""},{"n":"Grape","g":"fruit","a":""},{"n":"Greengram","g":"pulse","a":"moong green gram mung"},{"n":"Groundnut","g":"oilseed","a":"peanut moongphali"},{"n":"Guava","g":"fruit","a":"amrud peru"},{"n":"Guinea grass","g":"grass","a":""},{"n":"Jackfruit","g":"fruit","a":""},{"n":"Jasmine","g":"flower","a":"mogra mallige"},{"n":"Jute","g":"fibre","a":"pat"},{"n":"Kalmegh","g":"medicinal","a":""},{"n":"Kikuyu grass","g":"turf","a":""},{"n":"Knol khol","g":"brassica","a":""},{"n":"Lemongrass","g":"agrass","a":""},{"n":"Lentil","g":"pulse","a":""},{"n":"Lettuce","g":"leafy","a":""},{"n":"Lily","g":"flower","a":""},{"n":"Litchi","g":"fruit","a":""},{"n":"Loose flower mix","g":"flower","a":""},{"n":"Lucerne","g":"fodder","a":""},{"n":"Maize","g":"cereal","a":"corn makka bhutta"},{"n":"Maize fodder","g":"fodder","a":""},{"n":"Mandarin","g":"fruit","a":""},{"n":"Mango","g":"fruit","a":"aam mavu"},{"n":"Marigold","g":"flower","a":"genda"},{"n":"Marvel grass","g":"grass","a":""},{"n":"Melia dubia","g":"forestry","a":""},{"n":"Mentha","g":"medicinal","a":""},{"n":"Milky mushroom","g":"mushroom","a":""},{"n":"Miscanthus","g":"ograss","a":""},{"n":"Muskmelon","g":"cucurbit","a":"kharbuja"},{"n":"Mustard","g":"oilseed","a":"sarson rapeseed"},{"n":"Napier hybrid","g":"grass","a":""},{"n":"Nursery seedlings","g":"flower","a":""},{"n":"Nutmeg","g":"plantation","a":""},{"n":"Oat fodder","g":"fodder","a":""},{"n":"Oil palm","g":"plantation","a":""},{"n":"Okra","g":"solanum","a":"bhindi ladies finger vendakkai bendakaya"},{"n":"Onion","g":"rootbulb","a":"pyaz kanda eerulli"},{"n":"Orchid","g":"flower","a":""},{"n":"Oyster mushroom","g":"mushroom","a":""},{"n":"Paddy","g":"cereal","a":"rice dhan chawal"},{"n":"Paddy straw mushroom","g":"mushroom","a":""},{"n":"Palmarosa","g":"agrass","a":""},{"n":"Papaya","g":"fruit","a":"papita"},{"n":"Para grass","g":"grass","a":""},{"n":"Paspalum grass","g":"turf","a":""},{"n":"Pea","g":"legume","a":"matar peas"},{"n":"Pearl millet","g":"cereal","a":"bajra kambu"},{"n":"Pigeonpea","g":"pulse","a":"tur arhar red gram toor"},{"n":"Pineapple","g":"fruit","a":""},{"n":"Pomegranate","g":"fruit","a":"anar"},{"n":"Poplar","g":"forestry","a":""},{"n":"Potato","g":"rootbulb","a":"aloo batata"},{"n":"Pumpkin","g":"cucurbit","a":"kaddu"},{"n":"Radish","g":"rootbulb","a":"mooli"},{"n":"Rhodes grass","g":"grass","a":""},{"n":"Ridge gourd","g":"cucurbit","a":""},{"n":"Rose","g":"flower","a":"gulab"},{"n":"Rubber","g":"plantation","a":""},{"n":"Safed musli","g":"medicinal","a":""},{"n":"Safflower","g":"oilseed","a":""},{"n":"Sandalwood","g":"forestry","a":""},{"n":"Sapota","g":"fruit","a":""},{"n":"Selection 1","g":"turf","a":""},{"n":"Senna","g":"medicinal","a":""},{"n":"Sesame","g":"oilseed","a":"til gingelly"},{"n":"Setaria grass","g":"grass","a":""},{"n":"Sorghum","g":"cereal","a":"jowar cholam"},{"n":"Sorghum fodder","g":"fodder","a":""},{"n":"Soybean","g":"oilseed","a":"soya"},{"n":"Spinach","g":"leafy","a":"palak"},{"n":"Sponge gourd","g":"cucurbit","a":""},{"n":"Spring onion","g":"leafy","a":""},{"n":"St Augustine grass","g":"turf","a":""},{"n":"Stevia","g":"medicinal","a":""},{"n":"Strawberry","g":"fruit","a":""},{"n":"Subabul","g":"forestry","a":""},{"n":"Sudan grass","g":"grass","a":""},{"n":"Sugarcane","g":"cane","a":"ganna"},{"n":"Sunflower","g":"oilseed","a":"surajmukhi"},{"n":"Sweet orange","g":"fruit","a":""},{"n":"Sweet potato","g":"rootbulb","a":""},{"n":"Tapioca","g":"rootbulb","a":"cassava"},{"n":"Tea","g":"plantation","a":"chai"},{"n":"Teak","g":"forestry","a":""},{"n":"Tomato","g":"solanum","a":"tamatar tamata"},{"n":"Tuberose","g":"flower","a":""},{"n":"Tulsi","g":"medicinal","a":""},{"n":"Turmeric","g":"plantation","a":"haldi"},{"n":"Turnip","g":"rootbulb","a":""},{"n":"Vetiver","g":"agrass","a":""},{"n":"Watermelon","g":"cucurbit","a":"tarbooz"},{"n":"Wheat","g":"cereal","a":"gehu"},{"n":"Zoysia grass","g":"turf","a":""}];
PK.CROPGROUPS={solanum:"Brinjal, tomato, chilli, okra",cucurbit:"Gourds, melons, cucumber",brassica:"Cabbage family",leafy:"Leafy vegetables",rootbulb:"Roots, tubers and bulbs",legume:"Vegetable legumes",cereal:"Cereals and millets",pulse:"Pulses",oilseed:"Oilseeds",fibre:"Fibre crops",cane:"Sugarcane",fruit:"Fruit crops",plantation:"Plantation and spice crops",flower:"Flowers",fodder:"Fodder crops",grass:"Pasture grasses",turf:"Turf and lawn",ograss:"Ornamental grasses",agrass:"Aromatic grasses",medicinal:"Medicinal and aromatic plants",mushroom:"Mushrooms",forestry:"Trees and forestry"};})();

/* Emergency first aid for animals: what to do in the first minutes while the vet is on the way. DRAFT. */
(function(){
 var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
 PK.FIRSTAID=[
 {id:'fa_bloat',n:'Bloat (swollen left side)',who:'Cattle, buffalo, goats, sheep',
  now:'Call the vet now|Keep the animal standing and walking gently|Rub the left flank in circles|Hold a stick in the mouth, tied behind the teeth, so the animal chews and salivates and releases gas|If the animal can swallow, give a drench of edible oil (about 250 to 500 ml for a cow, 30 to 60 ml for a goat)',
  no:'Do not let it lie down|Do not force water or drench a weak animal that cannot swallow|Do not stab the flank yourself',
  call:'Always, immediately.'},
 {id:'fa_snake',n:'Snakebite',who:'All animals',
  now:'Keep the animal calm and as still as possible and call the vet now|Note the time and the bite site|Keep the bitten limb low|Move the animal only if it is in danger',
  no:'Do not cut, suck, burn or tie the bite tight|Do not run the animal|Do not give home drugs',
  call:'Always, immediately: antivenom works only when given early.'},
 {id:'fa_heat',n:'Heat stroke (panting, drooling, collapse in the heat)',who:'All animals and birds',
  now:'Move to shade and open air|Wet the body, legs and head with cool (not ice-cold) water and run a fan|Offer cool clean water in small amounts|For poultry: open the sides, turn on the foggers or fans and give electrolytes in the water',
  no:'Do not drive, run or handle the animal|Do not pour a lot of water into the mouth of a collapsed animal',
  call:'If the animal is down or does not improve in 20 to 30 minutes.'},
 {id:'fa_poison',n:'Poisoning (sudden illness after eating a plant, feed or chemical)',who:'All animals',
  now:'Call the vet and say what it may have eaten|Remove the animals from the feed or plant and keep a sample and the container|If the poison is on the skin, wash with soap and water|Keep the animal calm and in shade',
  no:'Do not make the animal vomit|Do not give milk, oil or home remedies',
  call:'Always, immediately.'},
 {id:'fa_choke',n:'Choking (stuck in the throat)',who:'Cattle, buffalo, goats, sheep',
  now:'Call the vet|Keep the head forward and low|Gently massage the neck along the gullet toward the mouth|Watch for bloat',
  no:'Do not push a stick down the throat|Do not drench',
  call:'Always, as soon as possible.'},
 {id:'fa_bleeding',n:'Bleeding wound',who:'All animals',
  now:'Press a clean cloth firmly on the wound for 10 minutes without lifting it|Tie a pressure bandage over the pad; add more cloth on top if the blood soaks through|Call the vet for deep wounds, wounds near the belly or joints, or spurting blood|Keep the animal still and warm',
  no:'Do not apply ash, soil, turmeric or cow dung|Do not remove objects stuck in the wound',
  call:'If bleeding does not stop in 10 minutes or the wound is deep.'},
 {id:'fa_leg',n:'Broken leg or severe lameness',who:'All animals',
  now:'Keep the animal still and call the vet|Support the leg with a padded splint (a straight stick with cloth) only if the vet cannot come soon|Give a soft bed and water',
  no:'Do not move the animal more than necessary|Do not force it to stand',
  call:'Same day.'},
 {id:'fa_birth',n:'Difficult birth',who:'Cattle, buffalo, goats, sheep, pigs',
  now:'Call the vet early if straining for more than 1 to 2 hours after the water bag appears without progress|Keep the animal calm in a clean place|Wash your hands and arms well with soap, and use a clean lubricant, only if you are trained to examine',
  no:'Do not pull with force, ropes or a vehicle|Do not use dirty hands',
  call:'Early. Do not wait.'},
 {id:'fa_down',n:'Animal down and cannot rise',who:'Cattle, buffalo, goats, sheep',
  now:'Call the vet the same day|Move to a soft, dry, non-slip bed|Prop upright on the chest with bales|Turn every 3 to 4 hours and give water within reach',
  no:'Do not drag on concrete|Do not hit or shock the animal',
  call:'Same day.'},
 {id:'fa_newborn',n:'Newborn not breathing or very weak',who:'Calves, kids, lambs, piglets',
  now:'Clear the mouth and nose of mucus|Rub vigorously with a dry cloth or straw|Tickle the nostril with a straw|Hang a calf over the hip for a few seconds so fluid drains|Warm it and put it to the mother for colostrum within two hours',
  no:'Do not force milk into a newborn that cannot swallow',
  call:'If it does not breathe within a minute or two or cannot suckle after 6 hours.'},
 {id:'fa_burn',n:'Burns and scalds',who:'All animals',
  now:'Pour cool clean water over the burn for 10 to 20 minutes|Cover loosely with a clean damp cloth|Call the vet for large burns|Keep flies away',
  no:'Do not use ice, oil, ghee, toothpaste or soil',
  call:'For any large burn.'},
 {id:'fa_fish',n:'Fish gasping at the surface (low oxygen)',who:'Fish and prawn',
  now:'Start the aerators or paddlewheel immediately|Splash water or run a pump to move water; add fresh water if available|Stop feeding|Remove dead fish',
  no:'Do not add chemicals or lime at dawn|Do not feed',
  call:'The fisheries officer if it repeats.'}
 ];
 PK.HELP=[
  {n:'Kisan Call Centre',v:'1800 180 1551',d:'Free advice on crops and livestock in many languages'},
  {n:'Animal helpline',v:'1962',d:'Toll-free livestock helpline and mobile veterinary units in many states (check that it works in your state)'},
  {n:'Nearest veterinary hospital or dispensary',v:'',d:'Also the Krishi Vigyan Kendra (KVK) and the district animal husbandry office'}
 ];
})();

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

/* AgriHandbook Protect: screen text. English is the source. Hindi, Kannada, Telugu and Tamil are first drafts and should be
   checked by a native-speaking agriculture or veterinary extension worker. Texts that come from the knowledge base (signs, problems,
   remedies) are translated on demand by the translation service and saved on the device. */
window.PI18N={
en:{
 home:'Home',firstaid:'First aid',library:'Library',mycases:'My cases',about:'About',language:'Language',
 kick:'Crops \u00b7 Livestock \u00b7 Poultry \u00b7 Fish \u00b7 Bees',tag:'Find out what is wrong. Know what to do.',
 sub:'Check a sick plant, animal, bird, fish or bee with photos and the signs you see. Get the likely causes, what to do now and when to call an expert.',
 emergency:'Emergency first aid',emergency_sub:'An animal in danger right now? Tap here.',start:'What is affected?',recent:'Recent cases',
 seg_plant:'Crops and trees',seg_cattle:'Cattle and buffalo',seg_smallrum:'Goat and sheep',seg_poultry:'Poultry',seg_pig:'Pigs',seg_fish:'Fish and prawn',seg_bee:'Honey bees',seg_silk:'Silkworm',
 st_what:'What',st_photos:'Photos',st_signs:'Signs',st_facts:'Facts',
 which_crop:'Which crop or tree?',crop_ph:'Type a crop name',not_sure:'Not sure or other',change:'Change',no_crop:'No crop with that name. Choose "Not sure or other".',
 which_animal:'Which animal?',which_part:'Which part is affected?',
 photos_h:'Photos (optional)',photos_p:'Clear photos help a lot. Up to 3. Good ones to take:',add_photo:'Add photo',remove:'Remove',
 photo_priv:'Photos are sent through the AgriHandbook reader to Google Gemini to look at them. They are not saved by Protect. Keep people and papers out of the frame.',
 signs_h:'What do you see?',signs_p:'Tell us in your own words, or tick the signs below. Both help.',say_ph:'For example: cow stopped eating yesterday, left side swollen, breathing fast',
 speak:'Speak',listening:'Listening\u2026',suggest:'Tick signs from my words',tick_h:'Signs',red_h:'Danger signs',red_p:'These signs can mean an emergency. Read the first aid now and call a veterinarian.',
 count_h:'How many are affected?',days_h:'Since when?',changes_h:'Anything that changed recently? (tick all that apply)',
 need_input:'Please add a photo, tick at least one sign, or describe the problem.',back:'Back',cancel:'Cancel',next:'Next',find:'Find the problem',find_now:'Skip the rest and find the problem',
 em_h:'This may be an emergency',em_p:'Call a veterinarian or the animal helpline now. Do the first steps below while you wait.',em_plant:'This may spread fast. Act today and ask your agriculture officer.',em_first:'First steps while waiting:',
 soon_p:'See a veterinarian or an expert within a day or two.',notif_h:'Reportable disease.',notif_p:'Report to the nearest veterinary office or district animal husbandry or agriculture officer. Do not move or sell animals, birds, fish or produce until advised.',
 zoo_h:'Can affect people.',zoo_p:'Wear gloves, wash hands, boil milk, and see a doctor if a person has fever or sores after contact.',
 checking:'Checking with the AI reader\u2026',ai_fail:'The AI reader could not be reached. These results come from the signs you ticked only.',ai_limit:'Too many requests just now. These results come from the signs you ticked only. Try the photo reader again in a few minutes.',
 photo_poor:'The photos are not clear enough for a confident reading. Take a sharp close-up in daylight.',sum_h:'What this looks like',observed:'Seen in the photos',
 none_h:'No clear match',none_guess:'The reader suggests',none_p:'Add more signs or clearer photos, or show the animal or plant to an expert.',also_guess:'The reader also mentions',also_guess2:'This is not in the list for this case.',ask_h:'Questions that would help',
 share:'Send to my vet or officer',new_case:'New case',show_en:'Show in English',show_local:'Show in my language',
 disclaimer:'This is a decision aid, not a diagnosis. It cannot replace a veterinarian, doctor or plant protection officer. Do not give medicines to animals without a vet\u2019s advice. Use only pesticides registered for your crop and follow the label.',
 b_strong:'Strong match',b_likely:'Likely',b_possible:'Possible',reportable:'Reportable',zoonotic:'Passes to people',urgent:'Urgent',
 k_emergency:'Emergency',k_metabolic:'Feeding and metabolism',k_disease:'Disease',k_parasite:'Parasite',k_injury:'Injury',k_poisoning:'Poisoning',k_pest:'Pest',k_nutrient:'Nutrient problem',k_weather:'Weather and soil',k_chemical:'Chemical injury',k_weed:'Weed',k_disorder:'Disorder',
 translating:'Translating\u2026',tr_fail:'Translation is busy right now. Showing English.',ro_h:'Also rule out',ro_p:'This serious disease can look like the problems above, especially in early or healing stages. Check for its key signs, and if any are present or you are unsure, call a veterinarian.',ro_check:'Look for',ro_short:'It can look similar. See the box below the first result.',ro_more:'Read about it',retry:'Try again',seen:'Seen',matches_signs:'Matches your signs',why_h:'Why this fits',do_now:'What to do now',dont:'What not to do',call_when:'When to call for help',prevent:'How to prevent it',tell_apart:'How to tell it from look-alikes',
 fa_h:'Emergency first aid',fa_p:'Do these steps while you call the veterinarian or the helpline. They do not replace a vet.',
 lib_p:'Browse the problems in the knowledge base.',lib_search:'Search by name or sign',all:'All',lib_none:'Nothing matches.',
 no_cases:'No saved cases yet. Cases are saved on this phone only.',clear_cases:'Clear my cases',cases_note:'Cases are stored on this device only.',clear_confirm:'Delete all saved cases?',
 about_1:'AgriHandbook Protect helps you find what is wrong with a crop, animal, bird, fish or bee, and what to do first.',
 about_h2:'How it works',about_2:'You describe the problem with photos, signs and a few facts. The app compares them with a library of known problems and an AI reader looks at the photos. You get the most likely causes with what to do now, what not to do and when to call for help.',
 about_h3:'What it cannot do',about_3:'Many diseases look alike. The app can be wrong, and it cannot examine your animal or field. It gives no drug doses. For serious, spreading or reportable disease always contact a veterinarian or agriculture officer.',
 about_h4:'Your data',about_4:'Photos and text are sent to our relay and to Google Gemini only to read them, and are not stored by Protect. Your saved cases stay on this device. Translations are made by AI and may contain mistakes.',
 about_h5:'Content',about_5:'The library is a draft prepared from general teaching material of ICAR institutes, state agricultural and veterinary universities, FAO and WOAH. It must be reviewed by a veterinarian and a plant protection specialist before it is relied on.',about_n:'problems in the library',
 help_h:'Help lines',help_kcc:'Kisan Call Centre',help_kcc_d:'Free advice on crops and livestock',help_ah:'Animal helpline',help_ah_d:'Livestock helpline and mobile veterinary units (where available in your state)',help_vet:'Nearest veterinary hospital, KVK or agriculture office'
},
hi:{
 home:'\u0939\u094b\u092e',firstaid:'\u092a\u094d\u0930\u093e\u0925\u092e\u093f\u0915 \u0909\u092a\u091a\u093e\u0930',library:'\u0932\u093e\u0907\u092c\u094d\u0930\u0947\u0930\u0940',mycases:'\u092e\u0947\u0930\u0947 \u092e\u093e\u092e\u0932\u0947',about:'\u091c\u093e\u0928\u0915\u093e\u0930\u0940',language:'\u092d\u093e\u0937\u093e',
 kick:'\u092b\u0938\u0932 \u00b7 \u092a\u0936\u0941\u0927\u0928 \u00b7 \u092e\u0941\u0930\u094d\u0917\u0940 \u00b7 \u092e\u091b\u0932\u0940 \u00b7 \u092e\u0927\u0941\u092e\u0915\u094d\u0916\u0940',tag:'\u092a\u0924\u093e \u0932\u0917\u093e\u090f\u0902 \u0915\u094d\u092f\u093e \u0917\u0921\u093c\u092c\u0921\u093c \u0939\u0948\u0964 \u091c\u093e\u0928\u0947\u0902 \u0915\u094d\u092f\u093e \u0915\u0930\u0928\u093e \u0939\u0948\u0964',
 sub:'\u092c\u0940\u092e\u093e\u0930 \u092a\u094c\u0927\u0947, \u092a\u0936\u0941, \u092a\u0915\u094d\u0937\u0940, \u092e\u091b\u0932\u0940 \u092f\u093e \u092e\u0927\u0941\u092e\u0915\u094d\u0916\u0940 \u0915\u094b \u092b\u094b\u091f\u094b \u0914\u0930 \u0932\u0915\u094d\u0937\u0923\u094b\u0902 \u0938\u0947 \u091c\u093e\u0901\u091a\u0947\u0902\u0964 \u0938\u0902\u092d\u093e\u0935\u093f\u0924 \u0915\u093e\u0930\u0923, \u0905\u092d\u0940 \u0915\u094d\u092f\u093e \u0915\u0930\u0947\u0902 \u0914\u0930 \u0915\u092c \u0935\u093f\u0936\u0947\u0937\u091c\u094d\u091e \u0915\u094b \u092c\u0941\u0932\u093e\u090f\u0902 \u2014 \u092f\u0939 \u091c\u093e\u0928\u0947\u0902\u0964',
 emergency:'\u0906\u092a\u093e\u0924\u0915\u093e\u0932\u0940\u0928 \u092a\u094d\u0930\u093e\u0925\u092e\u093f\u0915 \u0909\u092a\u091a\u093e\u0930',emergency_sub:'\u0915\u094d\u092f\u093e \u0905\u092d\u0940 \u092a\u0936\u0941 \u0916\u0924\u0930\u0947 \u092e\u0947\u0902 \u0939\u0948? \u092f\u0939\u093e\u0901 \u0926\u092c\u093e\u090f\u0902\u0964',start:'\u0915\u094d\u092f\u093e \u092a\u094d\u0930\u092d\u093e\u0935\u093f\u0924 \u0939\u0948?',recent:'\u0939\u093e\u0932 \u0915\u0947 \u092e\u093e\u092e\u0932\u0947',
 seg_plant:'\u092b\u0938\u0932 \u0914\u0930 \u092a\u0947\u0921\u093c',seg_cattle:'\u0917\u093e\u092f \u0914\u0930 \u092d\u0948\u0902\u0938',seg_smallrum:'\u092c\u0915\u0930\u0940 \u0914\u0930 \u092d\u0947\u0921\u093c',seg_poultry:'\u092e\u0941\u0930\u094d\u0917\u0940\u092a\u093e\u0932\u0928',seg_pig:'\u0938\u0942\u0905\u0930',seg_fish:'\u092e\u091b\u0932\u0940 \u0914\u0930 \u091d\u0940\u0902\u0917\u093e',seg_bee:'\u092e\u0927\u0941\u092e\u0915\u094d\u0916\u0940',seg_silk:'\u0930\u0947\u0936\u092e \u0915\u0940\u091f',
 st_what:'\u0915\u094d\u092f\u093e',st_photos:'\u092b\u094b\u091f\u094b',st_signs:'\u0932\u0915\u094d\u0937\u0923',st_facts:'\u091c\u093e\u0928\u0915\u093e\u0930\u0940',
 which_crop:'\u0915\u094c\u0928 \u0938\u0940 \u092b\u0938\u0932 \u092f\u093e \u092a\u0947\u0921\u093c?',crop_ph:'\u092b\u0938\u0932 \u0915\u093e \u0928\u093e\u092e \u0932\u093f\u0916\u0947\u0902',not_sure:'\u092a\u0924\u093e \u0928\u0939\u0940\u0902 \u092f\u093e \u0905\u0928\u094d\u092f',change:'\u092c\u0926\u0932\u0947\u0902',no_crop:'\u0907\u0938 \u0928\u093e\u092e \u0915\u0940 \u0915\u094b\u0908 \u092b\u0938\u0932 \u0928\u0939\u0940\u0902 \u092e\u093f\u0932\u0940\u0964 "\u092a\u0924\u093e \u0928\u0939\u0940\u0902 \u092f\u093e \u0905\u0928\u094d\u092f" \u091a\u0941\u0928\u0947\u0902\u0964',
 which_animal:'\u0915\u094c\u0928 \u0938\u093e \u092a\u0936\u0941?',which_part:'\u0915\u094c\u0928 \u0938\u093e \u0905\u0902\u0917 \u092a\u094d\u0930\u092d\u093e\u0935\u093f\u0924 \u0939\u0948?',
 photos_h:'\u092b\u094b\u091f\u094b (\u0935\u0948\u0915\u0932\u094d\u092a\u093f\u0915)',photos_p:'\u0938\u093e\u092b \u092b\u094b\u091f\u094b \u092c\u0939\u0941\u0924 \u092e\u0926\u0926 \u0915\u0930\u0924\u0940 \u0939\u0948\u0964 \u0905\u0927\u093f\u0915\u0924\u092e 3\u0964 \u0905\u091a\u094d\u091b\u0940 \u092b\u094b\u091f\u094b:',add_photo:'\u092b\u094b\u091f\u094b \u091c\u094b\u0921\u093c\u0947\u0902',remove:'\u0939\u091f\u093e\u090f\u0902',
 photo_priv:'\u092b\u094b\u091f\u094b \u0905\u0917\u094d\u0930\u0940\u0939\u0948\u0902\u0921\u092c\u0941\u0915 \u0930\u0940\u0921\u0930 \u0938\u0947 \u0939\u094b\u0915\u0930 Google Gemini \u0915\u094b \u0926\u0947\u0916\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u092d\u0947\u091c\u0940 \u091c\u093e\u0924\u0940 \u0939\u0948\u0902\u0964 Protect \u0907\u0928\u094d\u0939\u0947\u0902 \u0938\u0939\u0947\u091c\u0924\u093e \u0928\u0939\u0940\u0902\u0964 \u092b\u094b\u091f\u094b \u092e\u0947\u0902 \u0932\u094b\u0917 \u0914\u0930 \u0915\u093e\u0917\u091c\u093c\u093e\u0924 \u0928 \u0932\u0947\u0902\u0964',
 signs_h:'\u0906\u092a \u0915\u094d\u092f\u093e \u0926\u0947\u0916 \u0930\u0939\u0947 \u0939\u0948\u0902?',signs_p:'\u0905\u092a\u0928\u0947 \u0936\u092c\u094d\u0926\u094b\u0902 \u092e\u0947\u0902 \u092c\u0924\u093e\u090f\u0902 \u092f\u093e \u0928\u0940\u091a\u0947 \u0932\u0915\u094d\u0937\u0923 \u091a\u0941\u0928\u0947\u0902\u0964 \u0926\u094b\u0928\u094b\u0902 \u0938\u0947 \u092e\u0926\u0926 \u092e\u093f\u0932\u0924\u0940 \u0939\u0948\u0964',say_ph:'\u091c\u0948\u0938\u0947: \u0917\u093e\u092f \u0928\u0947 \u0915\u0932 \u0938\u0947 \u0916\u093e\u0928\u093e \u092c\u0902\u0926 \u0915\u0930 \u0926\u093f\u092f\u093e, \u092c\u093e\u0908\u0902 \u0913\u0930 \u092a\u0947\u091f \u092b\u0942\u0932\u093e \u0939\u0948, \u0938\u093e\u0901\u0938 \u0924\u0947\u091c\u093c \u0939\u0948',
 speak:'\u092c\u094b\u0932\u0947\u0902',listening:'\u0938\u0941\u0928 \u0930\u0939\u093e \u0939\u0948\u2026',suggest:'\u092e\u0947\u0930\u0947 \u0936\u092c\u094d\u0926\u094b\u0902 \u0938\u0947 \u0932\u0915\u094d\u0937\u0923 \u091a\u0941\u0928\u0947\u0902',tick_h:'\u0932\u0915\u094d\u0937\u0923',red_h:'\u0916\u0924\u0930\u0947 \u0915\u0947 \u0938\u0902\u0915\u0947\u0924',red_p:'\u092f\u0947 \u0932\u0915\u094d\u0937\u0923 \u0906\u092a\u093e\u0924\u0915\u093e\u0932 \u0939\u094b \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964 \u0905\u092d\u0940 \u092a\u094d\u0930\u093e\u0925\u092e\u093f\u0915 \u0909\u092a\u091a\u093e\u0930 \u092a\u0922\u093c\u0947\u0902 \u0914\u0930 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u0915\u094b \u092c\u0941\u0932\u093e\u090f\u0902\u0964',
 count_h:'\u0915\u093f\u0924\u0928\u0947 \u092a\u094d\u0930\u092d\u093e\u0935\u093f\u0924 \u0939\u0948\u0902?',days_h:'\u0915\u092c \u0938\u0947?',changes_h:'\u0939\u093e\u0932 \u092e\u0947\u0902 \u0915\u0941\u091b \u092c\u0926\u0932\u093e \u0939\u0948? (\u0932\u093e\u0917\u0942 \u0938\u092d\u0940 \u091a\u0941\u0928\u0947\u0902)',
 need_input:'\u0915\u0943\u092a\u092f\u093e \u0915\u092e \u0938\u0947 \u0915\u092e \u090f\u0915 \u092b\u094b\u091f\u094b \u0932\u0917\u093e\u090f\u0902, \u090f\u0915 \u0932\u0915\u094d\u0937\u0923 \u091a\u0941\u0928\u0947\u0902 \u092f\u093e \u0938\u092e\u0938\u094d\u092f\u093e \u0932\u093f\u0916\u0947\u0902\u0964',back:'\u092a\u0940\u091b\u0947',cancel:'\u0930\u0926\u094d\u0926 \u0915\u0930\u0947\u0902',next:'\u0906\u0917\u0947',find:'\u0938\u092e\u0938\u094d\u092f\u093e \u0916\u094b\u091c\u0947\u0902',find_now:'\u092c\u093e\u0915\u0940 \u091b\u094b\u0921\u093c\u0915\u0930 \u0938\u092e\u0938\u094d\u092f\u093e \u0916\u094b\u091c\u0947\u0902',
 em_h:'\u092f\u0939 \u0906\u092a\u093e\u0924\u0915\u093e\u0932 \u0939\u094b \u0938\u0915\u0924\u093e \u0939\u0948',em_p:'\u0905\u092d\u0940 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u092f\u093e \u092a\u0936\u0941 \u0939\u0947\u0932\u094d\u092a\u0932\u093e\u0907\u0928 \u0915\u094b \u092b\u094b\u0928 \u0915\u0930\u0947\u0902\u0964 \u0907\u0902\u0924\u091c\u093c\u093e\u0930 \u092e\u0947\u0902 \u0928\u0940\u091a\u0947 \u0915\u0947 \u092a\u0939\u0932\u0947 \u0915\u0926\u092e \u0909\u0920\u093e\u090f\u0902\u0964',em_plant:'\u092f\u0939 \u0924\u0947\u091c\u093c\u0940 \u0938\u0947 \u092b\u0948\u0932 \u0938\u0915\u0924\u093e \u0939\u0948\u0964 \u0906\u091c \u0939\u0940 \u0915\u0930\u0947\u0902 \u0914\u0930 \u0915\u0943\u0937\u093f \u0905\u0927\u093f\u0915\u093e\u0930\u0940 \u0938\u0947 \u092a\u0942\u091b\u0947\u0902\u0964',em_first:'\u0907\u0902\u0924\u091c\u093c\u093e\u0930 \u092e\u0947\u0902 \u092a\u0939\u0932\u0947 \u0915\u0926\u092e:',
 soon_p:'\u090f\u0915-\u0926\u094b \u0926\u093f\u0928 \u092e\u0947\u0902 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u092f\u093e \u0935\u093f\u0936\u0947\u0937\u091c\u094d\u091e \u0938\u0947 \u092e\u093f\u0932\u0947\u0902\u0964',notif_h:'\u0938\u0942\u091a\u0928\u0940\u092f \u0930\u094b\u0917\u0964',notif_p:'\u0928\u091c\u093c\u0926\u0940\u0915\u0940 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u093e \u0915\u093e\u0930\u094d\u092f\u093e\u0932\u092f \u092f\u093e \u091c\u093f\u0932\u093e \u092a\u0936\u0941\u092a\u093e\u0932\u0928/\u0915\u0943\u0937\u093f \u0905\u0927\u093f\u0915\u093e\u0930\u0940 \u0915\u094b \u092c\u0924\u093e\u090f\u0902\u0964 \u0938\u0932\u093e\u0939 \u092e\u093f\u0932\u0928\u0947 \u0924\u0915 \u092a\u0936\u0941, \u092a\u0915\u094d\u0937\u0940, \u092e\u091b\u0932\u0940 \u092f\u093e \u0909\u092a\u091c \u0915\u094b \u0928 \u0939\u093f\u0932\u093e\u090f\u0902 \u0928 \u092c\u0947\u091a\u0947\u0902\u0964',
 zoo_h:'\u0907\u0902\u0938\u093e\u0928\u094b\u0902 \u0915\u094b \u092d\u0940 \u0939\u094b \u0938\u0915\u0924\u093e \u0939\u0948\u0964',zoo_p:'\u0926\u0938\u094d\u0924\u093e\u0928\u0947 \u092a\u0939\u0928\u0947\u0902, \u0939\u093e\u0925 \u0927\u094b\u090f\u0902, \u0926\u0942\u0927 \u0909\u092c\u093e\u0932\u0947\u0902, \u0914\u0930 \u0938\u0902\u092a\u0930\u094d\u0915 \u0915\u0947 \u092c\u093e\u0926 \u092c\u0941\u0916\u093e\u0930 \u092f\u093e \u0918\u093e\u0935 \u0939\u094b \u0924\u094b \u0921\u0949\u0915\u094d\u091f\u0930 \u0938\u0947 \u092e\u093f\u0932\u0947\u0902\u0964',
 checking:'AI \u0930\u0940\u0921\u0930 \u0938\u0947 \u091c\u093e\u0901\u091a \u0939\u094b \u0930\u0939\u0940 \u0939\u0948\u2026',ai_fail:'AI \u0930\u0940\u0921\u0930 \u0924\u0915 \u0928\u0939\u0940\u0902 \u092a\u0939\u0941\u0901\u091a \u0938\u0915\u0947\u0964 \u092f\u0947 \u0928\u0924\u0940\u091c\u0947 \u0915\u0947\u0935\u0932 \u0906\u092a\u0915\u0947 \u091a\u0941\u0928\u0947 \u0932\u0915\u094d\u0937\u0923\u094b\u0902 \u0938\u0947 \u0939\u0948\u0902\u0964',ai_limit:'\u0905\u092d\u0940 \u092c\u0939\u0941\u0924 \u0905\u0928\u0941\u0930\u094b\u0927 \u0906 \u0930\u0939\u0947 \u0939\u0948\u0902\u0964 \u0928\u0924\u0940\u091c\u0947 \u0915\u0947\u0935\u0932 \u0932\u0915\u094d\u0937\u0923\u094b\u0902 \u092a\u0930 \u0906\u0927\u093e\u0930\u093f\u0924 \u0939\u0948\u0902\u0964 \u0915\u0941\u091b \u092e\u093f\u0928\u091f \u092c\u093e\u0926 \u092b\u093f\u0930 \u0915\u094b\u0936\u093f\u0936 \u0915\u0930\u0947\u0902\u0964',
 photo_poor:'\u092b\u094b\u091f\u094b \u092a\u0930\u094d\u092f\u093e\u092a\u094d\u0924 \u0938\u093e\u092b \u0928\u0939\u0940\u0902 \u0939\u0948\u0902\u0964 \u0926\u093f\u0928 \u0915\u0940 \u0930\u094b\u0936\u0928\u0940 \u092e\u0947\u0902 \u092a\u093e\u0938 \u0938\u0947 \u0938\u093e\u092b \u092b\u094b\u091f\u094b \u0932\u0947\u0902\u0964',sum_h:'\u092f\u0939 \u0915\u0948\u0938\u093e \u0932\u0917\u0924\u093e \u0939\u0948',observed:'\u092b\u094b\u091f\u094b \u092e\u0947\u0902 \u0926\u093f\u0916\u093e',
 none_h:'\u0915\u094b\u0908 \u0938\u094d\u092a\u0937\u094d\u091f \u092e\u093f\u0932\u093e\u0928 \u0928\u0939\u0940\u0902',none_guess:'\u0930\u0940\u0921\u0930 \u0915\u093e \u0938\u0941\u091d\u093e\u0935',none_p:'\u0914\u0930 \u0932\u0915\u094d\u0937\u0923 \u092f\u093e \u0938\u093e\u092b \u092b\u094b\u091f\u094b \u091c\u094b\u0921\u093c\u0947\u0902, \u092f\u093e \u0935\u093f\u0936\u0947\u0937\u091c\u094d\u091e \u0915\u094b \u0926\u093f\u0916\u093e\u090f\u0902\u0964',also_guess:'\u0930\u0940\u0921\u0930 \u0928\u0947 \u092f\u0939 \u092d\u0940 \u0915\u0939\u093e',also_guess2:'\u092f\u0939 \u0907\u0938 \u092e\u093e\u092e\u0932\u0947 \u0915\u0940 \u0938\u0942\u091a\u0940 \u092e\u0947\u0902 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964',ask_h:'\u0907\u0928 \u0938\u0935\u093e\u0932\u094b\u0902 \u0938\u0947 \u092e\u0926\u0926 \u092e\u093f\u0932\u0947\u0917\u0940',
 share:'\u0905\u092a\u0928\u0947 \u0921\u0949\u0915\u094d\u091f\u0930/\u0905\u0927\u093f\u0915\u093e\u0930\u0940 \u0915\u094b \u092d\u0947\u091c\u0947\u0902',new_case:'\u0928\u092f\u093e \u092e\u093e\u092e\u0932\u093e',show_en:'\u0905\u0902\u0917\u094d\u0930\u0947\u091c\u093c\u0940 \u092e\u0947\u0902 \u0926\u093f\u0916\u093e\u090f\u0902',show_local:'\u092e\u0947\u0930\u0940 \u092d\u093e\u0937\u093e \u092e\u0947\u0902 \u0926\u093f\u0916\u093e\u090f\u0902',
 disclaimer:'\u092f\u0939 \u0928\u093f\u0930\u094d\u0923\u092f \u092e\u0947\u0902 \u0938\u0939\u093e\u092f\u0924\u093e \u0939\u0948, \u0928\u093f\u0926\u093e\u0928 \u0928\u0939\u0940\u0902\u0964 \u092f\u0939 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915, \u0921\u0949\u0915\u094d\u091f\u0930 \u092f\u093e \u092a\u094c\u0927 \u0938\u0902\u0930\u0915\u094d\u0937\u0923 \u0905\u0927\u093f\u0915\u093e\u0930\u0940 \u0915\u093e \u0935\u093f\u0915\u0932\u094d\u092a \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u0915\u0940 \u0938\u0932\u093e\u0939 \u0915\u0947 \u092c\u093f\u0928\u093e \u092a\u0936\u0941\u0913\u0902 \u0915\u094b \u0926\u0935\u093e \u0928 \u0926\u0947\u0902\u0964 \u0915\u0947\u0935\u0932 \u0905\u092a\u0928\u0940 \u092b\u0938\u0932 \u0915\u0947 \u0932\u093f\u090f \u092a\u0902\u091c\u0940\u0915\u0943\u0924 \u0915\u0940\u091f\u0928\u093e\u0936\u0915 \u0932\u0947\u0902 \u0914\u0930 \u0932\u0947\u092c\u0932 \u092a\u0922\u093c\u0915\u0930 \u0907\u0938\u094d\u0924\u0947\u092e\u093e\u0932 \u0915\u0930\u0947\u0902\u0964',
 b_strong:'\u092a\u0915\u094d\u0915\u093e \u092e\u093f\u0932\u093e\u0928',b_likely:'\u0938\u0902\u092d\u093e\u0935\u093f\u0924',b_possible:'\u0939\u094b \u0938\u0915\u0924\u093e \u0939\u0948',reportable:'\u0938\u0942\u091a\u0928\u0940\u092f',zoonotic:'\u0907\u0902\u0938\u093e\u0928\u094b\u0902 \u092e\u0947\u0902 \u092b\u0948\u0932\u0924\u093e \u0939\u0948',urgent:'\u0924\u0924\u094d\u0915\u093e\u0932',
 k_emergency:'\u0906\u092a\u093e\u0924\u0915\u093e\u0932',k_metabolic:'\u0906\u0939\u093e\u0930 \u0914\u0930 \u091a\u092f\u093e\u092a\u091a\u092f',k_disease:'\u0930\u094b\u0917',k_parasite:'\u092a\u0930\u091c\u0940\u0935\u0940',k_injury:'\u091a\u094b\u091f',k_poisoning:'\u091c\u0939\u0930',k_pest:'\u0915\u0940\u091f',k_nutrient:'\u092a\u094b\u0937\u0915 \u0924\u0924\u094d\u0935 \u0915\u0940 \u0938\u092e\u0938\u094d\u092f\u093e',k_weather:'\u092e\u094c\u0938\u092e \u0914\u0930 \u092e\u093f\u091f\u094d\u091f\u0940',k_chemical:'\u0930\u0938\u093e\u092f\u0928 \u0938\u0947 \u0928\u0941\u0915\u0938\u093e\u0928',k_weed:'\u0916\u0930\u092a\u0924\u0935\u093e\u0930',k_disorder:'\u0935\u093f\u0915\u093e\u0930',
 translating:'\u0905\u0928\u0941\u0935\u093e\u0926 \u0939\u094b \u0930\u0939\u093e \u0939\u0948\u2026',ro_h:'\u0907\u0938\u0947 \u092d\u0940 \u091c\u093e\u0901\u091a\u0947\u0902',ro_p:'\u092f\u0939 \u0917\u0902\u092d\u0940\u0930 \u0930\u094b\u0917 \u090a\u092a\u0930 \u0915\u0940 \u0938\u092e\u0938\u094d\u092f\u093e\u0913\u0902 \u091c\u0948\u0938\u093e \u0926\u093f\u0916 \u0938\u0915\u0924\u093e \u0939\u0948, \u0916\u093e\u0938\u0915\u0930 \u0936\u0941\u0930\u0941\u0906\u0924 \u092f\u093e \u0920\u0940\u0915 \u0939\u094b\u0924\u0947 \u0938\u092e\u092f\u0964 \u0907\u0938\u0915\u0947 \u092e\u0941\u0916\u094d\u092f \u0932\u0915\u094d\u0937\u0923 \u0926\u0947\u0916\u0947\u0902; \u0915\u094b\u0908 \u092d\u0940 \u0932\u0915\u094d\u0937\u0923 \u0939\u094b \u092f\u093e \u0938\u0902\u0926\u0947\u0939 \u0939\u094b \u0924\u094b \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u0915\u094b \u092c\u0941\u0932\u093e\u090f\u0902\u0964',ro_check:'\u092f\u0947 \u0926\u0947\u0916\u0947\u0902',ro_short:'\u092f\u0939 \u092e\u093f\u0932\u0924\u093e-\u091c\u0941\u0932\u0924\u093e \u0926\u093f\u0916 \u0938\u0915\u0924\u093e \u0939\u0948\u0964 \u092a\u0939\u0932\u0947 \u0928\u0924\u0940\u091c\u0947 \u0915\u0947 \u0928\u0940\u091a\u0947 \u0915\u093e \u092c\u0949\u0915\u094d\u0938 \u0926\u0947\u0916\u0947\u0902\u0964',ro_more:'\u0907\u0938\u0915\u0947 \u092c\u093e\u0930\u0947 \u092e\u0947\u0902 \u092a\u0922\u093c\u0947\u0902',tr_fail:'\u0905\u092d\u0940 \u0905\u0928\u0941\u0935\u093e\u0926 \u0935\u094d\u092f\u0938\u094d\u0924 \u0939\u0948\u0964 \u0905\u0902\u0917\u094d\u0930\u0947\u091c\u093c\u0940 \u092e\u0947\u0902 \u0926\u093f\u0916\u093e \u0930\u0939\u0947 \u0939\u0948\u0902\u0964',retry:'\u092b\u093f\u0930 \u0915\u094b\u0936\u093f\u0936 \u0915\u0930\u0947\u0902',seen:'\u0926\u093f\u0916\u093e',matches_signs:'\u0906\u092a\u0915\u0947 \u0932\u0915\u094d\u0937\u0923\u094b\u0902 \u0938\u0947 \u092e\u0947\u0932',why_h:'\u092f\u0939 \u0915\u094d\u092f\u094b\u0902 \u092e\u0947\u0932 \u0916\u093e\u0924\u093e \u0939\u0948',do_now:'\u0905\u092d\u0940 \u0915\u094d\u092f\u093e \u0915\u0930\u0947\u0902',dont:'\u0915\u094d\u092f\u093e \u0928 \u0915\u0930\u0947\u0902',call_when:'\u0915\u092c \u092e\u0926\u0926 \u092c\u0941\u0932\u093e\u090f\u0902',prevent:'\u0930\u094b\u0915\u0925\u093e\u092e \u0915\u0948\u0938\u0947 \u0915\u0930\u0947\u0902',tell_apart:'\u092e\u093f\u0932\u0924\u0940-\u091c\u0941\u0932\u0924\u0940 \u0938\u092e\u0938\u094d\u092f\u093e\u0913\u0902 \u0938\u0947 \u0905\u0902\u0924\u0930',
 fa_h:'\u0906\u092a\u093e\u0924\u0915\u093e\u0932\u0940\u0928 \u092a\u094d\u0930\u093e\u0925\u092e\u093f\u0915 \u0909\u092a\u091a\u093e\u0930',fa_p:'\u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u092f\u093e \u0939\u0947\u0932\u094d\u092a\u0932\u093e\u0907\u0928 \u0915\u094b \u092b\u094b\u0928 \u0915\u0930\u0924\u0947 \u0938\u092e\u092f \u092f\u0947 \u0915\u0926\u092e \u0909\u0920\u093e\u090f\u0902\u0964 \u092f\u0947 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u0915\u093e \u0935\u093f\u0915\u0932\u094d\u092a \u0928\u0939\u0940\u0902 \u0939\u0948\u0902\u0964',
 lib_p:'\u091c\u094d\u091e\u093e\u0928\u0915\u094b\u0937 \u092e\u0947\u0902 \u0938\u092e\u0938\u094d\u092f\u093e\u090f\u0901 \u0926\u0947\u0916\u0947\u0902\u0964',lib_search:'\u0928\u093e\u092e \u092f\u093e \u0932\u0915\u094d\u0937\u0923 \u0938\u0947 \u0916\u094b\u091c\u0947\u0902',all:'\u0938\u092d\u0940',lib_none:'\u0915\u0941\u091b \u0928\u0939\u0940\u0902 \u092e\u093f\u0932\u093e\u0964',
 no_cases:'\u0905\u092d\u0940 \u0915\u094b\u0908 \u0938\u0939\u0947\u091c\u093e \u092e\u093e\u092e\u0932\u093e \u0928\u0939\u0940\u0902\u0964 \u092e\u093e\u092e\u0932\u0947 \u0915\u0947\u0935\u0932 \u0907\u0938 \u092b\u094b\u0928 \u092a\u0930 \u0938\u0939\u0947\u091c\u0947 \u091c\u093e\u0924\u0947 \u0939\u0948\u0902\u0964',clear_cases:'\u092e\u0947\u0930\u0947 \u092e\u093e\u092e\u0932\u0947 \u0939\u091f\u093e\u090f\u0902',cases_note:'\u092e\u093e\u092e\u0932\u0947 \u0915\u0947\u0935\u0932 \u0907\u0938 \u0921\u093f\u0935\u093e\u0907\u0938 \u092a\u0930 \u0930\u0939\u0924\u0947 \u0939\u0948\u0902\u0964',clear_confirm:'\u0938\u092d\u0940 \u0938\u0939\u0947\u091c\u0947 \u092e\u093e\u092e\u0932\u0947 \u092e\u093f\u091f\u093e\u090f\u0902?',
 about_1:'\u090f\u0917\u094d\u0930\u0940\u0939\u0948\u0902\u0921\u092c\u0941\u0915 Protect \u0906\u092a\u0915\u094b \u092c\u0924\u093e\u0924\u093e \u0939\u0948 \u0915\u093f \u092b\u0938\u0932, \u092a\u0936\u0941, \u092a\u0915\u094d\u0937\u0940, \u092e\u091b\u0932\u0940 \u092f\u093e \u092e\u0927\u0941\u092e\u0915\u094d\u0916\u0940 \u0915\u094b \u0915\u094d\u092f\u093e \u0939\u0941\u0906 \u0939\u0948 \u0914\u0930 \u092a\u0939\u0932\u0947 \u0915\u094d\u092f\u093e \u0915\u0930\u0928\u093e \u0939\u0948\u0964',
 about_h2:'\u092f\u0939 \u0915\u0948\u0938\u0947 \u0915\u093e\u092e \u0915\u0930\u0924\u093e \u0939\u0948',about_2:'\u0906\u092a \u092b\u094b\u091f\u094b, \u0932\u0915\u094d\u0937\u0923 \u0914\u0930 \u0915\u0941\u091b \u091c\u093e\u0928\u0915\u093e\u0930\u0940 \u0938\u0947 \u0938\u092e\u0938\u094d\u092f\u093e \u092c\u0924\u093e\u0924\u0947 \u0939\u0948\u0902\u0964 \u0910\u092a \u0909\u0928\u094d\u0939\u0947\u0902 \u091c\u093e\u0928\u0940-\u092a\u0939\u091a\u093e\u0928\u0940 \u0938\u092e\u0938\u094d\u092f\u093e\u0913\u0902 \u0915\u0940 \u0938\u0942\u091a\u0940 \u0938\u0947 \u092e\u093f\u0932\u093e\u0924\u093e \u0939\u0948 \u0914\u0930 AI \u0930\u0940\u0921\u0930 \u092b\u094b\u091f\u094b \u0926\u0947\u0916\u0924\u093e \u0939\u0948\u0964 \u0906\u092a\u0915\u094b \u0938\u092c\u0938\u0947 \u0938\u0902\u092d\u093e\u0935\u093f\u0924 \u0915\u093e\u0930\u0923, \u0905\u092d\u0940 \u0915\u094d\u092f\u093e \u0915\u0930\u0947\u0902, \u0915\u094d\u092f\u093e \u0928 \u0915\u0930\u0947\u0902 \u0914\u0930 \u0915\u092c \u092e\u0926\u0926 \u092c\u0941\u0932\u093e\u090f\u0902 \u092f\u0939 \u092e\u093f\u0932\u0924\u093e \u0939\u0948\u0964',
 about_h3:'\u092f\u0939 \u0915\u094d\u092f\u093e \u0928\u0939\u0940\u0902 \u0915\u0930 \u0938\u0915\u0924\u093e',about_3:'\u0915\u0908 \u0930\u094b\u0917 \u090f\u0915 \u091c\u0948\u0938\u0947 \u0926\u093f\u0916\u0924\u0947 \u0939\u0948\u0902\u0964 \u0910\u092a \u0917\u0932\u0924 \u0939\u094b \u0938\u0915\u0924\u093e \u0939\u0948 \u0914\u0930 \u0906\u092a\u0915\u0947 \u092a\u0936\u0941 \u092f\u093e \u0916\u0947\u0924 \u0915\u0940 \u091c\u093e\u0901\u091a \u0928\u0939\u0940\u0902 \u0915\u0930 \u0938\u0915\u0924\u093e\u0964 \u092f\u0939 \u0926\u0935\u093e \u0915\u0940 \u092e\u093e\u0924\u094d\u0930\u093e \u0928\u0939\u0940\u0902 \u092c\u0924\u093e\u0924\u093e\u0964 \u0917\u0902\u092d\u0940\u0930, \u092b\u0948\u0932\u0928\u0947 \u0935\u093e\u0932\u0947 \u092f\u093e \u0938\u0942\u091a\u0928\u0940\u092f \u0930\u094b\u0917\u094b\u0902 \u092e\u0947\u0902 \u0939\u092e\u0947\u0936\u093e \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u092f\u093e \u0915\u0943\u0937\u093f \u0905\u0927\u093f\u0915\u093e\u0930\u0940 \u0938\u0947 \u092e\u093f\u0932\u0947\u0902\u0964',
 about_h4:'\u0906\u092a\u0915\u093e \u0921\u0947\u091f\u093e',about_4:'\u092b\u094b\u091f\u094b \u0914\u0930 \u0932\u093f\u0916\u093e\u0935\u091f \u0915\u0947\u0935\u0932 \u092a\u0922\u093c\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u0939\u092e\u093e\u0930\u0947 \u0930\u093f\u0932\u0947 \u0914\u0930 Google Gemini \u0915\u094b \u092d\u0947\u091c\u0940 \u091c\u093e\u0924\u0940 \u0939\u0948\u0902, Protect \u0907\u0928\u094d\u0939\u0947\u0902 \u0938\u0939\u0947\u091c\u0924\u093e \u0928\u0939\u0940\u0902\u0964 \u0938\u0939\u0947\u091c\u0947 \u092e\u093e\u092e\u0932\u0947 \u0907\u0938\u0940 \u0921\u093f\u0935\u093e\u0907\u0938 \u092a\u0930 \u0930\u0939\u0924\u0947 \u0939\u0948\u0902\u0964 \u0905\u0928\u0941\u0935\u093e\u0926 AI \u0938\u0947 \u0939\u094b\u0924\u093e \u0939\u0948 \u0914\u0930 \u0924\u094d\u0930\u0941\u091f\u093f\u092f\u093e\u0901 \u0939\u094b \u0938\u0915\u0924\u0940 \u0939\u0948\u0902\u0964',
 about_h5:'\u0938\u093e\u092e\u0917\u094d\u0930\u0940',about_5:'\u092f\u0939 \u0938\u0942\u091a\u0940 ICAR \u0938\u0902\u0938\u094d\u0925\u093e\u0928\u094b\u0902, \u0930\u093e\u091c\u094d\u092f \u0915\u0943\u0937\u093f \u0914\u0930 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u093e \u0935\u093f\u0936\u094d\u0935\u0935\u093f\u0926\u094d\u092f\u093e\u0932\u092f\u094b\u0902, FAO \u0914\u0930 WOAH \u0915\u0940 \u0938\u093e\u092e\u093e\u0928\u094d\u092f \u0936\u093f\u0915\u094d\u0937\u0923 \u0938\u093e\u092e\u0917\u094d\u0930\u0940 \u0938\u0947 \u092c\u0928\u093e\u092f\u093e \u0917\u092f\u093e \u092e\u0938\u094c\u0926\u093e \u0939\u0948\u0964 \u092d\u0930\u094b\u0938\u093e \u0915\u0930\u0928\u0947 \u0938\u0947 \u092a\u0939\u0932\u0947 \u0907\u0938\u0915\u0940 \u0938\u092e\u0940\u0915\u094d\u0937\u093e \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u0915 \u0914\u0930 \u092a\u094c\u0927 \u0938\u0902\u0930\u0915\u094d\u0937\u0923 \u0935\u093f\u0936\u0947\u0937\u091c\u094d\u091e \u0938\u0947 \u0939\u094b\u0928\u0940 \u091a\u093e\u0939\u093f\u090f\u0964',about_n:'\u0938\u092e\u0938\u094d\u092f\u093e\u090f\u0901 \u0938\u0942\u091a\u0940 \u092e\u0947\u0902',
 help_h:'\u0939\u0947\u0932\u094d\u092a\u0932\u093e\u0907\u0928',help_kcc:'\u0915\u093f\u0938\u093e\u0928 \u0915\u0949\u0932 \u0938\u0947\u0902\u091f\u0930',help_kcc_d:'\u092b\u0938\u0932 \u0914\u0930 \u092a\u0936\u0941\u0927\u0928 \u092a\u0930 \u092e\u0941\u092b\u093c\u094d\u0924 \u0938\u0932\u093e\u0939',help_ah:'\u092a\u0936\u0941 \u0939\u0947\u0932\u094d\u092a\u0932\u093e\u0907\u0928',help_ah_d:'\u092a\u0936\u0941 \u0939\u0947\u0932\u094d\u092a\u0932\u093e\u0907\u0928 \u0914\u0930 \u092e\u094b\u092c\u093e\u0907\u0932 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u093e \u0907\u0915\u093e\u0907\u092f\u093e\u0901 (\u0906\u092a\u0915\u0947 \u0930\u093e\u091c\u094d\u092f \u092e\u0947\u0902 \u0909\u092a\u0932\u092c\u094d\u0927 \u0939\u094b\u0928\u0947 \u092a\u0930)',help_vet:'\u0928\u091c\u093c\u0926\u0940\u0915\u0940 \u092a\u0936\u0941 \u091a\u093f\u0915\u093f\u0924\u094d\u0938\u093e\u0932\u092f, KVK \u092f\u093e \u0915\u0943\u0937\u093f \u0915\u093e\u0930\u094d\u092f\u093e\u0932\u092f'
}
};

/* AgriHandbook Protect: the app. Needs kb/*.js and i18n.js loaded first. */
(function(){
 var PK=window.PK,I=window.PI18N,root=document.getElementById('app');
 var API=(window.PROTECT_API||'https://farmbox-photo.ramesha-prasanna1994.workers.dev')+'/protect';
 try{if(/^(127\.0\.0\.1|localhost)$/.test(location.hostname)){var qa=new URLSearchParams(location.search).get('api');if(qa)API=qa+'/protect'}}catch(e){}
 var LSK='agrihandbook-protect-v1';
 var LANGS=[['en','English'],['hi','\u0939\u093f\u0928\u094d\u0926\u0940'],['kn','\u0c95\u0ca8\u0ccd\u0ca8\u0ca1'],['te','\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41'],['ta','\u0ba4\u0bae\u0bbf\u0bb4\u0bcd']];
 var SPEECH={en:'en-IN',hi:'hi-IN',kn:'kn-IN',te:'te-IN',ta:'ta-IN'};
 var SEGORDER=['plant','cattle','smallrum','poultry','pig','fish','bee','silk'];
 var SEGCOL={plant:'#2b7a52',cattle:'#8a5a2b',smallrum:'#a0602f',poultry:'#c0762a',pig:'#b8566b',fish:'#2f7fb8',bee:'#c8973f',silk:'#6b5ca5'};
 var MAXP=3;
 var LOGO='<svg class="ahmark" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="AgriHandbook"><defs><linearGradient id="agLgP" x1="0.15" x2="0.85" y1="0" y2="1"><stop offset="0" stop-color="#E5C07B"></stop><stop offset="1" stop-color="#C8973F"></stop></linearGradient></defs><rect fill="#0F2A21" height="120" rx="26" width="120"></rect><path d="M60 21 C78 36 91 51 91 67 C91 83 77 94 60 94 C43 94 29 83 29 67 C29 51 42 36 60 21 Z" fill="url(#agLgP)"></path><path d="M60 27 L60 103" opacity="0.9" stroke="#0F2A21" stroke-linecap="round" stroke-width="3.2"></path><path d="M60 47 L44 41" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 47 L76 41" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 63 L41 58" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 63 L79 58" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 79 L45 75" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path><path d="M60 79 L75 75" opacity="0.72" stroke="#0F2A21" stroke-linecap="round" stroke-width="2.3"></path></svg>';
 var POPULAR=['Paddy','Wheat','Maize','Tomato','Brinjal','Chilli','Okra','Potato','Onion','Cotton','Sugarcane','Groundnut','Soybean','Chickpea','Pigeonpea','Mustard','Banana','Mango','Coconut','Sweet orange','Grape','Cabbage','Cauliflower','Cucumber','Rose','Coffee','Tea','Turmeric'];

 /* ---------- saved data ---------- */
 var SAVE={lang:'en',hist:[],tr:{}};
 try{var raw=localStorage.getItem(LSK);if(raw){var o=JSON.parse(raw);if(o&&typeof o==='object'){SAVE.lang=o.lang||'en';SAVE.hist=o.hist||[];SAVE.tr=o.tr||{}}}}catch(e){}
 if(!localStorage.getItem(LSK)){try{var nl=(navigator.language||'en').slice(0,2);if(I[nl])SAVE.lang=nl}catch(e){}}
 function persist(){try{var s=JSON.stringify(SAVE);if(s.length>4.5e6){SAVE.tr={};s=JSON.stringify(SAVE)}localStorage.setItem(LSK,s)}catch(e){try{SAVE.tr={};localStorage.setItem(LSK,JSON.stringify(SAVE))}catch(e2){}}}

 /* ---------- state ---------- */
 var S={view:'home',step:1,seg:'',subject:'',kind:'',crop:null,signs:{},text:'',ctx:{count:'',days:'',changes:{}},photos:[],part:'',
  res:null,busy:'',err:'',q:'',openGroups:{},lib:{seg:'plant',q:'',only:'',id:''},faSel:'',cropq:'',listening:false,saved:false};
 function resetCase(){S.step=1;S.seg='';S.subject='';S.kind='';S.crop=null;S.signs={};S.text='';S.ctx={count:'',days:'',changes:{}};S.photos=[];S.part='';S.res=null;S.busy='';S.err='';S.cropq='';S.openGroups={};S.saved=false}

 /* ---------- helpers ---------- */
 var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
 var lang=function(){return SAVE.lang};
 function t(k){var d=I[SAVE.lang]||{};if(d[k]!=null)return d[k];var c=SAVE.tr[SAVE.lang+'|ui|'+k];if(c)return c;return I.en[k]!=null?I.en[k]:k}
 /* languages without a built-in screen text (Kannada, Telugu, Tamil) get it translated once, then saved on the device */
 var uiBusy={},TRFAIL=0;
 function ensureUi(){
  var lg=SAVE.lang;if(lg==='en'||uiBusy[lg])return;
  var have=I[lg]||{},keys=Object.keys(I.en).filter(function(k){return have[k]==null&&!SAVE.tr[lg+'|ui|'+k]});
  if(!keys.length)return;uiBusy[lg]=1;
  var batches=[];for(var i=0;i<keys.length;i+=40)batches.push(keys.slice(i,i+40));var left=batches.length;
  var failed=0;
  batches.forEach(function(b){
   post('/translate',{lang:lg,labels:b.map(function(k){return I.en[k]})},45000,function(ok,d){
    if(ok&&d.labels&&d.labels.length===b.length){b.forEach(function(k,j){SAVE.tr[lg+'|ui|'+k]=d.labels[j]});persist()}else failed=1;
    if(--left===0){if(failed){setTimeout(function(){delete uiBusy[lg]},60000)}else delete uiBusy[lg];render()}
   });
  });
 }
 /* text that comes from the knowledge base is English; x() returns a saved translation when there is one */
 function x(s){if(SAVE.lang==='en'||!s)return s;var v=SAVE.tr[SAVE.lang+'|'+s];return v||s}
 function xa(a){return a.map(x)}
 function icon(name,col){
  var P={
   plant:'<path d="M24 41V22" stroke-width="2.6" fill="none"/><path d="M24 24c0-8 6-13 15-13 0 8-6 13-15 13z" /><path d="M24 31c0-6-4-9-12-9 0 6 4 9 12 9z"/>',
   cattle:'<path d="M9 14c-4 0-6-2-6-6 4 0 6 2 6 6zM39 14c4 0 6-2 6-6-4 0-6 2-6 6z"/><path d="M13 13h22l3 14c0 9-6 15-14 15S10 36 10 27z"/><ellipse cx="24" cy="35" rx="8" ry="5.5" fill="#fff" opacity=".9"/><circle cx="20" cy="35" r="1.4"/><circle cx="28" cy="35" r="1.4"/><circle cx="17.5" cy="24" r="1.8"/><circle cx="30.5" cy="24" r="1.8"/>',
   smallrum:'<path d="M14 18c-6-2-8-8-4-11 1 5 5 6 8 6M34 18c6-2 8-8 4-11-1 5-5 6-8 6" stroke-width="2.4" fill="none"/><path d="M15 15h18l3 11c0 8-5 14-12 14S12 34 12 26z"/><path d="M22 40v5M26 40v5" stroke-width="2.4" fill="none"/><circle cx="19.5" cy="25" r="1.7" fill="#fff"/><circle cx="28.5" cy="25" r="1.7" fill="#fff"/>',
   poultry:'<path d="M30 8c2-2 5-1 5 2 2-1 4 1 3 3 2 1 2 4-1 4"/><path d="M12 26c0-8 6-14 14-14 6 0 10 4 10 10 0 11-9 18-19 18-3 0-5-2-5-5z"/><path d="M36 24l7 2-7 3z" fill="#e5c07b"/><circle cx="31" cy="21" r="1.5" fill="#fff"/><path d="M20 44v3M28 44v3" stroke-width="2.4" fill="none"/>',
   pig:'<path d="M11 14c-3-1-4-4-3-7 4 0 6 2 7 5M37 14c3-1 4-4 3-7-4 0-6 2-7 5"/><path d="M12 13h24l4 14c0 9-7 15-16 15S8 36 8 27z"/><ellipse cx="24" cy="31" rx="8" ry="6" fill="#fff" opacity=".9"/><circle cx="21" cy="31" r="1.4"/><circle cx="27" cy="31" r="1.4"/><circle cx="17" cy="22" r="1.7"/><circle cx="31" cy="22" r="1.7"/>',
   fish:'<path d="M5 24c6-9 16-12 25-8l9-6v28l-9-6c-9 4-19 1-25-8z"/><circle cx="14" cy="22" r="1.7" fill="#fff"/>',
   bee:'<ellipse cx="24" cy="29" rx="11" ry="13"/><path d="M13.500 26h21M13 33h22" stroke="#fff" stroke-width="3.2" fill="none"/><ellipse cx="14" cy="14" rx="7" ry="5" opacity=".55" transform="rotate(-25 14 14)"/><ellipse cx="34" cy="14" rx="7" ry="5" opacity=".55" transform="rotate(25 34 14)"/><path d="M20 17l-3-6M28 17l3-6" stroke-width="2" fill="none"/>',
   silk:'<circle cx="10" cy="30" r="5.500"/><circle cx="19" cy="28" r="6"/><circle cx="28.500" cy="28" r="6"/><circle cx="37" cy="24" r="6.500"/><circle cx="39" cy="22" r="1.400" fill="#fff"/><path d="M38 16l2-5" stroke-width="2" fill="none"/>'
  };
  return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="'+col+'" stroke="'+col+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="1">'+(P[name]||'')+'</svg>';
 }
 function ui(p,s){return '<svg viewBox="0 0 24 24" width="'+(s||18)+'" height="'+(s||18)+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>'}
 var UI={camera:'M4 8h3l2-3h6l2 3h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zM12 17a4 4 0 100-8 4 4 0 000 8z',mic:'M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zM6 11a6 6 0 0012 0M12 17v4',alert:'M12 3l10 18H2zM12 10v5M12 18v.5',phone:'M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',home:'M3 11l9-8 9 8M5 9v11h5v-6h4v6h5V9',book:'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13',clock:'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z',info:'M12 11v6M12 7.500v.5M12 3a9 9 0 100 18 9 9 0 000-18z',back:'M15 5l-7 7 7 7',share:'M4 12v7h16v-7M12 3v12M8 7l4-4 4 4',check:'M5 12l5 5 9-10',x:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',search:'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',shield:'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z',trash:'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13'};
 var ic=function(n,s){return ui(UI[n],s)};

 /* ---------- labels shown in the checklists, from the knowledge base plus fixed lists ---------- */
 var SUBJECTS={
  cattle:['Cow (crossbred or exotic)','Cow (desi)','Buffalo','Bullock or bull','Calf under 6 months','Heifer'],
  smallrum:['Goat (adult)','Kid','Sheep (adult)','Lamb'],
  poultry:['Broiler chicken','Layer hen','Desi or backyard chicken','Chicks under 3 weeks','Duck','Quail','Turkey'],
  pig:['Sow or boar','Grower pig','Piglets under 8 weeks'],
  fish:['Rohu, catla, mrigal (carps)','Pangasius','Tilapia','Magur or singhi','Shrimp (vannamei or tiger)','Freshwater prawn','Other fish'],
  bee:['Indian hive bee (Apis cerana)','European bee (Apis mellifera)','Stingless bee'],
  silk:['Mulberry silkworm','Eri silkworm','Tasar or muga silkworm']
 };
 var SAYEX={plant:'For example: tomato leaves are curling and yellow, tiny white flies under the leaves',cattle:'For example: cow stopped eating yesterday, left side is swollen, breathing fast',smallrum:'For example: goat has runny nose and eyes, mouth sores and watery dung',poultry:'For example: many hens have green droppings, gasping and twisted necks',pig:'For example: pigs have high fever, purple ears and are not eating',fish:'For example: fish gasping at the surface at dawn, some floating dead',bee:'For example: dead brood with a sour smell, bees leaving the hive',silk:'For example: worms are swollen, shiny and climbing the tray edge'};
 var COUNTS={plant:['One or a few plants','A patch in the field','Most of the field'],animal:['One animal','A few animals','Many animals','Most or all']};
 var DAYS=['Started today','1 to 3 days','About a week','More than a week'];
 var CHANGES={
  plant:['Heavy rain or flooding lately','Dry spell or heat','Cold nights or frost','Recently sprayed a pesticide or herbicide','Recently applied fertiliser','New seedlings or seed from outside','Neighbouring fields also affected'],
  cattle:['New animal bought or added','Change in feed or fodder','Moved to a new place or pasture','Not vaccinated, or vaccination is overdue','Recent calving','Recent heavy rain or heat','Neighbouring herds also sick','Ticks or flies are plentiful'],
  smallrum:['New animal bought or added','Change in feed or grazing','Recent kidding or lambing','Not vaccinated or dewormed','Heavy rain or cold','Neighbouring flocks also sick'],
  poultry:['New birds added','Change of feed or water','Vaccination missed or late','Very hot or cold weather','Wet litter','Visitors or wild birds near','Neighbouring farms also sick'],
  pig:['New pigs bought','Kitchen waste or swill is fed','Change in feed','Neighbouring farms also sick','Vaccination missed','Very hot weather'],
  fish:['Heavy rain or cloudy days','Sudden temperature change','Fresh seed stocked recently','Heavy feeding lately','Fertiliser or lime added','Water exchanged recently','Neighbouring ponds also affected'],
  bee:['Crops nearby recently sprayed','Little flowering (dearth)','Recently opened or moved','Hive is damp or in shade','New colony or queen added'],
  silk:['Wet or old leaf fed','Hot or humid weather','Rearing house not disinfected','New batch of layings']
 };
 var PARTS={plant:['Leaf','Stem or trunk','Fruit, pod or ear','Flower','Root or base','Whole plant','Other'],cattle:['Whole animal','Head or eyes','Mouth','Udder','Skin','Leg or foot','Dung or urine','Other'],smallrum:['Whole animal','Head or eyes','Mouth','Udder','Skin','Leg or foot','Dung','Other'],poultry:['Whole flock','One bird','Head, comb or eyes','Droppings','Legs','Eggs','Other'],pig:['Whole animal','Skin','Mouth or snout','Droppings','Other'],fish:['The pond','Fish body','Gills','Fins','Other'],bee:['Hive entrance','Frame or brood','Bees','Other'],silk:['Worms','Cocoons','Rearing house','Other']};
 var PTIPS={
  plant:['A sharp close-up of the affected leaf, fruit or stem in daylight','The underside of the leaf','The whole plant, and the field around it'],
  cattle:['The whole animal standing, side view','A close-up of the problem (skin, mouth, udder, eye or foot)','The dung or milk in a clean white cup, if it is the problem'],
  smallrum:['The whole animal standing, side view','A close-up of the problem (skin, mouth, eye or foot)','The lower eyelid pulled down, to show the colour'],
  poultry:['The sick bird, side and head view','A close-up of comb, eyes, mouth or legs','Fresh droppings on a clean sheet'],
  pig:['The whole pig, side view','Close-up of skin, snout or feet','Droppings'],
  fish:['The pond surface and water colour','A fresh sick fish on a white surface, both sides','The gills, opened gently'],
  bee:['The frame with brood','Close-up of the bees or the hive entrance','Any dead brood and the comb pattern'],
  silk:['A close-up of the sick worms on a tray','The bed and leaf','The cocoons']};

 function allLabels(){
  var L=[],seen={},add=function(s){if(s&&!seen[s]){seen[s]=1;L.push(s)}};
  (PK.SIGNS[S.seg]||[]).forEach(function(g){add(g.g);g.t.forEach(function(s){add(s.l)})});
  (SUBJECTS[S.seg]||[]).forEach(add);(COUNTS[S.seg==='plant'?'plant':'animal']||[]).forEach(add);DAYS.forEach(add);(CHANGES[S.seg]||[]).forEach(add);(PARTS[S.seg]||[]).forEach(add);(PTIPS[S.seg]||[]).forEach(add);add(SAYEX[S.seg]);
  return L;
 }
 var pendingTr={};
 function ensureLabels(done){
  if(SAVE.lang==='en')return;
  var lg=SAVE.lang,L=allLabels().filter(function(s){return !SAVE.tr[lg+'|'+s]});
  if(!L.length)return;
  var key=lg+':'+S.seg;if(pendingTr[key])return;pendingTr[key]=1;
  var batches=[];for(var i=0;i<L.length;i+=60)batches.push(L.slice(i,i+60));
  var left=batches.length;
  batches.forEach(function(b){
   post('/translate',{lang:lg,labels:b},45000,function(ok,d){
    if(ok&&d&&d.labels&&d.labels.length===b.length){b.forEach(function(s,j){SAVE.tr[lg+'|'+s]=d.labels[j]});persist()}
    if(--left===0){var k2=key;setTimeout(function(){delete pendingTr[k2]},b&&SAVE.tr[lg+'|'+b[0]]?0:60000);render()}
   });
  });
 }

 /* ---------- network ---------- */
 function post(path,body,ms,cb){
  var tries=0;
  (function go(){
   tries++;
   var xhr=new XMLHttpRequest();xhr.open('POST',API+path,true);xhr.setRequestHeader('content-type','application/json');xhr.timeout=ms;
   var again=function(code,d){if(tries<2&&code!==429&&code!==400&&code!==413){setTimeout(go,1500);return}cb(false,d,code)};
   xhr.onload=function(){var d=null;try{d=JSON.parse(xhr.responseText||'{}')}catch(e){}
    if(xhr.status===200&&d&&d.ok)cb(true,d,200);else again(xhr.status,d)};
   xhr.onerror=function(){again(0,null)};xhr.ontimeout=function(){again(0,null)};
   xhr.send(JSON.stringify(body));
  })();
 }

 /* ---------- photos ---------- */
 function shrink(file,max,q,done){
  var img=new Image(),url=URL.createObjectURL(file);
  img.onload=function(){var w=img.width,h=img.height;if(w>max||h>max){var k=Math.min(max/w,max/h);w=Math.round(w*k);h=Math.round(h*k)}
   var c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);var o='';try{o=c.toDataURL('image/jpeg',q)}catch(e){}URL.revokeObjectURL(url);done(o)};
  img.onerror=function(){URL.revokeObjectURL(url);done('')};img.src=url;
 }

 /* ---------- candidates and matching ---------- */
 var norm=function(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()};
 function pool(){return PK.pool(S.seg,S.crop?S.crop.g:'')}
 function tickedTags(){return Object.keys(S.signs).filter(function(k){return S.signs[k]})}
 var SYN=[[/loose motion|loose stool|diarrh|watery (dung|stool)|runny/,'watery diarrhoea'],[/limp|lame|cannot walk|not walking/,'limping'],[/\bfever|temperature|burning/,'hot'],[/swell|swollen|lump/,'swollen'],[/cough/,'coughing'],[/blister/,'blisters'],[/drool|saliva/,'drooling'],[/not eating|no appetite|off feed|stopped eating/,'will not eat'],[/milk (is )?(down|less|reduced)|less milk/,'fall milk yield'],[/dead|died|death/,'death'],[/gasp|breath/,'breathing'],[/itch|scratch/,'itching']];
 function suggestTags(seg,text){
  var s=(text||'').toLowerCase();if(!s)return [];
  SYN.forEach(function(p){if(p[0].test(s))s+=' '+p[1]});
  var words={};s.split(/[^a-z]+/).forEach(function(w){if(w.length>3)words[w]=1});
  var out=[];
  (PK.SIGNS[seg]||[]).forEach(function(g){g.t.forEach(function(sg){
   var kw=norm(sg.l).split(' ').filter(function(w){return w.length>3&&!/^(with|from|that|this|them|have|more|than|into|many|some|small|large)$/.test(w)});
   var hit=0;kw.forEach(function(w){var stem=w.slice(0,Math.max(4,w.length-2));for(var k in words){if(k.indexOf(stem)===0||stem.indexOf(k.slice(0,Math.max(4,k.length-2)))===0){hit++;break}}});
   if(hit>=2||(kw.length<=2&&hit>=1&&kw.length>0))out.push(sg.t);
  })});
  return out;
 }
 var RED={cattle:'down death bloat fits aggr strain prolapse choke fastbreath',smallrum:'down death bloat fits strainurine prolapse strain',poultry:'death gasp twist',pig:'death many fastbreath',fish:'surface floating',bee:'',silk:'',plant:''};
 function redFlags(){var r=(RED[S.seg]||'').split(' ');return tickedTags().filter(function(t){return r.indexOf(t)>=0})}
 function localRank(){
  var ticked=tickedTags(),P=pool(),set={};P.forEach(function(e){set[e.g+':'+e.id]=1});
  var m=PK.match(S.seg,ticked,{crop:S.crop?S.crop.g:''}).filter(function(r){return set[r.e.g+':'+r.e.id]});
  /* free text: add words as light evidence by name */
  return m;
 }
 var CONF={high:1,medium:.62,low:.34};
 function combine(local,ai){
  var map={};
  local.slice(0,8).forEach(function(r){map[r.e.id]={e:r.e,local:Math.min(1,r.score*1.15),hits:r.hits}});
  if(ai&&ai.matches)ai.matches.forEach(function(m,i){var e=PK.byId[S.seg+':'+m.id];if(!e)return;var o=map[e.id]||(map[e.id]={e:e,local:0,hits:[]});o.ai=CONF[m.confidence]||.3;o.aiWhy=m.why;o.seen=m.seen;o.aiRank=i});
  var arr=[];for(var k in map){var o=map[k],sc;
   if(o.ai!=null&&o.local)sc=Math.min(1,0.55*o.ai+0.45*o.local+0.08);
   else if(o.ai!=null)sc=0.85*o.ai;else sc=0.75*o.local;
   o.score=sc;arr.push(o)}
  arr.sort(function(a,b){return b.score-a.score});
  return arr.slice(0,3);
 }
 function bandOf(sc,both){return sc>=0.72&&both?'strong':sc>=0.5?'likely':'possible'}

 /* ---------- run the diagnosis ---------- */
 function ctxLines(){
  var o=[];
  if(S.ctx.count)o.push('How many affected: '+S.ctx.count);if(S.ctx.days)o.push('Started: '+S.ctx.days);
  Object.keys(S.ctx.changes).filter(function(k){return S.ctx.changes[k]}).forEach(function(k){o.push(k)});
  return o;
 }
 function run(){
  var ticked=tickedTags();
  if(!ticked.length&&!S.photos.length&&!S.text.trim()){S.err=t('need_input');render();return}
  S.err='';S.view='result';S.res={local:localRank(),ai:null,aiState:'wait',final:[],urgency:0};
  S.saved=false;computeRes();render();window.scrollTo(0,0);
  var P=pool();
  var body={seg:S.seg,subject:S.subject||(S.crop?S.crop.n:''),part:S.part,lang:SAVE.lang,
   signs:ticked.map(function(tg){return PK.label(S.seg,tg)}),text:S.text.trim(),context:ctxLines(),images:S.photos.slice(),
   candidates:P.map(function(e){return {id:e.id,n:e.n,k:e.k,d:e.d.slice(0,300),f:(e.o?'reportable':'')+(e.z?(e.o?', ':'')+'zoonotic':'')}})};
  post('/identify',body,60000,function(ok,d,code){
   if(!S.res||S.view!=='result')return;
   if(ok){S.res.ai=d;S.res.aiState='ok'}
   else{S.res.aiState=code===429?'limit':'fail'}
   computeRes();render();ensureEntryTr();saveCase();
  });
  ensureEntryTr();
 }
 function computeRes(){
  var r=S.res;r.final=combine(r.local,r.ai);
  var lvl=0;
  r.final.forEach(function(o,i){if(i<2||o.score>.5){if(o.e.l>lvl)lvl=o.e.l}});
  if(r.final[0]&&r.final[0].e.l===2)lvl=2;
  if(r.ai&&r.ai.urgency==='emergency'&&r.final.length)lvl=2;else if(r.ai&&r.ai.urgency==='soon'&&lvl<1)lvl=1;
  if(redFlags().length&&S.seg!=='plant')lvl=Math.max(lvl,2);
  if(PK.ruleOut&&PK.ruleOut(S.seg,r.final.map(function(o){return o.e.id}),S.crop?S.crop.g:'').length&&lvl<1)lvl=1;
  if(S.seg==='plant')lvl=Math.min(lvl,1);
  r.urgency=lvl;
 }
 function ensureEntryTr(){
  if(SAVE.lang==='en'||!S.res)return;
  if(TRFAIL&&Date.now()-TRFAIL<60000)return;
  var lg=SAVE.lang,items=[];
  S.res.final.forEach(function(o){var e=o.e,k=lg+'|'+e.g+':'+e.id;if(!SAVE.tr[k]&&!pendingTr[k]){pendingTr[k]=1;items.push({id:e.g+':'+e.id,n:e.n,d:e.d,now:e.now,no:e.no,vet:e.vet||'',prev:e.prev,diff:e.diff||''})}});
  if(!items.length)return;
  post('/translate',{lang:lg,items:items},50000,function(ok,d){
   items.forEach(function(i){delete pendingTr[lg+'|'+i.id]});
   if(ok&&d.items){d.items.forEach(function(i){SAVE.tr[lg+'|'+i.id]=i});persist();TRFAIL=0}else TRFAIL=Date.now();
   render();
  });
 }
 function entryText(e){
  if(SAVE.lang==='en'||S.showEn)return {n:e.n,d:e.d,now:e.now,no:e.no,vet:e.vet,prev:e.prev,diff:e.diff,tr:false};
  var tr=SAVE.tr[SAVE.lang+'|'+e.g+':'+e.id];
  if(!tr)return {n:e.n,d:e.d,now:e.now,no:e.no,vet:e.vet,prev:e.prev,diff:e.diff,tr:false,wait:true};
  return {n:tr.n||e.n,d:tr.d||e.d,now:tr.now&&tr.now.length?tr.now:e.now,no:tr.no&&tr.no.length?tr.no:e.no,vet:tr.vet||e.vet,prev:tr.prev&&tr.prev.length?tr.prev:e.prev,diff:tr.diff||e.diff,tr:true};
 }

 /* ---------- saved cases ---------- */
 function saveCase(){
  if(S.saved||!S.res||!S.res.final.length)return;S.saved=true;
  var thumbP=S.photos[0]?new Promise(function(res){var im=new Image();im.onload=function(){var c=document.createElement('canvas');var k=Math.min(1,110/Math.max(im.width,im.height));c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.6))};im.onerror=function(){res('')};im.src=S.photos[0]}):Promise.resolve('');
  thumbP.then(function(th){
   SAVE.hist.unshift({t:Date.now(),seg:S.seg,subject:S.subject||(S.crop?S.crop.n:''),top:S.res.final.map(function(o){return o.e.id}),urg:S.res.urgency,th:th,
    signs:tickedTags().map(function(tg){return PK.label(S.seg,tg)}),text:S.text.trim().slice(0,200)});
   SAVE.hist=SAVE.hist.slice(0,25);persist();
  });
 }
 function shareText(){
  var r=S.res,L=[];L.push('AgriHandbook Protect case');
  L.push((PK.SEGS[S.seg]||{}).name+(S.subject||S.crop?': '+(S.subject||S.crop.n):''));
  var sg=tickedTags().map(function(tg){return PK.label(S.seg,tg)});if(sg.length)L.push('Signs: '+sg.join('; '));
  if(S.text.trim())L.push('Farmer says: '+S.text.trim());ctxLines().forEach(function(c){L.push(c)});
  if(r&&r.final.length){L.push('Possible: '+r.final.map(function(o){return o.e.n}).join(', '));}
  L.push('(A tool suggestion, not a diagnosis. Photos were not included.)');
  return L.join('\n');
 }

 /* ---------- views ---------- */
 function topbar(){
  var back=S.view!=='home';
  return '<header class="top"><div class="top-in">'+(back?'<button class="ibtn" data-act="home" aria-label="'+esc(t('home'))+'">'+ic('back',20)+'</button>':'')+'<a class="logo" href="https://www.agrihandbook.com/" target="_blank" rel="noopener" aria-label="AgriHandbook">'+LOGO+'</a>'+
   '<div class="ttl"><b>AgriHandbook</b><span>Protect</span></div>'+
   '<label class="lang" aria-label="'+esc(t('language'))+'"><select data-act="lang">'+LANGS.map(function(l){return '<option value="'+l[0]+'"'+(l[0]===SAVE.lang?' selected':'')+'>'+l[1]+'</option>'}).join('')+'</select></label></div></header>';
 }
 function nav(){
  var N=[['home','home',t('home')],['firstaid','alert',t('firstaid')],['library','book',t('library')],['cases','clock',t('mycases')],['about','info',t('about')]];
  var cur=S.view==='case'||S.view==='result'?'home':S.view;
  return '<nav class="nav" aria-label="Main">'+N.map(function(n){return '<button data-act="go" data-v="'+n[0]+'" class="'+(cur===n[0]?'on':'')+'">'+ic(n[1],20)+'<span>'+esc(n[2])+'</span></button>'}).join('')+'</nav>';
 }
 function vHome(){
  var h='<section class="hero"><div class="hero-in"><p class="kick">'+esc(t('kick'))+'</p><h1>'+esc(t('tag'))+'</h1><p>'+esc(t('sub'))+'</p></div></section>';
  h+='<button class="sos" data-act="go" data-v="firstaid"><span class="sos-i">'+ic('alert',26)+'</span><span><b>'+esc(t('emergency'))+'</b><small>'+esc(t('emergency_sub'))+'</small></span></button>';
  h+='<h2 class="h2">'+esc(t('start'))+'</h2><div class="tiles">'+SEGORDER.map(function(s){var c=SEGCOL[s];
   return '<button class="tile" data-act="seg" data-v="'+s+'" style="--c:'+c+'"><span class="tile-i">'+icon(PK.SEGS[s].ic==='leaf'?'plant':({cow:'cattle',goat:'smallrum',hen:'poultry',pig:'pig',fish:'fish',bee:'bee',silk:'silk'}[PK.SEGS[s].ic]||'plant'),c)+'</span><span class="tile-t">'+esc(t('seg_'+s))+'</span></button>'}).join('')+'</div>';
  if(SAVE.hist.length){h+='<h2 class="h2">'+esc(t('recent'))+'</h2><div class="list">'+SAVE.hist.slice(0,3).map(histRow).join('')+'</div>'}
  h+=helpCard();
  return h;
 }
 function helpCard(){
  return '<div class="card help"><h3>'+esc(t('help_h'))+'</h3>'+PK.HELP.map(function(x,i){var tr=[t('help_kcc'),t('help_ah'),t('help_vet')][i];return '<div class="hrow"><div><b>'+esc(tr)+'</b>'+(x.d&&i===0?'<small>'+esc(t('help_kcc_d'))+'</small>':'')+(i===1?'<small>'+esc(t('help_ah_d'))+'</small>':'')+'</div>'+(x.v?'<a class="call" href="tel:'+x.v.replace(/\s/g,'')+'">'+ic('phone',16)+' '+esc(x.v)+'</a>':'')+'</div>'}).join('')+'</div>';
 }
 function histRow(h,i){
  var e=PK.byId[h.seg+':'+h.top[0]];
  return '<button class="hrow2" data-act="openhist" data-i="'+SAVE.hist.indexOf(h)+'"><span class="th">'+(h.th?'<img alt="" src="'+h.th+'">':icon(PK.SEGS[h.seg].ic==='leaf'?'plant':({cow:'cattle',goat:'smallrum',hen:'poultry',pig:'pig',fish:'fish',bee:'bee',silk:'silk'}[PK.SEGS[h.seg].ic]),SEGCOL[h.seg]))+'</span><span class="hm"><b>'+esc(e?x(e.n):'')+'</b><small>'+esc(h.subject||t('seg_'+h.seg))+' \u00b7 '+new Date(h.t).toLocaleDateString()+'</small></span>'+(h.urg===2?'<span class="pill red">'+esc(t('urgent'))+'</span>':'')+'</button>';
 }

 /* ----- the case wizard ----- */
 var STEPS=['st_what','st_photos','st_signs','st_facts'];
 function stepper(){return '<ol class="steps" aria-label="Steps">'+STEPS.map(function(k,i){var n=i+1;return '<li class="'+(S.step===n?'on':S.step>n?'done':'')+'"><button data-act="step" data-n="'+n+'"><i>'+(S.step>n?ic('check',14):n)+'</i><span>'+esc(t(k))+'</span></button></li>'}).join('')+'</ol>'}
 function chipSet(list,sel,act,multi){return '<div class="chips">'+list.map(function(s){var on=multi?!!sel[s]:sel===s;return '<button type="button" class="chip'+(on?' on':'')+'" data-act="'+act+'" data-v="'+esc(s)+'" aria-pressed="'+on+'">'+esc(x(s))+'</button>'}).join('')+'</div>'}
 function vCase(){
  var seg=S.seg,col=SEGCOL[seg],h='<div class="casehead" style="--c:'+col+'"><span class="tile-i sm">'+icon(PK.SEGS[seg].ic==='leaf'?'plant':({cow:'cattle',goat:'smallrum',hen:'poultry',pig:'pig',fish:'fish',bee:'bee',silk:'silk'}[PK.SEGS[seg].ic]),col)+'</span><b>'+esc(t('seg_'+seg))+(S.subject||S.crop?' \u00b7 '+esc(x(S.subject)||S.crop.n):'')+'</b></div>'+stepper();
  if(S.step===1){
   if(seg==='plant'){
    h+='<div class="card"><h3>'+esc(t('which_crop'))+'</h3><div class="srch">'+ic('search',18)+'<input id="cropq" type="search" placeholder="'+esc(t('crop_ph'))+'" value="'+esc(S.cropq)+'" autocomplete="off" data-act="cropq"></div>';
    var q=S.cropq.trim().toLowerCase(),L=q?PK.CROPS.filter(function(c){return c.n.toLowerCase().indexOf(q)>=0||(c.a||'').toLowerCase().indexOf(q)>=0}).slice(0,40):POPULAR.map(function(n){return PK.CROPS.filter(function(c){return c.n===n})[0]}).filter(Boolean);
    if(S.crop)h+='<div class="picked">'+esc(S.crop.n)+' <button class="lnk" data-act="clearcrop">'+esc(t('change'))+'</button></div>';
    h+='<div class="chips">'+L.map(function(c){return '<button type="button" class="chip'+(S.crop&&S.crop.n===c.n?' on':'')+'" data-act="crop" data-v="'+esc(c.n)+'">'+esc(c.n)+'</button>'}).join('')+'<button type="button" class="chip" data-act="crop" data-v="">'+esc(t('not_sure'))+'</button></div>';
    if(!L.length)h+='<p class="muted">'+esc(t('no_crop'))+'</p>';
    h+='</div>';
   }else{
    h+='<div class="card"><h3>'+esc(t('which_animal'))+'</h3>'+chipSet(SUBJECTS[seg],S.subject,'subject',false)+'</div>';
   }
   h+='<div class="card"><h3>'+esc(t('which_part'))+'</h3>'+chipSet(PARTS[seg],S.part,'part',false)+'</div>';
  }
  if(S.step===2){
   h+='<div class="card"><h3>'+esc(t('photos_h'))+'</h3><p class="muted">'+esc(t('photos_p'))+'</p><ul class="tips">'+PTIPS[seg].map(function(p){return '<li>'+esc(x(p))+'</li>'}).join('')+'</ul>';
   h+='<div class="thumbs">'+S.photos.map(function(p,i){return '<div class="thumb"><img alt="photo '+(i+1)+'" src="'+p+'"><button class="tx" data-act="delphoto" data-i="'+i+'" aria-label="'+esc(t('remove'))+'">'+ic('x',14)+'</button></div>'}).join('')+
    (S.photos.length<MAXP?'<label class="thumb add"><input type="file" accept="image/*" data-act="photo" multiple>'+ic('camera',26)+'<span>'+esc(t('add_photo'))+'</span></label>':'')+'</div><p class="muted sm">'+S.photos.length+' / '+MAXP+'</p>';
   h+='<p class="note">'+esc(t('photo_priv'))+'</p></div>';
  }
  if(S.step===3){
   h+='<div class="card"><h3>'+esc(t('signs_h'))+'</h3><p class="muted">'+esc(t('signs_p'))+'</p>';
   h+='<div class="say"><textarea id="say" rows="3" placeholder="'+esc(x(SAYEX[seg]))+'" data-act="say">'+esc(S.text)+'</textarea><div class="say-b">'+(window.SpeechRecognition||window.webkitSpeechRecognition?'<button type="button" class="btn ghost sm'+(S.listening?' rec':'')+'" data-act="mic">'+ic('mic',16)+' '+esc(S.listening?t('listening'):t('speak'))+'</button>':'')+
    (SAVE.lang==='en'?'<button type="button" class="btn ghost sm" data-act="suggest">'+esc(t('suggest'))+'</button>':'')+'</div></div></div>';
   var ticked=tickedTags().length;
   h+='<div class="card"><h3>'+esc(t('tick_h'))+(ticked?' <span class="cnt">'+ticked+'</span>':'')+'</h3>';
   (PK.SIGNS[seg]||[]).forEach(function(g,gi){
    var cnt=g.t.filter(function(s){return S.signs[s.t]}).length,open=S.openGroups[gi]!==undefined?S.openGroups[gi]:(gi===0||cnt>0);
    h+='<div class="grp"><button class="gh" data-act="grp" data-i="'+gi+'" aria-expanded="'+open+'"><b>'+esc(x(g.g))+'</b>'+(cnt?'<span class="cnt">'+cnt+'</span>':'')+'<i class="car'+(open?' up':'')+'"></i></button>';
    if(open)h+='<div class="gb">'+g.t.map(function(s){return '<label class="chk'+(S.signs[s.t]?' on':'')+'"><input type="checkbox" data-act="sign" data-v="'+s.t+'"'+(S.signs[s.t]?' checked':'')+'><i></i><span>'+esc(x(s.l))+'</span></label>'}).join('')+'</div>';
    h+='</div>';
   });
   var rf=redFlags();if(rf.length&&seg!=='plant')h+='<div class="alert"><b>'+ic('alert',18)+' '+esc(t('red_h'))+'</b><p>'+esc(t('red_p'))+'</p><button class="btn red sm" data-act="go" data-v="firstaid">'+esc(t('firstaid'))+'</button></div>';
   h+='</div>';
  }
  if(S.step===4){
   h+='<div class="card"><h3>'+esc(t('count_h'))+'</h3>'+chipSet(COUNTS[seg==='plant'?'plant':'animal'],S.ctx.count,'ctxcount',false)+'<h3 class="mt">'+esc(t('days_h'))+'</h3>'+chipSet(DAYS,S.ctx.days,'ctxdays',false)+
    '<h3 class="mt">'+esc(t('changes_h'))+'</h3>'+chipSet(CHANGES[seg],S.ctx.changes,'ctxchange',true)+'</div>';
  }
  if(S.err)h+='<div class="alert"><p>'+esc(S.err)+'</p></div>';
  h+='<div class="bar">'+(S.step>1?'<button class="btn ghost" data-act="prev">'+esc(t('back'))+'</button>':'<button class="btn ghost" data-act="home">'+esc(t('cancel'))+'</button>')+
   (S.step<4?'<button class="btn" data-act="next">'+esc(t('next'))+'</button>':'<button class="btn go" data-act="run">'+esc(t('find'))+'</button>')+'</div>';
  if(S.step<4&&S.step>=2)h+='<div class="skip"><button class="lnk" data-act="run">'+esc(t('find_now'))+'</button></div>';
  return h;
 }

 /* ----- result ----- */
 function vResult(){
  var r=S.res,h='';
  var urg=r.urgency;
  if(urg===2){
   var top=r.final[0],steps=top&&top.e.l===2?entryText(top.e).now.slice(0,3):[];
   h+='<div class="emerg"><div class="em-h">'+ic('alert',24)+'<b>'+esc(t('em_h'))+'</b></div><p>'+esc(S.seg==='plant'?t('em_plant'):t('em_p'))+'</p>'+(S.seg!=='plant'?(steps.length?'<p class="em-s">'+esc(t('em_first'))+'</p><ol>'+steps.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol>':'')+'<button class="btn red" data-act="go" data-v="firstaid">'+esc(t('firstaid'))+'</button>':'')+'</div>';
  }else if(urg===1)h+='<div class="soon">'+ic('clock',18)+' '+esc(t('soon_p'))+'</div>';
  var roTop=PK.ruleOut(S.seg,r.final.map(function(o){return o.e.id}),S.crop?S.crop.g:'');
  if(roTop.length)h+='<div class="notif"><b>'+esc(t('ro_h'))+':</b> '+esc(roTop.map(function(z){return entryText(z.e).n}).join(', '))+'. '+esc(t('ro_short'))+'</div>';
  if(r.final.slice(0,2).some(function(o){return o.e.o}))h+='<div class="notif"><b>'+esc(t('notif_h'))+'</b> '+esc(t('notif_p'))+'</div>';
  if(r.final.slice(0,2).some(function(o){return o.e.z}))h+='<div class="zoo"><b>'+esc(t('zoo_h'))+'</b> '+esc(t('zoo_p'))+'</div>';
  /* status of the AI reader */
  if(r.aiState==='wait')h+='<div class="status"><i class="spin"></i>'+esc(t('checking'))+'</div>';
  else if(r.aiState==='fail')h+='<div class="status warn">'+esc(t('ai_fail'))+'</div>';
  else if(r.aiState==='limit')h+='<div class="status warn">'+esc(t('ai_limit'))+'</div>';
  if(r.ai&&r.ai.quality==='poor')h+='<div class="status warn">'+esc(t('photo_poor'))+'</div>';
  if(r.ai&&r.ai.summary)h+='<div class="card sumry"><h3>'+esc(t('sum_h'))+'</h3><p>'+esc(r.ai.summary)+'</p>'+(r.ai.observed&&S.photos.length?'<p class="muted sm">'+esc(t('observed'))+': '+esc(r.ai.observed)+'</p>':'')+'</div>';
  if(!r.final.length){
   h+='<div class="card"><h3>'+esc(t('none_h'))+'</h3><p>'+esc(r.ai&&r.ai.guess?t('none_guess')+' '+r.ai.guess+'. ':'')+esc(t('none_p'))+'</p></div>';
  }
  var ro=PK.ruleOut(S.seg,r.final.map(function(o){return o.e.id}),S.crop?S.crop.g:'');
  var roH='';ro.forEach(function(ro1){var e=ro1.e,et=entryText(e),keys=e.st.filter(function(tg){return e.sw[tg]>=3}).slice(0,4).map(function(tg){return x(PK.label(S.seg,tg))});
   roH+='<article class="ruleout"><header>'+ic('alert',18)+'<b>'+esc(t('ro_h'))+': '+esc(et.n)+'</b></header><div class="tags">'+(e.o?'<span class="pill red">'+esc(t('reportable'))+'</span>':'')+(e.z?'<span class="pill amber">'+esc(t('zoonotic'))+'</span>':'')+'</div><p>'+esc(t('ro_p'))+'</p>'+(keys.length?'<p><b>'+esc(t('ro_check'))+':</b> '+esc(keys.join('; '))+'</p>':'')+(et.diff?'<p class="muted sm">'+esc(et.diff)+'</p>':'')+'<button class="lnk" data-act="openro" data-id="'+e.id+'">'+esc(t('ro_more'))+'</button></article>'});
  r.final.forEach(function(o,i){h+=matchCard(o,i);if(i===0)h+=roH});
  if(r.ai&&r.ai.guess&&r.final.length)h+='<div class="card"><p>'+esc(t('also_guess'))+' <b>'+esc(r.ai.guess)+'</b>. '+esc(t('also_guess2'))+'</p></div>';
  if(r.ai&&r.ai.ask&&r.ai.ask.length)h+='<div class="card"><h3>'+esc(t('ask_h'))+'</h3><ul class="tips">'+r.ai.ask.map(function(a){return '<li>'+esc(a)+'</li>'}).join('')+'</ul></div>';
  h+='<div class="card acts"><button class="btn" data-act="share">'+ic('share',16)+' '+esc(t('share'))+'</button><button class="btn ghost" data-act="again">'+ic('plus',16)+' '+esc(t('new_case'))+'</button>'+(SAVE.lang!=='en'?'<button class="btn ghost" data-act="toggleen">'+esc(S.showEn?t('show_local'):t('show_en'))+'</button>':'')+'</div>';
  h+=helpCard()+'<p class="disc">'+esc(t('disclaimer'))+'</p>';
  return h;
 }
 function matchCard(o,i){
  var e=o.e,et=entryText(e),both=o.ai!=null&&o.local>0,b=bandOf(o.score,both),sg=o.hits&&o.hits.length?o.hits.map(function(tg){return x(PK.label(S.seg,tg))}):[];
  var h='<article class="match m-'+b+(e.l===2?' red':'')+'"><header><div><span class="rk">'+(i+1)+'</span><h3>'+esc(et.n)+'</h3></div><span class="band b-'+b+'">'+esc(t('b_'+b))+'</span></header>';
  h+='<div class="meter"><i style="width:'+Math.max(8,Math.round(o.score*100))+'%"></i></div><div class="tags">'+(e.o?'<span class="pill red">'+esc(t('reportable'))+'</span>':'')+(e.z?'<span class="pill amber">'+esc(t('zoonotic'))+'</span>':'')+(e.l===2?'<span class="pill red">'+esc(t('urgent'))+'</span>':'')+'<span class="pill">'+esc(kindName(e.k))+'</span></div>';
  if(et.wait&&SAVE.lang!=='en')h+=TRFAIL?'<div class="status warn">'+esc(t('tr_fail'))+' <button class="lnk" data-act="retrytr">'+esc(t('retry'))+'</button></div>':'<div class="status"><i class="spin"></i>'+esc(t('translating'))+'</div>';
  h+='<p>'+esc(et.d)+'</p>';
  var why=[];if(o.aiWhy)why.push(o.aiWhy);if(o.seen)why.push(t('seen')+': '+o.seen);if(sg.length)why.push(t('matches_signs')+': '+sg.slice(0,6).join('; '));
  if(why.length)h+='<div class="why"><b>'+esc(t('why_h'))+'</b>'+why.map(function(w){return '<p>'+esc(w)+'</p>'}).join('')+'</div>';
  h+='<details class="sec" '+(i===0?'open':'')+'><summary>'+esc(t('do_now'))+'</summary><ol>'+et.now.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol></details>';
  if(et.no.length)h+='<details class="sec no"><summary>'+esc(t('dont'))+'</summary><ul>'+et.no.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ul></details>';
  if(et.vet)h+='<details class="sec" '+(i===0&&e.l>=1?'open':'')+'><summary>'+esc(t('call_when'))+'</summary><p>'+esc(et.vet)+'</p></details>';
  if(et.prev.length)h+='<details class="sec"><summary>'+esc(t('prevent'))+'</summary><ul>'+et.prev.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ul></details>';
  if(et.diff)h+='<details class="sec"><summary>'+esc(t('tell_apart'))+'</summary><p>'+esc(et.diff)+'</p></details>';
  return h+'</article>';
 }
 function kindName(k){return t('k_'+k)||k}

 /* ----- first aid ----- */
 function vFirstAid(){
  var h='<div class="emerg soft"><div class="em-h">'+ic('alert',24)+'<b>'+esc(t('fa_h'))+'</b></div><p>'+esc(t('fa_p'))+'</p></div><div class="fa">';
  PK.FIRSTAID.forEach(function(f){
   var tr=SAVE.tr[SAVE.lang+'|'+f.id];var open=S.faSel===f.id,ft=(SAVE.lang!=='en'&&tr)?tr:null;
   h+='<div class="facard'+(open?' open':'')+'"><button class="fah" data-act="fa" data-v="'+f.id+'" aria-expanded="'+open+'"><span><b>'+esc(ft?ft.n:f.n)+'</b><small>'+esc(f.who)+'</small></span><i class="car'+(open?' up':'')+'"></i></button>';
   if(open){var nw=ft&&ft.now&&ft.now.length?ft.now:f.now.split('|'),no=ft&&ft.no&&ft.no.length?ft.no:f.no.split('|');
    h+='<div class="fab"><h4>'+esc(t('do_now'))+'</h4><ol>'+nw.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol><h4>'+esc(t('dont'))+'</h4><ul>'+no.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ul><p class="callw"><b>'+esc(t('call_when'))+':</b> '+esc(ft&&ft.vet?ft.vet:f.call)+'</p></div>'}
   h+='</div>';
  });
  return h+'</div>'+helpCard();
 }
 function ensureFaTr(){
  if(SAVE.lang==='en'||S.view!=='firstaid')return;
  var lg=SAVE.lang,items=PK.FIRSTAID.filter(function(f){return !SAVE.tr[lg+'|'+f.id]&&!pendingTr[lg+'|'+f.id]}).slice(0,4);
  if(!items.length)return;
  items.forEach(function(f){pendingTr[lg+'|'+f.id]=1});
  post('/translate',{lang:lg,items:items.map(function(f){return {id:f.id,n:f.n,d:f.who,now:f.now.split('|'),no:f.no.split('|'),vet:f.call}})},50000,function(ok,d){
   items.forEach(function(f){delete pendingTr[lg+'|'+f.id]});
   if(ok&&d.items){d.items.forEach(function(i){SAVE.tr[lg+'|'+i.id]=i});persist()}
   if(S.view==='firstaid'){render();ensureFaTr()}
  });
 }

 /* ----- library ----- */
 function vLibrary(){
  var L=S.lib,h='<h2 class="h2">'+esc(t('library'))+'</h2><p class="muted">'+esc(t('lib_p'))+'</p>';
  if(L.id){
   var e=PK.byId[L.seg+':'+L.id];
   if(e){var o={e:e,score:0,hits:[]};return '<button class="lnk back" data-act="libback">'+ic('back',16)+' '+esc(t('back'))+'</button>'+matchCard(o,0).replace(/<div class="meter">.*?<\/div>/,'').replace(/<span class="band[^>]*>.*?<\/span>/,'').replace('<span class="rk">1</span>','')}
  }
  h+='<div class="chips seg">'+SEGORDER.map(function(s){return '<button class="chip'+(L.seg===s?' on':'')+'" data-act="libseg" data-v="'+s+'">'+esc(t('seg_'+s))+'</button>'}).join('')+'</div>';
  h+='<div class="srch">'+ic('search',18)+'<input id="libq" type="search" placeholder="'+esc(t('lib_search'))+'" value="'+esc(L.q)+'" data-act="libq" autocomplete="off"></div>';
  h+='<div class="chips"><button class="chip'+(L.only===''?' on':'')+'" data-act="libonly" data-v="">'+esc(t('all'))+'</button><button class="chip'+(L.only==='o'?' on':'')+'" data-act="libonly" data-v="o">'+esc(t('reportable'))+'</button><button class="chip'+(L.only==='z'?' on':'')+'" data-act="libonly" data-v="z">'+esc(t('zoonotic'))+'</button><button class="chip'+(L.only==='l'?' on':'')+'" data-act="libonly" data-v="l">'+esc(t('urgent'))+'</button></div>';
  var q=L.q.trim().toLowerCase();
  var list=PK.E.filter(function(e){return e.g===L.seg&&(!q||(e.n+' '+e.alt.join(' ')+' '+e.d).toLowerCase().indexOf(q)>=0)&&(!L.only||(L.only==='l'?e.l===2:e[L.only]))});
  if(L.seg==='plant'){var keep={};PK.pool('plant','').forEach(function(e){keep[e.id]=1});list=list.filter(function(e){return keep[e.id]})}
  h+='<div class="list">'+list.map(function(e){return '<button class="lrow" data-act="libopen" data-id="'+e.id+'"><span><b>'+esc(e.n)+'</b><small>'+esc(e.d.slice(0,96))+'\u2026</small></span><span class="tags">'+(e.o?'<span class="pill red">'+esc(t('reportable'))+'</span>':'')+(e.l===2?'<span class="pill red">'+esc(t('urgent'))+'</span>':'')+'</span></button>'}).join('')+'</div>';
  if(!list.length)h+='<p class="muted">'+esc(t('lib_none'))+'</p>';
  return h+'<p class="muted sm">'+list.length+' / '+PK.entries(L.seg).length+'</p>';
 }
 function vCases(){
  var h='<h2 class="h2">'+esc(t('mycases'))+'</h2>';
  if(!SAVE.hist.length)return h+'<p class="muted">'+esc(t('no_cases'))+'</p>';
  h+='<div class="list">'+SAVE.hist.map(histRow).join('')+'</div><div class="cta"><button class="btn ghost" data-act="clearhist">'+ic('trash',16)+' '+esc(t('clear_cases'))+'</button></div><p class="muted sm">'+esc(t('cases_note'))+'</p>';
  return h;
 }
 function vAbout(){
  var n=PK.E.length;
  return '<h2 class="h2">'+esc(t('about'))+'</h2><div class="card prose"><p>'+esc(t('about_1'))+'</p><h3>'+esc(t('about_h2'))+'</h3><p>'+esc(t('about_2'))+'</p><h3>'+esc(t('about_h3'))+'</h3><p>'+esc(t('about_3'))+'</p><h3>'+esc(t('about_h4'))+'</h3><p>'+esc(t('about_4'))+'</p><h3>'+esc(t('about_h5'))+'</h3><p>'+esc(t('about_5'))+'</p><p class="muted sm">'+n+' '+esc(t('about_n'))+' \u00b7 DRAFT content: needs review by a veterinarian and a plant protection specialist.</p></div>';
 }

 /* ---------- render ---------- */
 function render(){
  var sx=window.scrollX,sy=window.scrollY,focus=document.activeElement&&document.activeElement.id,pos=null;
  if(focus){try{pos=document.activeElement.selectionStart}catch(e){}}
  var body;
  switch(S.view){case 'case':body=vCase();break;case 'result':body=vResult();break;case 'firstaid':body=vFirstAid();break;case 'library':body=vLibrary();break;case 'cases':body=vCases();break;case 'about':body=vAbout();break;default:body=vHome()}
  root.innerHTML=topbar()+'<main class="main" id="main">'+body+'</main>'+nav();
  ensureUi();
  if(S.view==='case')ensureLabels();
  if(S.view==='firstaid')ensureFaTr();
  if(focus){var el=document.getElementById(focus);if(el){el.focus();if(pos!=null&&el.setSelectionRange)try{el.setSelectionRange(pos,pos)}catch(e){}}}
  window.scrollTo(sx,sy);
 }
 function go(v){S.view=v;if(v==='home'){S.res=null}render();window.scrollTo(0,0)}

 /* ---------- events ---------- */
 root.addEventListener('input',function(e){
  var a=e.target.getAttribute('data-act');
  if(a==='cropq'){S.cropq=e.target.value;render()}
  else if(a==='say')S.text=e.target.value;
  else if(a==='libq'){S.lib.q=e.target.value;render()}
 });
 root.addEventListener('change',function(e){
  var el=e.target,a=el.getAttribute('data-act');if(!a)return;
  if(a==='lang'){SAVE.lang=el.value;persist();render()}
  else if(a==='sign'){S.signs[el.getAttribute('data-v')]=el.checked;render()}
  else if(a==='photo'){
   var files=[].slice.call(el.files||[]).slice(0,MAXP-S.photos.length),n=files.length;if(!n)return;
   files.forEach(function(f){shrink(f,1400,.85,function(d){if(d&&S.photos.length<MAXP)S.photos.push(d);if(--n===0)render()})});
  }
 });
 var rec=null;
 function mic(){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return;
  if(S.listening&&rec){try{rec.stop()}catch(e){}return}
  rec=new SR();rec.lang=SPEECH[SAVE.lang]||'en-IN';rec.interimResults=false;rec.maxAlternatives=1;
  rec.onresult=function(ev){var s=ev.results[0][0].transcript;S.text=(S.text?S.text+' ':'')+s};
  rec.onend=function(){S.listening=false;render()};rec.onerror=function(){S.listening=false;render()};
  S.listening=true;render();try{rec.start()}catch(e){S.listening=false;render()}
 }
 root.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]');if(!b)return;var a=b.getAttribute('data-act'),v=b.getAttribute('data-v');
  if(b.tagName==='SELECT'||b.tagName==='INPUT'||b.tagName==='TEXTAREA')return;
  switch(a){
   case 'home':go('home');break;
   case 'go':if(v==='home')resetCase();go(v);break;
   case 'seg':resetCase();S.seg=v;S.view='case';render();window.scrollTo(0,0);break;
   case 'step':S.step=+b.getAttribute('data-n');render();window.scrollTo(0,0);break;
   case 'next':S.step=Math.min(4,S.step+1);render();window.scrollTo(0,0);break;
   case 'prev':S.step=Math.max(1,S.step-1);render();window.scrollTo(0,0);break;
   case 'crop':S.crop=v?PK.CROPS.filter(function(c){return c.n===v})[0]:{n:'',g:''};S.subject=v||'';if(!v)S.crop=null;render();break;
   case 'clearcrop':S.crop=null;S.subject='';render();break;
   case 'subject':S.subject=S.subject===v?'':v;render();break;
   case 'part':S.part=S.part===v?'':v;render();break;
   case 'ctxcount':S.ctx.count=S.ctx.count===v?'':v;render();break;
   case 'ctxdays':S.ctx.days=S.ctx.days===v?'':v;render();break;
   case 'ctxchange':S.ctx.changes[v]=!S.ctx.changes[v];render();break;
   case 'delphoto':S.photos.splice(+b.getAttribute('data-i'),1);render();break;
   case 'grp':var gi=+b.getAttribute('data-i');var cur=S.openGroups[gi];if(cur===undefined)cur=(gi===0||(PK.SIGNS[S.seg][gi].t.some(function(s){return S.signs[s.t]})));S.openGroups[gi]=!cur;render();break;
   case 'mic':mic();break;
   case 'suggest':S.text=document.getElementById('say').value;suggestTags(S.seg,S.text).forEach(function(tg){S.signs[tg]=true});render();break;
   case 'run':S.text=(document.getElementById('say')||{value:S.text}).value;run();break;
   case 'again':resetCase();go('home');break;
   case 'retrytr':TRFAIL=0;ensureEntryTr();render();break;
   case 'toggleen':S.showEn=!S.showEn;render();break;
   case 'share':var tx=shareText();if(navigator.share){navigator.share({text:tx}).catch(function(){})}else window.open('https://wa.me/?text='+encodeURIComponent(tx),'_blank','noopener');break;
   case 'fa':S.faSel=S.faSel===v?'':v;render();break;
   case 'libseg':S.lib.seg=v;S.lib.id='';render();break;
   case 'libonly':S.lib.only=v;render();break;
   case 'libopen':S.lib.id=b.getAttribute('data-id');S.seg=S.lib.seg;S.crop=null;render();window.scrollTo(0,0);if(SAVE.lang!=='en'){var en=PK.byId[S.lib.seg+':'+S.lib.id];S.res={final:[{e:en}]};ensureEntryTr()}break;
   case 'openro':S.lib.seg=S.seg;S.lib.id=b.getAttribute('data-id');S.lib.q='';S.lib.only='';S.view='library';render();window.scrollTo(0,0);break;
   case 'libback':S.lib.id='';render();break;
   case 'openhist':var hh=SAVE.hist[+b.getAttribute('data-i')];if(hh){S.lib.seg=hh.seg;S.lib.id=hh.top[0];S.lib.q='';S.lib.only='';S.view='library';render();window.scrollTo(0,0)}break;
   case 'clearhist':if(confirm(t('clear_confirm'))){SAVE.hist=[];persist();render()}break;
  }
 });
 root.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.id==='cropq'){e.preventDefault()}});
 if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
 window.ProtectApp={S:S,SAVE:SAVE,render:render,run:run,suggestTags:suggestTags,pool:pool};
 render();
})();
