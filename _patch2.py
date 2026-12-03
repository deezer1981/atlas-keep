#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ادغام موتور المان‌های استوری (ویرایش مستقیم المان‌های واقعی قالب) در index.html"""
import io, os, re, sys

BASE = '/home/user/atlas/atlas-keep-main'
IDX = os.path.join(BASE, 'index.html')
CORE = os.path.join(BASE, '_el_core.js')

s = io.open(IDX, encoding='utf-8').read()
core = io.open(CORE, encoding='utf-8').read()

problems = []

def rep(old, new, n=1, tag=''):
    global s
    cnt = s.count(old)
    if cnt != n:
        problems.append('ANCHOR MISMATCH [%s]: expected %d got %d :: %r' % (tag, n, cnt, old[:90]))
        return False
    s = s.replace(old, new, n)
    return True

# ---------------------------------------------------------------- 1) core
START = "      // =====================================================================\n      //  المان\u200cهای قابل ویرایش استوری"
END = "      function storyFileName(ext) {"
i = s.find(START)
j = s.find(END)
if i < 0 or j < 0 or j < i:
    print('FATAL: element section boundaries not found', i, j)
    sys.exit(1)
s = s[:i] + core.rstrip('\n') + '\n\n' + s[j:]
print('core installed: removed %d chars, inserted %d chars' % (j - i, len(core)))

# ---------------------------------------------------------------- 2) render
old_render = """      function renderStoryCanvas(animTimeMs, customCtx, outW, outH) {
        if (!storyCard) return;
        const ctx = customCtx || $('storyCanvas').getContext('2d');
        stElBegin(getStoryLayout());
        stFieldCtx = stBuildFieldMap(storyCard);
        const undo = stInstallFieldScale(ctx);
        let out;
        try {
          out = renderStoryCanvasInner(animTimeMs, customCtx, outW, outH);
        } finally {
          undo();
          stFieldCtx = null;
        }
        if (!customCtx) syncStoryOverlay();
        return out;
      }"""
new_render = """      function renderStoryCanvas(animTimeMs, customCtx, outW, outH) {
        if (!storyCard) return;
        const ctx = customCtx || $('storyCanvas').getContext('2d');
        stElBegin(getStoryLayout());
        stFieldCtx = stBuildFieldMap(storyCard);
        const undo = stInstallFieldScale(ctx);
        const savedMode = stElMode, savedStack = stElStack, savedRec = stElRec, savedCtx = storyElCtx;
        let out;
        try {
          // مرحلهٔ اندازه‌گیری: محدودهٔ واقعیِ هر المان روی همان بوم حساب می\u200cشود
          try { stElMeasure(); } catch (err) { console.warn(err); }
          stElMode = 'draw'; stElStack = []; stElRec = null; storyElCtx = ctx;
          out = renderStoryCanvasInner(animTimeMs, customCtx, outW, outH);
        } finally {
          undo();
          stFieldCtx = null;
          stElMode = savedMode; stElStack = savedStack; stElRec = savedRec; storyElCtx = savedCtx;
        }
        stElCollectRects();
        if (!customCtx) syncStoryOverlay();
        return out;
      }"""
rep(old_render, new_render, 1, 'renderStoryCanvas')

# ---------------------------------------------------------------- 3) prefs
rep("        storyEditMode: false,    // ویرایشگر کلاژی المان\u200cها روشن است؟",
    "        storyGuides: true,       // نمایش راهنمای جابه\u200cجایی المان\u200cها روی بوم", 1, 'prefs')
rep("          if (prefs.storyEditMode && e.target.closest('#stOverlay')) return;",
    "          if (e.target.closest('#stOverlay')) return;", 1, 'guard')

# ================================================================= LEGACY
# --- پس\u200cزمینه
rep("""        // ---- Background ----
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, th.bg1);
        bgGrad.addColorStop(1, th.bg2);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        if (layout === 'glass' && storyPhotos.length > 0) {
          // Full-bleed hero photo in upper 66% fading into background (with gentle Ken Burns!)
          const heroPhotoH = 1336;""",
"""        // ---- Background ----
        stElEnter('__bg');
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, th.bg1);
        bgGrad.addColorStop(1, th.bg2);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
        stElExit();

        if (layout === 'glass' && storyPhotos.length > 0) {
          stElEnter('photo');
          // Full-bleed hero photo in upper 66% fading into background (with gentle Ken Burns!)
          const heroPhotoH = 1336;""", 1, 'bg-gradient')

rep("""              ctx.beginPath(); ctx.arc(mx, my, m.r, 0, Math.PI * 2); ctx.fill();
            });
            ctx.restore();
          }
        } else {
          const orbDx = anim ? Math.sin(anim.t * 0.38) * 38 : 0;""",
"""              ctx.beginPath(); ctx.arc(mx, my, m.r, 0, Math.PI * 2); ctx.fill();
            });
            ctx.restore();
          }
          stElExit();
        } else {
          stElEnter('__bg');
          const orbDx = anim ? Math.sin(anim.t * 0.38) * 38 : 0;""", 1, 'bg-glass-end')

rep("""            ctx.fillStyle = th.accent;
            ctx.beginPath(); ctx.arc(mx, my, m.r, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
        }

        // ---- Magazine Outer Frame ----""",
"""            ctx.fillStyle = th.accent;
            ctx.beginPath(); ctx.arc(mx, my, m.r, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
          stElExit();
        }
        stElDrawFullBleed(ctx, W, H, th, anim);

        // ---- Magazine Outer Frame ----""", 1, 'bg-orbs-end')

# --- هدر
rep("""        // ---- Header ----
        if (layout === 'glass' && storyPhotos.length > 0) {
          // Dark overlay compatible header colors
          const hdrTh = { ...th, isLight: false, text: '#ffffff', muted: '#e2e8f0', pillBg: 'rgba(0,0,0,0.45)', cardBd: 'rgba(255,255,255,0.35)' };
          drawStoryHeaderBar(ctx, W, padX, 74, hdrTh, isRent, c.code, showCode, badgeText, false, anim);
        } else {
          drawStoryHeaderBar(ctx, W, padX, 74, th, isRent, c.code, showCode, badgeText, storyPhotos.length === 0 || layout === 'magazine', anim);
        }""",
"""        // ---- Header ----
        stElEnter('header');
        if (layout === 'glass' && storyPhotos.length > 0) {
          // Dark overlay compatible header colors
          const hdrTh = { ...th, isLight: false, text: '#ffffff', muted: '#e2e8f0', pillBg: 'rgba(0,0,0,0.45)', cardBd: 'rgba(255,255,255,0.35)' };
          drawStoryHeaderBar(ctx, W, padX, 74, hdrTh, isRent, c.code, showCode, badgeText, false, anim);
        } else {
          drawStoryHeaderBar(ctx, W, padX, 74, th, isRent, c.code, showCode, badgeText, storyPhotos.length === 0 || layout === 'magazine', anim);
        }
        stElExit();""", 1, 'header')

# --- LUXURY: عکس + برچسب
rep("""          if (storyPhotos.length > 0) {
            const pH = isVeryLongDesc ? 348 : (isLongDesc ? 396 : 474);
            drawPhotoStage(ctx, storyPhotos, padX, curY, innerW, pH, 34, th.cardBd, badgeText, th, anim);
            curY += pH + 18;
          } else {""",
"""          if (storyPhotos.length > 0) {
            const pH = isVeryLongDesc ? 348 : (isLongDesc ? 396 : 474);
            stElEnter('photo');
            drawPhotoStage(ctx, storyPhotos, padX, curY, innerW, pH, 34, th.cardBd, '', th, anim, true);
            stElExit();
            stElEnter('badge');
            if (badgeText) {
              ctx.font = storyFont('bold', 28);
              const bw = Math.min(380, Math.max(150, ctx.measureText(badgeText).width + 52));
              drawStoryBadgeChip(ctx, { x: padX + innerW - bw - 22, y: curY + 22, w: bw, h: 56 }, badgeText, th, anim);
            }
            stElExit();
            curY += pH + 18;
          } else {""", 1, 'luxury-photo')

# --- LUXURY: هیرو بدون عکس (برچسب/تیتر/آدرس)
rep("""              const heroCx = W / 2;
              const heroInnerW = innerW - 80;
              ctx.fillStyle = th.accent;
              drawFitText(ctx, badgeText ? `\u2605 ${badgeText}` : (isRent ? '\u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0648\u06cc\u0698\u0647 \u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0648\u06cc\u0698\u0647 \u0633\u0631\u0645\u0627\u06cc\u0647\u200c\u06af\u0630\u0627\u0631\u06cc \u0648 \u0633\u06a9\u0648\u0646\u062a'), heroCx, curY + 44, heroInnerW, 26, 18, 'bold', 'center');

              ctx.fillStyle = th.text;
              if (tLines.length > 1) {
                ctx.font = storyFont('bold', 46);
                ctx.textAlign = 'center';
                tLines.forEach((ln, li) => ctx.fillText(ln, heroCx, curY + 100 + li * 52));
              } else {
                drawFitText(ctx, titleTxt, heroCx, curY + 110, heroInnerW, 56, 36, 'bold', 'center');
              }

              const addrY = curY + heroH - 34;
              let hFs = 30;
              ctx.font = storyFont('600', hFs);
              while (hFs > 20 && ctx.measureText(safeAddr).width > heroInnerW - 46) { hFs -= 1; ctx.font = storyFont('600', hFs); }
              const hw = ctx.measureText(safeAddr).width;
              const hgL = heroCx - (28 + 12 + hw) / 2;
              drawStoryIcon(ctx, 'pin', hgL + 14, addrY, 28, th.accent);
              ctx.fillStyle = th.muted;
              ctx.textAlign = 'right';
              ctx.fillText(safeAddr, hgL + 28 + 12 + hw, addrY);""",
"""              const heroCx = W / 2;
              const heroInnerW = innerW - 80;
              stElEnter('badge');
              ctx.fillStyle = th.accent;
              drawFitText(ctx, badgeText ? `\u2605 ${badgeText}` : (isRent ? '\u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0648\u06cc\u0698\u0647 \u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0648\u06cc\u0698\u0647 \u0633\u0631\u0645\u0627\u06cc\u0647\u200c\u06af\u0630\u0627\u0631\u06cc \u0648 \u0633\u06a9\u0648\u0646\u062a'), heroCx, curY + 44, heroInnerW, 26, 18, 'bold', 'center');
              stElExit();

              stElEnter('title');
              ctx.fillStyle = th.text;
              if (tLines.length > 1) {
                ctx.font = storyFont('bold', 46);
                ctx.textAlign = 'center';
                tLines.forEach((ln, li) => ctx.fillText(ln, heroCx, curY + 100 + li * 52));
              } else {
                drawFitText(ctx, titleTxt, heroCx, curY + 110, heroInnerW, 56, 36, 'bold', 'center');
              }
              stElExit();

              stElEnter('address');
              const addrY = curY + heroH - 34;
              let hFs = 30;
              ctx.font = storyFont('600', hFs);
              while (hFs > 20 && ctx.measureText(safeAddr).width > heroInnerW - 46) { hFs -= 1; ctx.font = storyFont('600', hFs); }
              const hw = ctx.measureText(safeAddr).width;
              const hgL = heroCx - (28 + 12 + hw) / 2;
              drawStoryIcon(ctx, 'pin', hgL + 14, addrY, 28, th.accent);
              ctx.fillStyle = th.muted;
              ctx.textAlign = 'right';
              ctx.fillText(safeAddr, hgL + 28 + 12 + hw, addrY);
              stElExit();""", 1, 'luxury-hero')

# --- LUXURY: تیتر/آدرس داخل کارت
rep("""              let sy = titY + 4;
              const lCx = W / 2;
              const lInnerW = innerW - cp * 2;
              ctx.fillStyle = th.text;
              if (titleLinesL.length > 1) {
                ctx.font = storyFont('bold', 40);
                ctx.textAlign = 'center';
                titleLinesL.forEach((ln, li) => ctx.fillText(ln, lCx, sy + li * 48));
                sy += titleLinesL.length * 48 + 6;
              } else {
                drawFitText(ctx, titleTxt, lCx, sy + 4, lInnerW, 44, 30, 'bold', 'center');
                sy += 50;
              }
              sy += 16;   // extra gap between the headline and the address line
              let lAFs = 29;
              ctx.font = storyFont('600', lAFs);
              while (lAFs > 20 && ctx.measureText(safeAddr).width > lInnerW - 46) { lAFs -= 1; ctx.font = storyFont('600', lAFs); }
              const law = ctx.measureText(safeAddr).width;
              const lagL = lCx - (28 + 12 + law) / 2;
              drawStoryIcon(ctx, 'pin', lagL + 14, sy + 2, 28, th.accent);
              ctx.fillStyle = th.muted;
              ctx.textAlign = 'right';
              ctx.fillText(safeAddr, lagL + 28 + 12 + law, sy + 2);""",
"""              let sy = titY + 4;
              const lCx = W / 2;
              const lInnerW = innerW - cp * 2;
              stElEnter('title');
              ctx.fillStyle = th.text;
              if (titleLinesL.length > 1) {
                ctx.font = storyFont('bold', 40);
                ctx.textAlign = 'center';
                titleLinesL.forEach((ln, li) => ctx.fillText(ln, lCx, sy + li * 48));
                sy += titleLinesL.length * 48 + 6;
              } else {
                drawFitText(ctx, titleTxt, lCx, sy + 4, lInnerW, 44, 30, 'bold', 'center');
                sy += 50;
              }
              stElExit();
              sy += 16;   // extra gap between the headline and the address line
              stElEnter('address');
              let lAFs = 29;
              ctx.font = storyFont('600', lAFs);
              while (lAFs > 20 && ctx.measureText(safeAddr).width > lInnerW - 46) { lAFs -= 1; ctx.font = storyFont('600', lAFs); }
              const law = ctx.measureText(safeAddr).width;
              const lagL = lCx - (28 + 12 + law) / 2;
              drawStoryIcon(ctx, 'pin', lagL + 14, sy + 2, 28, th.accent);
              ctx.fillStyle = th.muted;
              ctx.textAlign = 'right';
              ctx.fillText(safeAddr, lagL + 28 + 12 + law, sy + 2);
              stElExit();""", 1, 'luxury-card-title')

# --- LUXURY: قیمت
rep("""          const pBoxY = iy;
          withSlide(ctx, animSeg(anim, 0.95, 0.62), 0, 24, W / 2, pBoxY + 95, 0.96, () => {
            drawPriceBox(ctx, padX + cp, pBoxY, innerW - cp * 2, th, isRent ? '\u0634\u0631\u0627\u06cc\u0637 \u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u0642\u06cc\u0645\u062a \u06a9\u0644 \u0645\u0644\u06a9', priceMain, priceSub, anim);
          });""",
"""          const pBoxY = iy;
          stElEnter('price');
          withSlide(ctx, animSeg(anim, 0.95, 0.62), 0, 24, W / 2, pBoxY + 95, 0.96, () => {
            drawPriceBox(ctx, padX + cp, pBoxY, innerW - cp * 2, th, isRent ? '\u0634\u0631\u0627\u06cc\u0637 \u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u0642\u06cc\u0645\u062a \u06a9\u0644 \u0645\u0644\u06a9', priceMain, priceSub, anim);
          });
          stElExit();""", 1, 'luxury-price')

# --- LUXURY: مشخصات
rep("""            let spIdx = 0;
            specRowsL.forEach((rowItems, rIdx) => {""",
"""            let spIdx = 0;
            stElEnter('specs');
            specRowsL.forEach((rowItems, rIdx) => {""", 1, 'luxury-specs-open')
rep("""            });
            iy += specRowsL.length * (lCellH + lGap) + 8;""",
"""            });
            stElExit();
            iy += specRowsL.length * (lCellH + lGap) + 8;""", 1, 'luxury-specs-close')

# --- LUXURY: نکتهٔ ویژه
rep("""          if (highlights && iy + 52 < cardY + cardH - 16) {
            const hlY = iy;
            withSlide(ctx, animSeg(anim, 1.75, 0.50), 0, 14, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX + cp, hlY, innerW - cp * 2, 50, 16);
              ctx.fillStyle = th.pillBg; ctx.fill();
              ctx.strokeStyle = th.pillBd; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = th.accent;
              drawFitText(ctx, `\u2605 ${highlights}`, W / 2, hlY + 26, innerW - cp * 2 - 28, 24, 18, 'bold', 'center');
            });
            iy += 62;
          }""",
"""          if (highlights && iy + 52 < cardY + cardH - 16) {
            const hlY = iy;
            stElEnter('highlight');
            withSlide(ctx, animSeg(anim, 1.75, 0.50), 0, 14, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX + cp, hlY, innerW - cp * 2, 50, 16);
              ctx.fillStyle = th.pillBg; ctx.fill();
              ctx.strokeStyle = th.pillBd; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = th.accent;
              drawFitText(ctx, `\u2605 ${highlights}`, W / 2, hlY + 26, innerW - cp * 2 - 28, 24, 18, 'bold', 'center');
            });
            stElExit();
            iy += 62;
          }""", 1, 'luxury-highlight')

# --- LUXURY: توضیحات
rep("""            withSlide(ctx, animSeg(anim, 1.95, 0.65), 0, 22, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX + cp, dTop, innerW - cp * 2, fitDescH, 22);""",
"""            stElEnter('desc');
            withSlide(ctx, animSeg(anim, 1.95, 0.65), 0, 22, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX + cp, dTop, innerW - cp * 2, fitDescH, 22);""", 1, 'luxury-desc-open')
rep("""              fitL.lines.forEach((ln, li) => {
                ctx.fillText(ln, W / 2, dLStart + li * fitL.lineHeight);
              });
            });
          }""",
"""              fitL.lines.forEach((ln, li) => {
                ctx.fillText(ln, W / 2, dLStart + li * fitL.lineHeight);
              });
            });
            stElExit();
          }""", 1, 'luxury-desc-close')

# ================================================================= GLASS
rep("""          if (storyPhotos.length > 1) {
            const tw = 152, thH = 114, tg = 14;
            storyPhotos.slice(1).forEach((p, idx) => {
              const tx = padX + idx * (tw + tg);
              withSlide(ctx, animSeg(anim, 0.35 + idx * 0.18, 0.55), 0, 18, tx + tw / 2, 180 + thH / 2, 0.94, () => {
                drawCoverImage(ctx, p.img, tx, 180, tw, thH, 20, anim ? 1 + 0.05 * clamp01(anim.t / anim.dur) : 1);
                roundRectPath(ctx, tx, 180, tw, thH, 20);
                ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.stroke();
              });
            });
          }""",
"""          if (storyPhotos.length > 1) {
            const tw = 152, thH = 114, tg = 14;
            stElEnter('__bg');
            storyPhotos.slice(1).forEach((p, idx) => {
              const tx = padX + idx * (tw + tg);
              withSlide(ctx, animSeg(anim, 0.35 + idx * 0.18, 0.55), 0, 18, tx + tw / 2, 180 + thH / 2, 0.94, () => {
                drawCoverImage(ctx, p.img, tx, 180, tw, thH, 20, anim ? 1 + 0.05 * clamp01(anim.t / anim.dur) : 1);
                roundRectPath(ctx, tx, 180, tw, thH, 20);
                ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.stroke();
              });
            });
            stElExit();
          }""", 1, 'glass-thumbs')

rep("""          if (badgeText && storyPhotos.length > 0) {
            ctx.font = storyFont('bold', 28);
            const bw = Math.min(360, Math.max(160, ctx.measureText(badgeText).width + 54));
            withSlide(ctx, animSeg(anim, 0.45, 0.48, 'dynamic'), 0, -12, W - padX - bw / 2, 213, 0.88, () => {
              roundRectPath(ctx, W - padX - bw, 184, bw, 58, 29);
              ctx.fillStyle = th.accent; ctx.fill();
              ctx.fillStyle = th.accentInk;
              drawFitText(ctx, badgeText, W - padX - bw / 2, 214, bw - 24, 28, 20, 'bold', 'center');
            });
          }""",
"""          if (badgeText && storyPhotos.length > 0) {
            ctx.font = storyFont('bold', 28);
            const bw = Math.min(360, Math.max(160, ctx.measureText(badgeText).width + 54));
            stElEnter('badge');
            withSlide(ctx, animSeg(anim, 0.45, 0.48, 'dynamic'), 0, -12, W - padX - bw / 2, 213, 0.88, () => {
              roundRectPath(ctx, W - padX - bw, 184, bw, 58, 29);
              ctx.fillStyle = th.accent; ctx.fill();
              ctx.fillStyle = th.accentInk;
              drawFitText(ctx, badgeText, W - padX - bw / 2, 214, bw - 24, 28, 20, 'bold', 'center');
            });
            stElExit();
          }""", 1, 'glass-badge')

rep("""            let ty = gyStart;
            if (storyPhotos.length === 0) {
              ctx.fillStyle = th.accent;
              drawFitText(ctx, badgeText ? `\u2605 ${badgeText}` : (isRent ? '\u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0648\u06cc\u0698\u0647 \u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0648\u06cc\u0698\u0647 \u0641\u0631\u0648\u0634'), W / 2, ty, innerW - gp * 2, 26, 18, 'bold', 'center');
              ty += 44;
            }
            const gCx = W / 2;
            const gInnerW = innerW - gp * 2;
            ctx.fillStyle = th.text;
            if (gTitleLines.length > 1) {
              ctx.font = storyFont('bold', 44);
              ctx.textAlign = 'center';
              gTitleLines.forEach((ln, li) => ctx.fillText(ln, gCx, ty + li * 50));
              ty += gTitleLines.length * 50 + 6;
            } else {
              drawFitText(ctx, titleTxt, gCx, ty + 4, gInnerW, 50, 32, 'bold', 'center');
              ty += 52;
            }
            ty += 16;   // extra gap between the headline and the address line
            let gAFs = 29;
            ctx.font = storyFont('600', gAFs);
            while (gAFs > 20 && ctx.measureText(safeAddr).width > gInnerW - 46) { gAFs -= 1; ctx.font = storyFont('600', gAFs); }
            const gaw = ctx.measureText(safeAddr).width;
            const gagL = gCx - (28 + 12 + gaw) / 2;
            drawStoryIcon(ctx, 'pin', gagL + 14, ty, 28, th.accent);
            ctx.fillStyle = th.muted;
            ctx.textAlign = 'right';
            ctx.fillText(safeAddr, gagL + 28 + 12 + gaw, ty);""",
"""            let ty = gyStart;
            if (storyPhotos.length === 0) {
              stElEnter('badge');
              ctx.fillStyle = th.accent;
              drawFitText(ctx, badgeText ? `\u2605 ${badgeText}` : (isRent ? '\u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0648\u06cc\u0698\u0647 \u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u067e\u06cc\u0634\u0646\u0647\u0627\u062f \u0648\u06cc\u0698\u0647 \u0641\u0631\u0648\u0634'), W / 2, ty, innerW - gp * 2, 26, 18, 'bold', 'center');
              stElExit();
              ty += 44;
            }
            const gCx = W / 2;
            const gInnerW = innerW - gp * 2;
            stElEnter('title');
            ctx.fillStyle = th.text;
            if (gTitleLines.length > 1) {
              ctx.font = storyFont('bold', 44);
              ctx.textAlign = 'center';
              gTitleLines.forEach((ln, li) => ctx.fillText(ln, gCx, ty + li * 50));
              ty += gTitleLines.length * 50 + 6;
            } else {
              drawFitText(ctx, titleTxt, gCx, ty + 4, gInnerW, 50, 32, 'bold', 'center');
              ty += 52;
            }
            stElExit();
            ty += 16;   // extra gap between the headline and the address line
            stElEnter('address');
            let gAFs = 29;
            ctx.font = storyFont('600', gAFs);
            while (gAFs > 20 && ctx.measureText(safeAddr).width > gInnerW - 46) { gAFs -= 1; ctx.font = storyFont('600', gAFs); }
            const gaw = ctx.measureText(safeAddr).width;
            const gagL = gCx - (28 + 12 + gaw) / 2;
            drawStoryIcon(ctx, 'pin', gagL + 14, ty, 28, th.accent);
            ctx.fillStyle = th.muted;
            ctx.textAlign = 'right';
            ctx.fillText(safeAddr, gagL + 28 + 12 + gaw, ty);
            stElExit();""", 1, 'glass-panel-title')

rep("""          const gpY = gy;
          withSlide(ctx, animSeg(anim, 0.95, 0.62), 0, 24, W / 2, gpY + 95, 0.96, () => {
            drawPriceBox(ctx, padX + gp, gpY, innerW - gp * 2, th, isRent ? '\u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u0642\u06cc\u0645\u062a \u06a9\u0644 \u0645\u0644\u06a9', priceMain, priceSub, anim);
          });""",
"""          const gpY = gy;
          stElEnter('price');
          withSlide(ctx, animSeg(anim, 0.95, 0.62), 0, 24, W / 2, gpY + 95, 0.96, () => {
            drawPriceBox(ctx, padX + gp, gpY, innerW - gp * 2, th, isRent ? '\u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u0642\u06cc\u0645\u062a \u06a9\u0644 \u0645\u0644\u06a9', priceMain, priceSub, anim);
          });
          stElExit();""", 1, 'glass-price')

rep("""            let spIdx = 0;
            specRowsG.forEach((rowItems, rIdx) => {""",
"""            let spIdx = 0;
            stElEnter('specs');
            specRowsG.forEach((rowItems, rIdx) => {""", 1, 'glass-specs-open')
rep("""            });
            gy += specRowsG.length * (gCellH + gGap) + 8;""",
"""            });
            stElExit();
            gy += specRowsG.length * (gCellH + gGap) + 8;""", 1, 'glass-specs-close')

rep("""          if (highlights && gy + 48 < pTopFinal + panelH - 18) {
            const ghlY = gy;
            withSlide(ctx, animSeg(anim, 1.75, 0.50), 0, 14, undefined, undefined, undefined, () => {
              ctx.fillStyle = th.accent;
              drawFitText(ctx, `\u2605 ${highlights}`, W / 2, ghlY + 18, innerW - gp * 2, 24, 18, 'bold', 'center');
            });
            gy += 46;
          }""",
"""          if (highlights && gy + 48 < pTopFinal + panelH - 18) {
            const ghlY = gy;
            stElEnter('highlight');
            withSlide(ctx, animSeg(anim, 1.75, 0.50), 0, 14, undefined, undefined, undefined, () => {
              ctx.fillStyle = th.accent;
              drawFitText(ctx, `\u2605 ${highlights}`, W / 2, ghlY + 18, innerW - gp * 2, 24, 18, 'bold', 'center');
            });
            stElExit();
            gy += 46;
          }""", 1, 'glass-highlight')

rep("""            withSlide(ctx, animSeg(anim, 1.95, 0.65), 0, 22, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX + gp, gDTop, innerW - gp * 2, fitGH, 20);""",
"""            stElEnter('desc');
            withSlide(ctx, animSeg(anim, 1.95, 0.65), 0, 22, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX + gp, gDTop, innerW - gp * 2, fitGH, 20);""", 1, 'glass-desc-open')
rep("""              fitG.lines.forEach((ln, li) => ctx.fillText(ln, W / 2, startY + li * fitG.lineHeight));
            });
          }""",
"""              fitG.lines.forEach((ln, li) => ctx.fillText(ln, W / 2, startY + li * fitG.lineHeight));
            });
            stElExit();
          }""", 1, 'glass-desc-close')

# ================================================================= MAGAZINE
rep("""            let my = mTitleTop;
            const mCx = W / 2;
            ctx.fillStyle = th.text;
            ctx.textAlign = 'center';
            if (mTitleLines.length > 1) {
              ctx.font = storyFont('bold', 46);
              mTitleLines.forEach((ln, li) => {
                ctx.fillText(ln, mCx, my + 20 + li * 50);
              });
              my += mTitleLines.length * 50 + 8;
            } else {
              drawFitText(ctx, titleTxt, mCx, my + 22, innerW, 54, 34, 'bold', 'center');
              my += 62;
            }
            my += 16;   // extra gap between the headline and the address line
            let mAFs = 31;
            ctx.font = storyFont('600', mAFs);
            while (mAFs > 20 && ctx.measureText(safeAddr).width > innerW - 50) { mAFs -= 1; ctx.font = storyFont('600', mAFs); }
            const maw = ctx.measureText(safeAddr).width;
            const magL = mCx - (30 + 12 + maw) / 2;
            drawStoryIcon(ctx, 'pin', magL + 15, my + 4, 30, th.accent);
            ctx.fillStyle = th.muted;
            ctx.textAlign = 'right';
            ctx.fillText(safeAddr, magL + 30 + 12 + maw, my + 4);""",
"""            let my = mTitleTop;
            const mCx = W / 2;
            stElEnter('title');
            ctx.fillStyle = th.text;
            ctx.textAlign = 'center';
            if (mTitleLines.length > 1) {
              ctx.font = storyFont('bold', 46);
              mTitleLines.forEach((ln, li) => {
                ctx.fillText(ln, mCx, my + 20 + li * 50);
              });
              my += mTitleLines.length * 50 + 8;
            } else {
              drawFitText(ctx, titleTxt, mCx, my + 22, innerW, 54, 34, 'bold', 'center');
              my += 62;
            }
            stElExit();
            my += 16;   // extra gap between the headline and the address line
            stElEnter('address');
            let mAFs = 31;
            ctx.font = storyFont('600', mAFs);
            while (mAFs > 20 && ctx.measureText(safeAddr).width > innerW - 50) { mAFs -= 1; ctx.font = storyFont('600', mAFs); }
            const maw = ctx.measureText(safeAddr).width;
            const magL = mCx - (30 + 12 + maw) / 2;
            drawStoryIcon(ctx, 'pin', magL + 15, my + 4, 30, th.accent);
            ctx.fillStyle = th.muted;
            ctx.textAlign = 'right';
            ctx.fillText(safeAddr, magL + 30 + 12 + maw, my + 4);
            stElExit();""", 1, 'magazine-title')

rep("""          if (storyPhotos.length > 0) {
            const mPH = isVeryLongDescM ? 330 : (isLongDescM ? 372 : 452);
            drawPhotoStage(ctx, storyPhotos, padX, curY, innerW, mPH, 22, th.cardBd, badgeText, th, anim);
            curY += mPH + 18;
          }""",
"""          if (storyPhotos.length > 0) {
            const mPH = isVeryLongDescM ? 330 : (isLongDescM ? 372 : 452);
            stElEnter('photo');
            drawPhotoStage(ctx, storyPhotos, padX, curY, innerW, mPH, 22, th.cardBd, '', th, anim, true);
            stElExit();
            stElEnter('badge');
            if (badgeText) {
              ctx.font = storyFont('bold', 28);
              const bw = Math.min(380, Math.max(150, ctx.measureText(badgeText).width + 52));
              drawStoryBadgeChip(ctx, { x: padX + innerW - bw - 22, y: curY + 22, w: bw, h: 56 }, badgeText, th, anim);
            }
            stElExit();
            curY += mPH + 18;
          }""", 1, 'magazine-photo')

rep("""          const mpY = curY;
          withSlide(ctx, animSeg(anim, 0.90, 0.62), 0, 24, W / 2, mpY + 95, 0.96, () => {
            drawPriceBox(ctx, padX, mpY, innerW, th, isRent ? '\u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u0627\u0631\u0632\u0634 \u06a9\u0644 \u0645\u0644\u06a9', priceMain, priceSub, anim);
          });""",
"""          const mpY = curY;
          stElEnter('price');
          withSlide(ctx, animSeg(anim, 0.90, 0.62), 0, 24, W / 2, mpY + 95, 0.96, () => {
            drawPriceBox(ctx, padX, mpY, innerW, th, isRent ? '\u0631\u0647\u0646 \u0648 \u0627\u062c\u0627\u0631\u0647' : '\u0627\u0631\u0632\u0634 \u06a9\u0644 \u0645\u0644\u06a9', priceMain, priceSub, anim);
          });
          stElExit();""", 1, 'magazine-price')

rep("""              let spIdx = 0;
              specRowsM.forEach((rowItems, rIdx) => {""",
"""              let spIdx = 0;
              stElEnter('specs');
              specRowsM.forEach((rowItems, rIdx) => {""", 1, 'magazine-specs-open')
rep("""              });
              curY += tblH + 18;""",
"""              });
              stElExit();
              curY += tblH + 18;""", 1, 'magazine-specs-close')

rep("""          if (highlights && curY + 52 < footerTop - 18) {
            const mhlY = curY;
            withSlide(ctx, animSeg(anim, 1.75, 0.50), 0, 14, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX, mhlY, innerW, 48, 16);
              ctx.fillStyle = th.pillBg; ctx.fill();
              ctx.strokeStyle = th.pillBd; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = th.accent;
              drawFitText(ctx, highlights, W / 2, mhlY + 25, innerW - 32, 24, 18, 'bold', 'center');
            });
            curY += 60;
          }""",
"""          if (highlights && curY + 52 < footerTop - 18) {
            const mhlY = curY;
            stElEnter('highlight');
            withSlide(ctx, animSeg(anim, 1.75, 0.50), 0, 14, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX, mhlY, innerW, 48, 16);
              ctx.fillStyle = th.pillBg; ctx.fill();
              ctx.strokeStyle = th.pillBd; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = th.accent;
              drawFitText(ctx, highlights, W / 2, mhlY + 25, innerW - 32, 24, 18, 'bold', 'center');
            });
            stElExit();
            curY += 60;
          }""", 1, 'magazine-highlight')

rep("""            withSlide(ctx, animSeg(anim, 1.95, 0.65), 0, 22, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX, descTop, innerW, fitDescH, 22);""",
"""            stElEnter('desc');
            withSlide(ctx, animSeg(anim, 1.95, 0.65), 0, 22, undefined, undefined, undefined, () => {
              roundRectPath(ctx, padX, descTop, innerW, fitDescH, 22);""", 1, 'magazine-desc-open')
rep("""              fitM.lines.forEach((ln, li) => {
                ctx.fillText(ln, W / 2, descTop + 56 + li * fitM.lineHeight);
              });
            });
          }""",
"""              fitM.lines.forEach((ln, li) => {
                ctx.fillText(ln, W / 2, descTop + 56 + li * fitM.lineHeight);
              });
            });
            stElExit();
          }""", 1, 'magazine-desc-close')

# --- فوتر مشترک
rep("""        // ---- Bottom Agency Dock ----
        drawStoryFooterBar(ctx, W, padX, innerW, footerTop, th, anim);""",
"""        // ---- Bottom Agency Dock ----
        stElEnter('footer');
        drawStoryFooterBar(ctx, W, padX, innerW, footerTop, th, anim);
        stElExit();""", 1, 'legacy-footer')

if problems:
    print('\n=== PROBLEMS (%d) ===' % len(problems))
    for p in problems:
        print(p)
    sys.exit(2)

io.open(IDX, 'w', encoding='utf-8').write(s)
print('legacy markers applied OK; file size', len(s))
