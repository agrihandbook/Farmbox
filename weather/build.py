#!/usr/bin/env python3
"""Builds dist/weather-compass-post.html: the whole post (article + tool) as one block to paste in Blogger's HTML view.
Everything is squeezed onto few lines because Blogger can turn line breaks into <br> tags."""
import re, os
H = os.path.dirname(os.path.abspath(__file__)); S = H + '/src/'
rd = lambda n: open(S + n, encoding='utf-8').read()

def squash_js(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S)
    out = []
    for line in t.split('\n'):
        l = line.strip()
        if l: out.append(l)
    return ' '.join(out)
def squash_css(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S)
    return re.sub(r'\s+', ' ', t).replace('; }', ';}').strip()
def squash_html(t):
    t = re.sub(r'\s*\n\s*', ' ', t)
    return re.sub(r'>\s+<', '><', t).strip()

POSTCSS = """
.wcp{max-width:760px;margin:0 auto;font:17px/1.7 Georgia,'Times New Roman',serif;color:#14211b}
.wcp h2{font:600 26px/1.25 Georgia,serif;margin:38px 0 12px;color:#0a2318;padding-top:6px;border-top:3px solid #e5c07b}
.wcp h3{font:700 19px/1.3 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;margin:24px 0 8px;color:#16452e}
.wcp p,.wcp li{margin:0 0 12px}.wcp ul,.wcp ol{margin:0 0 14px;padding-left:24px}
.wcp .wcp-lead{font-size:19px;color:#2a3a32}
.wcp .wcp-box{background:#f7f4ec;border:1px solid #e8e3d3;border-left:5px solid #c8973f;border-radius:12px;padding:14px 18px;margin:20px 0}
.wcp .wcp-box ul{margin:8px 0 0}
.wcp .wcp-note{font-size:14px;color:#56635b;font-style:italic}
.wcp table.wcp-t{width:100%;border-collapse:collapse;margin:16px 0;font:15px/1.45 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;display:block;overflow-x:auto}
.wcp table.wcp-t th{background:#16452e;color:#fff;text-align:left;padding:9px 12px}
.wcp table.wcp-t td{padding:9px 12px;border-bottom:1px solid #e8e3d3;vertical-align:top}
.wcp table.wcp-t tr:nth-child(even) td{background:#faf8f2}
"""
art = squash_html(rd('article.html'))
tool = '<div id="wc"><noscript>The Weather Compass needs JavaScript. Please turn it on in your browser.</noscript></div>'
art = art.replace('<!--TOOL-->', '<h2 id="weather-compass">Weather Compass: try it for your place</h2><p>Search a place or use your location. Results are indicative.</p>' + tool)
js = squash_js(rd('calc.js')) + ' ' + squash_js(rd('crops.js')) + ' ' + squash_js(rd('ui.js'))
css = squash_css(POSTCSS) + ' ' + squash_css(rd('compass.css'))
out = '<style>' + css + '</style><div class="wcp">' + art + '</div><script>' + js + '</script>'
os.makedirs(H + '/dist', exist_ok=True)
open(H + '/dist/weather-compass-post.html', 'w', encoding='utf-8').write(out)
# the same content as a page for local testing
open(H + '/dist/test.html', 'w', encoding='utf-8').write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Test</title></head><body style="margin:0;padding:10px"><script>window.FBX_WX_BASE=window.FBX_WX_BASE||"http://127.0.0.1:8790/wx"</script>' + out + '</body></html>')
words = len(re.sub(r'<[^>]+>', ' ', art).split())
print('bytes', len(out.encode()), 'lines', out.count('\n') + 1, 'article words', words)
