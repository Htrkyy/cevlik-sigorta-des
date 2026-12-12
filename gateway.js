/* =========================================================================
   ÇEVLİK SİGORTA — GATEWAY SCRIPT
   Vanilla JS only. Works from file:// with no build step, no dependencies.
   ========================================================================= */
(function () {
  'use strict';

  var root = document.documentElement;

  /* -----------------------------------------------------------------------
     Theme toggle — shares the project-wide `cs-theme` localStorage key with
     the three concept sites. The initial value is applied by the inline
     snippet in <head> (anti-FOUC); here we only handle user interaction.
     ----------------------------------------------------------------------- */
  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function persistTheme(theme) {
    try { localStorage.setItem('cs-theme', theme); } catch (e) { /* storage blocked (e.g. file://) — ignore */ }
  }

  function applyTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    if (persist) { persistTheme(theme); }
    var toggle = document.getElementById('themeToggle');
    if (toggle) {
      toggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    }
  }

  var themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    // Reflect the already-applied theme in the button state.
    themeToggle.setAttribute('aria-pressed', currentTheme() === 'dark' ? 'true' : 'false');

    themeToggle.addEventListener('click', function () {
      applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
    });
  }

  // Follow the OS preference while the user has not made an explicit choice.
  if (window.matchMedia) {
    var media = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (event) {
      var stored = null;
      try { stored = localStorage.getItem('cs-theme'); } catch (e) { stored = null; }
      if (!stored) { applyTheme(event.matches ? 'dark' : 'light', false); }
    };
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', onSystemChange);
    } else if (typeof media.addListener === 'function') {
      media.addListener(onSystemChange); // legacy Safari
    }
  }

  /* -----------------------------------------------------------------------
     Scroll reveal — staggered, subtle, and disabled under reduced motion.
     Content stays visible when JS is unavailable (see `.js-enabled` in CSS).
     ----------------------------------------------------------------------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (revealItems.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealItems.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

      revealItems.forEach(function (el) { observer.observe(el); });
    }
  }
})();
