      // ---------------------------------------------------------------------
      //  کشیدنِ ردیف‌های افقی با ماوس (روی دسکتاپ)
      //  این ردیف‌ها (`.st-hscroll` و `.chip-row`) روی موبایل با انگشت به راست
      //  کشیده می‌شوند، ولی نوارِ اسکرولشان پنهان است و روی دسکتاپ هیچ راهی
      //  برای دیدنِ گزینه‌های سمتِ راست (پارکینگ، انباری، آسانسور، تم‌ها،
      //  فونت‌ها…) وجود نداشت. این کد امکانِ کشیدن با ماوس، چرخِ ماوس با
      //  Shift و نمایشِ محوِ لبه‌ها را اضافه می‌کند.
      // ---------------------------------------------------------------------
      const H_SCROLL_SEL = '.st-hscroll, .chip-row';
      function syncHScrollHints() {
        document.querySelectorAll(H_SCROLL_SEL).forEach((r) => {
          const over = r.scrollWidth - r.clientWidth > 4;
          r.classList.toggle('hscroll-over', over);
          if (!over) { r.classList.remove('hscroll-more-left', 'hscroll-more-right'); return; }
          // تشخیصِ لبه‌ها به‌صورتِ فیزیکی (مستقل از قراردادِ RTL/LTR مرورگر):
          // اگر اولین/آخرین فرزند از لبهٔ ظرف بیرون زده باشد، آن سمت محتوای بیشتری هست.
          const first = r.firstElementChild, last = r.lastElementChild;
          if (!first || !last) return;
          const rr = r.getBoundingClientRect();
          const fr = first.getBoundingClientRect();
          const lr = last.getBoundingClientRect();
          r.classList.toggle('hscroll-more-right', fr.right > rr.right + 1);
          r.classList.toggle('hscroll-more-left', lr.left < rr.left - 1);
        });
      }
      // نسبتِ جابه‌جاییِ محتوا به جابه‌جاییِ نوارِ اسکرول را می‌سنجد تا کشیدن
      // در چیدمانِ راست‌به‌چپ و چپ‌به‌راست یکسان کار کند.
      // مقدارِ برگشتی: dScrollLeft / dContentX  (در مرورگرهای امروزی ‎-1‎ است)
      function hScrollRatio(r) {
        const first = r.firstElementChild;
        if (!first) return null;
        const s0 = r.scrollLeft;
        const x0 = first.getBoundingClientRect().left;
        const tryAt = (s) => {
          r.scrollLeft = s;
          return { s: r.scrollLeft, x: first.getBoundingClientRect().left };
        };
        let a = tryAt(s0 + 20);
        if (Math.abs(a.x - x0) < 1 || a.s === s0) a = tryAt(s0 - 20);
        r.scrollLeft = s0;
        const dS = a.s - s0, dX = a.x - x0;
        if (!dS || Math.abs(dX) < 1) return null;
        return dS / dX;
      }
      function bindHScrollDrag() {
        let row = null, down = false, startX = 0, startScroll = 0, ratio = -1, moved = 0;
        // توجه: از setPointerCapture استفاده نمی‌کنیم چون در کروم باعث می‌شود
        // کلیکِ بعدی به‌جای دکمه، به خودِ ردیف هدف بزند.
        document.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'touch') return;   // روی موبایل لمسی کار می‌کند
          if (e.button !== 0) return;
          const r = e.target && e.target.closest ? e.target.closest(H_SCROLL_SEL) : null;
          if (!r) return;
          if (r.scrollWidth - r.clientWidth < 6) return;   // چیزی برای اسکرول نیست
          row = r; down = true; moved = 0;
          startX = e.clientX; startScroll = r.scrollLeft;
          const rt = hScrollRatio(r);
          ratio = (rt === null || !isFinite(rt)) ? -1 : rt;
        }, true);
        document.addEventListener('pointermove', (e) => {
          if (!down || !row) return;
          const dx = e.clientX - startX;
          if (!moved) {
            if (Math.abs(dx) < 6) return;
            moved = 1;
            row.classList.add('hdrag');
          }
          e.preventDefault();
          row.scrollLeft = startScroll + ratio * dx;
        }, true);
        const endDrag = () => {
          if (!down || !row) return;
          down = false;
          const r = row;
          r.classList.remove('hdrag');
          if (moved) {
            // کلیکِ ناخواسته روی دکمه‌ها را خنثی کن
            const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
            r.addEventListener('click', swallow, true);
            setTimeout(() => { try { r.removeEventListener('click', swallow, true); } catch (err) {} }, 120);
          }
          moved = 0; row = null;
        };
        document.addEventListener('pointerup', endDrag, true);
        document.addEventListener('pointercancel', endDrag, true);
        // چرخِ ماوس با Shift = اسکرولِ افقی (با رعایتِ جهتِ RTL/LTR)
        document.addEventListener('wheel', (e) => {
          if (!e.shiftKey) return;
          const r = e.target && e.target.closest ? e.target.closest(H_SCROLL_SEL) : null;
          if (!r) return;
          if (r.scrollWidth - r.clientWidth < 6) return;
          e.preventDefault();
          const rtl = getComputedStyle(r).direction === 'rtl';
          const rt = hScrollRatio(r);
          const k = (rt === null || !isFinite(rt)) ? -1 : rt;
          // deltaY مثبت = حرکت به جلو در محورِ افقی (همان جهتِ اسکرولِ لمسی)
          r.scrollLeft += k * (rtl ? 1 : -1) * e.deltaY;
        }, { passive: false, capture: true });
        document.addEventListener('scroll', syncHScrollHints, true);
        window.addEventListener('resize', syncHScrollHints);
        try {
          if (window.ResizeObserver) {
            const ro = new ResizeObserver(syncHScrollHints);
            document.querySelectorAll(H_SCROLL_SEL).forEach((r) => ro.observe(r));
          }
        } catch (err) {}
        // اگر محتوایِ ردیف عوض شد (مثلاً ۸ گزینهٔ مشخصات) دوباره حساب کن
        try {
          if (window.MutationObserver) {
            const mo = new MutationObserver(syncHScrollHints);
            document.querySelectorAll(H_SCROLL_SEL).forEach((r) => mo.observe(r, { childList: true, subtree: true, characterData: true }));
          }
        } catch (err) {}
        setTimeout(syncHScrollHints, 80);
      }
