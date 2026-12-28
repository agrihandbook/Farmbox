"""Builds the two deliverables from the original live page body plus src/fixes.*
   original/blogger-page-body.html  exact content of the live Farm Box page (24 Dec 2026)
   -> blogger-paste.html            paste into the Blogger page HTML view
   -> farmbox-standalone.html       single file web app for any static host
   -> docs/                         installable web app served by GitHub Pages
"""
import os
here=os.path.dirname(os.path.abspath(__file__))
def rd(p): return open(os.path.join(here,p),encoding='utf8').read()
body=rd('original/blogger-page-body.html')

def swap(text,old,new,start_marker=None):
    i=text.find(start_marker) if start_marker else 0
    assert i>=0, 'marker not found: %s'%start_marker
    j=text.find(old,i)
    assert j>=0, 'text not found: %s'%old[:60]
    assert text.find(old,j+1)<0 or start_marker, 'text not unique: %s'%old[:60]
    return text[:j]+new+text[j+len(old):]

GUIDES='/* ===== guides tab: the whole library, searchable ===== */'
# 1. full, readable names on the group filter chips (first word alone gave "Dairy," "Genetics," and two "Agricultural")
body=swap(body,"var GVIEW={seg:'',q:'',item:''};",
 "var GVIEW={seg:'',q:'',item:''};\n"
 "var SEGSHORT={live:'Livestock',protection:'Plant protection',seed:'Breeding',eng:'Engineering',ext:'Economics',soil:'Soil science',post:'Post-harvest',vet:'Animal health'};",GUIDES)
body=swap(body,"esc(s.name.split(' ')[0])","esc(SEGSHORT[s.id]||s.name.split(' ')[0])",GUIDES)
# 2. until a group or a search is chosen, list the groups (name and count) instead of all 307 items
body=swap(body,
 "  shown+=items.length;\n",
 "  if(!GVIEW.seg&&!q){html+='<button class=\"fbx-dir\" data-act=\"gseg\" data-v=\"'+s.id+'\">'+esc(s.name)+'<span>'+items.length+' &rsaquo;</span></button>';return}\n  shown+=items.length;\n",GUIDES)
body=swap(body," h+='<div class=\"fbx-note\">'+shown+' shown.</div></div>';",
 " h+='<div class=\"fbx-note\">'+((!GVIEW.seg&&!GVIEW.q)?'Pick a group to see its items, or search by name.':shown+' shown.')+'</div></div>';",GUIDES)
# opening a group from the list scrolls back up to the search box
body=swap(body," if(a==='gseg'){GVIEW.seg=v;GVIEW.item='';render();return}",
 " if(a==='gseg'){GVIEW.seg=v;GVIEW.item='';render();if(t.classList.contains('fbx-dir')){var sb=body.querySelector('[data-act=\"gsearch2\"]');if(sb)sb.scrollIntoView({block:'center'})}return}",GUIDES)

# crop lists group by the display group when one is set (fruits by climate, spices apart from plantation crops)
body=swap(body,"items.forEach(function(it){if(!byGroup[it.g]){byGroup[it.g]=[];order.push(it.g)}byGroup[it.g].push(it)});",
 "items.forEach(function(it){var gk=it.dg||it.g;if(!byGroup[gk]){byGroup[gk]=[];order.push(gk)}byGroup[gk].push(it)});")
# the setup landing counts only farm types
body=swap(body,"<b style=\"color:#fff\">'+BRANCHES.length+'</b><span style=\"color:#cfe0d4\">branches</span>",
 "<b style=\"color:#fff\">'+BRANCHES.filter(function(b){return !b.hidden}).length+'</b><span style=\"color:#cfe0d4\">farm types</span>")
body=swap(body,"<b style=\"color:#fff\">'+SEGMENTS.reduce(function(a,s){return a+s.items.length},0)+'</b>",
 "<b style=\"color:#fff\">'+BRANCHES.filter(function(b){return !b.hidden}).reduce(function(a,b){return a+b.count},0)+'</b>")
body=swap(body,"<h3 class=\"fbx-h2\">Choose your branch</h3><p class=\"fbx-hint\">Every branch runs its own flow and its own guide library.</p>",
 "<h3 class=\"fbx-h2\">Or choose a group</h3><p class=\"fbx-hint\">Each group runs its own setup and its own guide library.</p>")

body=swap(body,"Pick your branch and Farm Box builds the whole plan around it:","Search for your crop or pick its group, and Farm Box builds the whole plan around it:")
assert body.count(" if(k==='br')return 'Branch';")>=1
body=body.replace(" if(k==='br')return 'Branch';"," if(k==='br')return 'Group';")
body=swap(body,"<h3 class=\"fbx-h2\">Which branch of agriculture is this?</h3><p class=\"fbx-hint\">Pick the branch, then the sub-branch inside it, as in the classification.</p>",
 "<h3 class=\"fbx-h2\">Which group is it in?</h3><p class=\"fbx-hint\">Or search for the crop, animal or type above.</p>")

# 3. Your farms: every farm gets Edit and Delete (Remove used to appear only with two or more farms)
body=swap(body,"(list.length>1?'<button class=\"fbx-btn ghost sm\" data-act=\"fdel\" data-v=\"'+e.id+'\">Remove</button>':'')",
 "'<button class=\"fbx-btn ghost sm\" data-act=\"fedit\" data-v=\"'+e.id+'\">Edit</button><button class=\"fbx-btn ghost sm\" data-act=\"fdel\" data-v=\"'+e.id+'\">Delete</button>'")
body=swap(body,"Remove this setup and everything in it?</span><button class=\"fbx-btn sm\" data-act=\"fdelok\" data-v=\"'+e.id+'\">Yes, remove</button>",
 "Delete this farm and everything in it?</span><button class=\"fbx-btn sm\" data-act=\"fdelok\" data-v=\"'+e.id+'\">Yes, delete</button>")
body=swap(body," bits.push(f.item?(f.item+(f.variant?' '+f.variant:'')):'Not set up yet');\n",
 " bits.push(f.item?(f.item+(f.variant?' '+f.variant:'')):'Not set up yet');\n if(f.br&&!f.done)bits.push('unfinished');\n")
# deleting the last farm leaves an empty list instead of a blank "Untitled setup"
body=swap(body,"   var nx=S.farms[0];\n   if(!nx){nx=farmNewEntry(null);S.farms=[nx]}\n   S.active=nx.id;farmApply(nx);\n",
 "   var nx=S.farms[0];\n   if(nx){S.active=nx.id;farmApply(nx)}\n   else{S.active='';F=fBlank();fSave();S.units=[];S.budgets=[];S.expenses=[];S.incomes=[];S.items=[];S.moves=[];S.unitSkip=false}\n")
# the Farm Box badge uses the AgriHandbook mark from the website
import re as _re
_m=_re.search(r'<div class="fbx-leaf">(<svg.*?</svg>)</div>',body,_re.S)
assert _m, 'fbx-leaf svg not found'
body=body[:_m.start(1)]+rd('src/logo-mark.svg')+body[_m.end(1):]
# 4. step navigation, Skip, delete unfinished setup: runs inside the app so it can use the app's own state
# the AgriHandbook posts and pages the app links to: refreshed from the site's feed at build time,
# the saved copy is used when the site cannot be reached
import json as _json, urllib.request as _ur
def _feed(kind):
    u='https://www.agrihandbook.com/feeds/%s/summary?alt=json&max-results=500'%kind
    d=_json.load(_ur.urlopen(_ur.Request(u,headers={'User-Agent':'FarmBoxBuild/1.0'}),timeout=30))
    out=[]
    for x in d['feed'].get('entry',[]):
        link=[l['href'] for l in x['link'] if l['rel']=='alternate'][0]
        out.append({'t':x['title']['$t'],'u':link.replace('https://www.agrihandbook.com',''),'l':[c['term'] for c in x.get('category',[])],'k':'post' if kind=='posts' else 'page'})
    return out
_snap=os.path.join(here,'src','links-snapshot.json')
try:
    _links=_feed('posts')+_feed('pages')
    open(_snap,'w',encoding='utf8').write(_json.dumps(_links,ensure_ascii=False,indent=0))
    print('links snapshot refreshed:',len(_links))
except Exception as _e:
    _links=_json.load(open(_snap,encoding='utf8'))
    print('links snapshot kept (site not reachable):',len(_links))
_links=[x for x in _links if not any(k in x['u'] for k in ('/p/privacy-policy','/p/terms-of-service','/p/disclaimer','/p/contact-us','/p/about-agrihandbook','/p/farm-box-'))]
# the standalone plant protection page points to the full Protect app (crops, animals, birds, fish, bees)
body=swap(body,"This works on its own, with no farm setup and no saved farm.</p></div>",
 "This works on its own, with no farm setup and no saved farm.</p>"
 "<p class=\"fbx-hint\" style=\"margin:8px 0 0\"><a href=\"/protect/\" target=\"_blank\" rel=\"noopener\" style=\"font-weight:700\">Also try AgriHandbook Protect</a>: photo and sign check for crops, cattle, goats, poultry, pigs, fish and bees, with first aid, in five languages.</p></div>")
body=swap(body,"\nload();render();\n})();","\n"+'var LINKS_SNAPSHOT='+_json.dumps([{'t':x['t'],'u':x['u'],'k':x['k']} for x in _links],ensure_ascii=False)+';\n'+rd('src/core-patch.js')+'\n'+rd('src/catalog.js')+'\n'+rd('src/season-templates.js')+'\n'+rd('src/season.js')+"\nload();render();\n})();")

# 5. add the fixes layer at the end of the page content
body=body.rstrip()+'\n<style>\n'+rd('src/fixes.css')+'\n'+rd('src/theme.css')+'</style>\n<script>\n'+rd('src/fixes.js')+'</script>\n'
open(os.path.join(here,'blogger-paste.html'),'w',encoding='utf8').write(body)

shell='''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Farm Box: Farm Profile, Budget and Profit | AgriHandbook</title>
<meta name="description" content="Farm Box by AgriHandbook: set up your farm, add production units, plan the budget, track expenses and income, and see cost per kg and profit.">
<meta name="theme-color" content="#0f2a21">
<style>
html,body{margin:0;padding:0}
body{background:#f4f3ed}
#fbx{margin:0 auto!important}
.fbx-site-bar{position:relative;z-index:7;background:rgba(247,244,236,.94);border-bottom:1px solid #e4e2d7;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px;font:600 13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.fbx-site-logo{display:block;line-height:0}
.fbx-site-logo svg{display:block;width:230px;height:auto}
.fbx-site-back{color:#16452e;text-decoration:none;white-space:nowrap;padding:7px 12px;border-radius:999px;border:1px solid #e4e2d7;background:#fff}
@media(max-width:600px){.fbx-site-logo svg{width:176px}.fbx-site-back{padding:6px 10px;font-size:12px}}
.fbx-site-foot{text-align:center;padding:4px 12px 22px;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#6b7a72}
.fbx-site-foot a{color:#0f2a21}
@media(max-width:600px){.fbx-data{border-radius:0;border-left:0;border-right:0}}
</style>
</head>
<body>
<div class="fbx-site-bar"><a class="fbx-site-logo" href="https://www.agrihandbook.com/" aria-label="AgriHandbook home">@@LOGO@@</a><a class="fbx-site-back" href="https://www.agrihandbook.com/">Back to the library</a></div>
'''+body+'''
<div class="fbx-site-foot"><a href="https://www.agrihandbook.com/p/privacy-policy.html">Privacy</a> &middot; <a href="https://www.agrihandbook.com/p/disclaimer.html">Disclaimer</a></div>
</body>
</html>
'''
shell=shell.replace('@@LOGO@@',rd('src/logo-lockup.svg'))
open(os.path.join(here,'farmbox-standalone.html'),'w',encoding='utf8').write(shell)
print('built', len(body), len(shell))

# ---- installable web app folder: webapp/ ----
import shutil
app_dir=os.path.join(here,'docs'); os.makedirs(app_dir,exist_ok=True)
head_add=('<link rel="manifest" href="manifest.webmanifest">\n'
 '<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">\n'
 '<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">\n'
 '<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-180.png">\n'
 '<meta name="mobile-web-app-capable" content="yes">\n'
 '<meta name="apple-mobile-web-app-title" content="Farm Box">\n')
reg=("<script>if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){"
 "window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}</script>\n")
page=shell.replace('<meta name="theme-color" content="#0f2a21">','<meta name="theme-color" content="#0f2a21">\n'+head_add+'<link rel="preload" href="fonts/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossorigin>\n<style>'+rd('src/fonts.css')+'</style>\n',1).replace('</body>',reg+'</body>',1)
assert head_add in page and reg in page
open(os.path.join(app_dir,'index.html'),'w',encoding='utf8').write(page)
os.makedirs(os.path.join(app_dir,'fonts'),exist_ok=True)
for f in os.listdir(os.path.join(here,'src','fonts')): shutil.copy(os.path.join(here,'src','fonts',f),os.path.join(app_dir,'fonts',f))
for f in ('manifest.webmanifest','sw.js'): shutil.copy(os.path.join(here,'src',f),os.path.join(app_dir,f))
open(os.path.join(app_dir,'CNAME'),'w').write('app.agrihandbook.com\n')
open(os.path.join(app_dir,'.nojekyll'),'w').write('')
for f in ('icon-192.png','icon-512.png','icon-maskable-512.png','favicon-32.png','apple-touch-180.png'):
    src=os.path.join(here,'src',f)
    if os.path.exists(src): shutil.copy(src,os.path.join(app_dir,f))
    else: print('missing icon',f)
print('docs/ ready')

if False:  # zip only needed for drag-and-drop hosts
 # zip for drag-and-drop hosts
 import zipfile
 zp=os.path.join(here,'farmbox-webapp.zip')
 with zipfile.ZipFile(zp,'w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(os.listdir(app_dir)): z.write(os.path.join(app_dir,f),f)
 print('zip ready',os.path.getsize(zp))
