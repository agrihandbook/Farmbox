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
# 4. step navigation, Skip, delete unfinished setup: runs inside the app so it can use the app's own state
body=swap(body,"\nload();render();\n})();","\n"+rd('src/core-patch.js')+"\nload();render();\n})();")

# 5. add the fixes layer at the end of the page content
body=body.rstrip()+'\n<style>\n'+rd('src/fixes.css')+'</style>\n<script>\n'+rd('src/fixes.js')+'</script>\n'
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
.fbx-site-bar{background:#0f2a21;padding:9px 14px;display:flex;justify-content:space-between;align-items:center;font:600 14px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.fbx-site-bar a{color:#fff;text-decoration:none}
.fbx-site-bar a+a{font-weight:400;font-size:13px;opacity:.85}
.fbx-site-foot{text-align:center;padding:4px 12px 22px;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#6b7a72}
.fbx-site-foot a{color:#0f2a21}
@media(max-width:600px){.fbx-data{border-radius:0;border-left:0;border-right:0}}
</style>
</head>
<body>
<div class="fbx-site-bar"><a href="https://www.agrihandbook.com/">AgriHandbook</a><a href="https://www.agrihandbook.com/">Back to the library</a></div>
'''+body+'''
<div class="fbx-site-foot"><a href="https://www.agrihandbook.com/p/privacy-policy.html">Privacy</a> &middot; <a href="https://www.agrihandbook.com/p/disclaimer.html">Disclaimer</a></div>
</body>
</html>
'''
open(os.path.join(here,'farmbox-standalone.html'),'w',encoding='utf8').write(shell)
print('built', len(body), len(shell))

# ---- installable web app folder: webapp/ ----
import shutil
app_dir=os.path.join(here,'docs'); os.makedirs(app_dir,exist_ok=True)
head_add=('<link rel="manifest" href="manifest.webmanifest">\n'
 '<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">\n'
 '<link rel="apple-touch-icon" href="icon-192.png">\n'
 '<meta name="mobile-web-app-capable" content="yes">\n'
 '<meta name="apple-mobile-web-app-title" content="Farm Box">\n')
reg=("<script>if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){"
 "window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}</script>\n")
page=shell.replace('<meta name="theme-color" content="#0f2a21">','<meta name="theme-color" content="#0f2a21">\n'+head_add,1).replace('</body>',reg+'</body>',1)
assert head_add in page and reg in page
open(os.path.join(app_dir,'index.html'),'w',encoding='utf8').write(page)
for f in ('manifest.webmanifest','sw.js'): shutil.copy(os.path.join(here,'src',f),os.path.join(app_dir,f))
open(os.path.join(app_dir,'CNAME'),'w').write('app.agrihandbook.com\n')
open(os.path.join(app_dir,'.nojekyll'),'w').write('')
for f in ('icon-192.png','icon-512.png'):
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
