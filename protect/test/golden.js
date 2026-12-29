// Golden cases: a classic presentation must put the expected problem first (or in the top 3 for look-alikes).
global.window=undefined;const PK=require('../src/kb/core.js');
['cattle','smallrum','poultry','pig','aqua','bee','plants-universal','plants-groups','plants-patch','crops'].forEach(f=>require('../src/kb/'+f+'.js'));
const C=[
 ['cattle','udhot clots milkdrop','mastitis',1],['cattle','bloat fastbreath','bloat',1],['cattle','down weak','milkfever',3],['cattle','mouthbl footbl drool fever milkdrop','fmd',1],['cattle','nodules fever milkdrop','lsd',1],
 ['cattle','crackle lame fever','blackleg',1],['cattle','redurine fever pale ticks','babesiosis',1],['cattle','aggr drool paralysed','rabies',1],['cattle','abort retained','brucellosis',2],['cattle','calfdiar dehyd weak','calfscour',2],['cattle','ringw','ringworm',1],['cattle','strain','dystocia',1],['cattle','prolapse','prolapse',1],
 ['smallrum','fever nasal mouthulcer scour many','ppr',1],['smallrum','pox fever many','goatpox',1],['smallrum','pale throat weak','haemonchus',1],['smallrum','strainurine dull','urinary',1],['smallrum','mouthscabs kidweak','orf',1],['smallrum','death scour fits','enterotoxaemia',2],
 ['poultry','twist gasp green death many','ranikhet',1],['poultry','pox mouthplaque','fowlpox',1],['poultry','bloodydrop huddle chicks','cocci',2],['poultry','facial foamy sneeze','coryza',1],['poultry','paralysis wingdrop','marek',2],['poultry','combblue wattle death many','ai',2],['poultry','softegg','softegg',1],
 ['pig','death many purple haemorrhage fever offfeed','asf',2],['pig','redpatch fever','erysipelas',1],['pig','scour weak shiver','pigscour',1],
 ['fish','surface floating many','lowdo',1],['fish','ulcer many coldsnap','eus',1],['fish','whitespots rubbing','ich',1],['fish','whitespot redbody lethargic','wssv',1],['fish','lice rubbing','argulus',1],
 ['bee','ropy sunken patchy','afb',1],['bee','sacs patchy absconded','tsb',1],['bee','varroa deformed','varroa',1],['bee','webs','waxmoth',1],['bee','deadfront nofly aggressive','pesticide',1],
 ['silk','swollen wander','grasserie',1],['silk','soft offleaf','flacherie',1],
 ['plant','interveinal yellow_young','fe_def',2],['plant','blossomend','ca_def',1],['plant','galls stunt','nematode',1],['plant','crinkle curl stunt whitefly','virus',1],['plant','powder','powdery',1],['plant','rust','rust',1],['plant','wiltperm vascular','fusarium',2],['plant','wiltperm vascular ooze','bwilt',2],['plant','damping','damping',1],['plant','speckle web','mites',1],['plant','aphids curl honeydew','aphids',1],['plant','mealy honeydew ants','mealybug',1],['plant','caterpillar holes','faw',3],['plant','termite','termite',1],['plant','downy yellow_old','downy',1],['plant','mine','leafminer',1],['plant','mine speckle','leafminer',1],['plant','blotch frassmine','tuta',1],['plant','blotch frassmine pinhole stemmine','tuta',1],['plant','blotch speckle','tuta',2]];
const CROP={tuta:'solanum',faw:'cereal',rust:'cereal',termite:'cane',mites:'solanum',aphids:'solanum',fusarium:'solanum',bwilt:'solanum',downy:'cucurbit',powdery:'cucurbit'};
let bad=0;
for(const [seg,tags,want,k] of C){const r=PK.match(seg,tags.split(' '),{crop:(CROP[want]||'')});const top=r.slice(0,k).map(x=>x.e.id);if(!top.includes(want)){bad++;console.log('MISS',seg,tags,'want',want,'got',r.slice(0,4).map(x=>x.e.id+':'+x.score.toFixed(2)).join(' '))}}
// crop-group filtering: a cereal never gets a cucurbit-only sheet
const r=PK.match('plant',['powder'],{crop:'cereal'});if(r.some(x=>x.e.seg&&x.e.seg.length&&!x.e.seg.includes('cereal'))){bad++;console.log('crop filter failed')}
require('../src/kb/ruleout.js');
if(!PK.ruleOut('plant',['leafminer','thrips'],'solanum').some(x=>x.e.id==='tuta')){bad++;console.log('tuta rule-out missing on tomato')}
if(PK.ruleOut('plant',['leafminer'],'cucurbit').some(x=>x.e.id==='tuta')){bad++;console.log('tuta rule-out wrongly on cucurbit')}
console.log(C.length+3,'cases,',bad,'failed');process.exit(bad?1:0);
