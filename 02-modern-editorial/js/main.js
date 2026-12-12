/* =====================================================================
   Çevlik Sigorta — Concept 02 "Modern Editorial"
   Single script: theme toggle, sticky header, dropdowns, mobile drawer,
   scroll reveals, back-to-top, form validation.
   Vanilla JS, no dependencies. Progressive enhancement only.
   ===================================================================== */
(function () {
  'use strict';

  // Flag that JS is available so CSS may arm reveal animations.
  document.documentElement.classList.add('js');

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -----------------------------------------------------------------
     Theme toggle
     The pre-paint `data-theme` is set by an inline <head> snippet.
     Here we only wire the button and persist the choice.
     ----------------------------------------------------------------- */
  var THEME_KEY = 'cs-theme';
  var toggleButton = document.querySelector('[data-theme-toggle]');

  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function syncToggle() {
    if (!toggleButton) return;
    var isDark = currentTheme() === 'dark';
    toggleButton.setAttribute('aria-pressed', String(isDark));
    toggleButton.setAttribute('aria-label', isDark ? 'Açık temaya geç' : 'Koyu temaya geç');
  }
  if (toggleButton) {
    syncToggle();
    toggleButton.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage may be blocked on file:// */ }
      syncToggle();
    });
  }

  /* -----------------------------------------------------------------
     Sticky header — hairline border appears on scroll
     ----------------------------------------------------------------- */
  var header = document.querySelector('[data-header]');
  if (header) {
    var onScrollHeader = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScrollHeader();
    window.addEventListener('scroll', onScrollHeader, { passive: true });
  }

  /* -----------------------------------------------------------------
     Dropdowns (desktop) + accordion (mobile drawer)
     ----------------------------------------------------------------- */
  var dropdownItems = Array.prototype.slice.call(document.querySelectorAll('.has-dropdown'));

  function closeAllDropdowns(except) {
    dropdownItems.forEach(function (item) {
      if (item === except) return;
      item.classList.remove('is-open');
      var trigger = item.querySelector('.nav-link');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });
  }

  dropdownItems.forEach(function (item) {
    var trigger = item.querySelector('.nav-link');
    var panel = item.querySelector('.dropdown');
    if (!trigger || !panel) return;

    trigger.setAttribute('aria-expanded', 'false');

    trigger.addEventListener('click', function (event) {
      event.preventDefault();
      var willOpen = !item.classList.contains('is-open');
      closeAllDropdowns(item);
      item.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });

    // Keep open while hovering (desktop); close on mouse leave.
    item.addEventListener('mouseenter', function () {
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        closeAllDropdowns(item);
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
    item.addEventListener('mouseleave', function () {
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        item.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // Esc closes dropdowns and returns focus to the open trigger.
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    var open = document.querySelector('.has-dropdown.is-open');
    if (open) {
      var trigger = open.querySelector('.nav-link');
      open.classList.remove('is-open');
      if (trigger) { trigger.setAttribute('aria-expanded', 'false'); trigger.focus(); }
    }
  });

  // Clicking outside closes any open dropdown.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.has-dropdown')) closeAllDropdowns(null);
  });

  /* -----------------------------------------------------------------
     Mobile drawer
     ----------------------------------------------------------------- */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var primaryNav = document.querySelector('[data-nav]');

  function closeDrawer() {
    if (!navToggle || !primaryNav) return;
    primaryNav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.removeProperty('overflow');
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', function () {
      var willOpen = !primaryNav.classList.contains('is-open');
      primaryNav.classList.toggle('is-open', willOpen);
      navToggle.setAttribute('aria-expanded', String(willOpen));
      document.body.style.overflow = willOpen ? 'hidden' : '';
    });

    // Close the drawer when navigating to another page or resizing to desktop.
    primaryNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeDrawer();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1080) closeDrawer();
    });
  }

  /* -----------------------------------------------------------------
     Scroll reveals — subtle fade + tiny rise, staggered
     ----------------------------------------------------------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var delay = parseInt(el.getAttribute('data-reveal-delay') || '0', 10);
          window.setTimeout(function () { el.classList.add('is-visible'); }, delay);
          io.unobserve(el);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* -----------------------------------------------------------------
     Back to top
     ----------------------------------------------------------------- */
  var toTop = document.querySelector('[data-to-top]');
  if (toTop) {
    var onScrollTop = function () {
      toTop.classList.toggle('is-visible', window.scrollY > 600);
    };
    onScrollTop();
    window.addEventListener('scroll', onScrollTop, { passive: true });
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* -----------------------------------------------------------------
     Forms — front-end validation only.
     REPLACE: Contact form endpoint
     No data is transmitted. Wire a real endpoint here before launch.
     ----------------------------------------------------------------- */
  var forms = Array.prototype.slice.call(document.querySelectorAll('[data-form]'));
  forms.forEach(function (form) {
    var status = form.querySelector('[data-form-status]');
    var successPanel = form.querySelector('[data-form-success]');

    function setError(field, message) {
      var errorEl = form.querySelector('[data-error-for="' + field.id + '"]');
      field.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (errorEl) errorEl.textContent = message || '';
    }

    function validateField(field) {
      var value = (field.value || '').trim();
      var type = field.getAttribute('data-validate');

      if (type === 'checkbox') {
        if (!field.checked) { setError(field, 'Devam etmek için onay vermelisiniz.'); return false; }
        setError(field, ''); return true;
      }
      if (field.required && !value) { setError(field, 'Bu alan zorunludur.'); return false; }
      if (value && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        setError(field, 'Geçerli bir e-posta adresi girin.'); return false;
      }
      if (value && field.type === 'tel' && !/^[0-9()\s+.-]{7,}$/.test(value)) {
        setError(field, 'Geçerli bir telefon numarası girin.'); return false;
      }
      setError(field, ''); return true;
    }

    var fields = Array.prototype.slice.call(form.querySelectorAll('[data-validate]'));
    fields.forEach(function (field) {
      field.addEventListener('blur', function () { validateField(field); });
      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') validateField(field);
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var firstInvalid = null;
      fields.forEach(function (field) {
        var ok = validateField(field);
        if (!ok && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        if (status) {
          status.hidden = false;
          status.className = 'form-status form-status--error';
          status.textContent = 'Lütfen işaretli alanları kontrol edin.';
        }
        firstInvalid.focus();
        return;
      }

      // Success — demo only. Nothing is sent anywhere.
      if (status) status.hidden = true;
      if (successPanel) {
        successPanel.hidden = false;
        successPanel.focus();
      }
      form.reset();
      fields.forEach(function (field) { field.setAttribute('aria-invalid', 'false'); });
    });
  });
})();
