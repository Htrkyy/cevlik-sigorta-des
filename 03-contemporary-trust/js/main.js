/* ==========================================================================
   Çevlik Sigorta — Concept 03 "Contemporary Trust"
   Vanilla JS, no dependencies. Loaded with `defer` on every page.
   All code comments in English.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;

  /* REPLACE: Theme tokens / brand colors */
  /* ----------------------------------------------------------------------
     THEME TOGGLE
     The actual data-theme value is set before first paint by the inline
     bootstrap script in <head>; here we only wire up the button.
     ---------------------------------------------------------------------- */
  var themeToggles = document.querySelectorAll('.theme-toggle');

  function applyTheme(theme) {
    var isDark = theme === 'dark';
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    themeToggles.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Açık temaya geç' : 'Karanlık temaya geç');
    });
  }

  /* Swap themes behind a circular reveal that grows from the toggle button.
     Uses the View Transitions API when available; falls back to an instant
     switch so older browsers still get a working toggle. */
  function switchTheme(next, btn) {
    try { localStorage.setItem('cs-theme', next); } catch (e) { /* storage blocked */ }

    /* Mute per-element colour transitions for the duration so the palette snap
       lands as one piece instead of cross-fading behind the reveal. */
    root.classList.add('theme-swapping');
    function release() { root.classList.remove('theme-swapping'); }

    if (!document.startViewTransition || reduceMotion) {
      applyTheme(next);
      window.requestAnimationFrame(release);
      return;
    }

    var rect = btn.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    var transition = document.startViewTransition(function () { applyTheme(next); });
    transition.ready.then(function () {
      document.documentElement.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 620, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
    transition.finished.then(release, release);
  }

  themeToggles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      switchTheme(next, btn);
    });
  });

  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  /* ----------------------------------------------------------------------
     HEADER: solid on scroll + back-to-top visibility
     ---------------------------------------------------------------------- */
  var header = document.getElementById('siteHeader');
  var toTop = document.querySelector('.to-top');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------------------
     SMOOTH SCROLL ENGINE (Lenis)
     ---------------------------------------------------------------------- */
  var lenis = null;
  var coarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  if (typeof Lenis !== 'undefined' && !reduceMotion && !coarse) {
    lenis = new Lenis({
      duration: 1.8,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothTouch: false,
      touchMultiplier: 2
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    /* Sync UI with Lenis scroll */
    lenis.on('scroll', function() {
      paintScrollState();
    });
  }

  function paintScrollState() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (toTop) toTop.classList.toggle('is-visible', y > 620);
  }

  /* Only use native scroll listener as a fallback or for initial state */
  if (!lenis) {
    window.addEventListener('scroll', paintScrollState, { passive: true });
  }
  paintScrollState();

  /* Shared scroll helper so callers do not care whether the engine is on. */
  function scrollToY(target, offset) {
    if (lenis) {
      lenis.scrollTo(target, { offset: -(offset || 0) });
    } else {
      var y = 0;
      if (typeof target === 'number') {
        y = target;
      } else if (target && target.getBoundingClientRect) {
        y = target.getBoundingClientRect().top + window.pageYOffset;
      }
      window.scrollTo({ top: Math.max(0, y - (offset || 0)), left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  /* ----------------------------------------------------------------------
     ANHORS & BUTTONS: In-page scroll handling
     ---------------------------------------------------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    var hash = link.getAttribute("href");
    if (!hash || hash.length < 2) return;
    var target = document.querySelector(hash);
    if (!target) return;

    link.addEventListener("click", function (event) {
      event.preventDefault();
      scrollToY(target, header ? header.offsetHeight + 16 : 90);
      if (window.history.replaceState) window.history.replaceState(null, "", hash);
    });
  });

  /* ----------------------------------------------------------------------
     MOBILE NAVIGATION DRAWER
     ---------------------------------------------------------------------- */
  var nav = document.getElementById('primaryNav');
  var menuToggle = document.querySelector('.menu-toggle');
  var backdrop = document.createElement('div');
  backdrop.className = 'nav-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(backdrop);

  function setNav(open) {
    if (!nav || !menuToggle) return;
    nav.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    document.body.classList.toggle('is-locked', open);
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      setNav(!nav.classList.contains('is-open'));
    });
  }
  backdrop.addEventListener('click', function () { setNav(false); });

  /* ----------------------------------------------------------------------
     DROPDOWNS (click / keyboard). Esc closes, outside click closes.
     ---------------------------------------------------------------------- */
  var dropdownItems = Array.prototype.slice.call(document.querySelectorAll('.has-dropdown'));

  function closeDropdowns(except) {
    dropdownItems.forEach(function (item) {
      if (item === except) return;
      item.classList.remove('is-open');
      var trigger = item.querySelector('.nav-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });
  }

  dropdownItems.forEach(function (item) {
    var trigger = item.querySelector('.nav-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      var willOpen = !item.classList.contains('is-open');
      closeDropdowns(item);
      item.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.has-dropdown')) closeDropdowns(null);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeDropdowns(null);
      if (nav && nav.classList.contains('is-open')) {
        setNav(false);
        if (menuToggle) menuToggle.focus();
      }
    }
  });

  /* Close the drawer when an in-menu link is chosen */
  if (nav) {
    nav.addEventListener('click', function (e) {
      var link = e.target.closest('a');
      if (link && window.matchMedia('(max-width: 1024px)').matches) setNav(false);
    });
  }

  /* ----------------------------------------------------------------------
     PAGE CURTAIN: Smooth exit transitions
     ---------------------------------------------------------------------- */
  document.querySelectorAll('a').forEach(function (link) {
    if (link.hostname !== window.location.hostname || link.hash || link.target === '_blank' || link.protocol === 'mailto:' || link.protocol === 'tel:') return;

    link.addEventListener('click', function (e) {
      e.preventDefault();
      var href = this.href;
      document.body.classList.add('is-leaving');
      setTimeout(function () {
        window.location.href = href;
      }, 520);
    });
  });

  /* Entrance animation + back/forward cache (bfcache) safety.
     `pageshow` fires on a fresh load AND when the browser restores this page
     from the bfcache (e.g. the user presses the browser Back button). When we
     navigate away we add `is-leaving` to <body>, which keeps the curtain
     covering the whole screen. On a bfcache restore that class is still there
     and `load` does not fire again — so without clearing it here the restored
     page appears blank (only the curtain is visible). */
  window.addEventListener('pageshow', function (event) {
    var curtain = document.querySelector('.page-curtain');
    document.body.classList.remove('is-leaving');
    if (event.persisted) {
      /* Restored from bfcache: uncover instantly, no entrance animation. */
      document.body.classList.remove('is-locked');
      if (curtain) curtain.classList.remove('is-entering');
      if (lenis) lenis.start();
    } else if (curtain) {
      /* Fresh load: play the slide-up reveal. */
      window.setTimeout(function () { curtain.classList.remove('is-entering'); }, 50);
    }
  });

  /* ----------------------------------------------------------------------
     SCROLL REVEALS — progressive enhancement, staggered per group.
     Content is visible when JS is disabled (the `.js` class gates hiding).
     ---------------------------------------------------------------------- */
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    Array.prototype.slice.call(group.children).forEach(function (child, i) {
      child.classList.add('reveal');
      child.style.setProperty('--reveal-delay', Math.min(i * 70, 420) + 'ms');
    });
  });

  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { root: null, rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------------------
     FORMS — client-side validation, then submitted to FormSubmit for
     e-mail delivery.
     ---------------------------------------------------------------------- */
  document.querySelectorAll('form[data-validate]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var successPanel = form.parentElement
      ? form.parentElement.querySelector('[data-form-success]')
      : null;
    var fields = Array.prototype.slice.call(form.querySelectorAll('input, select, textarea'));

    function errorEl(el) {
      return el.id ? document.getElementById(el.id + '-error') : null;
    }

    function validate(el) {
      var value = (el.value || '').trim();
      var msg = '';

      if (el.type === 'checkbox') {
        if (el.required && !el.checked) {
          msg = el.dataset.error || 'Devam etmek için bu onayı işaretlemeniz gerekmektedir.';
        }
      } else if (el.required && !value) {
        msg = el.dataset.error || 'Bu alan zorunludur.';
      } else if (el.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        msg = 'Geçerli bir e-posta adresi girin.';
      } else if (el.type === 'tel' && value && value.replace(/\D/g, '').length < 10) {
        msg = 'Geçerli bir telefon numarası girin.';
      }

      var err = errorEl(el);
      if (msg) {
        el.setAttribute('aria-invalid', 'true');
        if (err) {
          err.textContent = msg;
          el.setAttribute('aria-describedby', err.id);
        }
      } else {
        el.removeAttribute('aria-invalid');
        if (err) err.textContent = '';
      }
      return !msg;
    }

    fields.forEach(function (el) {
      el.addEventListener('blur', function () { validate(el); });
      el.addEventListener('input', function () {
        if (el.getAttribute('aria-invalid') === 'true') validate(el);
      });
      el.addEventListener('change', function () {
        if (el.getAttribute('aria-invalid') === 'true') validate(el);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      var firstInvalid = null;

      fields.forEach(function (el) {
        if (!validate(el) && !firstInvalid) firstInvalid = el;
        if (el.getAttribute('aria-invalid') === 'true') ok = false;
      });

      if (!ok) {
        if (status) {
          status.dataset.state = 'err';
          status.textContent = 'Lütfen işaretli alanları kontrol edin.';
        }
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var submitBtn = form.querySelector('[type="submit"]');
      var btnLabel = submitBtn ? submitBtn.textContent : '';
      if (status) {
        status.dataset.state = '';
        status.textContent = 'Gönderiliyor...';
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Gönderiliyor...';
      }

      // FormSubmit AJAX Submission
      // The JSON API lives on /ajax/<email>; posting to the plain endpoint
      // returns HTML, which is why the response could not be parsed before.
      var endpoint = (form.getAttribute('action') || '').replace('formsubmit.co/', 'formsubmit.co/ajax/');
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      })
      .then(function(res) { return res.json().catch(function() { return { success: 'false', message: 'Yanıt okunamadı (JSON değil)' }; }); })
      .then(function(data) {
        if (data && String(data.success) === 'true') {
          if (status) {
            status.dataset.state = 'ok';
            status.textContent = '';
          }
          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Gönderildi ✓';
          }
          if (successPanel) {
            successPanel.hidden = false;
            successPanel.setAttribute('tabindex', '-1');
            successPanel.focus();
          }
        } else {
          throw new Error((data && data.message) ? data.message : 'Sunucu hatası');
        }
      })
      .catch(function(err) {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = btnLabel;
        }
        if (status) {
          status.dataset.state = 'err';
          status.textContent = 'Mesaj gönderilemedi. Lütfen tekrar deneyin.';
        }
        if (window.console) console.warn('Form gönderimi başarısız:', err);
      });
    });
  });
})();
