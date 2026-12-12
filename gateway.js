/**
 * UNECTIC Gateway — Çevlik Sigorta design showcase.
 * Vanilla JS only: no libraries, no build step, file:// friendly.
 */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.addEventListener("DOMContentLoaded", function () {
    var header = document.querySelector(".site-header");
    var headerH = header ? header.offsetHeight : 84;
    var curtain = document.querySelector("[data-page-curtain]");

    /* Smooth scroll engine (Lenis) */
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
    }

    /* In-page anchors scroll with the fixed header offset */
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      var hash = link.getAttribute("href");
      if (!hash || hash.length < 2) return;

      var target = document.querySelector(hash);
      if (!target) return;

      link.addEventListener("click", function (event) {
        event.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, { offset: -(headerH + 16) });
        } else {
          var top = target.getBoundingClientRect().top + window.pageYOffset - headerH - 16;
          window.scrollTo({ top: top, behavior: reduceMotion ? "auto" : "smooth" });
        }
        if (window.history.replaceState) window.history.replaceState(null, "", hash);
      });
    });

    /* Entrance animation + back/forward cache (bfcache) safety.
       `pageshow` fires on a fresh load AND when the browser restores this page
       from the bfcache (Back button). The curtain is left covering the screen
       with `is-leaving` when navigating away, and `load` does not fire again on
       restore — so it must be cleared here or the page looks blank. */
    window.addEventListener('pageshow', function (event) {
      if (!curtain) return;
      curtain.classList.remove('is-leaving');
      if (event.persisted) {
        curtain.classList.remove('is-entering');
      } else {
        window.setTimeout(function () { curtain.classList.remove('is-entering'); }, 50);
      }
    });

    /* Curtain transition when opening an edition */
    document.querySelectorAll("a[href]").forEach(function (link) {
      link.addEventListener("click", function (event) {
        if (event.defaultPrevented) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (link.target === "_blank" || link.hasAttribute("download")) return;
        if (!curtain || reduceMotion) return;

        var href = link.getAttribute("href");
        if (!href || href.charAt(0) === "#") return;
        if (/^(mailto:|tel:)/i.test(href)) return;
        if (/^https?:\/\//i.test(href)) return;

        var current = window.location.pathname.split("/").pop() || "index.html";
        var next = href.split("#")[0];
        if (!next || next === current) return;

        event.preventDefault();
        curtain.classList.add("is-leaving");
        window.setTimeout(function () {
          window.location.href = href;
        }, 520);
      });
    });

    /* Reveal on scroll (added here so no-JS users always see the content) */
    var items = document.querySelectorAll(".section-bar, .edition");
    items.forEach(function (el) {
      el.classList.add("reveal");
    });

    if ("IntersectionObserver" in window && !reduceMotion) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
      );

      items.forEach(function (el) {
        observer.observe(el);
      });
    } else {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
    }

    /* Local time in Istanbul */
    var timeEl = document.getElementById("gateway-time");
    if (timeEl) {
      var tick = function () {
        timeEl.textContent = new Date().toLocaleTimeString("tr-TR", {
          timeZone: "Europe/Istanbul",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        });
      };
      tick();
      window.setInterval(tick, 1000);
    }
  });
})();
