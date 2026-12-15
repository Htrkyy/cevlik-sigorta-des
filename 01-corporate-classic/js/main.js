/* ==========================================================================
   Çevlik Sigorta — Concept 01 "Kurumsal Klasik"
   Vanilla JS, no dependencies, no build step. Loaded with `defer` everywhere.
   All code comments in English.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.getElementById('siteHeader');
  var headerH = header ? header.offsetHeight : 82;
  var heroSection = document.querySelector('.hero');
  var heroH = heroSection ? heroSection.offsetHeight : 0;

  /* ======================================================================
     1. THEME TOGGLE
     The data-theme value is applied before first paint by the inline
     bootstrap script in <head>; here we only wire up the buttons and add a
     short-lived class so the colour change animates instead of snapping.
     ====================================================================== */
  var themeToggles = document.querySelectorAll('.theme-toggle');

  function applyTheme(theme) {
    var isDark = theme === 'dark';
    root.setAttribute('data-theme', theme);
    themeToggles.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Açık temaya geç' : 'Karanlık temaya geç');
    });
  }

  /* Circular reveal: the incoming palette wipes across the page from the toggle
     button as an expanding disc (View Transitions API). Falls back to the plain
     cross-fade when the API is missing or the user prefers reduced motion. */
  function themeOrigin(btn) {
    var rect = btn.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var dx = Math.max(x, window.innerWidth - x);
    var dy = Math.max(y, window.innerHeight - y);
    root.style.setProperty('--theme-x', x + 'px');
    root.style.setProperty('--theme-y', y + 'px');
    root.style.setProperty('--theme-r', Math.ceil(Math.sqrt(dx * dx + dy * dy)) + 'px');
  }

  function setTheme(next) {
    try { localStorage.setItem('cs-theme', next); } catch (e) { /* storage blocked */ }
    applyTheme(next);
  }

  themeToggles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      var canReveal = !reduceMotion && typeof document.startViewTransition === 'function';

      if (canReveal) {
        themeOrigin(btn);
        root.classList.add('is-theme-swapping');
        var transition = document.startViewTransition(function () { setTheme(next); });
        var clear = function () { root.classList.remove('is-theme-swapping'); };
        if (transition.finished) { transition.finished.then(clear, clear); }
        else { window.setTimeout(clear, 700); }
      } else {
        if (!reduceMotion) {
          root.classList.add('is-theme-animating');
          window.setTimeout(function () { root.classList.remove('is-theme-animating'); }, 480);
        }
        setTheme(next);
      }
    });
  });

  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  /* ======================================================================
     2. SMOOTH SCROLL ENGINE (Lenis)
     ====================================================================== */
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

  /* ======================================================================
     3. HEADER STATE + BACK TO TOP
     ====================================================================== */
  var toTop = document.querySelector('.to-top');

  function paintScrollState() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (header) {
      header.classList.toggle('is-scrolled', y > 24);
      /* Glassmorphism only while the hero photograph is still behind the bar. */
      header.classList.toggle('is-over-hero', heroSection ? y < heroH - headerH : false);
    }
    if (toTop) toTop.classList.toggle('is-visible', y > 620);
  }

  /* Only use native scroll listener as a fallback or for initial state */
  if (!lenis) {
    window.addEventListener('scroll', paintScrollState, { passive: true });
  }
  window.addEventListener('resize', function () {
    headerH = header ? header.offsetHeight : headerH;
    heroH = heroSection ? heroSection.offsetHeight : heroH;
    paintScrollState();
  });
  paintScrollState();

  if (toTop) {
    toTop.addEventListener('click', function () { scrollToY(0, 0); });
  }

  /* ======================================================================
     4. MOBILE NAVIGATION DRAWER
     ====================================================================== */
  var nav = document.getElementById('primaryNav');
  var menuToggles = document.querySelectorAll('.menu-toggle');
  var backdrop = document.querySelector('.nav-backdrop');

  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(backdrop);
  }

  function setNav(open) {
    if (!nav) return;
    nav.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    
    menuToggles.forEach(function(toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    });

    document.body.classList.toggle('is-locked', open);
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }

  menuToggles.forEach(function(btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setNav(!nav.classList.contains('is-open'));
    });
  });

  backdrop.addEventListener('click', function () { setNav(false); });

  /* ======================================================================
     5. DROPDOWNS — click / keyboard. Esc closes, outside click closes.
     ====================================================================== */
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
    trigger.addEventListener('click', function (event) {
      event.preventDefault();
      var willOpen = !item.classList.contains('is-open');
      closeDropdowns(item);
      item.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });
  });

  document.addEventListener('click', function (event) {
    if (!event.target.closest('.has-dropdown')) closeDropdowns(null);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    closeDropdowns(null);
    if (nav && nav.classList.contains('is-open')) {
      setNav(false);
      if (menuToggles && menuToggles[0]) menuToggles[0].focus();
    }
  });

  if (nav) {
    nav.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (link && window.matchMedia('(max-width: 980px)').matches) setNav(false);
    });
  }

  /* ======================================================================
     6. IN-PAGE ANCHORS
     Routed through the smooth engine so the fixed header offset is honoured.
     ====================================================================== */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    var hash = link.getAttribute('href');
    if (!hash || hash.length < 2) return;
    var targetEl = document.querySelector(hash);
    if (!targetEl) return;

    link.addEventListener('click', function (event) {
      event.preventDefault();
      if (nav && nav.classList.contains('is-open')) setNav(false);
      scrollToY(targetEl, headerH + 16);
      if (window.history.replaceState) window.history.replaceState(null, '', hash);
    });
  });

  /* ======================================================================
     7. PAGE CURTAIN TRANSITION
     ====================================================================== */
  var curtain = document.querySelector('[data-page-curtain]');

  if (curtain && !reduceMotion) {
    document.querySelectorAll('a[href]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.defaultPrevented) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (link.target === '_blank' || link.hasAttribute('download')) return;

        var href = link.getAttribute('href');
        if (!href || href.charAt(0) === '#') return;
        if (/^(mailto:|tel:|https?:)/i.test(href)) return;

        var next = href.split('#')[0];
        var current = window.location.pathname.split('/').pop() || 'index.html';
        if (!next || next === current) return;

        event.preventDefault();
        curtain.classList.add('is-leaving');
        window.setTimeout(function () { window.location.href = href; }, 520);
      });
    });
  }

  /* Entrance animation + back/forward cache (bfcache) safety.
     `pageshow` fires on a fresh load AND when the browser restores this page
     from the bfcache (e.g. the user presses the browser Back button). We leave
     the curtain covering the screen with `is-leaving` when navigating away, so
     on a bfcache restore that class is still there and MUST be removed — the
     `load` event does not fire again on restore, so without this the page looks
     blank (only the curtain is visible). */
  window.addEventListener('pageshow', function (event) {
    if (!curtain) return;
    curtain.classList.remove('is-leaving');
    if (event.persisted) {
      /* Restored from bfcache: uncover instantly, no entrance animation. */
      curtain.classList.remove('is-entering');
    } else {
      /* Fresh load: play the slide-up reveal. */
      window.setTimeout(function () { curtain.classList.remove('is-entering'); }, 50);
    }
  });

  /* ======================================================================
     8. SCROLL REVEALS
     Content stays visible without JS; the `.js` class gates the hiding.
     ====================================================================== */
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

  /* ======================================================================
     9. FORMS — validated client-side, then submitted to FormSubmit
     for email delivery. The success panel is only revealed once the
     endpoint confirms the submission.
     ====================================================================== */
  document.querySelectorAll('form[data-validate]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var successPanel = form.parentElement ? form.parentElement.querySelector('[data-form-success]') : null;
    var fields = Array.prototype.slice.call(form.querySelectorAll('input, select, textarea'));

    function errorEl(el) { return el.id ? document.getElementById(el.id + '-error') : null; }

    function validate(el) {
      var value = (el.value || '').trim();
      var msg = '';

      if (el.type === 'checkbox') {
        if (el.required && !el.checked) msg = el.dataset.error || 'Devam etmek için bu onayı işaretlemeniz gerekmektedir.';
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

    form.addEventListener('submit', function (event) {
      event.preventDefault();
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

  /* ======================================================================
     10. HERO SLIDER
     Decorative background carousel. It autoplays, pauses on hover/focus and
     while the tab is hidden, and is driven by the dot / arrow controls. The
     active index is independent of the theme, so flipping the theme only
     crossfades the current slide's light/dark frame — it never restarts.
     ====================================================================== */
  var slider = document.querySelector('[data-hero-slider]');

  if (slider) {
    var slides = Array.prototype.slice.call(slider.querySelectorAll('.hero-slide'));

    if (slides.length > 1) {
      var dots = Array.prototype.slice.call(document.querySelectorAll('.hero-dot'));
      var prevBtn = document.querySelector('[data-hero-prev]');
      var nextBtn = document.querySelector('[data-hero-next]');
      var heroBox = slider.parentElement;
      var slideCount = slides.length;
      var current = Math.max(0, slides.findIndex(function (s) { return s.classList.contains('is-active'); }));
      var timer = null;
      var INTERVAL = 7000;

      function goTo(index) {
        current = (index + slideCount) % slideCount;
        slides.forEach(function (slide, i) { slide.classList.toggle('is-active', i === current); });
        dots.forEach(function (dot, i) {
          var on = i === current;
          dot.classList.toggle('is-active', on);
          if (on) { dot.setAttribute('aria-current', 'true'); }
          else { dot.removeAttribute('aria-current'); }
        });
      }

      function stopAuto() {
        if (timer) { window.clearInterval(timer); timer = null; }
      }

      function startAuto() {
        if (reduceMotion || document.hidden) return;
        stopAuto();
        timer = window.setInterval(function () { goTo(current + 1); }, INTERVAL);
      }

      if (prevBtn) prevBtn.addEventListener('click', function () { goTo(current - 1); startAuto(); });
      if (nextBtn) nextBtn.addEventListener('click', function () { goTo(current + 1); startAuto(); });
      dots.forEach(function (dot, i) {
        dot.addEventListener('click', function () { goTo(i); startAuto(); });
      });

      if (heroBox) {
        heroBox.addEventListener('mouseenter', stopAuto);
        heroBox.addEventListener('mouseleave', startAuto);
        heroBox.addEventListener('focusin', stopAuto);
        heroBox.addEventListener('focusout', startAuto);
      }

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stopAuto(); else startAuto();
      });

      goTo(current);
      startAuto();
    }
  }
})();
