/* Sign tags for sheets whose text had no recognisable sign words. */
(function(){var PK=(typeof window!=='undefined'?window:globalThis).PK||require('./core.js');
var T={g_sunscald:'sunscald:3 scorch:1',g_buttoning:'bolting:3 deformed:1',g_bolting:'bolting:4',g_bolting_2:'bolting:4',g_leaf_folder:'leaffold:4 caterpillar:1',g_lodging:'lodged:5',g_lodging_2:'lodged:5',g_painted_bug:'bugs:4 whiteear:1',g_reddening:'redleaf:5 redpurple:1',g_bud_rot:'budrot:5',
 g_blind_shoots:'lowquality:3 poorset:1',g_nitrate_accumulation:'pale_all:0 redleaf:0',g_brown_patch:'turfpatch:4 patchy:2',g_scald:'turfpatch:4 scorch:1',g_flop:'lodged:3 stunt:1',g_leaf_blight:'spots:2 scorch:2 dieback:1',g_oil_yield_drop:'lowquality:3 pale_all:2',g_oil_content_drop:'lowquality:4',
 g_sciarid_fly:'flies:5',g_mite_7:'capmould:2 spots:1',g_green_mould_trichoderma:'capmould:4',g_wet_bubble:'capmould:5 deformed:1',g_long_stem_small_cap:'capmould:2 deformed:2',g_dry_bubble:'capmould:5',g_cutworm_3:'cut:5 caterpillar:1'};
Object.keys(T).forEach(function(id){var e=PK.byId['plant:'+id];if(!e)return;e.st=[];e.sw={};e.sum=0;T[id].split(' ').forEach(function(t){var p=t.split(':'),w=+p[1];e.sw[p[0]]=w;e.st.push(p[0]);e.sum+=w});if(!e.sum){e.sum=1}});
})();
