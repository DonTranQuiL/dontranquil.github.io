/* DonTranQuiL portfolio — header menu, scroll state, reveals, hero field.
   No dependencies. Animations stop for prefers-reduced-motion and when off-screen. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.getElementById('topbar');
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');

  function setScrolled() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  setScrolled();
  window.addEventListener('scroll', setScrolled, { passive: true });

  function syncMenuLabel(open) {
    if (!btn) return;
    var key = open ? 'ui004' : 'ui003';
    btn.setAttribute('data-i18n-aria', key);
    var src = document.querySelector(open ? '[data-menu-close]' : '[data-menu-open]');
    if (src) {
      var text = (src.textContent || '').trim();
      if (text) btn.setAttribute('aria-label', text);
    }
  }
  function labelFor(open) {
    if (!btn) return;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (nav) nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    syncMenuLabel(open);
    document.dispatchEvent(new Event('i18n:menu'));
  }

  function closeMenu() { if (btn && btn.getAttribute('aria-expanded') === 'true') labelFor(false); }

  if (btn && nav) {
    btn.addEventListener('click', function () {
      labelFor(btn.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
    document.addEventListener('click', function (e) {
      if (!header) return;
      if (!header.contains(e.target)) closeMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1100) closeMenu();
    });
  }

  if (location.hash === '#about' && /\/(index\.html)?$/.test(location.pathname.replace(/about\/?$/, ''))) {
    var base = document.body.getAttribute('data-base') || '';
    if (!/\/about\/?$/.test(location.pathname)) location.replace(base + 'about/' + location.search);
  }

  function rebase() {
    var base = document.body.getAttribute('data-base');
    if (!base) return;
    document.querySelectorAll('[data-rebase] a[href]').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      if (!h || /^(https?:|mailto:|tel:|#|\/)/i.test(h) || h.indexOf(base) === 0) return;
      a.setAttribute('href', base + h);
    });
  }
  rebase();
  document.addEventListener('i18n:changed', function () { rebase(); if (btn) syncMenuLabel(btn.getAttribute('aria-expanded') === 'true'); });
  if (window.MutationObserver) {
    new MutationObserver(rebase).observe(document.body, { childList: true, subtree: true });
  }

  var reveals = document.querySelectorAll('.reveal, .reveal-stagger > *');
  if (reveals.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }

  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && !reduce) {
    document.querySelectorAll('.tilt').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        var rx = (0.5 - y) * 7;
        var ry = (x - 0.5) * 8;
        card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-3px)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }

  var canvas = document.querySelector('.hero-fx');
  if (canvas && !reduce) {
    var ctx = canvas.getContext('2d', { alpha: true });
    var running = false;
    var visible = true;
    var raf = 0;
    var w = 0, h = 0, dpr = 1;
    var dots = [];
    var t0 = performance.now();

    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = w < 700 ? 18 : 32;
      dots = [];
      for (var i = 0; i < count; i++) {
        dots.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.6 + Math.random() * 1.4,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.14,
          a: 0.18 + Math.random() * 0.35
        });
      }
    }

    function frame(now) {
      if (!running) return;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      var horizon = h * 0.62;
      ctx.strokeStyle = 'rgba(52,211,153,0.07)';
      ctx.lineWidth = 1;
      var gap = w < 700 ? 36 : 48;
      var drift = (t * 12) % gap;
      for (var x = -gap; x < w + gap; x += gap) {
        ctx.beginPath();
        ctx.moveTo(x + drift * 0.15, horizon);
        ctx.lineTo((x - w / 2) * 1.8 + w / 2, h + 20);
        ctx.stroke();
      }
      for (var y = 0; y < 8; y++) {
        var yy = horizon + Math.pow(y / 7, 1.45) * (h - horizon);
        ctx.beginPath();
        ctx.moveTo(0, yy);
        ctx.lineTo(w, yy);
        ctx.stroke();
      }
      for (var i = 0; i < dots.length; i++) {
        var p = dots[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -4) p.x = w + 4;
        if (p.x > w + 4) p.x = -4;
        if (p.y < -4) p.y = h + 4;
        if (p.y > h + 4) p.y = -4;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(110,231,183,' + p.a + ')';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running || !visible || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
    }

    resize();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start(); else stop();
      }, { threshold: 0.02 }).observe(canvas);
    } else {
      start();
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    });
  }
})();
