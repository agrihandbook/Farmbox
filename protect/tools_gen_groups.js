// Converts the old Farm Box crop-group sheets into Protect entries with sign tags derived from the text. Run once; output is committed.
const fs=require('fs');const old=JSON.parse(fs.readFileSync('/projects/sandbox/.scratch/pp-old.json','utf8'));
const R=[['interveinal',/between (the )?veins|interveinal/],['yellow_young',/(young|new|top|tip).{0,25}(yellow|pale|chlorot)|(yellow|pale|chlorot).{0,25}(young|new leaves)/],['yellow_old',/yellow|chlorosis/],
['spots',/spot|lesion|blotch|patch(es)? on (the )?leaf/],['rings',/ring|concentric|target/],['waterspot',/water.?soak|greasy|oily/],['holes',/hole|chew|eaten|defoliat|skeleton|ragged/],
['mine',/leaf ?mine|mines|serpentine|winding (white )?tunnel/],['curl',/curl|roll(ed|ing)|cupp/],['crinkle',/mosaic|mottl|crinkl|puckered|blister/],
['powder',/powdery|white powder|white coating|white mould|white growth/],['downy',/downy|grey (mould|fuzz)|purple (mould|fuzz)|mould below|mould on the underside/],['rust',/rust|pustule/],
['scorch',/scorch|burn(t|ing)?\b|dry (margin|edge|tip)|brown (margin|edge|tip)/],['honeydew',/honeydew|sticky|sooty/],['speckle',/speckl|stippl|silver|bronz/],['web',/web/],['redpurple',/purple|reddish|red leaf|red colour/],
['wilt',/wilt|droop/],['wiltperm',/(wilt|collapse|die).{0,40}(die|dead|collapse|death|whole plant)|plant dies|dies suddenly/],['stunt',/stunt|dwarf|slow growth|poor growth/],
['dieback',/die ?back|dead ?heart|dry(ing)? (up )?(tip|shoot)|tips? (die|dry)/],['ooze',/\bgum|ooze|canker|exud|bleed/],['borehole',/bore|frass|sawdust|tunnel(s|ling)? in (the )?(stem|shoot|fruit)|dead ?heart/],
['collarrot',/collar|stem base|foot rot|base of the stem|crown rot/],['damping',/damping|seedlings? (collaps|rot|fall|topple)/],['cut',/cut (off )?(at|near) the (base|collar|ground)|cut seedling/],
['galls',/\bgall|knot/],['rootrot',/root.{0,15}(rot|brown|decay|black)|rotten root/],['patchy',/in patches|patchy|circular patch|patches in the (field|crop)/],['vascular',/vascular|brown (streak|discolou?r)|cut stem|inside the stem/],
['fruitrot',/fruit.{0,20}rot|rot.{0,20}(fruit|berr|pod|boll|nut)|rotten (fruit|boll|pod)/],['fruitholes',/fruit.{0,25}(hole|puncture|grub|maggot|borer)|bored (fruit|pod|boll)|holes? in (the )?(fruit|pod|boll)/],
['fruitspots',/(fruit|pod|boll|nut|berr).{0,25}(spot|scab|lesion|blotch|sunken)|scab/],['fruitdrop',/(fruit|flower|bud|boll|square).{0,20}(drop|fall|shed)|dropping/],['crack',/crack|split/],
['blossomend',/blossom.end/],['deformed',/deform|distort|malform|misshap|twisted/],['whiteear',/white ear|empty (ear|panicle|grain)|chaff|sterile|unfilled/],['mouldgrain',/mould.{0,15}(grain|ear|panicle|cob)|smut|grain discolo/],
['poorset',/poor (fruit )?set|no fruit|fails? to set|flowers? (but|without)/],['aphids',/aphid/],['whitefly',/whitefl/],['caterpillar',/caterpillar|larva|\bgrub|armyworm|looper|\bworm\b|frass/],
['beetle',/beetle|weevil|white grub|chafer/],['mealy',/mealy|cotton(y)? (mass|wool)/],['scale',/\bscale\b/],['ants',/\bants?\b/],['hopper',/hopper|jassid/],['termite',/termite/],['rodent',/\brats?\b|\bbirds?\b|monkey|squirrel|rodent|parrot/],['snail',/snail|slug/]];
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
const out=[];const seen={};
const plantGroups=Object.keys(old.pro).filter(g=>!['livestock','poultry','aqua','apiary','sericulture','vet'].includes(g));
// de-duplicate identical entries across groups: merge groups with the same name+text
const merged={};
for(const g of plantGroups){const P=old.pro[g];for(const [list,kind] of [[P.p,'pest'],[P.d,'disease'],[P.x,'disorder']]){(list||[]).forEach(e=>{
  const key=slug(e[0])+'|'+slug(e[1]).slice(0,40);const m=merged[key]=merged[key]||{n:e[0],k:kind,d:e[1],a:e[2],seg:[]};if(!m.seg.includes(g))m.seg.push(g)})}}
const ids={};
Object.values(merged).forEach(m=>{
 const txt=(m.n+' '+m.d).toLowerCase();const tags=[];R.forEach(([t,re])=>{if(re.test(txt)&&!(t==='yellow_old'&&tags.includes('yellow_young')&&!/older|lower/.test(txt)))tags.push(t)});
 let id='g_'+slug(m.n);ids[id]=(ids[id]||0)+1;if(ids[id]>1)id+='_'+ids[id];
 out.push({id,n:m.n,k:m.k,s:tags.slice(0,10).map((t,i)=>t+(i<3?':2':'')).join(' '),seg:m.seg.join(' '),d:m.d+'.',now:m.a.replace(/\.$/,''),l:0});
});
const nt=out.filter(e=>!e.s).length;console.error('entries',out.length,'no tags',nt);
fs.writeFileSync('src/kb/plants-groups.js','/* Crop-group problem sheets carried over from Farm Box (DRAFT). Sign tags were derived from the text by tools_gen_groups.js. */\n(function(){var PK=(typeof window!==\'undefined\'?window:globalThis).PK||require(\'./core.js\');PK.add(\'plant\','+JSON.stringify(out,null,0).replace(/\},\{/g,'},\n{')+');})();\n');
