/* ==========================================================================
   Çevlik Sigorta — Edition 02
   Vanilla JS only. No dependencies besides Lenis (loaded from CDN).
   Loaded with `defer` on every page. All comments in English.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  var THEME_KEY = "cs-theme";

  /* ----------------------------------------------------------------------
     THEME TOGGLE — circular reveal from the button centre.
     Uses the View Transitions API when available; falls back to an instant
     switch so older browsers still get a working toggle.
     ---------------------------------------------------------------------- */
  var themeToggles = document.querySelectorAll(".theme-toggle");

  function applyTheme(theme) {
    var isDark = theme === "dark";
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    themeToggles.forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", isDark ? "Açık temaya geç" : "Karanlık temaya geç");
    });
  }

  function switchTheme(next, btn) {
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage blocked */ }

    root.classList.add("theme-swapping");
    function release() { root.classList.remove("theme-swapping"); }

    if (!document.startViewTransition || reduceMotion || !btn) {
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
        {
          clipPath: [
            "circle(0px at " + x + "px " + y + "px)",
            "circle(" + radius + "px at " + x + "px " + y + "px)"
          ]
        },
        { duration: 620, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
    transition.finished.then(release, release);
  }

  themeToggles.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      switchTheme(next, btn);
    });
  });

  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");

  document.addEventListener("DOMContentLoaded", function () {
    var header = document.querySelector(".site-header");
    var toTop = document.querySelector(".to-top");
    var curtain = document.querySelector(".page-transition");

    /* Page curtain: reveal the page once it is painted. */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (curtain) curtain.classList.add("is-ready");
      });
    });

    /* ------------------------------------------------------------------
       SMOOTH SCROLL ENGINE (Lenis)
       ------------------------------------------------------------------ */
    var lenis = null;
    if (typeof Lenis !== "undefined" && !reduceMotion && !coarse) {
      lenis = new Lenis({
        duration: 1.8,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true,
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothTouch: false,
        touchMultiplier: 2
      });

      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);

      lenis.on("scroll", paintScrollState);
    }

    function paintScrollState() {
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (header) header.classList.toggle("is-scrolled", y > 24);
      if (toTop) toTop.classList.toggle("is-visible", y > 620);
    }

    if (!lenis) window.addEventListener("scroll", paintScrollState, { passive: true });
    paintScrollState();

    function headerOffset() {
      return (header ? header.offsetHeight : 84) + 20;
    }

    function scrollToTarget(target, offset) {
      if (lenis) {
        lenis.scrollTo(target, { offset: -(offset || 0) });
      } else {
        var top = 0;
        if (typeof target === "number") {
          top = target;
        } else if (target && target.getBoundingClientRect) {
          top = target.getBoundingClientRect().top + window.pageYOffset;
        }
        window.scrollTo({ top: Math.max(0, top - (offset || 0)), left: 0, behavior: reduceMotion ? "auto" : "smooth" });
      }
    }

    /* ------------------------------------------------------------------
       IN-PAGE ANCHORS
       ------------------------------------------------------------------ */
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      var hash = link.getAttribute("href");
      if (!hash || hash.length < 2) return;
      var target = document.querySelector(hash);
      if (!target) return;

      link.addEventListener("click", function (event) {
        event.preventDefault();
        scrollToTarget(target, headerOffset());
        if (window.history.replaceState) window.history.replaceState(null, "", hash);
      });
    });

    if (toTop) {
      toTop.addEventListener("click", function () { scrollToTarget(0, 0); });
    }

    /* ------------------------------------------------------------------
       MOBILE MENU
       ------------------------------------------------------------------ */
    var menuToggle = document.querySelector(".menu-toggle");
    var mobileMenu = document.querySelector(".mobile-menu");

    function setMenu(open) {
      if (!menuToggle || !mobileMenu) return;
      mobileMenu.classList.toggle("is-open", open);
      menuToggle.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
      document.body.classList.toggle("menu-open", open);
      if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    }

    if (menuToggle && mobileMenu) {
      menuToggle.addEventListener("click", function () {
        setMenu(!mobileMenu.classList.contains("is-open"));
      });
      mobileMenu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () { setMenu(false); });
      });
    }

    /* ------------------------------------------------------------------
       DROPDOWNS — hover on desktop, click/tap everywhere, Esc closes.
       ------------------------------------------------------------------ */
    var dropdownItems = Array.prototype.slice.call(document.querySelectorAll(".has-dropdown"));

    function closeDropdowns(except) {
      dropdownItems.forEach(function (item) {
        if (item === except) return;
        item.classList.remove("is-open");
        var trigger = item.querySelector(".nav-trigger");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
      });
    }

    dropdownItems.forEach(function (item) {
      var trigger = item.querySelector(".nav-trigger");
      if (!trigger) return;

      trigger.addEventListener("click", function (e) {
        e.preventDefault();
        var willOpen = !item.classList.contains("is-open");
        closeDropdowns(item);
        item.classList.toggle("is-open", willOpen);
        trigger.setAttribute("aria-expanded", String(willOpen));
      });

      if (finePointer) {
        item.addEventListener("mouseenter", function () {
          closeDropdowns(item);
          item.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
        });
        item.addEventListener("mouseleave", function () {
          item.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
        });
      }
    });

    document.addEventListener("click", function (e) {
      if (!e.target.closest(".has-dropdown")) closeDropdowns(null);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      closeDropdowns(null);
      if (mobileMenu && mobileMenu.classList.contains("is-open")) {
        setMenu(false);
        if (menuToggle) menuToggle.focus();
      }
    });

    /* ------------------------------------------------------------------
       PAGE CURTAIN — smooth exit when navigating between documents.
       ------------------------------------------------------------------ */
    document.querySelectorAll("a[href]").forEach(function (link) {
      link.addEventListener("click", function (event) {
        if (event.defaultPrevented) return;
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (link.target === "_blank" || link.hasAttribute("download")) return;

        var href = link.getAttribute("href");
        if (!href || href.charAt(0) === "#") return;
        if (/^(mailto:|tel:|https?:)/i.test(href)) return;
        if (!curtain || reduceMotion) return;

        var destination = new URL(link.href, window.location.href);
        if (destination.origin !== window.location.origin) return;

        var current = window.location.pathname.split("/").pop() || "index.html";
        var nextFile = destination.pathname.split("/").pop() || "index.html";
        if (nextFile === current && !destination.hash) return;

        event.preventDefault();
        curtain.classList.remove("is-ready");
        curtain.classList.add("is-leaving");
        window.setTimeout(function () { window.location.href = link.href; }, 700);
      });
    });

    /* ------------------------------------------------------------------
       SCROLL REVEALS — staggered per group.
       ------------------------------------------------------------------ */
    document.querySelectorAll("[data-stagger]").forEach(function (group) {
      Array.prototype.slice.call(group.children).forEach(function (child, i) {
        child.classList.add("reveal");
        child.style.setProperty("--reveal-delay", Math.min(i * 70, 420) + "ms");
      });
    });

    var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("is-visible"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var delay = entry.target.style.getPropertyValue("--reveal-delay");
            if (delay) entry.target.style.transitionDelay = delay;
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      }, { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
      revealEls.forEach(function (el) { io.observe(el); });
    }

    /* ------------------------------------------------------------------
       FORMS — the form is validated client-side, then submitted to
       FormSubmit (formsubmit.co) for email delivery.
       ------------------------------------------------------------------ */
    document.querySelectorAll("form[data-validate]").forEach(function (form) {
      var status = form.querySelector(".form-status");
      var successPanel = form.parentElement
        ? form.parentElement.querySelector("[data-form-success]")
        : null;
      var fields = Array.prototype.slice.call(form.querySelectorAll("input, select, textarea"));

      function errorEl(el) {
        return el.id ? document.getElementById(el.id + "-error") : null;
      }

      function validate(el) {
        var value = (el.value || "").trim();
        var msg = "";

        if (el.type === "checkbox") {
          if (el.required && !el.checked) {
            msg = el.dataset.error || "Devam etmek için bu onayı işaretlemeniz gerekmektedir.";
          }
        } else if (el.required && !value) {
          msg = el.dataset.error || "Bu alan zorunludur.";
        } else if (el.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          msg = "Geçerli bir e-posta adresi girin.";
        } else if (el.type === "tel" && value && value.replace(/\D/g, "").length < 10) {
          msg = "Geçerli bir telefon numarası girin.";
        }

        var err = errorEl(el);
        if (msg) {
          el.setAttribute("aria-invalid", "true");
          if (err) {
            err.textContent = msg;
            el.setAttribute("aria-describedby", err.id);
          }
        } else {
          el.removeAttribute("aria-invalid");
          if (err) err.textContent = "";
        }
        return !msg;
      }

      fields.forEach(function (el) {
        el.addEventListener("blur", function () { validate(el); });
        el.addEventListener("input", function () {
          if (el.getAttribute("aria-invalid") === "true") validate(el);
        });
        el.addEventListener("change", function () {
          if (el.getAttribute("aria-invalid") === "true") validate(el);
        });
      });

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var ok = true;
        var firstInvalid = null;

        fields.forEach(function (el) {
          if (!validate(el) && !firstInvalid) firstInvalid = el;
          if (el.getAttribute("aria-invalid") === "true") ok = false;
        });

        if (!ok) {
          if (status) {
            status.dataset.state = "err";
            status.textContent = "Lütfen işaretli alanları kontrol edin.";
          }
          if (firstInvalid) firstInvalid.focus();
          return;
        }

        var submitBtn = form.querySelector('[type="submit"]');
        var btnLabel = submitBtn ? submitBtn.textContent : "";
        if (status) {
          status.dataset.state = "";
          status.textContent = "Gönderiliyor...";
        }
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Gönderiliyor...";
        }

        // FormSubmit AJAX Submission
        // The JSON API lives on /ajax/<email>; posting to the plain endpoint
        // returns HTML, which is why the response could not be parsed before.
        var endpoint = (form.getAttribute("action") || "").replace("formsubmit.co/", "formsubmit.co/ajax/");
        fetch(endpoint, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        })
        .then(function(res) { return res.json().catch(function() { return { success: "false", message: "Yanıt okunamadı (JSON değil)" }; }); })
        .then(function(data) {
          if (data && String(data.success) === "true") {
            if (status) {
              status.dataset.state = "ok";
              status.textContent = "";
            }
            if (submitBtn) {
              submitBtn.disabled = true;
              submitBtn.textContent = "Gönderildi ✓";
            }
            if (successPanel) {
              successPanel.hidden = false;
              successPanel.setAttribute("tabindex", "-1");
              successPanel.focus();
            }
          } else {
            throw new Error((data && data.message) ? data.message : "Sunucu hatası");
          }
        })
        .catch(function(err) {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = btnLabel;
          }
          if (status) {
            status.dataset.state = "err";
            status.textContent = "Mesaj gönderilemedi. Lütfen tekrar deneyin.";
          }
          if (window.console) console.warn("Form gönderimi başarısız:", err);
        });
      });
    });
  });

  /* Restore the curtain when the page is served from the bfcache. */
  window.addEventListener("pageshow", function () {
    var curtain = document.querySelector(".page-transition");
    if (!curtain) return;
    curtain.classList.remove("is-leaving");
    requestAnimationFrame(function () { curtain.classList.add("is-ready"); });
  });
})();
