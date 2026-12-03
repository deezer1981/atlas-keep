      // =====================================================================
      //  موتور المان‌های استوری — ویرایش مستقیمِ المان‌های واقعیِ قالب
      //  -------------------------------------------------------------------
      //  • هر بخشِ واقعیِ قالب (هدر، عکس، برچسب، تیتر، آدرس، قیمت، مشخصات،
      //    نکتهٔ ویژه، توضیحات، تماس) یک «المان» است.
      //  • در هر رندر، محدودهٔ المان‌ها با stElEnter / stElExit علامت‌گذاری
      //    می‌شود. یک مرحلهٔ اندازه‌گیری (measure) مستطیل طبیعیِ آن‌ها را
      //    روی همان بومِ واقعی حساب می‌کند.
      //  • جابه‌جایی / تغییر اندازه / پنهان‌سازیِ کاربر دقیقاً روی همان بوم
      //    اعمال می‌شود؛ بنابراین پیش‌نمایش، خروجی PNG و ویدیو همگی یک
      //    چیدمانِ واحد دارند (هیچ مسیرِ خروجیِ جداگانه‌ای وجود ندارد).
      // =====================================================================
      const ST_EL_W = 1080, ST_EL_H = 1920;

      const STORY_EL_META = {
        header:    { label: '🔝 هدر',        field: 'stHeaderSub',  scale: 'hdrSub',    align: true },
        photo:     { label: '🖼 عکس',        field: null,           scale: null,       align: false, full: true },
        badge:     { label: '⭐ برچسب',      field: 'stBadge',      scale: 'badge',     align: true },
        title:     { label: '🏷 تیتر',       field: 'stTitle',      scale: 'title',     align: true },
        address:   { label: '📍 آدرس',       field: 'stAddress',    scale: 'addr',      align: true },
        price:     { label: '💰 قیمت',       field: 'stPriceMain',  scale: 'priceMain', align: true },
        specs:     { label: '📐 مشخصات',     field: null,           scale: 'specVal',   align: false },
        highlight: { label: '✨ نکته ویژه',   field: 'stHighlights', scale: 'hl',        align: true },
        desc:      { label: '📝 توضیحات',     field: 'stDesc',       scale: 'desc',      align: true },
        footer:    { label: '📞 تماس',       field: 'stAgentName',  scale: 'agent',     align: false },
        // المان‌های تزئینیِ پس‌زمینه (دایره‌ها و کادرها) — فقط جابه‌جایی/اندازه/رنگ
        deco_orb_top:    { label: '⭕ دایرهٔ بالا', field: null, scale: null, align: false, deco: true },
        deco_orb_bottom: { label: '⭕ دایرهٔ پایین', field: null, scale: null, align: false, deco: true },
        deco_glow:       { label: '✨ هالهٔ میانی', field: null, scale: null, align: false, deco: true },
        deco_frame:      { label: '🔲 کادرِ تزئینی', field: null, scale: null, align: false, deco: true },
        deco_accent:     { label: '▭ میدانِ رنگی', field: null, scale: null, align: false, deco: true }
      };
      const ST_EL_ORDER = ['deco_orb_top', 'deco_orb_bottom', 'deco_glow', 'deco_frame', 'deco_accent', 'header', 'photo', 'badge', 'title', 'address', 'price', 'specs', 'highlight', 'desc', 'footer'];
      // تزئیناتی که داخلِ لایهٔ «__bg» رسم می‌شوند و در حالتِ «عکس تمام‌صفحه» پنهان می‌مانند
      const ST_EL_DECO_BG = { deco_orb_top: 1, deco_orb_bottom: 1, deco_glow: 1, deco_accent: 1 };

      let storyElCtx = null;    // بومِ فعال هنگام رندر
      let storyElRects = {};    // نام المان → مستطیل نهایی (پس از ویرایش)
      let storyElOrder = [];    // ترتیب المان‌ها
      let storyElOv = null;     // ذخیرهٔ چیدمانِ قالبِ جاری
      let storyElNat = {};      // مستطیل طبیعیِ اندازه‌گیری‌شده
      let storyElNatKey = '';   // کلید محتوا برای کشِ اندازه‌گیری
      let storyElDrawOrder = []; // ترتیبِ واقعیِ رسمِ المان‌ها (از مرحلهٔ اندازه‌گیری)
      let storyElHist = {};     // تاریخچهٔ بازگشت (Undo) برای هر المان
      let storySelElName = null;
      let storyElDrag = null;
      let storyElNodes = {};
      let storyElRaf = 0;

      let stElMode = 'draw';    // 'draw' | 'measure'
      let stElStack = [];       // پشتهٔ المان‌های باز
      let stElUndo = [];        // بازگردانیِ transform / clip
      let stElRec = null;       // ضبط‌کنندهٔ اندازه‌گیری

      const stClamp = (v, a, b) => (v < a ? a : (v > b ? b : v));

      // ---------------------------------------------------------------------
      //  ذخیرهٔ چیدمان (به‌ازای هر قالب جدا)
      // ---------------------------------------------------------------------
      function storyElStoreFor(layout) {
        if (!prefs.storyElements || typeof prefs.storyElements !== 'object') prefs.storyElements = {};
        if (!prefs.storyElements[layout] || typeof prefs.storyElements[layout] !== 'object') prefs.storyElements[layout] = {};
        return prefs.storyElements[layout];
      }
      function stElBegin(layout) {
        storyElRects = {};
        storyElOrder = [];
        storyElOv = (prefs.storyElements && prefs.storyElements[layout]) || null;
      }
      function elOvr(name) { return (storyElOv && storyElOv[name]) || null; }
      function elFull(name) { const o = elOvr(name); return !!(o && o.full); }
      function elHidden(name) { const o = elOvr(name); return !!(o && o.hidden); }
      function elAlign(name, def) { const o = elOvr(name); return (o && o.align) ? o.align : (def || 'center'); }
      function elFs(name) {
        const o = elOvr(name);
        const v = o && Number(o.fs);
        return (Number.isFinite(v) && v > 0.2) ? v : 1;
      }
      function elBumpFs(name, delta) {
        const next = stClamp(elFs(name) + delta * 0.1, 0.4, 2.5);
        elOverrideWrite(name, { fs: Math.round(next * 100) / 100 });
        return Math.round(next * 100) / 100;
      }
      function elOverrideWrite(name, patch) {
        const store = storyElStoreFor(getStoryLayout());
        const cur = store[name] || {};
        const next = Object.assign({}, cur, patch);
        Object.keys(next).forEach((k) => { if (next[k] === undefined) delete next[k]; });
        store[name] = next;
        saveAllData();
      }
      // مستطیل نهایی المان = مستطیل طبیعی + جابه‌جایی/تغییر اندازهٔ کاربر
      function elEffective(name, nat) {
        const ov = elOvr(name);
        const N = { x: Math.round(nat.x), y: Math.round(nat.y), w: Math.round(nat.w), h: Math.round(nat.h) };
        if (!ov) return { x: N.x, y: N.y, w: N.w, h: N.h, nat: N };
        const x = Number.isFinite(ov.x) ? Math.round(ov.x) : N.x;
        const y = Number.isFinite(ov.y) ? Math.round(ov.y) : N.y;
        const w = (Number.isFinite(ov.w) && ov.w > 20) ? Math.round(ov.w) : N.w;
        const h = (Number.isFinite(ov.h) && ov.h > 20) ? Math.round(ov.h) : N.h;
        return { x, y, w, h, nat: N };
      }
      function stElFullBleed() {
        return elFull('photo') && storyPhotos.length > 0;
      }

      // =====================================================================
      //  مرحلهٔ اندازه‌گیری: لایهٔ ضبط روی بوم
      //  مستطیل طبیعیِ هر المان را مستقیماً از روی همان رندر واقعی
      //  به دست می‌آورد (بدون تخمین دستی).
      // =====================================================================
      function stElMat() { return [1, 0, 0, 1, 0, 0]; }
      function stElMul(m, n) {
        return [
          m[0] * n[0] + m[2] * n[1],
          m[1] * n[0] + m[3] * n[1],
          m[0] * n[2] + m[2] * n[3],
          m[1] * n[2] + m[3] * n[3],
          m[0] * n[4] + m[2] * n[5] + m[4],
          m[1] * n[4] + m[3] * n[5] + m[5]
        ];
      }
      function stElXform(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }

      function stElCreateRecorder() {
        const rec = {
          boxes: {},
          order: [],
          m: stElMat(),
          ms: [],
          path: null,
          fontPx: 16,
          align: 'start',
          dir: 'ltr',
          base: 'alphabetic',
          cur: null
        };
        rec.addBox = function (x, y, w, h) {
          const name = rec.cur;
          if (!name || name.charAt(0) === '_') return;
          let b = rec.boxes[name];
          if (!b) b = rec.boxes[name] = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
          if (x < b.x0) b.x0 = x;
          if (y < b.y0) b.y0 = y;
          if (x + w > b.x1) b.x1 = x + w;
          if (y + h > b.y1) b.y1 = y + h;
        };
        rec.addRect = function (x, y, w, h) {
          const p0 = stElXform(rec.m, x, y);
          const p1 = stElXform(rec.m, x + w, y);
          const p2 = stElXform(rec.m, x, y + h);
          const p3 = stElXform(rec.m, x + w, y + h);
          const xs = [p0[0], p1[0], p2[0], p3[0]];
          const ys = [p0[1], p1[1], p2[1], p3[1]];
          const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
          const y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
          rec.addBox(x0, y0, x1 - x0, y1 - y0);
        };
        rec.addText = function (target, text, x, y, maxW) {
          const str = String(text == null ? '' : text);
          if (!str.trim()) return;
          let w = 0;
          try { w = target.measureText(str).width; } catch (e) { w = 0; }
          if (maxW && Number.isFinite(maxW) && maxW > 0 && maxW < w) w = maxW;
          if (!w) return;
          const k = stKFor(str) || 1;
          const fs = Math.max(6, rec.fontPx * k);
          const h = fs * 1.25;
          let left = x;
          const al = rec.align;
          if (al === 'center') left = x - w / 2;
          else if (al === 'right' || al === 'end') left = x - w;
          else if (al === 'start') left = (rec.dir === 'rtl') ? x - w : x;
          let top = y - h / 2;
          if (rec.base === 'top' || rec.base === 'hanging') top = y;
          else if (rec.base !== 'middle') top = y - h * 0.82;
          rec.addRect(left, top, w, h);
        };
        rec.addPath = function () {
          if (!rec.path || !rec.path.length) return;
          let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
          rec.path.forEach((p) => {
            const q = stElXform(rec.m, p[0], p[1]);
            if (q[0] < x0) x0 = q[0];
            if (q[1] < y0) y0 = q[1];
            if (q[0] > x1) x1 = q[0];
            if (q[1] > y1) y1 = q[1];
          });
          rec.addBox(x0, y0, x1 - x0, y1 - y0);
        };
        rec.addImage = function (img, a) {
          let x, y, w, h;
          if (a.length >= 8) { x = a[6]; y = a[7]; w = a[8]; h = a[9]; }
          else if (a.length >= 4) { x = a[0]; y = a[1]; w = a[2]; h = a[3]; }
          else { x = a[0]; y = a[1]; w = (img && img.width) || 0; h = (img && img.height) || 0; }
          if (!w || !h) return;
          rec.addRect(x, y, w, h);
        };
        return rec;
      }

      function stElMakeProxy(target, rec) {
        rec = rec || stElCreateRecorder();
        const H = {
          save: function () { rec.ms.push(rec.m); rec.m = rec.m.slice(); },
          restore: function () { rec.m = rec.ms.pop() || stElMat(); },
          translate: function (x, y) { rec.m = stElMul(rec.m, [1, 0, 0, 1, x, y]); },
          scale: function (x, y) { rec.m = stElMul(rec.m, [x, 0, 0, y, 0, 0]); },
          rotate: function (a) { const c = Math.cos(a), s = Math.sin(a); rec.m = stElMul(rec.m, [c, s, -s, c, 0, 0]); },
          transform: function (a, b, c, d, e, f) { rec.m = stElMul(rec.m, [a, b, c, d, e, f]); },
          setTransform: function (a, b, c, d, e, f) { rec.m = [a, b, c, d, e, f]; },
          resetTransform: function () { rec.m = stElMat(); },
          fillText: function (t, x, y, mw) { rec.addText(target, t, x, y, mw); return target.fillText(t, x, y, mw); },
          strokeText: function (t, x, y, mw) { rec.addText(target, t, x, y, mw); return target.strokeText(t, x, y, mw); },
          fillRect: function (x, y, w, h) { rec.addRect(x, y, w, h); return target.fillRect(x, y, w, h); },
          strokeRect: function (x, y, w, h) { rec.addRect(x, y, w, h); return target.strokeRect(x, y, w, h); },
          clearRect: function () {},
          beginPath: function () { rec.path = null; return target.beginPath(); },
          closePath: function () { return target.closePath(); },
          moveTo: function (x, y) { rec.path = rec.path || []; rec.path.push([x, y]); return target.moveTo(x, y); },
          lineTo: function (x, y) { rec.path = rec.path || []; rec.path.push([x, y]); return target.lineTo(x, y); },
          quadraticCurveTo: function (cx, cy, x, y) { rec.path = rec.path || []; rec.path.push([x, y]); return target.quadraticCurveTo(cx, cy, x, y); },
          bezierCurveTo: function (c1x, c1y, c2x, c2y, x, y) { rec.path = rec.path || []; rec.path.push([x, y]); return target.bezierCurveTo(c1x, c1y, c2x, c2y, x, y); },
          arc: function (x, y, r) { rec.path = rec.path || []; rec.path.push([x - r, y - r]); rec.path.push([x + r, y + r]); return target.arc(x, y, r, arguments[3], arguments[4], arguments[5]); },
          arcTo: function (x1, y1, x2, y2) { rec.path = rec.path || []; rec.path.push([x1, y1]); rec.path.push([x2, y2]); return target.arcTo(x1, y1, x2, y2, arguments[4]); },
          ellipse: function (x, y, rx, ry) { rec.path = rec.path || []; rec.path.push([x - rx, y - ry]); rec.path.push([x + rx, y + ry]); return target.ellipse(x, y, rx, ry, arguments[4], arguments[5], arguments[6], arguments[7]); },
          rect: function (x, y, w, h) { rec.path = rec.path || []; rec.path.push([x, y]); rec.path.push([x + w, y + h]); return target.rect(x, y, w, h); },
          roundRect: function (x, y, w, h) { rec.path = rec.path || []; rec.path.push([x, y]); rec.path.push([x + w, y + h]); return (target.roundRect ? target.roundRect(x, y, w, h, arguments[4]) : target.rect(x, y, w, h)); },
          fill: function () { rec.addPath(); return target.fill(); },
          stroke: function () { rec.addPath(); return target.stroke(); },
          drawImage: function (img) {
            const a = Array.prototype.slice.call(arguments, 1);
            rec.addImage(img, a);
            return target.drawImage.apply(target, [img].concat(a));
          }
        };
        const handler = {
          get: function (t, prop) {
            if (prop === '__stRec') return rec;
            if (Object.prototype.hasOwnProperty.call(H, prop)) return H[prop];
            const v = t[prop];
            if (typeof v === 'function') return v.bind(t);
            return v;
          },
          set: function (t, prop, value) {
            if (prop === 'font') {
              const mm = /(\d+(?:\.\d+)?)px/.exec(String(value));
              if (mm) rec.fontPx = parseFloat(mm[1]);
            } else if (prop === 'textAlign') rec.align = value;
            else if (prop === 'direction') rec.dir = value;
            else if (prop === 'textBaseline') rec.base = value;
            t[prop] = value;
            return true;
          }
        };
        return { ctx: new Proxy(target, handler), rec: rec };
      }

      // کلید محتوا — اگر عوض نشده باشد، اندازه‌گیری تکرار نمی‌شود
      function stElContentKey() {
        const c = storyCard || {};
        const v = (id) => { const el = $(id); return el ? el.value : ''; };
        const chk = (id) => { const el = $(id); return el && el.checked ? 1 : 0; };
        const scale = prefs.storyFieldScale || {};
        return [
          getStoryLayout(), prefs.storyTheme, prefs.storyFont, prefs.storyAnim,
          v('stBadge'), v('stTitle'), v('stAddress'), v('stPriceMain'), v('stPriceSub'),
          v('stHighlights'), v('stDesc'), v('stHeaderSub'), v('stDealLabel'),
          v('stAgentName'), v('stAgentPhone'), v('stInsta'), v('stSite'), v('stYoutube'),
          chk('stShowCode'), chk('stShowSpecs'),
          storyPhotos.length, c.code, c.address, c.type, c.area, c.rooms, c.deal,
          Object.keys(scale).sort().map((k) => k + ':' + scale[k]).join(',')
        ].join('|');
      }

      function stElMeasure() {
        const key = stElContentKey();
        if (storyElNatKey === key && storyElNat) return storyElNat;
        const cv = document.createElement('canvas');
        cv.width = ST_EL_W; cv.height = ST_EL_H;
        const tctx = cv.getContext('2d');
        if (!tctx) return storyElNat;
        const savedField = stFieldCtx;
        const savedMode = stElMode, savedStack = stElStack, savedRec = stElRec, savedCtx = storyElCtx;
        let undo = () => {};
        const rec = stElCreateRecorder();
        try {
          stFieldCtx = stBuildFieldMap(storyCard);
          undo = stInstallFieldScale(tctx);
          const pr = stElMakeProxy(tctx, rec);
          stElMode = 'measure'; stElStack = []; stElRec = pr.rec; storyElCtx = null;
          renderStoryCanvasInner(undefined, pr.ctx, ST_EL_W, ST_EL_H);
        } catch (e) {
          console.warn('story element measure failed', e);
        } finally {
          try { undo(); } catch (e) {}
          stFieldCtx = savedField;
          stElMode = savedMode; stElStack = savedStack; stElRec = savedRec; storyElCtx = savedCtx;
        }
        const nat = {};
        Object.keys(rec.boxes || {}).forEach((k) => {
          const b = rec.boxes[k];
          const x = Math.round(b.x0), y = Math.round(b.y0);
          const w = Math.round(b.x1 - b.x0), h = Math.round(b.y1 - b.y0);
          if (w > 4 && h > 4) nat[k] = { x: x, y: y, w: w, h: h };
        });
        storyElNat = nat;
        storyElNatKey = key;
        storyElDrawOrder = (rec.order || []).filter((n) => n.charAt(0) !== '_');
        return nat;
      }

      // =====================================================================
      //  نشانه‌گذاری محدودهٔ المان‌ها در رندر
      // =====================================================================
      function stElRecCur(rec) {
        let cur = null;
        for (let i = stElStack.length - 1; i >= 0; i--) {
          const n = stElStack[i];
          if (n.charAt(0) !== '_') { cur = n; break; }
        }
        rec.cur = cur;
      }

      function stElClipAway(ctx) {
        ctx.beginPath();
        ctx.rect(-30000, -30000, 2, 2);
        ctx.clip();
      }

      function stElEnter(name) {
        stElStack.push(name);
        if (stElMode === 'measure') {
          if (stElRec) {
            stElRecCur(stElRec);
            if (name.charAt(0) !== '_' && stElRec.order.indexOf(name) < 0) stElRec.order.push(name);
          }
          return;
        }
        const ctx = storyElCtx;
        if (!ctx) return;
        const full = stElFullBleed();
        if (name.charAt(0) === '_') {
          if (name === '__bg' && full) { ctx.save(); stElClipAway(ctx); stElUndo.push(true); }
          else stElUndo.push(false);
          return;
        }
        const ov = elOvr(name);
        if (ov && ov.hidden) { ctx.save(); stElClipAway(ctx); stElUndo.push(true); return; }
        if (name === 'photo' && full) { ctx.save(); stElClipAway(ctx); stElUndo.push(true); return; }
        // المان‌های تزئینیِ لایهٔ پس‌زمینه در حالتِ «عکس تمام‌صفحه» پنهان می‌مانند
        if (full && ST_EL_DECO_BG[name]) { ctx.save(); stElClipAway(ctx); stElUndo.push(true); return; }
        const nat = storyElNat[name];
        if (!nat || nat.w < 6 || nat.h < 6) { stElUndo.push(false); return; }
        const eff = elEffective(name, nat);
        ctx.save();
        const sx = eff.w / nat.w, sy = eff.h / nat.h;
        ctx.translate(eff.x, eff.y);
        ctx.scale(sx, sy);
        ctx.translate(-nat.x, -nat.y);
        const undoFont = stElFontScope(name, ctx);
        const undoAlign = stElAlignScope(name, nat, ctx);
        stElUndo.push({ undoFont: undoFont, undoAlign: undoAlign });
      }

      function stElExit() {
        stElStack.pop();
        if (stElMode === 'measure') { if (stElRec) stElRecCur(stElRec); return; }
        const u = stElUndo.pop();
        if (!u) return;
        if (u === true) { storyElCtx.restore(); return; }
        if (u.undoFont) u.undoFont();
        if (u.undoAlign) u.undoAlign();
        storyElCtx.restore();
      }

      // فونت و اندازهٔ اختصاصیِ یک المان (مستقل برای هر قالب)
      function stElFontScope(name, ctx) {
        const ov = elOvr(name);
        const fid = ov && ov.font;
        const fs = ov && Number(ov.fs);
        const hasFs = Number.isFinite(fs) && fs > 0.2 && Math.abs(fs - 1) > 0.001;
        const fmeta = fid ? (STORY_FONTS[fid] || null) : null;
        if (!hasFs && !fmeta) return null;
        let proto = null, pd = null;
        try {
          proto = Object.getPrototypeOf(ctx);
          pd = Object.getOwnPropertyDescriptor(proto, 'font');
          if (!pd || !pd.set) return null;
        } catch (e) { return null; }
        let cur = '';
        try {
          Object.defineProperty(ctx, 'font', {
            configurable: true,
            get: function () { return cur; },
            set: function (v) {
              let s = String(v);
              if (fmeta) s = s.replace(/'[^']*'/, "'" + fmeta.family + "'");
              if (hasFs) s = s.replace(/(\d+(?:\.\d+)?)px/, (m, n) => Math.max(8, parseFloat(n) * fs).toFixed(2) + 'px');
              cur = s;
              pd.set.call(this, s);
            }
          });
        } catch (e) { return null; }
        return () => { try { delete ctx.font; } catch (e) {} };
      }

      // چینش دلخواهِ متنِ یک المان
      function stElAlignScope(name, nat, ctx) {
        const ov = elOvr(name);
        const meta = STORY_EL_META[name];
        if (!ov || !ov.align || !meta || !meta.align) return null;
        const want = ov.align;
        const prevFill = ctx.fillText;
        const prevMeasure = ctx.measureText;
        const wrap = function (text, ...rest) {
          const x = rest[0];
          if (typeof x !== 'number' || !text) return prevFill.apply(this, [text].concat(rest));
          let w = 0;
          try { w = prevMeasure.call(this, text).width; } catch (e) { w = 0; }
          if (!w) return prevFill.apply(this, [text].concat(rest));
          const ta = this.textAlign;
          let left;
          if (ta === 'center') left = x - w / 2;
          else if (ta === 'right' || ta === 'end') left = x - w;
          else if (ta === 'start') left = (this.direction === 'rtl') ? x - w : x;
          else left = x;
          let dLeft;
          if (want === 'right') dLeft = nat.x + nat.w - w;
          else if (want === 'left') dLeft = nat.x;
          else dLeft = nat.x + (nat.w - w) / 2;
          const delta = dLeft - left;
          return prevFill.apply(this, [text, x + delta].concat(rest.slice(1)));
        };
        try { ctx.fillText = wrap; } catch (e) { return null; }
        return () => { try { ctx.fillText = prevFill; } catch (e) {} };
      }

      // =====================================================================
      //  موتورِ ترتیب (فرانتد/بک‌اند)، رنگِ المان و تاریخچهٔ بازگشت
      // =====================================================================

      // نامِ المانِ در حالِ رسم (برای رنگ و ردِ کردن)
      function stElCurRaw() {
        return stElStack.length ? stElStack[stElStack.length - 1] : null;
      }
      function stElCurName() {
        for (let i = stElStack.length - 1; i >= 0; i--) {
          const n = stElStack[i];
          if (n.charAt(0) !== '_') return n;
        }
        return null;
      }
      function stElCurOv() {
        const n = stElCurName();
        if (!n) return null;
        return elOvr(n) || null;
      }

      // ترتیبِ نهاییِ المان‌ها (ترتیبِ قالب + جابه‌جایی‌های کاربر)
      function elZ(name) {
        const o = elOvr(name);
        const z = o && Number(o.z);
        if (Number.isFinite(z)) return z;
        const i = ST_EL_ORDER.indexOf(name);
        return i < 0 ? 0 : i;
      }
      function stElZSorted(list) {
        return (list || []).slice().sort((a, b) => elZ(a) - elZ(b));
      }

      // ---------------------------------------------------------------------
      //  رنگِ متن و رنگِ کادرِ المان + امکانِ رد کردنِ یک المان در رندر
      // ---------------------------------------------------------------------
      const ST_EL_SKIP_OPS = [
        'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText',
        'drawImage', 'clearRect', 'moveTo', 'lineTo', 'quadraticCurveTo',
        'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect'
      ];
      function stElMakeDrawProxy(target, skipFn) {
        const isSkipped = function () {
          if (!skipFn) return false;
          try { return !!skipFn(stElCurRaw()); } catch (e) { return false; }
        };
        // متد همیشه «همین حالا» از خودِ بوم خوانده می‌شود تا پوشش‌های
        // فونت/چینش (که موقتاً fillText را عوض می‌کنند) از دست نروند.
        const withColor = function (op, key) {
          return function () {
            if (isSkipped()) return undefined;
            const fn = target[op];
            if (typeof fn !== 'function') return undefined;
            const ov = stElCurOv();
            const c = ov && ov[key];
            if (!c) return fn.apply(target, arguments);
            const old = target.fillStyle;
            try {
              target.fillStyle = c;
              return fn.apply(target, arguments);
            } finally {
              target.fillStyle = old;
            }
          };
        };
        const plain = function (op) {
          return function () {
            if (isSkipped()) return undefined;
            const fn = target[op];
            if (typeof fn !== 'function') return undefined;
            return fn.apply(target, arguments);
          };
        };
        // رنگِ «کادر» برای خط‌ها و کادرهای خطی (stroke) هم اعمال می‌شود
        const withStroke = function (op, key) {
          return function () {
            if (isSkipped()) return undefined;
            const fn = target[op];
            if (typeof fn !== 'function') return undefined;
            const ov = stElCurOv();
            const c = ov && ov[key];
            if (!c) return fn.apply(target, arguments);
            const old = target.strokeStyle;
            try {
              target.strokeStyle = c;
              return fn.apply(target, arguments);
            } finally {
              target.strokeStyle = old;
            }
          };
        };
        const H = {
          fillText: withColor('fillText', 'color'),
          strokeText: withColor('strokeText', 'color'),
          fill: withColor('fill', 'bg'),
          fillRect: withColor('fillRect', 'bg'),
          stroke: withStroke('stroke', 'bg'),
          strokeRect: withStroke('strokeRect', 'bg')
        };
        ST_EL_SKIP_OPS.forEach((op) => {
          if (H[op]) return;
          if (typeof target[op] === 'function') H[op] = plain(op);
        });
        const handler = {
          get: function (t, prop) {
            if (Object.prototype.hasOwnProperty.call(H, prop)) return H[prop];
            const v = t[prop];
            if (typeof v === 'function') return v.bind(t);
            return v;
          },
          set: function (t, prop, value) { t[prop] = value; return true; }
        };
        // همانند stElMakeProxy: خودِ بوم در .ctx برگردانده می‌شود
        return { ctx: new Proxy(target, handler) };
      }

      // ---------------------------------------------------------------------
      //  لایه‌بندیِ رندر برای «بیاور جلو / بفرست عقب»
      //  اگر هیچ المانی ترتیبِ دستی نداشته باشد، فقط یک رندر انجام می‌شود.
      // ---------------------------------------------------------------------
      function stElHasManualOrder() {
        const order = storyElDrawOrder || [];
        for (let i = 0; i < order.length; i++) {
          const o = elOvr(order[i]);
          if (o && Number.isFinite(Number(o.z)) && Number(o.z) !== i) return true;
        }
        return false;
      }
      function stElBands() {
        const order = storyElDrawOrder || [];
        if (!order.length) return null;
        if (!stElHasManualOrder()) return null;
        const zOf = (n) => {
          const o = elOvr(n);
          const z = o && Number(o.z);
          return Number.isFinite(z) ? z : order.indexOf(n);
        };
        const sorted = order.slice().sort((a, b) => zOf(a) - zOf(b));
        const bands = [];
        let cur = [], last = -1;
        sorted.forEach((n) => {
          const idx = order.indexOf(n);
          if (idx > last) { cur.push(n); last = idx; }
          else { bands.push(cur); cur = [n]; last = idx; }
        });
        if (cur.length) bands.push(cur);
        return bands;
      }
      function stElSkipFn(bandIdx, band) {
        const order = storyElDrawOrder || [];
        return function (raw) {
          if (raw === '__bg') return bandIdx > 0;
          if (raw === '__fb') return band.indexOf('photo') < 0;
          // چارچوبِ کلی (پس‌زمینهٔ کارت‌ها و خطوطِ تزئینی) بیرون از هر المان
          // رسم می‌شود؛ در حالتِ باندی باید فقط در نخستین باند کشیده شود،
          // وگرنه در هر باند دوباره روی هم انباشته و نیمه‌شفاف می‌شود.
          if (!raw) return bandIdx > 0;
          if (raw.charAt(0) === '_') return false;
          if (order.indexOf(raw) < 0) return false;
          return band.indexOf(raw) < 0;
        };
      }
      let stElTmpCanvas = null;
      function stElRenderStory(animTimeMs, ctx, customCtx, outW, outH) {
        const bands = stElBands();
        if (!bands) {
          const pr = stElMakeDrawProxy(ctx, null);
          return renderStoryCanvasInner(animTimeMs, pr.ctx, outW, outH);
        }
        const cw = ctx.canvas.width, ch = ctx.canvas.height;
        if (!stElTmpCanvas) stElTmpCanvas = document.createElement('canvas');
        const tmp = stElTmpCanvas;
        if (tmp.width !== cw || tmp.height !== ch) { tmp.width = cw; tmp.height = ch; }
        let out = null;
        for (let i = 0; i < bands.length; i++) {
          const tctx = tmp.getContext('2d');
          if (!tctx) break;
          tctx.clearRect(0, 0, cw, ch);
          const pr = stElMakeDrawProxy(tctx, stElSkipFn(i, bands[i]));
          const undoFs = stInstallFieldScale(tctx);
          // جابه‌جاییِ المان‌ها باید روی همان بومِ موقتی اعمال شود
          const savedElCtx = storyElCtx;
          storyElCtx = tctx;
          try {
            out = renderStoryCanvasInner(animTimeMs, pr.ctx, outW, outH);
          } catch (e) {
            console.warn('story band render failed', e);
          } finally {
            storyElCtx = savedElCtx;
            try { undoFs(); } catch (e) {}
          }
          ctx.save();
          try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(tmp, 0, 0); } catch (e) {}
          ctx.restore();
        }
        return out;
      }

      // ---------------------------------------------------------------------
      //  تاریخچهٔ بازگشت (Undo) برای هر المان
      // ---------------------------------------------------------------------
      function storyElHistKey(name) { return getStoryLayout() + '/' + name; }

      // ---------------------------------------------------------------------
      //  بازگشتِ سراسری (Undo/Redo برای کلِ چیدمانِ قالبِ جاری)
      //  هر تغییر (کشیدن، پدِ جهت، رنگ، ترتیب، بازنشانی) یک تصویرِ کامل از
      //  چیدمانِ همان قالب را در پشته می‌گذارد؛ Ctrl+Z / Ctrl+Shift+Z آن‌ها را
      //  برمی‌گردانند. این مستقل از بازگشتِ per-element است.
      // ---------------------------------------------------------------------
      let storyElGlobalHist = [];
      let storyElGlobalRedo = [];
      const ST_EL_GLOBAL_MAX = 60;

      function storyElGlobalSnapshot() {
        const lay = getStoryLayout();
        const src = (prefs.storyElements && prefs.storyElements[lay]) || null;
        return { layout: lay, data: src ? JSON.parse(JSON.stringify(src)) : null };
      }
      function storyElGlobalPush(snap) {
        storyElGlobalHist.push(snap || storyElGlobalSnapshot());
        if (storyElGlobalHist.length > ST_EL_GLOBAL_MAX) storyElGlobalHist.shift();
        storyElGlobalRedo = [];
        storyElSyncGlobalBtns();
      }
      function storyElGlobalApply(snap) {
        prefs.storyElements = prefs.storyElements || {};
        if (snap && snap.data) prefs.storyElements[snap.layout] = snap.data;
        else if (snap) delete prefs.storyElements[snap.layout];
        // اگر تغییر مربوط به قالبِ دیگری بود، همان قالب را نشان بده تا اثر دیده شود
        if (snap && snap.layout && snap.layout !== getStoryLayout()) {
          prefs.storyLayout = snap.layout;
          updateStoryThemeButtons();
          storySelElName = null;
          closeStoryElPop();
        }
        saveAllData();
        storyElNatKey = '';        // اندازه‌گیریِ دوباره (چیدمان عوض شده)
        renderStoryCanvas();
        syncStoryOverlay();
      }
      function storyElGlobalUndo() {
        if (!storyElGlobalHist.length) { showToast('تغییری برای بازگشت وجود ندارد'); return false; }
        const cur = storyElGlobalSnapshot();
        const snap = storyElGlobalHist.pop();
        storyElGlobalRedo.push(cur);
        storyElGlobalApply(snap);
        storyElSyncGlobalBtns();
        showToast('آخرین تغییر برگردانده شد');
        return true;
      }
      function storyElGlobalRedoFn() {
        if (!storyElGlobalRedo.length) { showToast('تغییری برای بازگشتِ به‌جلو وجود ندارد'); return false; }
        const cur = storyElGlobalSnapshot();
        const snap = storyElGlobalRedo.pop();
        storyElGlobalHist.push(cur);
        storyElGlobalApply(snap);
        storyElSyncGlobalBtns();
        showToast('تغییر دوباره اعمال شد');
        return true;
      }
      function storyElSyncGlobalBtns() {
        const u = $('stElUndoAllBtn'), r = $('stElRedoAllBtn');
        if (u) u.disabled = !storyElGlobalHist.length;
        if (r) r.disabled = !storyElGlobalRedo.length;
      }
      function storyElHistPush(name) {
        if (!name) return;
        const store = storyElStoreFor(getStoryLayout());
        const cur = store[name] ? JSON.parse(JSON.stringify(store[name])) : null;
        const key = storyElHistKey(name);
        if (!storyElHist[key]) storyElHist[key] = [];
        storyElHist[key].push(cur);
        if (storyElHist[key].length > 40) storyElHist[key].shift();
      }
      function storyElHistCount(name) {
        const a = storyElHist[storyElHistKey(name)];
        return a ? a.length : 0;
      }
      function storyElHistUndo(name) {
        const key = storyElHistKey(name);
        const arr = storyElHist[key];
        if (!arr || !arr.length) {
          showToast('تغییری برای بازگشت وجود ندارد');
          return false;
        }
        const snap = arr.pop();
        const store = storyElStoreFor(getStoryLayout());
        if (snap) store[name] = snap; else delete store[name];
        saveAllData();
        renderStoryCanvas();
        syncStoryOverlay();
        openStoryElPop(name);
        return true;
      }
      // نوشتنِ تغییر همراه با ثبتِ تاریخچه
      function elMutate(name, patch) {
        storyElHistPush(name);
        storyElGlobalPush();
        elOverrideWrite(name, patch);
        stElSyncUndoBtn(name);
      }
      // به‌روزرسانیِ وضعیتِ دکمهٔ «بازگشت» پس از هر تغییر
      function stElSyncUndoBtn(name) {
        const b = $('stElUndoBtn');
        if (!b) return;
        const n = storyElHistCount(name || storySelElName);
        b.disabled = n <= 0;
        b.textContent = n > 0 ? ('↩ بازگشت (' + toFaDigits(n) + ')') : '↩ بازگشت';
      }

      // ---------------------------------------------------------------------
      //  «وسط‌چین کردن» افقی + «بیاور جلو / بفرست عقب»
      // ---------------------------------------------------------------------
      function storyElCenterH(name) {
        const r = storyElRects[name];
        if (!r) return false;
        const w = r.w || 0;
        if (!w) return false;
        elMutate(name, { x: Math.round((ST_EL_W - w) / 2), y: r.y });
        renderStoryCanvas();
        syncStoryOverlay();
        openStoryElPop(name);
        showToast('المان در عرضِ استوری وسط قرار گرفت');
        return true;
      }
      function storyElSetZ(name, front) {
        const order = storyElDrawOrder || [];
        const idx = order.indexOf(name);
        const base = idx < 0 ? ST_EL_ORDER.indexOf(name) : idx;
        const maxZ = order.length + 2;
        elMutate(name, { z: front ? maxZ : -1 });
        renderStoryCanvas();
        syncStoryOverlay();
        openStoryElPop(name);
        showToast(front ? 'المان به بالای همهٔ المان‌ها آمد' : 'المان به پشتِ همهٔ المان‌ها رفت');
        return true;
      }

      // عکس تمام‌صفحه: کل بوم ۱۰۸۰×۱۹۲۰ را پر می‌کند
      function stElDrawFullBleed(ctx, W, H, th, anim) {        if (!stElFullBleed()) return false;
        const p = storyPhotos[0];
        if (!p || !p.img) return false;
        const pr = anim ? clamp01(anim.t / anim.dur) : 0;
        const z = anim ? 1 + 0.07 * pr : 1;
        ctx.save();
        drawCoverImage(ctx, p.img, 0, 0, W, H, 0, z, Math.sin(pr * Math.PI) * 0.3, 0);
        const g = ctx.createLinearGradient(0, 0, 0, H);
        if (th && th.isLight) {
          g.addColorStop(0, 'rgba(255,255,255,0.52)');
          g.addColorStop(0.45, 'rgba(255,255,255,0.24)');
          g.addColorStop(1, 'rgba(255,255,255,0.70)');
        } else {
          g.addColorStop(0, 'rgba(0,0,0,0.58)');
          g.addColorStop(0.45, 'rgba(0,0,0,0.26)');
          g.addColorStop(1, 'rgba(0,0,0,0.80)');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        return true;
      }

      // =====================================================================
      //  لایهٔ روی بوم: انتخاب، کشیدن، تغییر اندازه و پاپ‌آپ تنظیم
      // =====================================================================
      function stElCollectRects() {
        storyElRects = {};
        storyElOrder = [];
        const full = stElFullBleed();
        ST_EL_ORDER.forEach((name) => {
          // در حالت تمام‌صفحه، عکس پس‌زمینه است و دستگیرهٔ جداگانه نمی‌گیرد
          if (full && name === 'photo') return;
          const nat = storyElNat[name];
          if (!nat) return;
          storyElRects[name] = elEffective(name, nat);
          storyElOrder.push(name);
        });
        if (typeof window !== 'undefined') {
        }
      }

      // مستطیلِ نمایشی روی بوم — المان‌های تزئینی ممکن است از لبهٔ بوم بیرون بزنند
      // و اگر خیلی کوچک باشند، دستگیره‌شان به اندازهٔ قابل‌گرفتن بزرگ می‌شود.
      function stElViewRect(r) {
        const MIN = 54;
        let x0 = Math.max(0, Math.min(ST_EL_W, r.x));
        let y0 = Math.max(0, Math.min(ST_EL_H, r.y));
        let x1 = Math.max(0, Math.min(ST_EL_W, r.x + r.w));
        let y1 = Math.max(0, Math.min(ST_EL_H, r.y + r.h));
        let w = x1 - x0, h = y1 - y0;
        if (w < MIN) {
          const c = (x0 + x1) / 2;
          x0 = Math.max(0, Math.min(ST_EL_W - MIN, c - MIN / 2));
          x1 = x0 + MIN; w = MIN;
        }
        if (h < MIN) {
          const c = (y0 + y1) / 2;
          y0 = Math.max(0, Math.min(ST_EL_H - MIN, c - MIN / 2));
          y1 = y0 + MIN; h = MIN;
        }
        return { x: x0, y: y0, w: w, h: h };
      }

      // حالتِ «فقط المانِ انتخاب‌شده» و راهنمای ناحیهٔ امن
      function stElSoloOn() { return prefs.storySolo === true; }
      function stElSafeAreaOn() { return prefs.storySafeArea === true; }
      function stElSyncSafeArea() {
        const ov = $('stOverlay');
        if (!ov) return;
        let wrap = document.getElementById('stSafeArea');
        if (!stElSafeAreaOn()) { if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap); return; }
        if (wrap) return;
        wrap = document.createElement('div');
        wrap.id = 'stSafeArea';
        wrap.className = 'st-safe';
        wrap.innerHTML = '<div class="st-safe-band st-safe-top"></div><div class="st-safe-band st-safe-bottom"></div>';
        ov.appendChild(wrap);
      }

      function syncStoryOverlay() {
        const ov = $('stOverlay');
        if (!ov) return;
        const showGuides = prefs.storyGuides !== false;
        ov.classList.toggle('hidden', !showGuides);
        const bar = $('stEditBar');
        if (bar) bar.classList.toggle('st-on', showGuides);
        const fullBtn = $('stElFullPhotoBtn');
        if (fullBtn) fullBtn.textContent = stElFullBleed() ? '🖼 خروج از تمام‌صفحه' : '🖼 عکس تمام‌صفحه';
        const soloBtn = $('stSoloBtn');
        if (soloBtn) {
          soloBtn.classList.toggle('active', stElSoloOn());
          soloBtn.textContent = stElSoloOn() ? '🎯 همهٔ المان‌ها' : '🎯 فقط انتخاب‌شده';
        }
        const safeBtn = $('stSafeAreaBtn');
        if (safeBtn) safeBtn.classList.toggle('active', stElSafeAreaOn());
        if (!showGuides) {
          ov.innerHTML = '';
          storyElNodes = {};
          closeStoryElPop();
          syncStoryDecoRow();
          return;
        }
        const seen = new Set();
        stElZSorted(storyElOrder).forEach((name, idx) => {
          const r = storyElRects[name];
          if (!r) return;
          const meta = STORY_EL_META[name] || { label: name };
          const dr = meta.deco ? stElViewRect(r) : r;
          if (dr.w < 8 || dr.h < 8) return;
          // حالتِ «فقط المانِ انتخاب‌شده»
          if (stElSoloOn() && storySelElName && name !== storySelElName) return;
          seen.add(name);
          let node = storyElNodes[name];
          if (!node) {
            node = document.createElement('div');
            node.className = 'st-el';
            node.dataset.el = name;
            const tag = document.createElement('span');
            tag.className = 'st-el-tag';
            const rz = document.createElement('span');
            rz.className = 'st-el-rz';
            rz.dataset.rz = '1';
            node.appendChild(tag);
            node.appendChild(rz);
            ov.appendChild(node);
            storyElNodes[name] = node;
          }
          node.querySelector('.st-el-tag').textContent = meta.label;
          node.style.left = (dr.x / ST_EL_W * 100) + '%';
          node.style.top = (dr.y / ST_EL_H * 100) + '%';
          node.style.width = (dr.w / ST_EL_W * 100) + '%';
          node.style.height = (dr.h / ST_EL_H * 100) + '%';
          node.style.zIndex = meta.deco ? String(100 + idx) : String(idx + 1);
          node.classList.toggle('deco', !!meta.deco);
          node.classList.toggle('sel', name === storySelElName);
          node.classList.toggle('hid', elHidden(name));
        });
        Object.keys(storyElNodes).forEach((id) => {
          if (!seen.has(id)) {
            const n = storyElNodes[id];
            if (n && n.parentNode) n.parentNode.removeChild(n);
            delete storyElNodes[id];
          }
        });
        stElSyncSafeArea();
        syncStoryDecoRow();
      }

      // نوارِ انتخابِ سریعِ المان‌های تزئینیِ همین قالب
      function syncStoryDecoRow() {
        const row = $('stDecoRow');
        if (!row) return;
        const names = ST_EL_ORDER.filter((n) => {
          const m = STORY_EL_META[n];
          return m && m.deco && storyElNat[n] && storyElRects[n];
        });
        const sig = names.join(',');
        if (row.dataset.sig !== sig) {
          row.dataset.sig = sig;
          row.innerHTML = '';
          names.forEach((n) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'st-mini-pill';
            b.dataset.deco = n;
            b.textContent = STORY_EL_META[n].label;
            row.appendChild(b);
          });
          if (!names.length) {
            const s = document.createElement('span');
            s.style.cssText = 'font-size:10.5px;color:var(--text-3);';
            s.textContent = 'در این قالب المان تزئینیِ جدا ندارد.';
            row.appendChild(s);
          }
        }
        row.querySelectorAll('[data-deco]').forEach((b) => {
          b.classList.toggle('active', b.dataset.deco === storySelElName);
        });
      }

      function selectStoryElement(name) {
        storySelElName = name;
        syncStoryOverlay();
      }

      function ensureStoryElPop() {
        let pop = $('stElPop');
        if (pop) return pop;
        pop = document.createElement('div');
        pop.id = 'stElPop';
        pop.className = 'st-elpop';
        let fontOpts = '';
        try {
          fontOpts = Object.keys(STORY_FONTS).map((k) =>
            '<option value="' + k + '">' + STORY_FONTS[k].label + '</option>').join('');
        } catch (e) { fontOpts = ''; }
        pop.innerHTML =
          '<div class="st-elpop-head"><span id="stElPopTitle">المان</span><button type="button" id="stElPopClose" title="بستن">✕</button></div>' +
          '<div class="st-elpop-grid st-elpop-g4">' +
            '<button type="button" data-dir="up" title="بالا">▲</button>' +
            '<button type="button" data-dir="left" title="چپ">◀</button>' +
            '<button type="button" data-dir="right" title="راست">▶</button>' +
            '<button type="button" data-dir="down" title="پایین">▼</button>' +
          '</div>' +
          '<div class="st-elpop-row">' +
            '<select id="stElStep" title="اندازه جابه‌جایی">' +
              '<option value="4">۴ پیکسل</option><option value="8" selected>۸ پیکسل</option>' +
              '<option value="20">۲۰ پیکسل</option><option value="40">۴۰ پیکسل</option>' +
              '<option value="80">۸۰ پیکسل</option>' +
            '</select>' +
            '<span id="stElFsRow"><button type="button" data-fs="-1">−</button><b id="stElFsVal">۱۰۰٪</b><button type="button" data-fs="1">+</button></span>' +
          '</div>' +
          '<div class="st-elpop-row" id="stElFontRow">' +
            '<select id="stElFontSel">' + fontOpts + '</select>' +
          '</div>' +
          '<div class="st-elpop-grid st-elpop-g3" id="stElAlignRow">' +
            '<button type="button" data-align="right">راست</button>' +
            '<button type="button" data-align="center">وسط</button>' +
            '<button type="button" data-align="left">چپ</button>' +
          '</div>' +
          '<div class="st-elpop-row st-elpop-col" id="stElTextRow">' +
            '<textarea id="stElText" rows="2" placeholder="متن این المان"></textarea>' +
          '</div>' +
          '<div class="st-elpop-grid st-elpop-g3">' +
            '<button type="button" id="stElCenterBtn" title="وسط قرار دادن در عرض استوری">⊙ وسط</button>' +
            '<button type="button" id="stElColorBtn" title="رنگ متن"><i class="st-swatch" id="stElColorSw"></i>متن</button>' +
            '<button type="button" id="stElBgBtn" title="رنگ کادر"><i class="st-swatch" id="stElBgSw"></i>کادر</button>' +
          '</div>' +
          '<div class="st-elpop-grid st-elpop-g2">' +
            '<button type="button" id="stElFrontBtn" title="بیاور بالای همهٔ المان‌ها">⬆ بیاور جلو</button>' +
            '<button type="button" id="stElBackBtn" title="ببر پشت همهٔ المان‌ها">⬇ بفرست عقب</button>' +
          '</div>' +
          '<div class="st-elpop-grid st-elpop-g3">' +
            '<button type="button" id="stElUndoBtn" title="بازگشت به تغییر قبلی">↩ بازگشت</button>' +
            '<button type="button" id="stElResetBtn" title="بازگشت به حالت اولیه">↺ اولیه</button>' +
            '<button type="button" id="stElHideBtn" title="پنهان کردن این المان">🚫 پنهان</button>' +
          '</div>' +
          '<div class="st-elpop-grid st-elpop-g1" id="stElFullRow">' +
            '<button type="button" id="stElFullBtn" title="عکس تمام‌صفحه">🖼 عکس تمام‌صفحه</button>' +
          '</div>' +
          '<input type="color" id="stElColorInput" class="st-color-input" aria-hidden="true" tabindex="-1">' +
          '<input type="color" id="stElBgInput" class="st-color-input" aria-hidden="true" tabindex="-1">';
        document.body.appendChild(pop);
        bindStoryElPop(pop);
        return pop;
      }

      function closeStoryElPop() {
        const pop = $('stElPop');
        if (pop) pop.classList.remove('open');
      }

      function openStoryElPop(name) {
        const pop = ensureStoryElPop();
        const meta = STORY_EL_META[name];
        const rect = storyElRects[name];
        if (!meta || !rect) return;
        storySelElName = name;
        const ov = elOvr(name) || {};
        $('stElPopTitle').textContent = meta.label;
        $('stElFsRow').style.display = meta.deco ? 'none' : '';
        $('stElFontRow').style.display = meta.deco ? 'none' : '';
        $('stElAlignRow').style.display = meta.align ? '' : 'none';
        $('stElTextRow').style.display = meta.field ? '' : 'none';
        $('stElFullRow').style.display = meta.full ? '' : 'none';
        $('stElFsVal').textContent = toFaDigits(Math.round(elFs(name) * 100)) + '٪';
        try { $('stElFontSel').value = ov.font || (getStoryFontId && getStoryFontId()) || ''; } catch (e) {}
        if (meta.field) {
          const inp = $(meta.field);
          $('stElText').value = inp ? inp.value : '';
        }
        pop.querySelectorAll('[data-align]').forEach((b) => {
          b.classList.toggle('active', b.dataset.align === elAlign(name, 'center'));
        });
        $('stElHideBtn').textContent = ov.hidden ? '👁 نمایش' : '🚫 پنهان';
        $('stElFullBtn').textContent = elFull('photo') ? '🖼 خروج از تمام‌صفحه' : '🖼 عکس تمام‌صفحه';
        // رنگِ متن و کادر
        const cSw = $('stElColorSw'), bSw = $('stElBgSw');
        if (cSw) {
          const c = ov.color || '';
          cSw.style.background = c || 'transparent';
          cSw.classList.toggle('st-swatch-off', !c);
        }
        if (bSw) {
          const b = ov.bg || '';
          bSw.style.background = b || 'transparent';
          bSw.classList.toggle('st-swatch-off', !b);
        }
        const cIn = $('stElColorInput'), bIn = $('stElBgInput');
        if (cIn) cIn.value = ov.color || '#ffffff';
        if (bIn) bIn.value = ov.bg || '#1f2937';
        // تعدادِ بازگشت‌های موجود
        stElSyncUndoBtn(name);
        pop.classList.add('open');
        syncStoryOverlay();
        positionStoryElPop(pop, name);
      }

      function positionStoryElPop(pop, name) {
        const r = storyElRects[name];
        const wrap = $('stCanvasWrap');
        if (!r || !wrap) { pop.style.left = '12px'; pop.style.top = '12px'; return; }
        const wr = wrap.getBoundingClientRect();
        const l = wr.left + (r.x / ST_EL_W) * wr.width;
        const t = wr.top + (r.y / ST_EL_H) * wr.height;
        const pw = pop.offsetWidth || 256;
        const ph = pop.offsetHeight || 240;
        let left = l - pw - 12;
        if (left < 8) left = Math.min(l + (r.w / ST_EL_W) * wr.width + 12, window.innerWidth - pw - 8);
        let top = t;
        if (top + ph > window.innerHeight - 8) top = Math.max(8, window.innerHeight - ph - 8);
        pop.style.left = Math.max(8, Math.min(left, window.innerWidth - pw - 8)) + 'px';
        pop.style.top = Math.max(8, top) + 'px';
      }

      function bindStoryElPop(pop) {
        $('stElPopClose').addEventListener('click', () => { closeStoryElPop(); });
        pop.querySelectorAll('[data-dir]').forEach((b) => {
          b.addEventListener('click', () => {
            const name = storySelElName;
            const r = storyElRects[name];
            if (!r) return;
            const step = Number($('stElStep').value) || 8;
            let x = r.x, y = r.y;
            if (b.dataset.dir === 'up') y -= step;
            if (b.dataset.dir === 'down') y += step;
            if (b.dataset.dir === 'left') x -= step;
            if (b.dataset.dir === 'right') x += step;
            elMutate(name, {
              x: Math.round(stClamp(x, -r.w + 40, ST_EL_W - 40)),
              y: Math.round(stClamp(y, -r.h + 40, ST_EL_H - 40)),
              w: r.w, h: r.h
            });
            renderStoryCanvas();
            syncStoryOverlay();
            positionStoryElPop(pop, name);
          });
        });
        pop.querySelectorAll('[data-fs]').forEach((b) => {
          b.addEventListener('click', () => {
            const name = storySelElName;
            if (!name) return;
            storyElHistPush(name);
            storyElGlobalPush();
            const v = elBumpFs(name, Number(b.dataset.fs));
            $('stElFsVal').textContent = toFaDigits(Math.round(v * 100)) + '٪';
            renderStoryCanvas();
            syncStoryOverlay();
          });
        });
        const fontSel = $('stElFontSel');
        if (fontSel) {
          fontSel.addEventListener('change', () => {
            const name = storySelElName;
            if (!name) return;
            elMutate(name, { font: fontSel.value });
            renderStoryCanvas();
            syncStoryOverlay();
          });
        }
        pop.querySelectorAll('[data-align]').forEach((b) => {
          b.addEventListener('click', () => {
            const name = storySelElName;
            if (!name) return;
            elMutate(name, { align: b.dataset.align });
            pop.querySelectorAll('[data-align]').forEach((x) => x.classList.toggle('active', x === b));
            renderStoryCanvas();
            syncStoryOverlay();
          });
        });
        const ta = $('stElText');
        ta.addEventListener('input', () => {
          const meta = STORY_EL_META[storySelElName];
          if (!meta || !meta.field) return;
          const inp = $(meta.field);
          if (!inp) return;
          inp.value = ta.value;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        });
        $('stElFullBtn').addEventListener('click', () => {
          const name = storySelElName;
          if (name !== 'photo') return;
          const isFull = elFull('photo');
          elMutate('photo', isFull ? { full: false } : { full: true });
          renderStoryCanvas();
          syncStoryOverlay();
          openStoryElPop(name);
        });
        $('stElHideBtn').addEventListener('click', () => {
          const name = storySelElName;
          if (!name) return;
          const ov = elOvr(name) || {};
          elMutate(name, { hidden: !ov.hidden });
          renderStoryCanvas();
          syncStoryOverlay();
          openStoryElPop(name);
        });
        $('stElResetBtn').addEventListener('click', () => {
          const name = storySelElName;
          if (!name) return;
          storyElHistPush(name);
          storyElGlobalPush();
          const store = storyElStoreFor(getStoryLayout());
          delete store[name];
          saveAllData();
          renderStoryCanvas();
          syncStoryOverlay();
          openStoryElPop(name);
          showToast('این المان به حالت اولیهٔ قالب برگشت');
        });
        // --- وسط‌چین کردنِ افقی ---
        const centerBtn = $('stElCenterBtn');
        if (centerBtn) {
          centerBtn.addEventListener('click', () => {
            const name = storySelElName;
            if (!name) return;
            storyElCenterH(name);
          });
        }
        // --- بیاور جلو / بفرست عقب ---
        const frontBtn = $('stElFrontBtn');
        if (frontBtn) {
          frontBtn.addEventListener('click', () => {
            const name = storySelElName;
            if (!name) return;
            storyElSetZ(name, true);
          });
        }
        const backBtn = $('stElBackBtn');
        if (backBtn) {
          backBtn.addEventListener('click', () => {
            const name = storySelElName;
            if (!name) return;
            storyElSetZ(name, false);
          });
        }
        // --- بازگشت یک قدم ---
        const undoBtn = $('stElUndoBtn');
        if (undoBtn) {
          undoBtn.addEventListener('click', () => {
            const name = storySelElName;
            if (!name) return;
            storyElHistUndo(name);
          });
        }
        // --- رنگ متن و رنگ کادر ---
        const cBtn = $('stElColorBtn'), cIn = $('stElColorInput');
        if (cBtn && cIn) {
          cBtn.addEventListener('click', () => { try { cIn.click(); } catch (e) {} });
          cIn.addEventListener('input', () => {
            const name = storySelElName;
            if (!name) return;
            elMutate(name, { color: cIn.value });
            renderStoryCanvas();
            syncStoryOverlay();
            openStoryElPop(name);
          });
        }
        const bBtn = $('stElBgBtn'), bIn = $('stElBgInput');
        if (bBtn && bIn) {
          bBtn.addEventListener('click', () => { try { bIn.click(); } catch (e) {} });
          bIn.addEventListener('input', () => {
            const name = storySelElName;
            if (!name) return;
            elMutate(name, { bg: bIn.value });
            renderStoryCanvas();
            syncStoryOverlay();
            openStoryElPop(name);
          });
        }
      }

      function resetStoryElementLayout() {
        const lay = getStoryLayout();
        prefs.storyElements = prefs.storyElements || {};
        storyElGlobalPush();
        delete prefs.storyElements[lay];
        storySelElName = null;
        closeStoryElPop();
        saveAllData();
        renderStoryCanvas();
        syncStoryOverlay();
        showToast('چیدمان المان‌های این قالب به حالت اولیه برگشت');
      }

      function makeStoryPhotoFullscreen() {
        const wasFull = stElFullBleed();
        storyElGlobalPush();
        elOverrideWrite('photo', { full: !wasFull });
        renderStoryCanvas();
        syncStoryOverlay();
        const btn = $('stElFullPhotoBtn');
        if (btn) btn.textContent = (!wasFull) ? '🖼 خروج از تمام‌صفحه' : '🖼 عکس تمام‌صفحه';
        showToast(!wasFull ? 'عکس تمام‌صفحه شد — بقیهٔ المان‌ها روی آن می‌مانند' : 'عکس به حالت عادی برگشت');
      }

      // ---- رویدادهای لایهٔ روی بوم ----
      function bindStoryElementUI() {
        const ov = $('stOverlay');
        if (!ov) return;

        ov.addEventListener('pointerdown', (e) => {
          const handle = e.target.closest('.st-el');
          if (!handle) {
            closeStoryElPop();
            if (storyFsOn) storyFsBgDown(e);
            return;
          }
          const name = handle.dataset.el;
          const r = storyElRects[name];
          if (!r) return;
          storyElHistPush(name);
          selectStoryElement(name);
          const rect = ov.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          storyElDrag = {
            name: name,
            isRz: !!e.target.closest('[data-rz]'),
            startX: e.clientX, startY: e.clientY,
            ox: r.x, oy: r.y, ow: r.w, oh: r.h,
            rect: rect, moved: false,
            snap: storyElGlobalSnapshot()
          };
          handle.classList.add('dragging');
          try { ov.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
          e.stopPropagation();
        });

        ov.addEventListener('pointermove', (e) => {
          if (storyFsPanDrag) { storyFsBgMove(e); return; }
          const d = storyElDrag;
          if (!d) return;
          const dx = (e.clientX - d.startX) / d.rect.width * ST_EL_W;
          const dy = (e.clientY - d.startY) / d.rect.height * ST_EL_H;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true;
          const r = storyElRects[d.name];
          if (!r) return;
          const nat = storyElNat[d.name] || r;
          let x = d.ox, y = d.oy, w = d.ow, h = d.oh;
          if (d.isRz) {
            const sx = nat.w > 0 ? (d.ow + dx) / nat.w : 1;
            const sy = nat.h > 0 ? (d.oh + dy) / nat.h : 1;
            const s = stClamp(Math.max(sx, sy), 0.2, 3);
            w = Math.round(nat.w * s);
            h = Math.round(nat.h * s);
          } else {
            x = Math.round(stClamp(d.ox + dx, -d.ow + 40, ST_EL_W - 40));
            y = Math.round(stClamp(d.oy + dy, -d.oh + 40, ST_EL_H - 40));
          }
          elOverrideWrite(d.name, { x: x, y: y, w: w, h: h });
          if (!storyElRaf) {
            storyElRaf = requestAnimationFrame(() => {
              storyElRaf = 0;
              renderStoryCanvas();
              syncStoryOverlay();
            });
          }
          e.preventDefault();
        });

        const endDrag = (e) => {
          storyFsPanDrag = null;
          const d = storyElDrag;
          storyElDrag = null;
          if (!d) return;
          const node = storyElNodes[d.name];
          if (node) node.classList.remove('dragging');
          if (d.moved) { storyElGlobalPush(d.snap); saveAllData(); renderStoryCanvas(); syncStoryOverlay(); }
          else { openStoryElPop(d.name); }
          try { ov.releasePointerCapture(e.pointerId); } catch (err) {}
        };
        ov.addEventListener('pointerup', endDrag);
        ov.addEventListener('pointercancel', endDrag);

        const guidesBtn = $('stGuidesBtn');
        if (guidesBtn) {
          guidesBtn.addEventListener('click', () => {
            prefs.storyGuides = prefs.storyGuides === false;
            guidesBtn.textContent = prefs.storyGuides === false ? '👁 نمایش راهنما' : '🙈 پنهان کردن راهنما';
            saveAllData();
            syncStoryOverlay();
          });
        }
        const fullBtn = $('stElFullPhotoBtn');
        if (fullBtn) fullBtn.addEventListener('click', makeStoryPhotoFullscreen);
        const resetBtn = $('stElResetLayoutBtn');
        if (resetBtn) resetBtn.addEventListener('click', resetStoryElementLayout);
        const undoAllBtn = $('stElUndoAllBtn');
        if (undoAllBtn) undoAllBtn.addEventListener('click', () => { storyElGlobalUndo(); syncStoryOverlay(); });
        const redoAllBtn = $('stElRedoAllBtn');
        if (redoAllBtn) redoAllBtn.addEventListener('click', () => { storyElGlobalRedoFn(); syncStoryOverlay(); });
        const soloBtn = $('stSoloBtn');
        if (soloBtn) {
          soloBtn.addEventListener('click', () => {
            prefs.storySolo = !stElSoloOn();
            saveAllData();
            syncStoryOverlay();
          });
        }
        const safeBtn = $('stSafeAreaBtn');
        if (safeBtn) {
          safeBtn.addEventListener('click', () => {
            prefs.storySafeArea = !stElSafeAreaOn();
            saveAllData();
            syncStoryOverlay();
          });
        }
        storyElSyncGlobalBtns();
        const decoRow = $('stDecoRow');
        if (decoRow) {
          decoRow.addEventListener('click', (e) => {
            const b = e.target.closest('[data-deco]');
            if (!b) return;
            const name = b.dataset.deco;
            if (!name || !storyElRects[name]) return;
            selectStoryElement(name);
            openStoryElPop(name);
          });
        }
        ensureStoryFsBtn();
        bindStoryFsAuto();
        bindStoryStudioLayout();
      }

      // ---------------------------------------------------------------------
      //  چیدمانِ استودیو روی دسکتاپ
      //  • ستونِ «پیش‌نمایشِ بزرگ» کنارِ ستونِ «منو و تغییرات»
      //  • جداکنندهٔ کشیدنی برای تغییرِ عرضِ منو (کشیدن به کنار)
      //  • دکمهٔ پنهان/نمایان کردنِ منو + دوبار کلیک روی جداکننده
      //  • نوارِ میان‌بر برای دسترسیِ سریع به منوهای کشویی
      // ---------------------------------------------------------------------
      const ST_PANEL_MIN = 340;
      const ST_PANEL_MAX = 1000;
      function stStudioDesktop() {
        return !!(window.matchMedia && window.matchMedia('(min-width: 1024px)').matches);
      }
      function stPanelWidth() {
        const w = Number(prefs.storyPanelW);
        return (Number.isFinite(w) && w >= ST_PANEL_MIN && w <= ST_PANEL_MAX) ? Math.round(w) : 520;
      }
      function stPanelSetWidth(px, persist) {
        const body = $('stModalBody');
        if (!body) return;
        const w = Math.max(ST_PANEL_MIN, Math.min(ST_PANEL_MAX, Math.round(px || 0)));
        body.style.setProperty('--st-panel-w', w + 'px');
        if (persist) { prefs.storyPanelW = w; saveAllData(); }
      }
      function stPanelIsHidden() {
        const body = $('stModalBody');
        return !!(body && body.classList.contains('panel-hidden'));
      }
      // اندازهٔ پیش‌نمایش را دقیقاً با فضایِ واقعیِ ستون هماهنگ می‌کند
      // (به‌جای حدسِ ثابت با vh) تا هیچ‌چیز بریده نشود.
      function stStudioFitCanvas() {
        const card = document.querySelector('#storyModal .modal-card');
        const body = $('stModalBody');
        const wrap = $('stPreviewWrap');
        if (!card || !body || !wrap) return;
        const zoomed = wrap.classList.contains('zoomed');
        const head = card.querySelector('.modal-head');
        const foot = card.querySelector('.modal-foot');
        const tip = wrap.querySelector('.st-preview-tip');
        const bcs = getComputedStyle(body);
        let avail = card.getBoundingClientRect().height
          - (head ? head.getBoundingClientRect().height : 0)
          - (foot ? foot.getBoundingClientRect().height : 0)
          - (parseFloat(bcs.paddingTop) || 0) - (parseFloat(bcs.paddingBottom) || 0);
        if (!stStudioDesktop()) {
          body.style.removeProperty('--st-canvas-max');
          return;
        }
        // پدینگِ ستونِ پیش‌نمایش + راهنمای زیرِ بوم + فاصله
        avail -= 24 + (zoomed ? 0 : ((tip ? tip.getBoundingClientRect().height : 0) + 6));
        const px = Math.max(240, Math.floor(avail));
        body.style.setProperty('--st-canvas-max', px + 'px');
      }
      function stPanelApplyState() {
        const body = $('stModalBody');
        if (!body) return;
        const hidden = !!prefs.storyPanelHidden;
        body.classList.toggle('panel-hidden', hidden);
        const btn = $('stPanelToggleBtn');
        if (btn) btn.textContent = hidden ? 'نمایش منو' : 'پنهان کردن منو';
      }
      function stPanelToggle(force) {
        const body = $('stModalBody');
        if (!body) return;
        const hidden = (force === undefined) ? !stPanelIsHidden() : !!force;
        body.classList.toggle('panel-hidden', hidden);
        prefs.storyPanelHidden = hidden;
        saveAllData();
        const btn = $('stPanelToggleBtn');
        if (btn) btn.textContent = hidden ? 'نمایش منو' : 'پنهان کردن منو';
        // دستگیره‌های روی بوم باید دوباره جا بیفتند
        setTimeout(() => { stStudioFitCanvas(); syncStoryOverlay(); }, 40);
      }
      function bindStoryStudioLayout() {
        const body = $('stModalBody'), sp = $('stSplitter'), panel = $('stPanel');
        if (!body || !sp || !panel) return;
        // عرضِ ذخیره‌شده را برگردان
        stPanelSetWidth(stPanelWidth(), false);
        stPanelApplyState();

        let dragging = false, startX = 0, startW = 0, sign = 1;
        sp.addEventListener('pointerdown', (e) => {
          if (!stStudioDesktop()) return;
          const pr = panel.getBoundingClientRect();
          const br = body.getBoundingClientRect();
          if (!pr.width) return;
          dragging = true;
          startX = e.clientX;
          startW = pr.width;
          // اگر منو در سمتِ چپ باشد، کشیدن به راست آن را پهن‌تر می‌کند
          sign = (pr.left < br.left + br.width / 2) ? 1 : -1;
          sp.classList.add('active');
          document.body.classList.add('st-splitting');
          try { sp.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
        });
        sp.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          stPanelSetWidth(startW + sign * (e.clientX - startX), false);
        });
        const stop = (e) => {
          if (!dragging) return;
          dragging = false;
          sp.classList.remove('active');
          document.body.classList.remove('st-splitting');
          try { sp.releasePointerCapture(e.pointerId); } catch (err) {}
          const w = Math.round(panel.getBoundingClientRect().width);
          if (w > 0) stPanelSetWidth(w, true);
          stStudioFitCanvas();
          syncStoryOverlay();
        };
        sp.addEventListener('pointerup', stop);
        sp.addEventListener('pointercancel', stop);
        sp.addEventListener('dblclick', () => stPanelToggle());
        const tog = $('stPanelToggleBtn');
        if (tog) tog.addEventListener('click', () => stPanelToggle());
        // میان‌برِ دسترسی به منوهای کشویی
        document.querySelectorAll('#storyModal [data-acc-jump]').forEach((b) => {
          b.addEventListener('click', () => {
            const name = b.dataset.accJump;
            const head = document.querySelector('#storyModal .st-acc-head[data-acc="' + name + '"]');
            if (!head) return;
            const box = head.parentElement;
            document.querySelectorAll('#storyModal .st-acc').forEach((x) => x.classList.remove('open'));
            box.classList.add('open');
            try { head.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            catch (err) { head.scrollIntoView(); }
          });
        });
        // اگر پنجره کوچک شد، منو به حالتِ تک‌ستونی برگردد (عرضِ ذخیره‌شده حفظ می‌شود)
        try {
          const mq = window.matchMedia('(min-width: 1024px)');
          const onChange = () => {
            if (stStudioDesktop()) { stPanelSetWidth(stPanelWidth(), false); }
            stStudioFitCanvas();
            syncStoryOverlay();
          };
          if (mq.addEventListener) mq.addEventListener('change', onChange);
          else if (mq.addListener) mq.addListener(onChange);
        } catch (err) {}
        // اندازهٔ پیش‌نمایش همیشه با فضایِ واقعی هماهنگ بماند
        try {
          const stage = $('stStage');
          if (stage && window.ResizeObserver) {
            const ro = new ResizeObserver(() => stStudioFitCanvas());
            ro.observe(stage);
          }
        } catch (err) {}
        window.addEventListener('resize', () => { stStudioFitCanvas(); syncStoryOverlay(); });
        stStudioFitCanvas();
      }

      // ---------------------------------------------------------------------
      //  میان‌برهای صفحه‌کلیدِ ویرایشگرِ المان‌ها
      //  • ← → ↑ ↓ : جابه‌جاییِ المانِ انتخاب‌شده
      //  • Ctrl+Z / Ctrl+Shift+Z : بازگشت / بازگشتِ به‌جلو (سراسری)
      //  • Esc : بستنِ پاپ‌آپ و لغوِ انتخاب
      // ---------------------------------------------------------------------
      function storyElKeyTarget(e) {
        const t = e.target;
        if (!t) return true;
        const tag = (t.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
        if (t.isContentEditable) return false;
        return true;
      }
      function storyElNudgeSelected(dx, dy, step) {
        const name = storySelElName;
        const r = storyElRects[name];
        if (!name || !r) return false;
        const s = step || 8;
        elMutate(name, {
          x: Math.round(stClamp(r.x + dx * s, -r.w + 40, ST_EL_W - 40)),
          y: Math.round(stClamp(r.y + dy * s, -r.h + 40, ST_EL_H - 40)),
          w: r.w, h: r.h
        });
        renderStoryCanvas();
        syncStoryOverlay();
        return true;
      }
      function bindStoryElShortcuts() {
        document.addEventListener('keydown', (e) => {
          const modal = $('storyModal');
          if (!modal || !modal.classList.contains('open')) return;
          if (!storyElKeyTarget(e)) return;
          const key = e.key;
          // بازگشت / بازگشتِ به‌جلو
          if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'Z')) {
            e.preventDefault();
            if (e.shiftKey) storyElGlobalRedoFn(); else storyElGlobalUndo();
            return;
          }
          if ((e.ctrlKey || e.metaKey) && (key === 'y' || key === 'Y')) {
            e.preventDefault();
            storyElGlobalRedoFn();
            return;
          }
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          if (key === 'Escape') {
            if ($('stElPop') && $('stElPop').classList.contains('open')) { closeStoryElPop(); return; }
            if (storySelElName) { storySelElName = null; syncStoryOverlay(); }
            return;
          }
          if (!storySelElName) return;
          const big = e.shiftKey ? 40 : 8;
          if (key === 'ArrowLeft') { if (storyElNudgeSelected(-1, 0, big)) e.preventDefault(); }
          else if (key === 'ArrowRight') { if (storyElNudgeSelected(1, 0, big)) e.preventDefault(); }
          else if (key === 'ArrowUp') { if (storyElNudgeSelected(0, -1, big)) e.preventDefault(); }
          else if (key === 'ArrowDown') { if (storyElNudgeSelected(0, 1, big)) e.preventDefault(); }
        });
      }

      // =====================================================================
      //  نمایش تمام‌صفحهٔ استوری — حالتِ ویرایشِ واقعی روی کل صفحه
      //  ------------------------------------------------------------------
      //  • بوم (canvas + لایهٔ دستگیره‌ها) به یک لایهٔ fixed سراسری منتقل
      //    می‌شود تا کل صفحهٔ گوشی را بگیرد؛ چون دستگیره‌ها همراهِ بوم
      //    می‌روند، ویرایش مستقیم (کشیدن/تغییر اندازه/پاپ‌آپ) دقیقاً در
      //    همان حالت تمام‌صفحه کار می‌کند.
      //  • دو حالت نمایش: «جا دادن کامل» (کل استوری یکجا دیده می‌شود) و
      //    «پر کردن صفحه» (تمام صفحه، با کشیدنِ پس‌زمینه برای جابه‌جایی).
      //  • روی موبایل، به‌صورت خودکار هنگام باز شدن استودیوی استوری فعال
      //    می‌شود؛ روی دسکتاپ با دکمهٔ ⛶ در دسترس است.
      // =====================================================================
      let storyFsOn = false;
      let storyFsMode = 'fit';
      let storyFsPan = { x: 0, y: 0 };
      let storyFsPanDrag = null;
      let storyFsLastTap = 0;
      let storyFsHome = null;
      let storyFsNext = null;
      let storyFsToolsTimer = 0;

      const STORY_FS_ICON_X = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';
      const STORY_FS_ICON_EYE = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
      const STORY_FS_ICON_EYE_OFF = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 6.2A9.7 9.7 0 0 1 12 6c6.4 0 10 6 10 6a17.6 17.6 0 0 1-3.2 4.1M6.3 6.8C3.6 8.4 2 12 2 12s3.6 6 10 6c1.7 0 3.2-.5 4.5-1.3"/></svg>';
      const STORY_FS_ICON_EXPAND = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';


      // نوارِ ابزار بعد از چند ثانیه خودش پنهان می‌شود تا خودِ استوری کاملاً دیده شود
      function storyFsShowTools(delay) {
        const layer = $('stFsLayer');
        if (!layer) return;
        layer.classList.remove('hide-ui');
        const hideBtn = $('stFsHide');
        if (hideBtn) hideBtn.innerHTML = STORY_FS_ICON_EYE;
        if (storyFsToolsTimer) { clearTimeout(storyFsToolsTimer); storyFsToolsTimer = 0; }
        if (delay) {
          storyFsToolsTimer = setTimeout(() => {
            storyFsToolsTimer = 0;
            layer.classList.add('hide-ui');
            const hb = $('stFsHide');
            if (hb) hb.innerHTML = STORY_FS_ICON_EYE_OFF;
          }, delay);
        }
      }

      function storyFsHideTools() {
        const layer = $('stFsLayer');
        if (!layer) return;
        if (storyFsToolsTimer) { clearTimeout(storyFsToolsTimer); storyFsToolsTimer = 0; }
        layer.classList.add('hide-ui');
        const hb = $('stFsHide');
        if (hb) hb.innerHTML = STORY_FS_ICON_EYE_OFF;
      }


      function ensureStoryFsLayer() {
        let layer = $('stFsLayer');
        if (layer) return layer;
        layer = document.createElement('div');
        layer.id = 'stFsLayer';
        layer.className = 'st-fs-layer';
        layer.setAttribute('aria-hidden', 'true');
        layer.innerHTML =
          '<div class="st-fs-stage" id="stFsStage">' +
            '<button type="button" class="st-fs-fab st-fs-exit" id="stFsExit" title="خروج از تمام‌صفحه" aria-label="خروج از تمام‌صفحه">' + STORY_FS_ICON_X + '</button>' +
            '<button type="button" class="st-fs-fab st-fs-hide" id="stFsHide" title="پنهان‌کردن ابزارها" aria-label="پنهان‌کردن ابزارها">' + STORY_FS_ICON_EYE + '</button>' +
            '<div class="st-fs-hint" id="stFsHint"></div>' +
            '<div class="st-fs-tools" id="stFsTools">' +
              '<button type="button" id="stFsModeBtn">پر کردن صفحه</button>' +
              '<button type="button" id="stFsGuidesBtn">راهنما</button>' +
              '<button type="button" id="stFsPanelBtn">قالب و تنظیمات</button>' +
            '</div>' +
          '</div>';
        document.body.appendChild(layer);
        bindStoryFsLayer(layer);
        return layer;
      }

      function bindStoryFsLayer(layer) {
        const exitBtn = $('stFsExit');
        if (exitBtn) exitBtn.addEventListener('click', (e) => {
          e.stopPropagation(); e.preventDefault();
          exitStoryFullscreen();
        });
        const hideBtn = $('stFsHide');
        if (hideBtn) hideBtn.addEventListener('click', (e) => {
          e.stopPropagation(); e.preventDefault();
          if (layer.classList.contains('hide-ui')) storyFsShowTools(6000);
          else storyFsHideTools();
        });
        const modeBtn = $('stFsModeBtn');
        if (modeBtn) modeBtn.addEventListener('click', (e) => {
          e.stopPropagation(); e.preventDefault();
          toggleStoryFsMode();
        });
        const gBtn = $('stFsGuidesBtn');
        if (gBtn) gBtn.addEventListener('click', (e) => {
          e.stopPropagation(); e.preventDefault();
          prefs.storyGuides = prefs.storyGuides === false;
          saveAllData();
          syncStoryOverlay();
          storyFsSyncLabels();
        });
        const pBtn = $('stFsPanelBtn');
        if (pBtn) pBtn.addEventListener('click', (e) => {
          e.stopPropagation(); e.preventDefault();
          exitStoryFullscreen();
          const bar = document.querySelector('#storyModal [data-slayout]');
          if (bar && bar.scrollIntoView) {
            try { bar.scrollIntoView({ block: 'center' }); } catch (err) { bar.scrollIntoView(); }
          }
        });
        window.addEventListener('resize', () => { if (storyFsOn) storyFsLayout(); });
        window.addEventListener('orientationchange', () => {
          setTimeout(() => { if (storyFsOn) storyFsLayout(); }, 280);
        });
      }

      function storyFsSyncLabels() {
        const modeBtn = $('stFsModeBtn');
        if (modeBtn) modeBtn.textContent = storyFsMode === 'fill' ? 'جا دادن کامل' : 'پر کردن صفحه';
        const gBtn = $('stFsGuidesBtn');
        if (gBtn) gBtn.textContent = prefs.storyGuides === false ? 'نمایش راهنما' : 'پنهان‌کردن راهنما';
        const hint = $('stFsHint');
        if (hint) {
          hint.textContent = storyFsMode === 'fill'
            ? 'برای دیدنِ کلِ استوری: «جا دادن کامل» یا دوبار بزنید'
            : 'المان‌ها را بکشید · دوبار بزنید = پر کردن صفحه';
        }
      }

      // اندازه‌گذاری دقیقِ بوم بر اساس اندازهٔ واقعیِ صحنه
      function storyFsLayout() {
        const stage = $('stFsStage');
        const wrap = $('stCanvasWrap');
        const canvas = $('storyCanvas');
        if (!stage || !wrap || !canvas) return;
        const sw = stage.clientWidth, sh = stage.clientHeight;
        if (!sw || !sh) return;
        const kFit = Math.min(sw / ST_EL_W, sh / ST_EL_H);
        const kFill = Math.max(sw / ST_EL_W, sh / ST_EL_H);
        const k = storyFsMode === 'fill' ? kFill : kFit;
        const w = Math.max(1, Math.round(ST_EL_W * k));
        const h = Math.max(1, Math.round(ST_EL_H * k));
        canvas.style.maxWidth = 'none';
        canvas.style.maxHeight = 'none';
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        if (storyFsMode === 'fill') {
          storyFsPan.x = Math.max(sw - w, Math.min(0, storyFsPan.x));
          storyFsPan.y = Math.max(sh - h, Math.min(0, storyFsPan.y));
          wrap.style.transform = 'translate(' + Math.round(storyFsPan.x) + 'px,' + Math.round(storyFsPan.y) + 'px)';
        } else {
          storyFsPan.x = 0; storyFsPan.y = 0;
          wrap.style.transform = '';
        }
      }

      function enterStoryFullscreen() {
        const wrap = $('stCanvasWrap');
        const home = $('stPreviewWrap');
        if (!wrap || !home) return;
        const layer = ensureStoryFsLayer();
        const stage = $('stFsStage');
        if (!stage) return;
        if (!storyFsOn) {
          storyFsHome = home;
          storyFsNext = wrap.nextSibling;
          stage.insertBefore(wrap, stage.firstChild);
          layer.classList.add('open');
          layer.setAttribute('aria-hidden', 'false');
          storyFsOn = true;
          storyFsPan.x = 0; storyFsPan.y = 0;
          document.body.classList.add('st-fs-open');
          storyFsShowTools(5200);
        }
        storyFsSyncLabels();
        storyFsLayout();
        closeStoryElPop();
        syncStoryOverlay();
      }

      function exitStoryFullscreen() {
        const layer = $('stFsLayer');
        if (!layer || !storyFsOn) return;
        const wrap = $('stCanvasWrap');
        const canvas = $('storyCanvas');
        storyFsOn = false;
        storyFsPanDrag = null;
        if (storyFsToolsTimer) { clearTimeout(storyFsToolsTimer); storyFsToolsTimer = 0; }
        layer.classList.remove('open');
        layer.setAttribute('aria-hidden', 'true');
        if (canvas) {
          canvas.style.width = '';
          canvas.style.height = '';
          canvas.style.maxWidth = '';
          canvas.style.maxHeight = '';
        }
        if (wrap) {
          wrap.style.transform = '';
          if (storyFsHome) {
            if (storyFsNext && storyFsNext.parentNode === storyFsHome) storyFsHome.insertBefore(wrap, storyFsNext);
            else storyFsHome.appendChild(wrap);
          }
        }
        document.body.classList.remove('st-fs-open');
        storyFsHome = null;
        storyFsNext = null;
        closeStoryElPop();
        syncStoryOverlay();
      }

      function toggleStoryFsMode() {
        storyFsMode = storyFsMode === 'fill' ? 'fit' : 'fill';
        storyFsPan.x = 0; storyFsPan.y = 0;
        storyFsSyncLabels();
        storyFsLayout();
      }

      // دکمهٔ ⛶ روی پیش‌نمایش معمولی (برای دسکتاپ)
      function ensureStoryFsBtn() {
        const home = $('stPreviewWrap');
        if (!home) return null;
        let btn = $('stFsOpenBtn');
        if (btn) return btn;
        btn = document.createElement('button');
        btn.id = 'stFsOpenBtn';
        btn.type = 'button';
        btn.className = 'st-fs-open-btn';
        btn.title = 'نمایش تمام‌صفحهٔ استوری';
        btn.setAttribute('aria-label', 'نمایش تمام‌صفحهٔ استوری');
        btn.innerHTML = STORY_FS_ICON_EXPAND;
        home.appendChild(btn);
        btn.addEventListener('click', (e) => {
          e.stopPropagation(); e.preventDefault();
          enterStoryFullscreen();
        });
        return btn;
      }

      // باز/بسته شدن استودیوی استوری → ورود/خروج خودکار از حالت تمام‌صفحه
      function bindStoryFsAuto() {
        const modal = $('storyModal');
        if (!modal) return;
        let was = modal.classList.contains('open');
        const check = () => {
          const open = modal.classList.contains('open');
          if (open === was) return;
          was = open;
          if (open) {
            if (window.innerWidth < 900) enterStoryFullscreen();
          } else if (storyFsOn) {
            exitStoryFullscreen();
          }
        };
        try {
          const mo = new MutationObserver(check);
          mo.observe(modal, { attributes: true, attributeFilter: ['class'] });
        } catch (err) {}
      }

      // کشیدنِ پس‌زمینه در حالت «پر کردن صفحه» برای جابه‌جاییِ استوری
      function storyFsBgDown(e) {
        storyFsShowTools(3200);
        const now = Date.now();
        if (storyFsLastTap && (now - storyFsLastTap) < 320) {
          storyFsLastTap = 0;
          toggleStoryFsMode();
          return;
        }
        storyFsLastTap = now;
        if (storyFsMode !== 'fill') return;
        storyFsPanDrag = { x: e.clientX, y: e.clientY, ox: storyFsPan.x, oy: storyFsPan.y };
        const ov = $('stOverlay');
        try { ov.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
      }

      function storyFsBgMove(e) {
        const d = storyFsPanDrag;
        if (!d) return;
        const stage = $('stFsStage');
        const wrap = $('stCanvasWrap');
        if (!stage || !wrap) return;
        storyFsPan.x = d.ox + (e.clientX - d.x);
        storyFsPan.y = d.oy + (e.clientY - d.y);
        const sw = stage.clientWidth, sh = stage.clientHeight;
        const cw = wrap.offsetWidth, ch = wrap.offsetHeight;
        storyFsPan.x = Math.max(sw - cw, Math.min(0, storyFsPan.x));
        storyFsPan.y = Math.max(sh - ch, Math.min(0, storyFsPan.y));
        wrap.style.transform = 'translate(' + Math.round(storyFsPan.x) + 'px,' + Math.round(storyFsPan.y) + 'px)';
        e.preventDefault();
      }
