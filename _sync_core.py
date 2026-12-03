#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""همگام‌سازی _el_core.js و _fs_core.css داخل index.html (بدون دست‌زدن به بقیهٔ فایل)"""
import io, os, sys

BASE = '/home/user/atlas/atlas-keep-main'
IDX = os.path.join(BASE, 'index.html')
CORE = os.path.join(BASE, '_el_core.js')
CSS = os.path.join(BASE, '_fs_core.css')

s = io.open(IDX, encoding='utf-8').read()
core = io.open(CORE, encoding='utf-8').read()
css = io.open(CSS, encoding='utf-8').read()

# ---- JS ----
START = "      // =====================================================================\n      //  موتور المان‌های استوری"
END = "      function storyFileName(ext) {"
i = s.find(START)
j = s.find(END)
if i < 0 or j < 0 or j < i:
    print('FATAL: core boundaries not found', i, j)
    sys.exit(1)
s = s[:i] + core.rstrip('\n') + '\n\n' + s[j:]

# ---- CSS ----
CSS_START = "    /* ==== STORY FULLSCREEN CSS START ==== */"
CSS_END = "    /* ==== STORY FULLSCREEN CSS END ==== */"
ci = s.find(CSS_START)
cj = s.find(CSS_END)
if ci < 0 or cj < 0 or cj < ci:
    print('FATAL: css boundaries not found', ci, cj)
    sys.exit(1)
block = CSS_START + "\n" + css.rstrip('\n') + "\n" + CSS_END
s = s[:ci] + block + s[cj + len(CSS_END):]

io.open(IDX, 'w', encoding='utf-8').write(s)
print('core synced -> index.html (%d chars js, %d chars css)' % (len(core), len(css)))
