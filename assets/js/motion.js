/* ════════════════════════════════════════════════════════════
   PHIREWORX MOTION SYSTEM v1
   Self-contained. Auto-targets existing elements. No HTML edits.
   Respects prefers-reduced-motion. Safe fallbacks everywhere.
   ════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__pwMotion) return; // guard against double-include
  window.__pwMotion = true;

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var docEl = document.documentElement;
  docEl.classList.add(REDUCED ? 'pw-reduced' : 'pw-motion');
  // Dec 24 2026: form placeholders while a 17hats form loads (no shimmer under reduced motion)
  function formSkeletons(still) {
    var css = document.createElement('style');
    css.textContent = '.pw-formwrap{position:relative}.pw-formwrap.wait{min-height:560px}' +
      '.pw-formskel{position:absolute;inset:0;z-index:3;padding:28px 24px;display:flex;flex-direction:column;gap:18px;pointer-events:none;transition:opacity .35s ease}' +
      '.pw-formskel i{display:block;border-radius:6px;background:linear-gradient(100deg,rgba(128,128,128,.13) 30%,rgba(128,128,128,.26) 50%,rgba(128,128,128,.13) 70%);background-size:300% 100%;' +
      (still ? '' : 'animation:pwSkel 1.4s ease-in-out infinite;') + '}' +
      '.pw-formskel .l{height:12px;width:28%}.pw-formskel .f{height:46px;width:100%}.pw-formskel .b{height:50px;width:42%;margin-top:6px}' +
      '.pw-formskel.done{opacity:0}@keyframes pwSkel{from{background-position:100% 0}to{background-position:0 0}}';
    document.head.appendChild(css);
    Array.prototype.forEach.call(document.querySelectorAll('iframe[src*="17hats.com"]'), function (fr) {
      if (fr.parentNode.classList.contains('pw-formwrap')) return;
      var wrap = document.createElement('div'); wrap.className = 'pw-formwrap wait';
      fr.parentNode.insertBefore(wrap, fr); wrap.appendChild(fr);
      var sk = document.createElement('div'); sk.className = 'pw-formskel'; sk.setAttribute('aria-hidden', 'true');
      sk.innerHTML = '<i class="l"></i><i class="f"></i><i class="l"></i><i class="f"></i><i class="l"></i><i class="f"></i><i class="l"></i><i class="f"></i><i class="b"></i>';
      wrap.appendChild(sk);
      var gone = false, hide = function () { if (gone) return; gone = true; sk.classList.add('done'); wrap.classList.remove('wait'); setTimeout(function () { sk.remove(); }, 400); };
      fr.addEventListener('load', function () { setTimeout(hide, 250); });
      if (window.ResizeObserver) {                     // 17hats resizes its frame once the form is drawn
        var h0 = fr.offsetHeight, ro = new ResizeObserver(function () { if (Math.abs(fr.offsetHeight - h0) > 4) { ro.disconnect(); hide(); } });
        ro.observe(fr);
      }
      setTimeout(hide, 5000);                          // never leave it up if the form is slow to say it loaded
    });
  }
  if (REDUCED) {
    // Still enable the lightbox utility (not decoration) under reduced motion
    onReady(function () { try { initLightbox(); } catch (e) {} try { formSkeletons(true); } catch (e) {} });
    return;
  }

  /* ───────────────────────────── helpers ───────────────────────────── */
  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else { fn(); }
  }
  function raf(fn) { return window.requestAnimationFrame(fn); }

  /* ════════════════════════════════════════════════════════════
     1. SCROLL PROGRESS BAR — thin amber line at very top
     ════════════════════════════════════════════════════════════ */
  function initProgressBar() {
    var bar = document.createElement('div');
    bar.id = 'pw-progress';
    document.body.appendChild(bar);
    var ticking = false;
    function update() {
      var h = docEl.scrollHeight - window.innerHeight;
      var p = h > 0 ? (window.scrollY / h) : 0;
      bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, p)) + ')';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; raf(update); }
    }, { passive: true });
    update();
  }

  /* ════════════════════════════════════════════════════════════
     2. NAV SCROLL STATE — shadow + tighter feel once scrolled
     ════════════════════════════════════════════════════════════ */
  function initNavState() {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var ticking = false;
    function update() {
      nav.classList.toggle('pw-scrolled', window.scrollY > 12);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; raf(update); }
    }, { passive: true });
    update();
  }

  /* ════════════════════════════════════════════════════════════
     3. HERO ENTRANCE — staggered load-in on homepage hero
     ════════════════════════════════════════════════════════════ */
  function initHeroEntrance() {
    var hero = document.querySelector('.hero');
    if (!hero) return;
    var seq = [
      '.hero-eyebrow',
      '.hero-h1 > span:nth-of-type(1)',
      '.hero-h1 > span:nth-of-type(2)',
      '.hero-h1 > span:nth-of-type(3)',
      '.hero-sub',
      '.hero-btns',
      '.hero-stats'
    ];
    var delay = 0;
    seq.forEach(function (sel) {
      var el = hero.querySelector(sel);
      if (!el) return;
      el.classList.add('pw-hero-item');
      el.style.transitionDelay = delay + 'ms';
      delay += 110;
    });
    // hero visual slides in from the right slightly later
    var visual = hero.querySelector('.hero-visual');
    if (visual) {
      visual.classList.add('pw-hero-visual');
      visual.style.transitionDelay = '250ms';
    }
    // trigger on next frame so transitions run
    raf(function () { raf(function () {
      hero.classList.add('pw-hero-in');
    }); });
  }

  /* ════════════════════════════════════════════════════════════
     4. SCROLL REVEALS — fade-up for sections, cards, grids
        Auto-tags existing elements. Staggers siblings in grids.
     ════════════════════════════════════════════════════════════ */
  var SINGLE_TARGETS = [
    '.section-eyebrow', '.section-title', '.section-desc', '.section-sub',
    '.page-hero-eyebrow', '.page-hero-title', '.page-hero-sub',
    '.cta-title', '.pricing-header-title', '.faq-category-title',
    '.hs-notice', '.hs-form-section', '.compare-table-wrap',
    '.pricing-block', '.policy-section', '.tm-term-title'
  ];
  var GROUP_TARGETS = [
    '.service-card', '.testimonial-card', '.booking-card', '.feature-card',
    '.gallery-item', '.shoot-gallery-item', '.media-gallery-cell', '.photo-strip-cell',
    '.process-step', '.how-step', '.timeline-step',
    '.ideal-program-card', '.ideal-item', '.included-item', '.deliverable-item',
    '.checklist-item', '.shoot-feature', '.td-feature', '.banner-type-card',
    '.banner-row-item', '.pricing-tier', '.acc-item', '.svc-fact',
    '.pricing-includes-item', '.media-hero-stat'
  ];

  var observer = null;
  function getObserver() {
    if (observer) return observer;
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('pw-in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    return observer;
  }

  function tagReveals(root) {
    root = root || document;
    var obs = getObserver();

    SINGLE_TARGETS.forEach(function (sel) {
      var els = root.querySelectorAll(sel);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.classList.contains('pw-reveal') || el.closest('.hero')) continue;
        el.classList.add('pw-reveal');
        obs.observe(el);
      }
    });

    GROUP_TARGETS.forEach(function (sel) {
      var els = root.querySelectorAll(sel);
      // group by parent for stagger
      var byParent = new Map();
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.classList.contains('pw-reveal') || el.closest('.hero')) continue;
        var p = el.parentElement;
        if (!byParent.has(p)) byParent.set(p, []);
        byParent.get(p).push(el);
      }
      byParent.forEach(function (group) {
        group.forEach(function (el, idx) {
          el.classList.add('pw-reveal');
          el.style.transitionDelay = Math.min(idx * 80, 480) + 'ms';
          obs.observe(el);
        });
      });
    });
  }

  /* ════════════════════════════════════════════════════════════
     5. STAT COUNTERS — count up when stats scroll into view
        Handles "14+", "50K+", "4.9★", "98%", "100%", "7-10"
     ════════════════════════════════════════════════════════════ */
  function initCounters() {
    var nums = document.querySelectorAll('.hero-stat-num, .media-hero-stat-num');
    if (!nums.length) return;
    var cObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        cObs.unobserve(entry.target);
        animateCounter(entry.target);
      });
    }, { threshold: 0.4 });
    nums.forEach(function (el) { cObs.observe(el); });
  }

  function animateCounter(el) {
    // first text node holds the number; suffix spans stay untouched
    var node = null;
    for (var i = 0; i < el.childNodes.length; i++) {
      if (el.childNodes[i].nodeType === 3 && el.childNodes[i].textContent.trim()) {
        node = el.childNodes[i]; break;
      }
    }
    if (!node) return;
    var raw = node.textContent.trim();
    // ranges like "7-10" — animate the second part, keep "7-" prefix
    var range = raw.match(/^(\d+\s*[-–]\s*)(\d+(?:\.\d+)?)$/);
    var prefix = '';
    var targetStr = raw;
    if (range) { prefix = range[1]; targetStr = range[2]; }
    var target = parseFloat(targetStr);
    if (isNaN(target)) return;
    var decimals = (targetStr.split('.')[1] || '').length;
    var dur = 1400;
    var start = null;
    function ease(t) { return 1 - Math.pow(1 - t, 4); } // easeOutQuart
    function frame(ts) {
      if (!start) start = ts;
      var fin = el.getAttribute('data-final'); // set by cms.js when /admin changes the number
      if (fin && fin !== targetStr && !isNaN(parseFloat(fin))) {
        targetStr = fin; target = parseFloat(fin); decimals = (fin.split('.')[1] || '').length;
      }
      var p = Math.min(1, (ts - start) / dur);
      var val = (target * ease(p)).toFixed(decimals);
      node.textContent = prefix + val;
      if (p < 1) raf(frame);
      else node.textContent = prefix + targetStr;
    }
    node.textContent = prefix + (0).toFixed(decimals);
    raf(frame);
  }

  /* ════════════════════════════════════════════════════════════
     6. SUBTLE PARALLAX — hero visuals drift gently on scroll
     ════════════════════════════════════════════════════════════ */
  function initParallax() {
    var targets = [];
    var grid = document.querySelector('.hero-visual-grid');
    if (grid) {
      var cells = grid.children;
      for (var i = 0; i < cells.length; i++) {
        targets.push({ el: cells[i], speed: (i % 2 === 0 ? -1 : 1) * (0.03 + (i % 3) * 0.015) });
      }
    }
    var glow = document.querySelector('.hero-glow');
    if (glow) targets.push({ el: glow, speed: 0.08 });
    if (!targets.length) return;

    var ticking = false;
    function update() {
      var y = window.scrollY;
      if (y < window.innerHeight * 1.4) {
        for (var i = 0; i < targets.length; i++) {
          targets[i].el.style.transform = 'translate3d(0,' + (y * targets[i].speed).toFixed(1) + 'px,0)';
        }
      }
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; raf(update); }
    }, { passive: true });
  }

  /* ════════════════════════════════════════════════════════════
     7. BADGE DOT PULSE — make the "NOW BOOKING" dot breathe
     ════════════════════════════════════════════════════════════ */
  function initBadgePulse() {
    // common patterns: a span/div dot inside hero-badge or eyebrow-ish badges
    var badges = document.querySelectorAll('.hero-badge, .now-booking, [class*="badge"]');
    badges.forEach(function (b) {
      var dot = b.querySelector('[class*="dot"], span:first-child');
      if (dot && dot.textContent.trim().length <= 1) dot.classList.add('pw-pulse');
    });
  }

  /* ════════════════════════════════════════════════════════════
     8. ASYNC CONTENT — re-tag after CMS loaders inject content
     ════════════════════════════════════════════════════════════ */
  function watchAsyncContent() {
    [600, 1500, 3000].forEach(function (t) {
      setTimeout(function () { try { tagReveals(); } catch (e) {} }, t);
    });
  }

  /* ════════════════════════════════════════════════════════════
     SAFETY NET — if anything goes wrong, force everything visible
     ════════════════════════════════════════════════════════════ */
  function safetyNet() {
    setTimeout(function () {
      var hidden = document.querySelectorAll('.pw-reveal:not(.pw-in)');
      for (var i = 0; i < hidden.length; i++) {
        var r = hidden[i].getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) hidden[i].classList.add('pw-in');
      }
    }, 4000);
  }


  /* ════════════════════════════════════════════════════════════
     9. LIGHTBOX — click any [data-lightbox] image to enlarge.
        Uses the .lb-overlay markup already on every page.
        Works regardless of reduced-motion (it's a utility, not decoration).
     ════════════════════════════════════════════════════════════ */
  function initLightbox() {
    var overlay = document.getElementById('lb-overlay');
    var lbImg = document.getElementById('lb-img');
    if (!overlay || !lbImg) return;
    var closeBtn = document.getElementById('lb-close');
    var prevBtn = document.getElementById('lb-prev');
    var nextBtn = document.getElementById('lb-next');

    var gallery = [];
    var current = -1;
    var historyPushed = false;

    if (closeBtn) {
      closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6l12 12"/></svg>';
      closeBtn.setAttribute('role', 'button');
      closeBtn.setAttribute('tabindex', '0');
      closeBtn.setAttribute('aria-label', 'Close photo');
      closeBtn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); }
      });
    }

    function collect() {
      gallery = Array.prototype.slice.call(document.querySelectorAll('img[data-lightbox]'));
    }
    function show(i) {
      if (!gallery.length) return;
      current = (i + gallery.length) % gallery.length;
      var src = gallery[current].getAttribute('src');
      var alt = gallery[current].getAttribute('alt') || '';
      lbImg.setAttribute('src', src);
      lbImg.setAttribute('alt', alt);
      var opening = !overlay.classList.contains('active');
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
      // Phone Back button closes the photo instead of leaving the page
      if (opening && !historyPushed && window.history && history.pushState) {
        try { history.pushState({ lb: true }, ''); historyPushed = true; } catch (err) {}
      }
      // toggle arrows if only one image
      var multi = gallery.length > 1;
      if (prevBtn) prevBtn.style.display = multi ? '' : 'none';
      if (nextBtn) nextBtn.style.display = multi ? '' : 'none';
    }
    function hide() {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
      lbImg.setAttribute('src', '');
      lbImg.style.transform = '';
      lbImg.style.opacity = '';
      current = -1;
    }
    // Dec 24 2026: "expand the same element": the photo grows out of the thumbnail
    // that was tapped and shrinks back into it on close. Skipped under reduced motion.
    var EASE = 'cubic-bezier(.2,.8,.2,1)', animating = false;
    function visible(r) { return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight; }
    function offset(a, b) {           // transform that puts the big image (b) over the thumbnail (a)
      var k = a.width / b.width;
      return 'translate(' + ((a.left + a.width / 2) - (b.left + b.width / 2)) + 'px,' +
             ((a.top + a.height / 2) - (b.top + b.height / 2)) + 'px) scale(' + k + ')';
    }
    function growFrom(el) {
      if (REDUCED || !el) return;
      var a = el.getBoundingClientRect(); if (!visible(a)) return;
      function go() {
        var b = lbImg.getBoundingClientRect(); if (!b.width) return;
        lbImg.style.transition = 'none';
        lbImg.style.transform = offset(a, b);
        overlay.style.transition = 'none'; overlay.style.backgroundColor = 'rgba(0,0,0,0)';
        lbImg.getBoundingClientRect();                     // commit the start position
        lbImg.style.transition = 'transform .34s ' + EASE;
        overlay.style.transition = 'background-color .3s ease';
        lbImg.style.transform = ''; overlay.style.backgroundColor = '';
        setTimeout(function () { lbImg.style.transition = ''; overlay.style.transition = ''; }, 380);
      }
      if (lbImg.complete && lbImg.naturalWidth) raf(go);
      else lbImg.addEventListener('load', function () { raf(go); }, { once: true });
    }
    function shrinkThen(done) {
      var el = current >= 0 ? gallery[current] : null;
      var a = el && el.getBoundingClientRect(), b = lbImg.getBoundingClientRect();
      if (REDUCED || !el || !visible(a) || !b.width || animating) { done(); return; }
      animating = true;
      lbImg.style.transition = 'transform .26s ' + EASE + ', opacity .26s ease';
      overlay.style.transition = 'background-color .26s ease';
      lbImg.style.transform = offset(a, b); overlay.style.backgroundColor = 'rgba(0,0,0,0)';
      setTimeout(function () {
        animating = false; lbImg.style.transition = ''; overlay.style.transition = ''; overlay.style.backgroundColor = '';
        done();
      }, 270);
    }
    // Close from the X, backdrop or Esc: also drop the history entry we added
    function close() {
      if (!overlay.classList.contains('active')) return;
      if (historyPushed) { historyPushed = false; history.back(); }
      shrinkThen(hide);
    }
    window.addEventListener('popstate', function () {
      if (historyPushed) { historyPushed = false; hide(); }
    });

    // Swipe down to close, swipe left/right for next/previous (touch)
    var sx = 0, sy = 0, tracking = false;
    overlay.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { tracking = false; return; }
      tracking = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    overlay.addEventListener('touchmove', function (e) {
      if (!tracking) return;
      var dy = e.touches[0].clientY - sy, dx = e.touches[0].clientX - sx;
      if (dy > 0 && dy > Math.abs(dx)) {
        lbImg.style.transform = 'translateY(' + dy + 'px)';
        lbImg.style.opacity = String(Math.max(0.3, 1 - dy / 400));
      }
    }, { passive: true });
    overlay.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (dy > 90 && dy > Math.abs(dx)) { close(); return; }
      lbImg.style.transform = ''; lbImg.style.opacity = '';
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && gallery.length > 1) show(current + (dx < 0 ? 1 : -1));
    });

    // Delegate clicks so async-injected images (CMS galleries) work too
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.tagName === 'IMG' && t.hasAttribute('data-lightbox')) {
        e.preventDefault();
        collect();
        var idx = gallery.indexOf(t);
        show(idx < 0 ? 0 : idx);
        growFrom(t);
      }
    });

    if (closeBtn) closeBtn.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    if (prevBtn) prevBtn.addEventListener('click', function (e) { e.stopPropagation(); show(current - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function (e) { e.stopPropagation(); show(current + 1); });

    // Click backdrop (but not the image) closes
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || (e.target.classList && e.target.classList.contains('lb-img-wrap'))) close();
    });

    // Keyboard: Esc closes, arrows navigate
    document.addEventListener('keydown', function (e) {
      if (!overlay.classList.contains('active')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(current - 1);
      else if (e.key === 'ArrowRight') show(current + 1);
    });

    // expose for any external re-init
    window.initLightbox = function () { collect(); };
    collect();
  }

  /* ════════════════════════════════════════════════════════════
     10. FORM SKELETON (Dec 24 2026) — while a 17hats form loads, a
         form-shaped placeholder shimmers in its place, then fades out.
     ════════════════════════════════════════════════════════════ */
  function initFormSkeletons() { formSkeletons(false); }
  /* ───────────────────────────── boot ───────────────────────────── */
  onReady(function () {
    try { initProgressBar(); } catch (e) {}
    try { initFormSkeletons(); } catch (e) {}
    try { initNavState(); } catch (e) {}
    try { initHeroEntrance(); } catch (e) {}
    try { tagReveals(); } catch (e) {}
    try { initCounters(); } catch (e) {}
    try { initParallax(); } catch (e) {}
    try { initBadgePulse(); } catch (e) {}
    try { initLightbox(); } catch (e) {}
    try { watchAsyncContent(); } catch (e) {}
    try { safetyNet(); } catch (e) {}
  });
})();
