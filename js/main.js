(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var WA = '918959513433';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- header shadow + progress bar ---- */
  var hdr = $('.hdr'), bar = $('.progress i');
  function onScroll() {
    var y = window.scrollY || 0;
    if (hdr) hdr.classList.toggle('scrolled', y > 20);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- mobile menu sheet ---- */
  var sheet = $('.sheet');
  function toggleSheet(open) {
    if (!sheet) return;
    sheet.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  $$('[data-menu-open]').forEach(function (b) { b.addEventListener('click', function () { toggleSheet(true); }); });
  $$('[data-menu-close]').forEach(function (b) { b.addEventListener('click', function () { toggleSheet(false); }); });
  if (sheet) {
    sheet.addEventListener('click', function (e) { if (e.target === sheet) toggleSheet(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggleSheet(false); });
  }

  /* ---- marquee: duplicate items for a seamless loop ---- */
  $$('.marquee-track').forEach(function (t) { t.innerHTML += t.innerHTML; });
  if (window.paintIcons) window.paintIcons();

  /* ---- reveal on scroll (with auto stagger) ---- */
  $$('[data-stagger]').forEach(function (p) {
    var step = parseInt(p.getAttribute('data-stagger'), 10) || 90;
    var kind = p.getAttribute('data-kind') || 'up';
    Array.prototype.forEach.call(p.children, function (c, i) {
      if (!c.hasAttribute('data-anim')) c.setAttribute('data-anim', kind);
      c.style.setProperty('--d', (i * step) + 'ms');
    });
  });
  $$('[data-delay]').forEach(function (el) { el.style.setProperty('--d', el.getAttribute('data-delay') + 'ms'); });

  /* Auto-reveal visual/content blocks on every page, including photo cards. */
  var autoReveal = $$('.card, .pcard, .cinfo, .dash, .form, .map, .step, .faq details');
  autoReveal.forEach(function (el, i) {
    if (!el.hasAttribute('data-anim')) el.setAttribute('data-anim', 'up');
    if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', (i % 4) * 70 + 'ms');
  });
  var targets = $$('[data-anim], .clip');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('in'); });
  }

  /* ---- counters ---- */
  function runCount(el) {
    var end = parseFloat(el.getAttribute('data-count')), suffix = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = end + suffix; return; }
    var dur = 1600, t0 = null;
    function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else counters.forEach(runCount);

  /* ---- parallax ---- */
  var plx = $$('[data-parallax]');
  if (plx.length && !reduce) {
    var ticking = false;
    var update = function () {
      var vh = window.innerHeight;
      plx.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.08;
        var off = (r.top + r.height / 2 - vh / 2) * speed * -1;
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
      ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---- 3D tilt on hover (mouse only) ---- */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateY(' + (x * 9) + 'deg) rotateX(' + (-y * 9) + 'deg)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---- doctor search + filter ---- */
  var grid = $('#docGrid');
  if (grid) {
    var cards = $$('.doc-item', grid), q = $('#docSearch'), chips = $$('.chip[data-f]'), empty = $('#docEmpty'), filter = 'all';
    var apply = function () {
      var term = (q && q.value || '').trim().toLowerCase(), shown = 0;
      cards.forEach(function (c) {
        var hay = (c.getAttribute('data-name') + ' ' + c.getAttribute('data-sp')).toLowerCase();
        var ok = (filter === 'all' || c.getAttribute('data-group') === filter) && (!term || hay.indexOf(term) > -1);
        c.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      if (empty) empty.classList.toggle('show', shown === 0);
    };
    if (q) q.addEventListener('input', apply);
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (x) { x.classList.remove('on'); });
        c.classList.add('on'); filter = c.getAttribute('data-f'); apply();
      });
    });
    $$('[data-spec]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (q) q.value = b.getAttribute('data-spec');
        chips.forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-f') === 'all'); });
        filter = 'all'; apply();
        var t = $('#doctors-list'); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
    });
    // doctor links on the home page can pass ?q=
    var pre = new URLSearchParams(location.search).get('q');
    if (pre && q) { q.value = pre; apply(); }
  }

  /* ---- FAQ: keep one open at a time ---- */
  $$('.faq').forEach(function (f) {
    var ds = $$('details', f);
    ds.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) ds.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  });

  /* ---- chat demo ---- */
  var chat = $('#chatDemo');
  if (chat) {
    var seq = $$('[data-step]', chat), typing = $('.typing', chat), started = false;
    var play = function () {
      if (started) return; started = true;
      var i = 0;
      (function next() {
        if (i >= seq.length) return;
        var el = seq[i++], bot = el.classList.contains('bot');
        if (bot && typing) { el.parentNode.insertBefore(typing, el); typing.classList.add('show'); }
        setTimeout(function () {
          if (typing) typing.classList.remove('show');
          el.classList.add('show');
          setTimeout(next, el.classList.contains('quick') ? 400 : 700);
        }, bot ? 1100 : 600);
      })();
    };
    if ('IntersectionObserver' in window && !reduce) {
      var cio2 = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { play(); cio2.disconnect(); } }, { threshold: 0.4 });
      cio2.observe(chat);
    } else { seq.forEach(function (s) { s.classList.add('show'); }); }
  }

  /* ---- forms -> WhatsApp ---- */
  $$('form[data-wa]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(f), lines = [f.getAttribute('data-wa') || 'Namaste Setu Health'];
      fd.forEach(function (v, k) { if (String(v).trim()) lines.push(k + ': ' + String(v).trim()); });
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  });

  /* ---- full-screen home hero slider ---- */
  var heroSlider = $('.hero-full');
  if (heroSlider) {
    var heroSlides = $$('.hero-slide', heroSlider);
    var heroDots = $$('[data-hero-dot]', heroSlider);
    var heroIndex = 0, heroTimer = null;
    var showHeroSlide = function (next) {
      heroIndex = (next + heroSlides.length) % heroSlides.length;
      heroSlides.forEach(function (s, i) { s.classList.toggle('is-active', i === heroIndex); });
      heroDots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === heroIndex);
        if (i === heroIndex) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
    };
    var stopHeroTimer = function () { if (heroTimer) { clearInterval(heroTimer); heroTimer = null; } };
    var startHeroTimer = function () {
      stopHeroTimer();
      if (heroSlides.length > 1) heroTimer = setInterval(function () { showHeroSlide(heroIndex + 1); }, 4000);
    };
    var prevHero = $('[data-hero-prev]', heroSlider), nextHero = $('[data-hero-next]', heroSlider);
    if (prevHero) prevHero.addEventListener('click', function () { showHeroSlide(heroIndex - 1); startHeroTimer(); });
    if (nextHero) nextHero.addEventListener('click', function () { showHeroSlide(heroIndex + 1); startHeroTimer(); });
    heroDots.forEach(function (dot) {
      dot.addEventListener('click', function () { showHeroSlide(Number(dot.getAttribute('data-hero-dot'))); startHeroTimer(); });
    });
    heroSlider.addEventListener('focusin', stopHeroTimer);
    heroSlider.addEventListener('focusout', startHeroTimer);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stopHeroTimer(); else startHeroTimer(); });
    startHeroTimer();
  }

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
