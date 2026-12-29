/* ATC site behaviour: scrolling, reveals, enquiry list, strands, walk, strings. */
(function () {
  'use strict';
  window.__atc = 1;
  var D = document, H = D.documentElement, W = window, still = H.classList.contains('still'), rtl = H.dir === 'rtl', ar = H.lang === 'ar';
  var $ = function (s, r) { return (r || D).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  var store = { get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  gsap.registerPlugin(ScrollTrigger, SplitText);
  var lenis = null;
  if (!still) { lenis = new Lenis({ lerp: .2, wheelMultiplier: 1.15, anchors: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0); }

  /* page change */
  function arrive() { requestAnimationFrame(function () { requestAnimationFrame(function () { H.classList.add('go'); setTimeout(function () { H.classList.remove('arrive', 'go'); }, 800); }); }); }
  if (H.classList.contains('arrive')) arrive();
  W.addEventListener('pageshow', function (e) { if (e.persisted) H.classList.remove('leave', 'arrive', 'go', 'menu-on'); });
  D.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (!a || still || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    var u = new URL(a.href, location.href); if (u.origin !== location.origin || !/^http/.test(u.protocol) || (u.pathname === location.pathname && u.hash)) return;
    e.preventDefault(); H.style.setProperty('--x', e.clientX + 'px'); H.style.setProperty('--y', e.clientY + 'px'); H.classList.add('leave');
    try { sessionStorage.setItem('atc-go', '1'); } catch (x) {}
    setTimeout(function () { location.href = a.href; }, 560);
  });

  /* header and menu */
  var hdr = $('#hdr'), last = 0;
  /* leaves as soon as the page moves down; returns only on a deliberate scroll up (or at the very top) */
  var up = 0;
  function onScroll() {
    var y = Math.max(0, W.scrollY), d = y - last; last = y;
    if (H.classList.contains('menu-on')) return;
    if (y < 90) { up = 0; hdr.classList.remove('hide', 'solid'); return; }
    if (d > 0) { up = 0; hdr.classList.add('hide'); } else if (d < 0) { up -= d; if (up > 220) { hdr.classList.add('solid'); hdr.classList.remove('hide'); } }
  }
  W.addEventListener('scroll', onScroll, { passive: true }); if (W.scrollY > 90) { last = W.scrollY; hdr.classList.add('solid'); }
  hdr.addEventListener('focusin', function () { hdr.classList.remove('hide'); });
  var bg = $('.burger'), menu = $('#menu');
  function setMenu(on) { H.classList.toggle('menu-on', on); menu.inert = !on; bg.setAttribute('aria-expanded', on); if (lenis) lenis[on ? 'stop' : 'start'](); if (on) gsap.fromTo('.menu nav a', { x: rtl ? -50 : 50, opacity: 0 }, { x: 0, opacity: 1, stagger: .05, delay: .2, duration: .6, ease: 'power3.out' }); }
  bg.addEventListener('click', function () { setMenu(!H.classList.contains('menu-on')); });

  /* enquiry list */
  var list = store.get('atc-enquiry-list', []), enq = $('#enq'), opener = null, X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ln" d="M6 6l12 12M18 6L6 18"/></svg>';
  function draw() {
    $$('[data-enq-n]').forEach(function (b) { b.textContent = list.length; }); enq.classList.toggle('has', !!list.length);
    $$('[data-enq-list]').forEach(function (ul) { ul.textContent = ''; list.forEach(function (x) { var li = D.createElement('li'), s = D.createElement('span'), b = D.createElement('button'), n = ar ? x.ar : x.en; s.textContent = n; b.type = 'button'; b.innerHTML = X; b.setAttribute('aria-label', (ar ? 'إزالة ' : 'Remove ') + n); b.onclick = function () { toggle(x.id); }; li.append(s, b); ul.append(li); }); });
    $$('[data-picked]').forEach(function (p) { p.hidden = !list.length; });
    $$('[data-add]').forEach(function (b) { b.setAttribute('aria-pressed', list.some(function (x) { return x.id === b.dataset.add; })); });
  }
  function toggle(id, en, arn) { var i = list.findIndex(function (x) { return x.id === id; }); if (i > -1) list.splice(i, 1); else { list.push({ id: id, en: en, ar: arn }); var b = $('.enq-btn'); hdr.classList.remove('hide'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } store.set('atc-enquiry-list', list); draw(); }
  function setEnq(on) { enq.classList.toggle('on', on); enq.inert = !on; if (lenis) lenis[on ? 'stop' : 'start'](); if (on) { opener = D.activeElement; $('[data-enq-close]').focus(); } else if (opener) opener.focus(); }
  D.addEventListener('click', function (e) { var b = e.target.closest('[data-add]'); if (b) toggle(b.dataset.add, b.dataset.en, b.dataset.ar); if (e.target.closest('[data-enq-open]')) setEnq(true); if (e.target.closest('[data-enq-close]') || e.target === enq) setEnq(false); });
  D.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (enq.classList.contains('on')) setEnq(false); if (H.classList.contains('menu-on')) { setMenu(false); bg.focus(); } });
  draw();

  /* contact form: hands a complete message to the visitor's mail app */
  var form = $('[data-form]');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault(); var f = form.elements, er = $('.err', form), nt = $('.note', form), bad = [f.name, f.email, f.message].filter(function (i) { return !i.checkValidity(); });
    [f.name, f.email, f.message].forEach(function (i) { i.setAttribute('aria-invalid', bad.indexOf(i) > -1); });
    er.hidden = !bad.length; er.textContent = bad.length ? er.dataset.err : ''; if (bad.length) { bad[0].focus(); return; }
    var L = [f.message.value, '']; if (list.length) { L.push(ar ? 'المنتجات:' : 'Products:'); list.forEach(function (x) { L.push('- ' + (ar ? x.ar : x.en)); }); L.push(''); }
    L.push(f.name.value, f.company.value, f.email.value, f.phone.value);
    location.href = 'mailto:' + form.dataset.mail + '?subject=' + encodeURIComponent(form.dataset.subject + (f.company.value ? ' - ' + f.company.value : '')) + '&body=' + encodeURIComponent(L.filter(function (x, i) { return x || i < 2; }).join('\n')); nt.textContent = nt.dataset.done;
  });

  /* catalogue filter */
  var cat = $('[data-cat]');
  if (cat) { var fam = '', q = '', cards = $$('.pc', cat); var run = function () { var n = 0; cards.forEach(function (c) { var ok = (!fam || c.dataset.fam === fam) && q.split(/\s+/).every(function (w) { return c.dataset.q.indexOf(w) > -1; }); c.hidden = !ok; if (ok) n++; }); $('.none', cat).hidden = n > 0; if (!still && n) gsap.fromTo(cards.filter(function (c) { return !c.hidden; }).slice(0, 24), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .018, ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity' }); ScrollTrigger.refresh(); };
    $$('.chip', cat).forEach(function (b) { b.onclick = function () { fam = b.dataset.f; $$('.chip', cat).forEach(function (c) { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); }); run(); }; }); $('[data-find]', cat).addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); run(); }); }

  /* strands: hover or focus opens a family */
  $$('.strand').forEach(function (s) { var on = function () { $$('.strand').forEach(function (x) { x.classList.toggle('on', x === s); }); }; s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); }); s.addEventListener('focus', on); });

  /* video plays only while visible */
  var vo = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting && !still) { if (!v.src) v.src = v.dataset.src; var p = v.play(); if (p) p.catch(function () {}); } else if (v.src) v.pause(); }); }, { rootMargin: '150px' }); $$('video[data-src]').forEach(function (v) { vo.observe(v); });

  /* drag rail */
  $$('[data-drag]').forEach(function (r) { var d = 0, sx, sl; r.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; d = 1; sx = e.clientX; sl = r.scrollLeft; r.setPointerCapture(e.pointerId); r.classList.add('is'); }); r.addEventListener('pointermove', function (e) { if (d) r.scrollLeft = sl - (e.clientX - sx) * 1.4; }); ['pointerup', 'pointercancel'].forEach(function (n) { r.addEventListener(n, function () { d = 0; r.classList.remove('is'); }); }); });

  /* factory rail: arrows, and a lane line that follows how far you have walked */
  var rail = $('.walk-rail');
  if (rail) {
    var lane = function () { var m = rail.scrollWidth - rail.clientWidth, seen = (Math.abs(rail.scrollLeft) + rail.clientWidth * .62) / rail.scrollWidth; rail.style.setProperty('--o', 1 - Math.min(1, Math.abs(rail.scrollLeft) > m - 4 ? 1 : seen)); $('[data-walk-go="-1"]').disabled = Math.abs(rail.scrollLeft) < 4; $('[data-walk-go="1"]').disabled = Math.abs(rail.scrollLeft) > m - 4; };
    rail.addEventListener('scroll', lane, { passive: true }); W.addEventListener('resize', lane); lane();
    $$('[data-walk-go]').forEach(function (b) { b.onclick = function () { rail.scrollBy({ left: b.dataset.walkGo * (rtl ? -1 : 1) * innerWidth * .62, behavior: still ? 'auto' : 'smooth' }); }; });
  }

  strings();
  if (still) return;

  /* ---------- entrances ---------- */
  function seen(els, fn, at) { els.forEach(function (el) { ScrollTrigger.create({ trigger: el, start: at || 'top 86%', once: true, onEnter: function () { fn(el); } }); }); }
  D.fonts.ready.then(function () {
    seen($$('[data-lines]'), function (el) { el.classList.add('in'); var s = new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'l' }); gsap.set(s.masks, { paddingBlock: '.16em', marginBlock: '-.16em' }); gsap.from(s.lines, { yPercent: 118, rotate: rtl ? -3 : 3, transformOrigin: rtl ? '100% 100%' : '0 100%', duration: 1.05, stagger: .09, ease: 'power4.out', onComplete: function () { s.revert(); } }); });
    seen($$('[data-up]'), function (el) { var i = [].indexOf.call(el.parentNode.children, el); el.style.transitionDelay = Math.min(i, 5) * .06 + 's'; el.classList.add('in'); }, 'top 92%');
    $$('[data-words]').forEach(function (el) { var s = new SplitText(el, { type: 'words', wordsClass: 'w' }); gsap.to(s.words, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: .5 } }); });
    ScrollTrigger.refresh();
  });
  seen($$('[data-grow]'), function (el) { el.classList.add('in'); setTimeout(function () { el.classList.add('done'); }, 1400); }, 'top 80%');
  seen($$('[data-count]'), function (el) { var n = +el.dataset.count, o = { v: 0 }; gsap.to(o, { v: n, duration: 1.6, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v); } }); }, 'top 92%');
  seen($$('[data-bundle]'), function (el) { $$('.lit', el).forEach(function (c, i) { c.style.transitionDelay = i * 14 + 'ms'; }); el.classList.add('in'); }, 'top 72%');
  if ($('.facts')) $$('.facts>div').forEach(function (d, i) { gsap.from(d, { borderTopWidth: 0, duration: .8, delay: i * .08, ease: 'power3.out', scrollTrigger: { trigger: d, start: 'top 90%' } }); });
  $$('[data-wide] img').forEach(function (i) { gsap.fromTo(i, { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: i.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }); });
  if ($('[data-bars]')) gsap.from('.bars i', { scaleX: 0, duration: 1.2, stagger: .07, ease: 'power4.out', scrollTrigger: { trigger: '[data-bars]', start: 'top 76%' } });
  if ($('[data-gates]')) gsap.from('.gate', { y: 80, opacity: 0, duration: 1, stagger: .16, ease: 'power3.out', scrollTrigger: { trigger: '[data-gates]', start: 'top 80%' } });
  if ($('.codes')) gsap.from('.codes i', { scaleY: 0, duration: 1.1, stagger: .05, ease: 'power4.out', scrollTrigger: { trigger: '.codes', start: 'top 82%' } });
  if ($('[data-rings]')) gsap.from('.warr-n i', { scale: 0, duration: 1.3, stagger: .035, ease: 'power3.out', scrollTrigger: { trigger: '[data-rings]', start: 'top 78%' } });
  if ($('[data-fan]')) gsap.from('.pat-fan figure', { rotate: 0, x: 0, y: 160, opacity: 0, stagger: .12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '[data-fan]', start: 'top 80%' } });
  if ($('[data-reach]')) { var tl = gsap.timeline({ scrollTrigger: { trigger: '[data-reach]', start: 'top 70%' } }); tl.from('.rg', { scale: 0, transformOrigin: '50% 50%', svgOrigin: '600 440', duration: 1.4, stagger: .12, ease: 'power3.out' }).from('.ln2', { strokeDashoffset: 1, duration: 1, stagger: .12, ease: 'power2.inOut' }, .5).from('.pt', { attr: { r: 0 }, duration: .5, stagger: .12, ease: 'back.out(3)' }, 1.3).from('.reach text:not(.hub-t)', { opacity: 0, duration: .5, stagger: .12 }, 1.4); }

  /* inner hero: the photo opens like the logo, then the arcs turn with the scroll */
  if ($('.ph-disc')) {
    var arcs = $$('.ph-disc .mark path');
    if ($('.ph-img')) gsap.from('.ph-img', { clipPath: 'circle(0% at 57% 82%)', duration: 1.5, ease: 'power3.inOut', delay: .1, clearProps: 'clipPath' });
    gsap.from(arcs, { rotate: -150, svgOrigin: '131 131', duration: 1.8, stagger: .08, ease: 'power3.out', delay: .1 });
    gsap.to('.ph-disc .mark', { rotate: rtl ? -38 : 38, ease: 'none', scrollTrigger: { trigger: '.ph', start: 'top top', end: 'bottom top', scrub: .6 } });
    if ($('.ph-img')) gsap.to('.ph-img img', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.ph', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* walk the floor: slides in with the page, never holds it */
  if ($('[data-walk]')) gsap.fromTo('.walk-track', { x: (rtl ? -1 : 1) * innerWidth * .22 }, { x: 0, ease: 'none', scrollTrigger: { trigger: '[data-walk]', start: 'top bottom', end: 'top 10%', scrub: true } });

  W.addEventListener('load', function () { ScrollTrigger.refresh(); });

  /* ---------- twelve strings you can pluck ---------- */
  function strings() {
    var cv = $('[data-strings]'); if (!cv) return;
    var col = ['#1f74e0', '#f5821f', '#2ea84a', '#8c5a34', '#8a93a3', '#ffffff', '#e2362f', '#4a4c78', '#ffc91f', '#7a4fd0', '#f391b5', '#3cc7d6'], g = cv.getContext('2d'), w, h, N = 72, S = [], on = false, raf = 0, px = null, t = 0, quiet = 0;
    function size() { var r = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * r; cv.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); }
    for (var i = 0; i < 12; i++) S.push({ y: new Float32Array(N), v: new Float32Array(N) });
    function base(i, x) { var small = w < 860, p = rtl ? 1 - x / w : x / w, k = Math.max(0, Math.min(1, (p - (small ? .1 : .5)) / (small ? .9 : .5))); k = k * k * (3 - 2 * k); return h * ((.84 + .0095 * i) * (1 - k) + (small ? .74 + .24 * i / 11 : .06 + .88 * i / 11) * k); }
    function pluck(i, x, a) { var c = Math.round(x / w * (N - 1)); for (var k = -7; k <= 7; k++) { var j = c + k; if (j > 0 && j < N - 1) S[i].v[j] += a * Math.cos(k / 7 * Math.PI / 2); } }
    function frame() {
      raf = on && !still ? requestAnimationFrame(frame) : 0; t += .016; g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineWidth = Math.max(2.5, Math.min(h * .0068, w / 300));
      if (!still && ++quiet > 170) { quiet = 0; pluck(Math.random() * 12 | 0, w * (.2 + Math.random() * .6), 12); }
      S.forEach(function (s, i) {
        if (!still) for (var r = 0; r < 2; r++) { for (var j = 1; j < N - 1; j++) s.v[j] = (s.v[j] + (s.y[j - 1] + s.y[j + 1] - 2 * s.y[j]) * .32) * .991; for (j = 1; j < N - 1; j++) s.y[j] += s.v[j]; }
        g.strokeStyle = col[i]; g.beginPath(); for (var j = 0; j < N; j++) { var e = Math.sin(j / (N - 1) * Math.PI), x = j / (N - 1) * (w + 20) - 10, yy = base(i, x) + s.y[j] + Math.sin(j * .11 + t * .8 + i * .5) * 6 * e; j ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.globalAlpha = .82; g.stroke();
      });
    }
    cv.parentNode.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (px !== null) for (var i = 0; i < 12; i++) { var b = base(i, x); if ((px - b) * (y - b) <= 0 && px !== y) { pluck(i, x, Math.max(-20, Math.min(20, (y - px) * .7))); quiet = 0; } } px = y; });
    cv.parentNode.addEventListener('pointerleave', function () { px = null; });
    size(); frame(); W.addEventListener('resize', function () { size(); if (!on) frame(); });
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; if (on && !raf && !still) frame(); }).observe(cv);
  }
})();
