#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""نشانه‌گذاری المان‌ها در چهار قالب V2 (gallery / poster / cinema / grid)"""
import io, os, sys

IDX = '/home/user/atlas/atlas-keep-main/index.html'
s = io.open(IDX, encoding='utf-8').read()
problems = []

def rep(old, new, n=1, tag=''):
    global s
    cnt = s.count(old)
    if cnt != n:
        problems.append('ANCHOR MISMATCH [%s]: expected %d got %d :: %r' % (tag, n, cnt, old[:100]))
        return False
    s = s.replace(old, new, n)
    return True

# ============================================================== GALLERY
rep("""          const padX = 84, innerW = W - padX * 2, rx = W - padX, footerTop = 1676;
          ctx.fillStyle = th.bg1; ctx.fillRect(0, 0, W, H);
          // top hairline brand row""",
"""          const padX = 84, innerW = W - padX * 2, rx = W - padX, footerTop = 1676;
          stElEnter('__bg');
          ctx.fillStyle = th.bg1; ctx.fillRect(0, 0, W, H);
          stElExit();
          stElDrawFullBleed(ctx, W, H, th, anim);
          // top hairline brand row""", 1, 'gal-bg')

rep("""          v2In(ctx, anim, 0, 0.55, 0, -18, () => {
            v2Brand(ctx, env, rx, 112, { logo: true, size: 34, color: th.text, sub: true, subColor: th.muted });
            const dl = v2DealLabel(env);
            ctx.textAlign = 'left'; ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 26);
            if (dl) ctx.fillText(dl, padX, 100);
            if (showCode && c.code) { ctx.fillStyle = th.muted; ctx.font = storyFont('600', 22); ctx.fillText(`کد ${toFaDigits(c.code)}`, padX, 134); }
            v2Line(ctx, padX, rx, 176, th.text, 1.5, 0.28);
          });""",
"""          stElEnter('header');
          v2In(ctx, anim, 0, 0.55, 0, -18, () => {
            v2Brand(ctx, env, rx, 112, { logo: true, size: 34, color: th.text, sub: true, subColor: th.muted });
            const dl = v2DealLabel(env);
            ctx.textAlign = 'left'; ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 26);
            if (dl) ctx.fillText(dl, padX, 100);
            if (showCode && c.code) { ctx.fillStyle = th.muted; ctx.font = storyFont('600', 22); ctx.fillText(`کد ${toFaDigits(c.code)}`, padX, 134); }
            v2Line(ctx, padX, rx, 176, th.text, 1.5, 0.28);
          });
          stElExit();""", 1, 'gal-header')

rep("""          if (photoN) {
            const mat = 18, g = 12;
            const thumbH = photoN > 1 ? 168 : 0;
            const mainH = photoH - (thumbH ? thumbH + g : 0);
            v2In(ctx, anim, 0.15, 0.75, 0, 30, () => {""",
"""          if (photoN) {
            const mat = 18, g = 12;
            const thumbH = photoN > 1 ? 168 : 0;
            const mainH = photoH - (thumbH ? thumbH + g : 0);
            let gBadge = null;
            stElEnter('photo');
            v2In(ctx, anim, 0.15, 0.75, 0, 30, () => {""", 1, 'gal-photo-open')

rep("""              if (badgeText) {
                ctx.font = storyFont('bold', 26);
                const bw = Math.min(360, ctx.measureText(badgeText).width + 44);
                ctx.fillStyle = th.accent; ctx.fillRect(ix, iy + 22, bw, 52);
                ctx.fillStyle = th.accentInk;
                drawFitText(ctx, badgeText, ix + bw / 2, iy + 49, bw - 24, 26, 18, 'bold', 'center');
              }
            });
            y += photoH + mat * 2 + 14;
            v2In(ctx, anim, 0.5, 0.55, 0, 14, () => {
              v2Pin(ctx, safeAddr, rx, y + 22, innerW, 27, th.muted, th.accent);
            });
            y += capH - 10;""",
"""              if (badgeText) {
                ctx.font = storyFont('bold', 26);
                const bw = Math.min(360, ctx.measureText(badgeText).width + 44);
                gBadge = { x: ix, y: iy + 22, w: bw };
              }
            });
            stElExit();
            stElEnter('badge');
            if (badgeText && gBadge) {
              v2In(ctx, anim, 0.32, 0.62, 0, 14, () => {
                ctx.font = storyFont('bold', 26);
                const bw = gBadge.w;
                ctx.fillStyle = th.accent; ctx.fillRect(gBadge.x, gBadge.y, bw, 52);
                ctx.fillStyle = th.accentInk;
                drawFitText(ctx, badgeText, gBadge.x + bw / 2, gBadge.y + 27, bw - 24, 26, 18, 'bold', 'center');
              });
            }
            stElExit();
            y += photoH + mat * 2 + 14;
            stElEnter('address');
            v2In(ctx, anim, 0.5, 0.55, 0, 14, () => {
              v2Pin(ctx, safeAddr, rx, y + 22, innerW, 27, th.muted, th.accent);
            });
            stElExit();
            y += capH - 10;""", 1, 'gal-photo-close')

rep("""          v2In(ctx, anim, 0.55, 0.6, 40, 0, () => {
            if (!photoN) { v2Pin(ctx, safeAddr, rx, y + 18, innerW, 28, th.muted, th.accent); }
            ctx.fillStyle = th.text; ctx.textAlign = 'center';
            const ty = y + (photoN ? 14 : 70);
            ctx.font = storyFont('bold', tLines.length > 1 ? 58 : 66);
            tLines.forEach((ln, i) => ctx.fillText(ln, W / 2, ty + 34 + i * 74));
          });""",
"""          v2In(ctx, anim, 0.55, 0.6, 40, 0, () => {
            if (!photoN) {
              stElEnter('address');
              v2Pin(ctx, safeAddr, rx, y + 18, innerW, 28, th.muted, th.accent);
              stElExit();
            }
            stElEnter('title');
            ctx.fillStyle = th.text; ctx.textAlign = 'center';
            const ty = y + (photoN ? 14 : 70);
            ctx.font = storyFont('bold', tLines.length > 1 ? 58 : 66);
            tLines.forEach((ln, i) => ctx.fillText(ln, W / 2, ty + 34 + i * 74));
            stElExit();
          });""", 1, 'gal-title')

rep("""          v2In(ctx, anim, 0.85, 0.65, 0, 22, () => {
            v2Line(ctx, padX, rx, y, th.text, 1.5, 0.28);
            ctx.fillStyle = th.muted; ctx.font = storyFont('600', 24); ctx.textAlign = 'center';
            ctx.fillText(isRent ? 'شرایط رهن و اجاره' : 'قیمت کل ملک', W / 2, y + 40);
            v2PriceLine(ctx, env, rx, y + 108, innerW, 92, 44, th.text, th.accent);
            if (priceSub) { ctx.fillStyle = th.muted; drawFitText(ctx, priceSub, W / 2, y + 172, innerW, 30, 20, '600', 'center'); }
            v2Line(ctx, padX, rx, y + priceH - 8, th.text, 1.5, 0.28);
          });""",
"""          stElEnter('price');
          v2In(ctx, anim, 0.85, 0.65, 0, 22, () => {
            v2Line(ctx, padX, rx, y, th.text, 1.5, 0.28);
            ctx.fillStyle = th.muted; ctx.font = storyFont('600', 24); ctx.textAlign = 'center';
            ctx.fillText(isRent ? 'شرایط رهن و اجاره' : 'قیمت کل ملک', W / 2, y + 40);
            v2PriceLine(ctx, env, rx, y + 108, innerW, 92, 44, th.text, th.accent);
            if (priceSub) { ctx.fillStyle = th.muted; drawFitText(ctx, priceSub, W / 2, y + 172, innerW, 30, 20, '600', 'center'); }
            v2Line(ctx, padX, rx, y + priceH - 8, th.text, 1.5, 0.28);
          });
          stElExit();""", 1, 'gal-price')

rep("""          if (rows) {
            const colGap = 56, colW = (innerW - colGap) / 2;
            specs.forEach((sp, i) => {""",
"""          if (rows) {
            const colGap = 56, colW = (innerW - colGap) / 2;
            stElEnter('specs');
            specs.forEach((sp, i) => {""", 1, 'gal-specs-open')
rep("""            });
            y += rows * rowH + 24;""",
"""            });
            stElExit();
            y += rows * rowH + 24;""", 1, 'gal-specs-close')

rep("""          if (highlights && y + hlH < footerTop - 20) {
            v2In(ctx, anim, 1.7, 0.5, 0, 12, () => {
              ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 27); ctx.textAlign = 'center';
              drawFitText(ctx, `— ${highlights} —`, W / 2, y + 26, innerW, 27, 18, 'bold', 'center');
            });
            y += hlH;
          }""",
"""          if (highlights && y + hlH < footerTop - 20) {
            stElEnter('highlight');
            v2In(ctx, anim, 1.7, 0.5, 0, 12, () => {
              ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 27); ctx.textAlign = 'center';
              drawFitText(ctx, `— ${highlights} —`, W / 2, y + 26, innerW, 27, 18, 'bold', 'center');
            });
            stElExit();
            y += hlH;
          }""", 1, 'gal-highlight')

rep("""          if (descText && descRoom > 64) {
            v2In(ctx, anim, 1.9, 0.6, 0, 16, () => {
              roundRectPath(ctx, W / 2 - 28, y + 6, 56, 4, 2);
              ctx.fillStyle = th.accent; ctx.fill();
              v2Para(ctx, env, descText, rx, y + 22, innerW, descRoom - 26, 28, 18, th.text);
            });
          }""",
"""          if (descText && descRoom > 64) {
            stElEnter('desc');
            v2In(ctx, anim, 1.9, 0.6, 0, 16, () => {
              roundRectPath(ctx, W / 2 - 28, y + 6, 56, 4, 2);
              ctx.fillStyle = th.accent; ctx.fill();
              v2Para(ctx, env, descText, rx, y + 22, innerW, descRoom - 26, 28, 18, th.text);
            });
            stElExit();
          }""", 1, 'gal-desc')

rep("""          v2Line(ctx, padX, rx, footerTop - 6, th.text, 1.5, 0.28);
          v2Contact(ctx, env, footerTop + 4, { style: 'line', fg: th.text, sub: th.muted, accent: th.accent, btnBg: th.accent, btnInk: th.accentInk });""",
"""          v2Line(ctx, padX, rx, footerTop - 6, th.text, 1.5, 0.28);
          stElEnter('footer');
          v2Contact(ctx, env, footerTop + 4, { style: 'line', fg: th.text, sub: th.muted, accent: th.accent, btnBg: th.accent, btnInk: th.accentInk });
          stElExit();""", 1, 'gal-footer')

# ============================================================== POSTER
rep("""          const padX = 72, innerW = W - padX * 2, rx = W - padX, footerTop = 1676;
          ctx.fillStyle = th.bg1; ctx.fillRect(0, 0, W, H);
          ctx.font = storyFont('bold', 78);
          const tl0 = wrapRtlMultiLines(ctx, titleTxt, innerW, 2);
          const blockH = tl0.length > 1 ? 880 : 1000;   // 2-line titles need more room below the photo
          ctx.fillStyle = th.accent; ctx.fillRect(0, 0, W, blockH);
          // subtle tonal stripes on the colour field
          ctx.save();
          ctx.globalAlpha = 0.10; ctx.fillStyle = th.accentInk;
          const sh = anim ? Math.sin(anim.t * 0.5) * 8 : 0;
          for (let i = 0; i < 5; i++) ctx.fillRect(0, 150 + i * 190 + sh, W, 3);
          ctx.restore();""",
"""          const padX = 72, innerW = W - padX * 2, rx = W - padX, footerTop = 1676;
          stElEnter('__bg');
          ctx.fillStyle = th.bg1; ctx.fillRect(0, 0, W, H);
          ctx.font = storyFont('bold', 78);
          const tl0 = wrapRtlMultiLines(ctx, titleTxt, innerW, 2);
          const blockH = tl0.length > 1 ? 880 : 1000;   // 2-line titles need more room below the photo
          ctx.fillStyle = th.accent; ctx.fillRect(0, 0, W, blockH);
          // subtle tonal stripes on the colour field
          ctx.save();
          ctx.globalAlpha = 0.10; ctx.fillStyle = th.accentInk;
          const sh = anim ? Math.sin(anim.t * 0.5) * 8 : 0;
          for (let i = 0; i < 5; i++) ctx.fillRect(0, 150 + i * 190 + sh, W, 3);
          ctx.restore();
          stElExit();
          stElDrawFullBleed(ctx, W, H, th, anim);""", 1, 'pos-bg')

rep("""          v2In(ctx, anim, 0, 0.55, 0, -16, () => {
            v2Brand(ctx, env, rx, 96, { logo: false, size: 36, color: th.accentInk });
            const dl = v2DealLabel(env);
            ctx.textAlign = 'left'; ctx.fillStyle = th.accentInk; ctx.font = storyFont('bold', 28);
            if (dl) {
              const w = ctx.measureText(dl).width + 44;
              ctx.strokeStyle = th.accentInk; ctx.lineWidth = 2.5;
              roundRectPath(ctx, padX, 64, w, 56, 28); ctx.stroke();
              ctx.textAlign = 'center'; ctx.fillText(dl, padX + w / 2, 93);
            }
            if (showCode && c.code) { ctx.globalAlpha *= 0.75; ctx.textAlign = 'right'; ctx.font = storyFont('600', 22); ctx.fillText(`کد ${toFaDigits(c.code)}`, rx, 140); ctx.globalAlpha /= 0.75; }
          });""",
"""          stElEnter('header');
          v2In(ctx, anim, 0, 0.55, 0, -16, () => {
            v2Brand(ctx, env, rx, 96, { logo: false, size: 36, color: th.accentInk });
            const dl = v2DealLabel(env);
            ctx.textAlign = 'left'; ctx.fillStyle = th.accentInk; ctx.font = storyFont('bold', 28);
            if (dl) {
              const w = ctx.measureText(dl).width + 44;
              ctx.strokeStyle = th.accentInk; ctx.lineWidth = 2.5;
              roundRectPath(ctx, padX, 64, w, 56, 28); ctx.stroke();
              ctx.textAlign = 'center'; ctx.fillText(dl, padX + w / 2, 93);
            }
            if (showCode && c.code) { ctx.globalAlpha *= 0.75; ctx.textAlign = 'right'; ctx.font = storyFont('600', 22); ctx.fillText(`کد ${toFaDigits(c.code)}`, rx, 140); ctx.globalAlpha /= 0.75; }
          });
          stElExit();""", 1, 'pos-header')

rep("""          const ax = 150, aw = W - 300, ay = 190, ah = blockH - ay;
          v2In(ctx, anim, 0.15, 0.85, 0, 50, () => {""",
"""          const ax = 150, aw = W - 300, ay = 190, ah = blockH - ay;
          stElEnter('photo');
          v2In(ctx, anim, 0.15, 0.85, 0, 50, () => {""", 1, 'pos-photo-open')

rep("""          // extra photos as round stickers
          if (storyPhotos.length > 1) {""",
"""          stElExit();
          // extra photos as round stickers
          if (storyPhotos.length > 1) {""", 1, 'pos-photo-close')

rep("""          if (badgeText) {
            v2In(ctx, anim, 0.7, 0.5, 0, -10, () => {
              ctx.save();
              ctx.translate(ax + aw - 40, ay + 150); ctx.rotate(0.2);
              ctx.beginPath(); ctx.arc(0, 0, 104, 0, Math.PI * 2); ctx.fillStyle = th.bg1; ctx.fill();
              ctx.strokeStyle = th.accent; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
              ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
              ctx.fillStyle = th.text; ctx.textAlign = 'center';
              const bl = wrapRtlMultiLines(ctx, badgeText, 150, 3);
              ctx.font = storyFont('bold', bl.length > 2 ? 24 : 30);
              bl.forEach((ln, i) => ctx.fillText(ln, 0, (i - (bl.length - 1) / 2) * 38));
              ctx.restore();
            });
          }""",
"""          if (badgeText) {
            stElEnter('badge');
            v2In(ctx, anim, 0.7, 0.5, 0, -10, () => {
              ctx.save();
              ctx.translate(ax + aw - 40, ay + 150); ctx.rotate(0.2);
              ctx.beginPath(); ctx.arc(0, 0, 104, 0, Math.PI * 2); ctx.fillStyle = th.bg1; ctx.fill();
              ctx.strokeStyle = th.accent; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
              ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
              ctx.fillStyle = th.text; ctx.textAlign = 'center';
              const bl = wrapRtlMultiLines(ctx, badgeText, 150, 3);
              ctx.font = storyFont('bold', bl.length > 2 ? 24 : 30);
              bl.forEach((ln, i) => ctx.fillText(ln, 0, (i - (bl.length - 1) / 2) * 38));
              ctx.restore();
            });
            stElExit();
          }""", 1, 'pos-badge')

rep("""          v2In(ctx, anim, 0.6, 0.6, 44, 0, () => {
            ctx.fillStyle = th.text; ctx.textAlign = 'center';
            ctx.font = storyFont('bold', tl.length > 1 ? 70 : 82);
            tl.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 44 + i * 86));
          });
          y += tl.length * 86 + 12;
          v2In(ctx, anim, 0.75, 0.5, 0, 12, () => { v2Pin(ctx, safeAddr, rx, y + 14, innerW, 30, th.muted, th.accent); });""",
"""          stElEnter('title');
          v2In(ctx, anim, 0.6, 0.6, 44, 0, () => {
            ctx.fillStyle = th.text; ctx.textAlign = 'center';
            ctx.font = storyFont('bold', tl.length > 1 ? 70 : 82);
            tl.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 44 + i * 86));
          });
          stElExit();
          y += tl.length * 86 + 12;
          stElEnter('address');
          v2In(ctx, anim, 0.75, 0.5, 0, 12, () => { v2Pin(ctx, safeAddr, rx, y + 14, innerW, 30, th.muted, th.accent); });
          stElExit();""", 1, 'pos-title-address')

rep("""          v2In(ctx, anim, 0.95, 0.7, 0, 26, () => {
            ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 26); ctx.textAlign = 'center';
            ctx.fillText(isRent ? 'شرایط رهن و اجاره' : 'قیمت کل ملک', W / 2, y + 2);
            v2PriceLine(ctx, env, rx, y + 98, innerW, 132, 56, th.text, th.accent);
            if (priceSub) { ctx.fillStyle = th.muted; drawFitText(ctx, priceSub, W / 2, y + 170, innerW, 32, 20, 'bold', 'center'); }
          });""",
"""          stElEnter('price');
          v2In(ctx, anim, 0.95, 0.7, 0, 26, () => {
            ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 26); ctx.textAlign = 'center';
            ctx.fillText(isRent ? 'شرایط رهن و اجاره' : 'قیمت کل ملک', W / 2, y + 2);
            v2PriceLine(ctx, env, rx, y + 98, innerW, 132, 56, th.text, th.accent);
            if (priceSub) { ctx.fillStyle = th.muted; drawFitText(ctx, priceSub, W / 2, y + 170, innerW, 32, 20, 'bold', 'center'); }
          });
          stElExit();""", 1, 'pos-price')

rep("""          const rh = 104;
          shown.forEach((sp, i) => {""",
"""          const rh = 104;
          stElEnter('specs');
          shown.forEach((sp, i) => {""", 1, 'pos-specs-open')
rep("""          });
          y += shown.length ? Math.ceil(shown.length / per) * rh + 6 : 0;""",
"""          });
          stElExit();
          y += shown.length ? Math.ceil(shown.length / per) * rh + 6 : 0;""", 1, 'pos-specs-close')

rep("""          if (highlights && room > 50) {
            v2In(ctx, anim, 1.7, 0.5, 0, 12, () => { ctx.fillStyle = th.accent; drawFitText(ctx, `★ ${highlights}`, W / 2, y + 22, innerW, 27, 18, 'bold', 'center'); });
            y += 52;
          }""",
"""          if (highlights && room > 50) {
            stElEnter('highlight');
            v2In(ctx, anim, 1.7, 0.5, 0, 12, () => { ctx.fillStyle = th.accent; drawFitText(ctx, `★ ${highlights}`, W / 2, y + 22, innerW, 27, 18, 'bold', 'center'); });
            stElExit();
            y += 52;
          }""", 1, 'pos-highlight')

rep("""          if (descText && room2 > 70) {
            v2In(ctx, anim, 1.9, 0.6, 0, 16, () => { v2Para(ctx, env, descText, rx, y, innerW, room2, 28, 19, th.muted); });
          }""",
"""          if (descText && room2 > 70) {
            stElEnter('desc');
            v2In(ctx, anim, 1.9, 0.6, 0, 16, () => { v2Para(ctx, env, descText, rx, y, innerW, room2, 28, 19, th.muted); });
            stElExit();
          }""", 1, 'pos-desc')

rep("""          v2In(ctx, anim, 1.8, 0.6, 0, 40, () => {
            ctx.fillStyle = th.accent; ctx.fillRect(0, footerTop - 14, W, H - footerTop + 14);
          });
          v2Contact(ctx, env, footerTop + 2, { style: 'line', fg: th.accentInk, sub: th.accentInk, accent: th.accentInk, btnBg: th.accentInk, btnInk: th.accent, pill: true });""",
"""          stElEnter('footer');
          v2In(ctx, anim, 1.8, 0.6, 0, 40, () => {
            ctx.fillStyle = th.accent; ctx.fillRect(0, footerTop - 14, W, H - footerTop + 14);
          });
          v2Contact(ctx, env, footerTop + 2, { style: 'line', fg: th.accentInk, sub: th.accentInk, accent: th.accentInk, btnBg: th.accentInk, btnInk: th.accent, pill: true });
          stElExit();""", 1, 'pos-footer')

# ============================================================== CINEMA
rep("""          const WHITE = '#ffffff', SOFT = 'rgba(255,255,255,0.78)';
          const g0 = ctx.createLinearGradient(0, 0, W, H);
          g0.addColorStop(0, th.isLight ? '#1d2230' : th.bg1); g0.addColorStop(1, th.isLight ? '#0b0e14' : th.bg2);
          ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
          const n = storyPhotos.length;
          if (n) {""",
"""          const WHITE = '#ffffff', SOFT = 'rgba(255,255,255,0.78)';
          stElEnter('__bg');
          const g0 = ctx.createLinearGradient(0, 0, W, H);
          g0.addColorStop(0, th.isLight ? '#1d2230' : th.bg1); g0.addColorStop(1, th.isLight ? '#0b0e14' : th.bg2);
          ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
          stElExit();
          stElDrawFullBleed(ctx, W, H, th, anim);
          const n = storyPhotos.length;
          stElEnter('photo');
          if (n) {""", 1, 'cin-bg')

rep("""          } else {
            const orb = ctx.createRadialGradient(W * 0.7, 520, 20, W * 0.7, 520, 760);
            orb.addColorStop(0, th.orb1); orb.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = orb; ctx.fillRect(0, 0, W, H);
          }
          // gradients
          const gt = ctx.createLinearGradient(0, 0, 0, 340);
          gt.addColorStop(0, 'rgba(0,0,0,0.62)'); gt.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gt; ctx.fillRect(0, 0, W, 340);
          const gb = ctx.createLinearGradient(0, 560, 0, H);
          gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(0.42, 'rgba(6,8,14,0.74)'); gb.addColorStop(1, 'rgba(4,6,10,0.96)');
          ctx.fillStyle = gb; ctx.fillRect(0, 560, W, H - 560);""",
"""          } else {
            const orb = ctx.createRadialGradient(W * 0.7, 520, 20, W * 0.7, 520, 760);
            orb.addColorStop(0, th.orb1); orb.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = orb; ctx.fillRect(0, 0, W, H);
          }
          stElExit();
          // gradients
          stElEnter('__bg');
          const gt = ctx.createLinearGradient(0, 0, 0, 340);
          gt.addColorStop(0, 'rgba(0,0,0,0.62)'); gt.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gt; ctx.fillRect(0, 0, W, 340);
          const gb = ctx.createLinearGradient(0, 560, 0, H);
          gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(0.42, 'rgba(6,8,14,0.74)'); gb.addColorStop(1, 'rgba(4,6,10,0.96)');
          ctx.fillStyle = gb; ctx.fillRect(0, 560, W, H - 560);
          stElExit();""", 1, 'cin-gradients')

rep("""          v2In(ctx, anim, 0, 0.55, 0, -16, () => {
            v2Brand(ctx, env, rx, 108, { logo: true, darkLogo: true, size: 34, color: WHITE, sub: true, subColor: SOFT });
            const dl = v2DealLabel(env);
            ctx.textAlign = 'left';
            if (dl) {
              ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(padX + 8, 98, 8, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = WHITE; ctx.font = storyFont('bold', 28); ctx.fillText(dl, padX + 28, 98);
            }
            if (showCode && c.code) { ctx.fillStyle = SOFT; ctx.font = storyFont('600', 22); ctx.fillText(`کد ${toFaDigits(c.code)}`, padX + 28, 134); }
          });""",
"""          stElEnter('header');
          v2In(ctx, anim, 0, 0.55, 0, -16, () => {
            v2Brand(ctx, env, rx, 108, { logo: true, darkLogo: true, size: 34, color: WHITE, sub: true, subColor: SOFT });
            const dl = v2DealLabel(env);
            ctx.textAlign = 'left';
            if (dl) {
              ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(padX + 8, 98, 8, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = WHITE; ctx.font = storyFont('bold', 28); ctx.fillText(dl, padX + 28, 98);
            }
            if (showCode && c.code) { ctx.fillStyle = SOFT; ctx.font = storyFont('600', 22); ctx.fillText(`کد ${toFaDigits(c.code)}`, padX + 28, 134); }
          });
          stElExit();""", 1, 'cin-header')

rep("""          if (specs.length) {
            v2Line(ctx, padX, rx, specTop - 8, WHITE, 1.5, 0.35);
            const cw = innerW / per;
            specs.forEach((sp, i) => {""",
"""          if (specs.length) {
            v2Line(ctx, padX, rx, specTop - 8, WHITE, 1.5, 0.35);
            const cw = innerW / per;
            stElEnter('specs');
            specs.forEach((sp, i) => {""", 1, 'cin-specs-open')
rep("""                if (col < per - 1 && i + 1 < specs.length) { ctx.save(); ctx.globalAlpha *= 0.28; ctx.fillStyle = WHITE; ctx.fillRect(cx - cw / 2, cy + 18, 1.5, 66); ctx.restore(); }
              });
            });
          }""",
"""                if (col < per - 1 && i + 1 < specs.length) { ctx.save(); ctx.globalAlpha *= 0.28; ctx.fillStyle = WHITE; ctx.fillRect(cx - cw / 2, cy + 18, 1.5, 66); ctx.restore(); }
              });
            });
            stElExit();
          }""", 1, 'cin-specs-close')

rep("""          v2In(ctx, anim, 0.95, 0.7, 0, 26, () => {
            ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 26); ctx.textAlign = 'center';
            ctx.fillText(isRent ? 'شرایط رهن و اجاره' : 'قیمت کل ملک', W / 2, pTop + 18);
            v2PriceLine(ctx, env, rx, pTop + 100, innerW, 124, 52, WHITE, th.accent);
            if (priceSub) { ctx.fillStyle = SOFT; drawFitText(ctx, priceSub, W / 2, pTop + 172, innerW, 32, 20, 'bold', 'center'); }
          });""",
"""          stElEnter('price');
          v2In(ctx, anim, 0.95, 0.7, 0, 26, () => {
            ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 26); ctx.textAlign = 'center';
            ctx.fillText(isRent ? 'شرایط رهن و اجاره' : 'قیمت کل ملک', W / 2, pTop + 18);
            v2PriceLine(ctx, env, rx, pTop + 100, innerW, 124, 52, WHITE, th.accent);
            if (priceSub) { ctx.fillStyle = SOFT; drawFitText(ctx, priceSub, W / 2, pTop + 172, innerW, 32, 20, 'bold', 'center'); }
          });
          stElExit();""", 1, 'cin-price')

rep("""          if (descFit) {
            const dTop = bottom - descH;
            v2In(ctx, anim, 1.9, 0.6, 0, 16, () => {
              ctx.fillStyle = 'rgba(255,255,255,0.86)'; ctx.font = storyFont('500', descFit.fontSize); ctx.textAlign = 'center';
              descFit.lines.forEach((ln, i) => ctx.fillText(ln, W / 2, dTop + descFit.lineHeight * (i + 0.5)));
            });
            bottom = dTop - 22;
          }""",
"""          if (descFit) {
            const dTop = bottom - descH;
            stElEnter('desc');
            v2In(ctx, anim, 1.9, 0.6, 0, 16, () => {
              ctx.fillStyle = 'rgba(255,255,255,0.86)'; ctx.font = storyFont('500', descFit.fontSize); ctx.textAlign = 'center';
              descFit.lines.forEach((ln, i) => ctx.fillText(ln, W / 2, dTop + descFit.lineHeight * (i + 0.5)));
            });
            stElExit();
            bottom = dTop - 22;
          }""", 1, 'cin-desc')

rep("""          v2In(ctx, anim, 0.75, 0.5, 0, 12, () => { v2Pin(ctx, safeAddr, rx, aTop + 18, innerW, 29, SOFT, th.accent); });
          const tH = tl.length * 72;
          const tTop = aTop - 14 - tH;
          v2In(ctx, anim, 0.6, 0.6, 44, 0, () => {
            ctx.fillStyle = WHITE; ctx.textAlign = 'center'; ctx.font = storyFont('bold', tl.length > 1 ? 60 : 68);
            tl.forEach((ln, i) => ctx.fillText(ln, W / 2, tTop + 40 + i * 72));
          });
          let ty = tTop - 22;
          const tag = badgeText || highlights;
          if (tag) {
            v2In(ctx, anim, 0.5, 0.5, 0, 10, () => {
              ctx.font = storyFont('bold', 26);
              const tw = Math.min(innerW, ctx.measureText(tag).width + 44);
              roundRectPath(ctx, W / 2 - tw / 2, ty - 52, tw, 52, 26);
              ctx.fillStyle = th.accent; ctx.fill();
              ctx.fillStyle = th.accentInk;
              drawFitText(ctx, tag, W / 2, ty - 25, tw - 24, 26, 17, 'bold', 'center');
            });
          }
          v2Contact(ctx, env, footerTop - 6, { style: 'line', fg: WHITE, sub: SOFT, accent: th.accent, btnBg: th.accent, btnInk: th.accentInk, pill: true });""",
"""          stElEnter('address');
          v2In(ctx, anim, 0.75, 0.5, 0, 12, () => { v2Pin(ctx, safeAddr, rx, aTop + 18, innerW, 29, SOFT, th.accent); });
          stElExit();
          const tH = tl.length * 72;
          const tTop = aTop - 14 - tH;
          stElEnter('title');
          v2In(ctx, anim, 0.6, 0.6, 44, 0, () => {
            ctx.fillStyle = WHITE; ctx.textAlign = 'center'; ctx.font = storyFont('bold', tl.length > 1 ? 60 : 68);
            tl.forEach((ln, i) => ctx.fillText(ln, W / 2, tTop + 40 + i * 72));
          });
          stElExit();
          let ty = tTop - 22;
          const tag = badgeText || highlights;
          if (tag) {
            stElEnter('badge');
            v2In(ctx, anim, 0.5, 0.5, 0, 10, () => {
              ctx.font = storyFont('bold', 26);
              const tw = Math.min(innerW, ctx.measureText(tag).width + 44);
              roundRectPath(ctx, W / 2 - tw / 2, ty - 52, tw, 52, 26);
              ctx.fillStyle = th.accent; ctx.fill();
              ctx.fillStyle = th.accentInk;
              drawFitText(ctx, tag, W / 2, ty - 25, tw - 24, 26, 17, 'bold', 'center');
            });
            stElExit();
          }
          stElEnter('footer');
          v2Contact(ctx, env, footerTop - 6, { style: 'line', fg: WHITE, sub: SOFT, accent: th.accent, btnBg: th.accent, btnInk: th.accentInk, pill: true });
          stElExit();""", 1, 'cin-title-footer')

# ============================================================== GRID
rep("""          const padX = 60, innerW = W - padX * 2, rx = W - padX, g = 14, footerTop = 1676;
          ctx.fillStyle = th.bg1; ctx.fillRect(0, 0, W, H);
          const tile = th.isLight ? '#ffffff' : th.cardBg;""",
"""          const padX = 60, innerW = W - padX * 2, rx = W - padX, g = 14, footerTop = 1676;
          stElEnter('__bg');
          ctx.fillStyle = th.bg1; ctx.fillRect(0, 0, W, H);
          stElExit();
          stElDrawFullBleed(ctx, W, H, th, anim);
          const tile = th.isLight ? '#ffffff' : th.cardBg;""", 1, 'grid-bg')

rep("""          v2In(ctx, anim, 0, 0.5, 0, -14, () => {
            v2Brand(ctx, env, rx, 94, { logo: true, size: 32, color: th.text, sub: false });
            const dl = v2DealLabel(env);
            let lx = padX;
            ctx.textAlign = 'center';
            if (dl) {
              ctx.font = storyFont('bold', 25);
              const w = ctx.measureText(dl).width + 40;
              roundRectPath(ctx, lx, 66, w, 54, 14); ctx.fillStyle = isRent ? th.dealRent : th.dealSale; ctx.fill();
              ctx.fillStyle = '#fff'; ctx.fillText(dl, lx + w / 2, 94); lx += w + 10;
            }
            if (showCode && c.code) {
              const ct = `کد ${toFaDigits(c.code)}`; ctx.font = storyFont('bold', 23);
              const w = ctx.measureText(ct).width + 34;
              roundRectPath(ctx, lx, 66, w, 54, 14); ctx.fillStyle = tile; ctx.fill(); ctx.strokeStyle = tileBd; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = th.text; ctx.fillText(ct, lx + w / 2, 94);
            }
          });""",
"""          stElEnter('header');
          v2In(ctx, anim, 0, 0.5, 0, -14, () => {
            v2Brand(ctx, env, rx, 94, { logo: true, size: 32, color: th.text, sub: false });
            const dl = v2DealLabel(env);
            let lx = padX;
            ctx.textAlign = 'center';
            if (dl) {
              ctx.font = storyFont('bold', 25);
              const w = ctx.measureText(dl).width + 40;
              roundRectPath(ctx, lx, 66, w, 54, 14); ctx.fillStyle = isRent ? th.dealRent : th.dealSale; ctx.fill();
              ctx.fillStyle = '#fff'; ctx.fillText(dl, lx + w / 2, 94); lx += w + 10;
            }
            if (showCode && c.code) {
              const ct = `کد ${toFaDigits(c.code)}`; ctx.font = storyFont('bold', 23);
              const w = ctx.measureText(ct).width + 34;
              roundRectPath(ctx, lx, 66, w, 54, 14); ctx.fillStyle = tile; ctx.fill(); ctx.strokeStyle = tileBd; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = th.text; ctx.fillText(ct, lx + w / 2, 94);
            }
          });
          stElExit();""", 1, 'grid-header')

rep("""          if (photoN) {
            const R = 36;
            const z = v2KB(anim, 0.07), pan = anim ? Math.sin(clamp01(anim.t / anim.dur) * Math.PI) * 0.4 : 0;
            v2In(ctx, anim, 0.12, 0.7, 0, 30, () => {""",
"""          if (photoN) {
            const R = 36;
            const z = v2KB(anim, 0.07), pan = anim ? Math.sin(clamp01(anim.t / anim.dur) * Math.PI) * 0.4 : 0;
            let grBadge = null;
            stElEnter('photo');
            v2In(ctx, anim, 0.12, 0.7, 0, 30, () => {""", 1, 'grid-photo-open')

rep("""              if (badgeText) {
                ctx.font = storyFont('bold', 26);
                const bw = Math.min(400, ctx.measureText(badgeText).width + 44);
                roundRectPath(ctx, rx - 20 - bw, y + 20, bw, 54, 14); ctx.fillStyle = th.accent; ctx.fill();
                ctx.fillStyle = th.accentInk; drawFitText(ctx, badgeText, rx - 20 - bw / 2, y + 48, bw - 24, 26, 17, 'bold', 'center');
              }
            });
            y += photoH + g;""",
"""              if (badgeText) {
                ctx.font = storyFont('bold', 26);
                const bw = Math.min(400, ctx.measureText(badgeText).width + 44);
                grBadge = { x: rx - 20 - bw, y: y + 20, w: bw };
              }
            });
            stElExit();
            stElEnter('badge');
            if (badgeText && grBadge) {
              v2In(ctx, anim, 0.3, 0.6, 0, 14, () => {
                ctx.font = storyFont('bold', 26);
                const bw = grBadge.w;
                roundRectPath(ctx, grBadge.x, grBadge.y, bw, 54, 14); ctx.fillStyle = th.accent; ctx.fill();
                ctx.fillStyle = th.accentInk; drawFitText(ctx, badgeText, grBadge.x + bw / 2, grBadge.y + 28, bw - 24, 26, 17, 'bold', 'center');
              });
            }
            stElExit();
            y += photoH + g;""", 1, 'grid-photo-close')

rep("""          v2In(ctx, anim, 0.55, 0.6, 40, 0, () => {
            ctx.fillStyle = th.text; ctx.textAlign = 'center';
            ctx.font = storyFont('bold', tl.length > 1 ? 52 : 60);
            tl.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 36 + i * 64));
            v2Pin(ctx, safeAddr, rx, y + tl.length * 64 + 22, innerW, 28, th.muted, th.accent);
          });""",
"""          v2In(ctx, anim, 0.55, 0.6, 40, 0, () => {
            stElEnter('title');
            ctx.fillStyle = th.text; ctx.textAlign = 'center';
            ctx.font = storyFont('bold', tl.length > 1 ? 52 : 60);
            tl.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 36 + i * 64));
            stElExit();
            stElEnter('address');
            v2Pin(ctx, safeAddr, rx, y + tl.length * 64 + 22, innerW, 28, th.muted, th.accent);
            stElExit();
          });""", 1, 'grid-title')

rep("""          v2In(ctx, anim, 0.9, 0.65, 0, 24, () => {
            roundRectPath(ctx, padX, y, innerW, priceH, 36);""",
"""          stElEnter('price');
          v2In(ctx, anim, 0.9, 0.65, 0, 24, () => {
            roundRectPath(ctx, padX, y, innerW, priceH, 36);""", 1, 'grid-price-open')
rep("""            if (anim) { const sp = shimmerProg(anim, 2.2, 0.95); if (sp > 0) drawShimmer(ctx, padX, y, innerW, priceH, 36, sp); }
          });
          y += priceH + g;""",
"""            if (anim) { const sp = shimmerProg(anim, 2.2, 0.95); if (sp > 0) drawShimmer(ctx, padX, y, innerW, priceH, 36, sp); }
          });
          stElExit();
          y += priceH + g;""", 1, 'grid-price-close')

rep("""          if (rows) {
            const cw = (innerW - g) / 2;
            specs.forEach((sp, i) => {""",
"""          if (rows) {
            const cw = (innerW - g) / 2;
            stElEnter('specs');
            specs.forEach((sp, i) => {""", 1, 'grid-specs-open')
rep("""            });
            y += statsH;
          }""",
"""            });
            stElExit();
            y += statsH;
          }""", 1, 'grid-specs-close')

rep("""          if (descText && room > 96) {
            ctx.font = storyFont('500', 26);
            const dfit = fitRtlTextBlock(ctx, descText, innerW - 60, room - (highlights ? 70 : 40), 26, 17, '500');
            const boxH = Math.min(room, (highlights ? 70 : 40) + dfit.lines.length * dfit.lineHeight + 6);
            v2In(ctx, anim, 1.9, 0.6, 0, 16, () => {
              roundRectPath(ctx, padX, y, innerW, boxH, 28);
              ctx.fillStyle = tile; ctx.fill(); ctx.strokeStyle = tileBd; ctx.lineWidth = 1.5; ctx.stroke();
              if (highlights) {
                ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 24); ctx.textAlign = 'center';
                drawFitText(ctx, `★ ${highlights}`, W / 2, y + 34, innerW - 60, 24, 17, 'bold', 'center');
                v2Para(ctx, env, descText, rx - 30, y + 54, innerW - 60, boxH - 70, 26, 17, th.text);
              } else {
                v2Para(ctx, env, descText, rx - 30, y + 20, innerW - 60, boxH - 40, 26, 17, th.text);
              }
            });
          } else if (highlights && room > 60) {
            v2In(ctx, anim, 1.9, 0.5, 0, 12, () => {
              roundRectPath(ctx, padX, y, innerW, 56, 18); ctx.fillStyle = tile; ctx.fill(); ctx.strokeStyle = tileBd; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = th.accent; drawFitText(ctx, `★ ${highlights}`, W / 2, y + 30, innerW - 40, 25, 17, 'bold', 'center');
            });
          }

          v2Contact(ctx, env, footerTop + 4, { style: 'block', bg: tile, fg: th.text, sub: th.muted, accent: th.accent, btnBg: th.accent, btnInk: th.accentInk });""",
"""          if (descText && room > 96) {
            ctx.font = storyFont('500', 26);
            const dfit = fitRtlTextBlock(ctx, descText, innerW - 60, room - (highlights ? 70 : 40), 26, 17, '500');
            const boxH = Math.min(room, (highlights ? 70 : 40) + dfit.lines.length * dfit.lineHeight + 6);
            stElEnter('desc');
            v2In(ctx, anim, 1.9, 0.6, 0, 16, () => {
              roundRectPath(ctx, padX, y, innerW, boxH, 28);
              ctx.fillStyle = tile; ctx.fill(); ctx.strokeStyle = tileBd; ctx.lineWidth = 1.5; ctx.stroke();
              if (highlights) {
                stElEnter('highlight');
                ctx.fillStyle = th.accent; ctx.font = storyFont('bold', 24); ctx.textAlign = 'center';
                drawFitText(ctx, `★ ${highlights}`, W / 2, y + 34, innerW - 60, 24, 17, 'bold', 'center');
                stElExit();
                v2Para(ctx, env, descText, rx - 30, y + 54, innerW - 60, boxH - 70, 26, 17, th.text);
              } else {
                v2Para(ctx, env, descText, rx - 30, y + 20, innerW - 60, boxH - 40, 26, 17, th.text);
              }
            });
            stElExit();
          } else if (highlights && room > 60) {
            stElEnter('highlight');
            v2In(ctx, anim, 1.9, 0.5, 0, 12, () => {
              roundRectPath(ctx, padX, y, innerW, 56, 18); ctx.fillStyle = tile; ctx.fill(); ctx.strokeStyle = tileBd; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = th.accent; drawFitText(ctx, `★ ${highlights}`, W / 2, y + 30, innerW - 40, 25, 17, 'bold', 'center');
            });
            stElExit();
          }

          stElEnter('footer');
          v2Contact(ctx, env, footerTop + 4, { style: 'block', bg: tile, fg: th.text, sub: th.muted, accent: th.accent, btnBg: th.accent, btnInk: th.accentInk });
          stElExit();""", 1, 'grid-desc-footer')

if problems:
    print('\n=== PROBLEMS (%d) ===' % len(problems))
    for p in problems:
        print(p)
    sys.exit(2)

io.open(IDX, 'w', encoding='utf-8').write(s)
print('V2 markers applied OK; file size', len(s))
