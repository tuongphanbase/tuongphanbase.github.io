#!/usr/bin/env python3
"""Trích chữ giao diện cần dịch từ tệp HTML/JS (dùng cho /retro/dich/<trang>.json).
trich.py tệp... > chu.tsv   (mỗi dòng: nguồn<TAB>loại<TAB>chữ đã chuẩn hóa; loại: t=đoạn chữ, a=thuộc tính, title, js=chuỗi trong mã)
Đoạn chữ được tách đúng như trình duyệt tách theo thẻ; khoảng trắng gộp lại như retro.js."""
import sys, re, json, unicodedata
from html.parser import HTMLParser
SKIP = {'script', 'style', 'noscript', 'textarea', 'code', 'pre', 'kbd', 'samp', 'template'}
VOID = {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'aria-description', 'data-tooltip']
def norm(s): return unicodedata.normalize('NFC', re.sub(r'\s+', ' ', s).strip())
HAS_WORD = re.compile(r'[A-Za-zÀ-ỹĐđ]{2,}')
out = []
def add(src, kind, s):
    s = norm(s)
    if s and HAS_WORD.search(s): out.append((src, kind, s))
class P(HTMLParser):
    def __init__(s, src):
        super().__init__(convert_charrefs=True); s.src = src; s.stack = []; s.buf = []; s.intitle = False; s.scripts = []
    def skipping(s): return any(t in SKIP or no for t, no in s.stack)
    def flush(s):
        if s.buf:
            txt = ''.join(s.buf); s.buf = []
            if not s.skipping() and not s.intitle: add(s.src, 't', txt)
    def handle_starttag(s, tag, a):
        s.flush(); d = dict(a)
        if tag == 'title': s.intitle = True
        if not s.skipping():
            for k in ATTRS:
                if d.get(k): add(s.src, 'a', d[k])
            if tag == 'input' and (d.get('type') or '').lower() in ('button', 'submit', 'reset') and d.get('value'): add(s.src, 'a', d['value'])
            if tag == 'meta' and d.get('name') == 'description' and d.get('content'): pass
        if tag not in VOID: s.stack.append((tag, d.get('translate') == 'no' or 'notranslate' in (d.get('class') or '').split()))
    def handle_startendtag(s, tag, a): s.handle_starttag(tag, a); s.stack and s.stack[-1][0] == tag and tag not in VOID and s.stack.pop()
    def handle_endtag(s, tag):
        if tag == 'script' and s.buf: s.scripts.append(''.join(s.buf)); s.buf = []
        elif tag == 'style': s.buf = []
        elif tag == 'title': add(s.src, 'title', ''.join(s.buf)); s.buf = []; s.intitle = False
        else: s.flush()
        for i in range(len(s.stack) - 1, -1, -1):
            if s.stack[i][0] == tag: del s.stack[i:]; break
    def handle_data(s, d): s.buf.append(d)
STR = re.compile(r'"((?:[^"\\\n]|\\.)*)"|\'((?:[^\'\\\n]|\\.)*)\'|`((?:[^`\\]|\\.)*)`', re.S)
VN = re.compile(r'[À-ỹĐđ]')
def js(src, code):
    for m in STR.finditer(code):
        v = next(g for g in m.groups() if g is not None)
        if VN.search(v) or (m.group(3) is not None and '<' in v and HAS_WORD.search(v)):
            try: v2 = json.loads('"' + v.replace('"', '\\"').replace("\\'", "'").replace('\n', '\\n') + '"') if m.group(3) is None else v
            except Exception: v2 = v
            if m.group(3) is not None and '<' in v2:   # chuỗi HTML trong mã: tách theo thẻ
                for part in re.split(r'<[^>]+>', v2): add(src, 'js', part)
            else: add(src, 'js', v2)
for f in sys.argv[1:]:
    t = open(f, encoding='utf-8', errors='replace').read()
    if f.endswith(('.html', '.htm')):
        p = P(f); p.feed(t); p.close(); p.flush()
        for sc in p.scripts: js(f, sc)
    elif f.endswith(('.js', '.mjs')): js(f, t)
    elif f.endswith('.py'): js(f, t)
seen = set()
for src, k, s in out:
    if (k, s) in seen: continue
    seen.add((k, s)); print(f'{src}\t{k}\t{s}')
