/* ==========================================================================
   Çevlik Sigorta — Concept 01 "Corporate Classic"
   main.js — header, dropdowns, mobile drawer, theme toggle, reveals,
             back-to-top, form validation. Vanilla JS only.
   REPLACE: Theme tokens / brand colors   (toggle + storage key live here)
   ========================================================================== */
(function () {
  "use strict";

  var docEl = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------
     Reveal animations — add .js so revealing elements start hidden.
     Without JS the extra class is never added and content stays visible.
     ------------------------------------------------------------------ */
  if (!reduceMotion) {
    docEl.classList.add("js");
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHeaderScroll();
    initDropdowns();
    initMobileNav();
    initThemeToggle();
    initReveals();
    initBackToTop();
    initForms();
  });

  /* ------------------------------------------------------------------
     Sticky header shadow on scroll
     ------------------------------------------------------------------ */
  function initHeaderScroll() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    var onScroll = function () {
      if (window.scrollY > 8) header.classList.add("is-scrolled");
      else header.classList.remove("is-scrolled");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ------------------------------------------------------------------
     Desktop dropdowns — click/keyboard toggle + Esc to close
     (CSS also opens them on hover / focus-within)
     ------------------------------------------------------------------ */
  function initDropdowns() {
    var items = document.querySelectorAll(".has-dropdown, .has-mega");

    items.forEach(function (item) {
      var toggle = item.querySelector(".nav-link");
      if (!toggle) return;

      toggle.addEventListener("click", function (e) {
        e.preventDefault();
        var isOpen = item.classList.toggle("open");
        toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        closeOthers(item);
      });

      item.addEventListener("mouseenter", function () {
        toggle.setAttribute("aria-expanded", "true");
      });
      item.addEventListener("mouseleave", function () {
        item.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });

    function closeOthers(active) {
      items.forEach(function (other) {
        if (other === active) return;
        other.classList.remove("open");
        var t = other.querySelector(".nav-link");
        if (t) t.setAttribute("aria-expanded", "false");
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      items.forEach(function (item) {
        item.classList.remove("open");
        var t = item.querySelector(".nav-link");
        if (t) t.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("click", function (e) {
      if (e.target.closest(".nav-item")) return;
      items.forEach(function (item) {
        item.classList.remove("open");
        var t = item.querySelector(".nav-link");
        if (t) t.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ------------------------------------------------------------------
     Mobile drawer + accordion submenus
     ------------------------------------------------------------------ */
  function initMobileNav() {
    var menuBtn = document.querySelector(".menu-btn");
    var nav = document.querySelector(".mobile-nav");
    var overlay = document.querySelector(".mobile-overlay");
    var closeBtn = document.querySelector(".mobile-nav__close");
    if (!menuBtn || !nav) return;

    function openNav() {
      nav.classList.add("is-open");
      document.body.classList.add("nav-open");
      menuBtn.setAttribute("aria-expanded", "true");
      var first = nav.querySelector("a, button");
      if (first) first.focus();
    }
    function closeNav() {
      nav.classList.remove("is-open");
      document.body.classList.remove("nav-open");
      menuBtn.setAttribute("aria-expanded", "false");
    }

    menuBtn.addEventListener("click", function () {
      if (document.body.classList.contains("nav-open")) closeNav();
      else openNav();
    });
    if (closeBtn) closeBtn.addEventListener("click", closeNav);
    if (overlay) overlay.addEventListener("click", closeNav);
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
        closeNav();
        menuBtn.focus();
      }
    });

    // Accordion toggles inside the drawer
    nav.querySelectorAll(".m-toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var li = btn.closest(".m-item");
        var isOpen = li.classList.toggle("open");
        btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    });
  }

  /* ------------------------------------------------------------------
     Theme toggle — mirrors the inline <head> bootstrap
     localStorage key: cs-theme
     ------------------------------------------------------------------ */
  function initThemeToggle() {
    var btn = document.querySelector(".theme-toggle");
    if (!btn) return;

    function currentTheme() {
      return docEl.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }
    function apply(theme) {
      docEl.setAttribute("data-theme", theme);
      btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      try { localStorage.setItem("cs-theme", theme); } catch (e) {}
    }

    btn.setAttribute("aria-pressed", currentTheme() === "dark" ? "true" : "false");
    btn.addEventListener("click", function () {
      apply(currentTheme() === "dark" ? "light" : "dark");
    });
  }

  /* ------------------------------------------------------------------
     IntersectionObserver reveals — staggered, progressive enhancement
     ------------------------------------------------------------------ */
  function initReveals() {
    var revealItems = document.querySelectorAll(".reveal");
    if (!revealItems.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach(function (el) { el.classList.add("in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = parseInt(el.getAttribute("data-delay") || "0", 10);
        setTimeout(function () { el.classList.add("in"); }, delay);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    revealItems.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     Back to top
     ------------------------------------------------------------------ */
  function initBackToTop() {
    var btn = document.querySelector(".to-top");
    if (!btn) return;
    var onScroll = function () {
      if (window.scrollY > 500) btn.classList.add("is-visible");
      else btn.classList.remove("is-visible");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ------------------------------------------------------------------
     Forms — front-end validation only.
     REPLACE: Contact form endpoint
     The form is intentionally NOT wired to any backend: this is a static
     demo. On submit we never claim data was sent anywhere.
     ------------------------------------------------------------------ */
  function initForms() {
    document.querySelectorAll("form[data-validate]").forEach(function (form) {
      var status = form.querySelector(".form-status");

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var valid = true;
        var firstInvalid = null;
        var summary = [];

        form.querySelectorAll("[data-required]").forEach(function (field) {
          var fieldWrap = field.closest(".field");
          var message = validateField(field);
          if (message) {
            valid = false;
            if (fieldWrap) fieldWrap.classList.add("is-invalid");
            field.setAttribute("aria-invalid", "true");
            var errEl = fieldWrap ? fieldWrap.querySelector(".error") : null;
            if (errEl) errEl.textContent = message;
            summary.push(message);
            if (!firstInvalid) firstInvalid = field;
          } else {
            if (fieldWrap) fieldWrap.classList.remove("is-invalid");
            field.removeAttribute("aria-invalid");
          }
        });

        // Checkbox (KVKK) consent
        form.querySelectorAll("input[type='checkbox'][data-required]").forEach(function (cb) {
          var fieldWrap = cb.closest(".field");
          if (!cb.checked) {
            valid = false;
            if (fieldWrap) {
              fieldWrap.classList.add("is-invalid");
              var cbErr = fieldWrap.querySelector(".error");
              if (cbErr) cbErr.textContent = cb.getAttribute("data-error") || "Bu alan zorunludur.";
            }
            cb.setAttribute("aria-invalid", "true");
            summary.push(cb.getAttribute("data-error") || "Bu alan zorunludur.");
            if (!firstInvalid) firstInvalid = cb;
          } else {
            if (fieldWrap) fieldWrap.classList.remove("is-invalid");
            cb.removeAttribute("aria-invalid");
          }
        });

        if (!valid) {
          if (status) {
            status.className = "form-status is-visible form-status--error";
            status.textContent = summary[0] || "Lütfen zorunlu alanları kontrol edin.";
          }
          if (firstInvalid) firstInvalid.focus();
          return;
        }

        // "Success" state — demo only, nothing is transmitted.
        if (status) {
          status.className = "form-status is-visible form-status--success";
          status.textContent =
            "Talebiniz hazırlandı. Bu demo sürümünde herhangi bir veri gönderilmemektedir.";
        }
        form.reset();
      });

      // Live cleanup when the user fixes a field
      form.querySelectorAll("[data-required]").forEach(function (field) {
        field.addEventListener("input", function () {
          if (validateField(field)) return;
          var fieldWrap = field.closest(".field");
          if (fieldWrap) fieldWrap.classList.remove("is-invalid");
          field.removeAttribute("aria-invalid");
        });
        field.addEventListener("change", function () {
          if (validateField(field)) return;
          var fieldWrap = field.closest(".field");
          if (fieldWrap) fieldWrap.classList.remove("is-invalid");
          field.removeAttribute("aria-invalid");
        });
      });
    });

    function validateField(field) {
      var value = (field.value || "").trim();
      var label = field.getAttribute("data-label") || "Bu alan";

      if (field.hasAttribute("data-required") && value === "") {
        return label + " alanı zorunludur.";
      }
      if (value === "") return "";

      if (field.type === "email") {
        var re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!re.test(value)) return "Geçerli bir e-posta adresi girin.";
      }
      if (field.type === "tel") {
        var digits = value.replace(/[^\d]/g, "");
        if (digits.length < 10) return "Geçerli bir telefon numarası girin.";
      }
      return "";
    }
  }
})();
