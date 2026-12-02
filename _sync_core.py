#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""همگام‌سازی _el_core.js داخل index.html (بدون دست‌زدن به بقیهٔ فایل)"""
import io, os, sys

BASE = '/home/user/atlas/atlas-keep-main'
IDX = os.path.join(BASE, 'index.html')
CORE = os.path.join(BASE, '_el_core.js')

s = io.open(IDX, encoding='utf-8').read()
core = io.open(CORE, encoding='utf-8').read()

START = "      // =====================================================================\n      //  \u0645\u0648\u062a\u0648\u0631 \u0627\u0644\u0645\u0627\u0646\u200c\u0647\u0627\u06cc \u0627\u0633\u062a\u0648\u0631\u06cc"
END = "      function storyFileName(ext) {"
i = s.find(START)
j = s.find(END)
if i < 0 or j < 0 or j < i:
    print('FATAL: core boundaries not found', i, j)
    sys.exit(1)
s = s[:i] + core.rstrip('\n') + '\n\n' + s[j:]
io.open(IDX, 'w', encoding='utf-8').write(s)
print('core synced -> index.html (%d chars)' % len(core))
