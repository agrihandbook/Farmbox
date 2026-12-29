#!/usr/bin/env python3
"""Builds the Protect app into ../docs/protect (served by GitHub Pages at app.agrihandbook.com/protect/)."""
import os, re, hashlib, shutil
H = os.path.dirname(os.path.abspath(__file__)); S = H + '/src/'; OUT = os.path.join(H, '..', 'docs', 'protect')
rd = lambda p: open(p, encoding='utf-8').read()
KB = ['core','cattle','smallrum','poultry','pig','aqua','bee','plants-universal','plants-groups','plants-patch','crops','firstaid','ruleout']
js = '\n'.join(rd(S + 'kb/%s.js' % k) for k in KB) + '\n' + rd(S + 'i18n.js') + '\n' + rd(S + 'app.js')
css = rd(S + 'app.css')
v = hashlib.sha1((js + css).encode()).hexdigest()[:8]
os.makedirs(OUT + '/fonts', exist_ok=True)
open(OUT + '/app.js', 'w', encoding='utf-8').write(js)
open(OUT + '/app.css', 'w', encoding='utf-8').write(css)
for f in ('index.html', 'sw.js'):
    open(OUT + '/' + f, 'w', encoding='utf-8').write(rd(S + f).replace('@V@', v))
for f in ('manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'favicon-32.png', 'apple-touch-180.png'):
    if os.path.exists(S + f): shutil.copy(S + f, OUT + '/' + f)
for f in os.listdir(H + '/../src/fonts'): shutil.copy(H + '/../src/fonts/' + f, OUT + '/fonts/' + f)
print('built docs/protect version', v, 'app.js', len(js) // 1024, 'KB')
