/* SOUNDQUEST — shared UI helpers: dom, escape, toast, modal, router, menus. */
(function () {
  "use strict";

  var SQ = {};

  SQ.$ = function (sel, root) { return (root || document).querySelector(sel); };
  SQ.$$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  SQ.esc = function (value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  /* ---------------- Toast ---------------- */
  SQ.toast = function (message, type) {
    var wrap = document.getElementById("toast-wrap");
    if (!wrap) return;
    var el = document.createElement("div");
    el.className = "toast toast--" + (type || "info");
    el.setAttribute("role", "status");
    el.textContent = message;
    wrap.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    setTimeout(function () {
      el.classList.remove("is-in");
      el.classList.add("is-out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
    }, 3200);
  };

  /* ---------------- Modal ---------------- */
  var lastFocused = null;

  function focusable(root) {
    return SQ.$$(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      root
    ).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  }

  SQ.openModal = function (id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    var items = focusable(modal);
    if (items.length) items[0].focus();
    else modal.focus();

    modal._sqKey = function (e) {
      if (e.key === "Escape") {
        e.preventDefault();
        SQ.closeModal(id);
      } else if (e.key === "Tab") {
        var fs = focusable(modal);
        if (!fs.length) return;
        var first = fs[0], last = fs[fs.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    };
    document.addEventListener("keydown", modal._sqKey, true);
  };

  SQ.closeModal = function (id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    modal.setAttribute("aria-hidden", "true");
    if (!document.querySelector('.modal[aria-hidden="false"]')) {
      document.body.classList.remove("modal-open");
    }
    if (modal._sqKey) {
      document.removeEventListener("keydown", modal._sqKey, true);
      modal._sqKey = null;
    }
    if (lastFocused && typeof lastFocused.focus === "function") {
      try { lastFocused.focus(); } catch (e) {}
    }
  };

  /* ---------------- Router ---------------- */
  var ROUTES = ["home", "music", "work", "life", "about"];

  function routeFromHash() {
    var raw = (window.location.hash || "").replace(/^#\/?/, "").split("?")[0].split("/")[0].toLowerCase();
    return ROUTES.indexOf(raw) >= 0 ? raw : "home";
  }

  function applyRoute(route, initial) {
    var prev = SQ.Router.current;
    var prevIndex = ROUTES.indexOf(prev);
    var nextIndex = ROUTES.indexOf(route);
    var diff = nextIndex - prevIndex;

    SQ.Router.current = route;

    // Slide only for Enter-the-world navigation or scroll-wheel world navigation.
    var wantSlide = window.__sqEnterWorldNav === true || window.__sqScrollNav === true;
    window.__sqEnterWorldNav = false;
    window.__sqScrollNav = false;
    var useSlide = !initial && diff !== 0 && wantSlide;

    SQ.$$(".screen").forEach(function (section) {
      var isTarget = section.getAttribute("data-screen") === route;
      section.classList.toggle("is-active", isTarget);
      section.classList.remove("enter-forward", "enter-backward", "enter-initial");
      section.style.removeProperty("animation");
      if (isTarget) {
        if (useSlide) {
          void section.offsetWidth;
          var slideName = diff > 0 ? "pageTurnUp" : "pageTurnDown";
          section.classList.add(diff > 0 ? "enter-forward" : "enter-backward");
          section.style.setProperty("animation", slideName + " 2200ms cubic-bezier(0.16, 1, 0.3, 1) both", "important");
          setTimeout(function () {
            if (section.getAttribute("data-screen") === SQ.Router.current) section.style.removeProperty("animation");
          }, 2400);
        } else if (initial) {
          section.classList.add("enter-initial");
        }
      }
    });

    SQ.$$("[data-route]").forEach(function (link) {
      var on = link.getAttribute("data-route") === route;
      link.classList.toggle("is-active", on);
      if (link.classList.contains("site-nav__link")) {
        if (on) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
    });

    var menu = document.getElementById("mobile-menu");
    var toggle = document.getElementById("menu-toggle");
    if (menu && menu.classList.contains("is-open")) {
      menu.classList.remove("is-open");
      menu.setAttribute("aria-hidden", "true");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }

    if (typeof SQ.Router.onChange === "function") {
      try { SQ.Router.onChange(route, initial); } catch (e) {}
    }

    if (!initial) {
      var main = document.getElementById("main-content");
      if (main) { try { main.focus({ preventScroll: true }); } catch (e) {} }
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }

  SQ.Router = {
    current: "home",
    routes: ROUTES,
    onChange: null,
    start: function (onChange) {
      this.onChange = onChange || null;
      window.addEventListener("hashchange", function () { applyRoute(routeFromHash(), false); });
      applyRoute(routeFromHash(), true);
    },
    go: function (route) {
      if (ROUTES.indexOf(route) < 0) route = "home";
      var target = "#/" + route;
      if (window.location.hash === target) applyRoute(route, false);
      else window.location.hash = target;
    }
  };

  /* ---------------- Mobile menu ---------------- */
  SQ.initMobileMenu = function () {
    var btn = document.getElementById("menu-toggle");
    var menu = document.getElementById("mobile-menu");
    if (!btn || !menu) return;

    btn.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      menu.setAttribute("aria-hidden", String(!open));
      btn.setAttribute("aria-expanded", String(open));
    });

    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        menu.classList.remove("is-open");
        menu.setAttribute("aria-hidden", "true");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  };

  /* ---------------- Game menu arrow keys ---------------- */
  SQ.initMenuKeys = function () {
    var menu = document.getElementById("game-menu");
    if (!menu) return;
    var links = SQ.$$(".game-menu__link", menu);
    if (!links.length) return;

    menu.addEventListener("keydown", function (e) {
      var i = links.indexOf(document.activeElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        links[(i + 1 + links.length) % links.length].focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        links[(i - 1 + links.length) % links.length].focus();
      } else if (e.key === "Home") {
        e.preventDefault(); links[0].focus();
      } else if (e.key === "End") {
        e.preventDefault(); links[links.length - 1].focus();
      }
    });
  };

  window.SQ = SQ;
})();
