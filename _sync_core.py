#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""همگام‌سازی _el_core.js، _fs_core.css و _hscroll_core.* داخل index.html

بدون دست‌زدن به بقیهٔ فایل. هر بخش با نشانه‌های مشخص در index.html علامت‌گذاری
شده و محتوایِ فایلِ منبع جایگزینِ آن می‌شود.
"""
import io, os, sys

BASE = '/home/user/atlas/atlas-keep-main'
IDX = os.path.join(BASE, 'index.html')
CORE = os.path.join(BASE, '_el_core.js')
CSS = os.path.join(BASE, '_fs_core.css')
HJS = os.path.join(BASE, '_hscroll_core.js')
HCSS = os.path.join(BASE, '_hscroll_core.css')


def read(path):
    return io.open(path, encoding='utf-8').read()


def splice(s, start_marker, end_marker, payload, label):
    """جایگزینیِ محتوایِ بینِ دو نشان با payload."""
    i = s.find(start_marker)
    if i < 0:
        print('FATAL: %s start marker not found' % label)
        sys.exit(1)
    j = s.find(end_marker, i)
    if j < 0:
        print('FATAL: %s end marker not found' % label)
        sys.exit(1)
    block = start_marker + "\n" + payload.rstrip('\n') + "\n" + end_marker
    return s[:i] + block + s[j + len(end_marker):], len(payload)


s = read(IDX)

# ---- JS: موتورِ المان‌های استوری ----
JS_START = "      // =====================================================================\n      //  موتور المان‌های استوری"
JS_END = "      function storyFileName(ext) {"
i = s.find(JS_START)
j = s.find(JS_END)
if i < 0 or j < 0 or j < i:
    print('FATAL: core boundaries not found', i, j)
    sys.exit(1)
s = s[:i] + read(CORE).rstrip('\n') + '\n\n' + s[j:]

# ---- CSS: استوری تمام‌صفحه ----
CSS_START = "    /* ==== STORY FULLSCREEN CSS START ==== */"
CSS_END = "    /* ==== STORY FULLSCREEN CSS END ==== */"
ci = s.find(CSS_START)
cj = s.find(CSS_END)
if ci < 0 or cj < 0 or cj < ci:
    print('FATAL: css boundaries not found', ci, cj)
    sys.exit(1)
block = CSS_START + "\n" + read(CSS).rstrip('\n') + "\n" + CSS_END
s = s[:ci] + block + s[cj + len(CSS_END):]

# ---- CSS: ردیف‌های افقیِ کشیدنی ----
H_CSS_START = "    /* ==== HSCROLL CSS START ==== */"
H_CSS_END = "    /* ==== HSCROLL CSS END ==== */"
s, n = splice(s, H_CSS_START, H_CSS_END, read(HCSS), 'hscroll css')

# ---- JS: کشیدنِ ردیف‌های افقی با ماوس ----
H_JS_START = "      // ==== HSCROLL JS START ===="
H_JS_END = "      // ==== HSCROLL JS END ===="
s, m = splice(s, H_JS_START, H_JS_END, read(HJS), 'hscroll js')

io.open(IDX, 'w', encoding='utf-8').write(s)
print('core synced -> index.html (%d chars js, %d chars css, %d chars hscroll-js, %d chars hscroll-css)'
      % (len(read(CORE)), len(read(CSS)), n, m))
