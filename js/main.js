/* SOUNDQUEST — bootstrap: render, route, wire all interactions. */
(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    var C = window.SITE_CONTENT;
    if (!C) { console.error("SITE_CONTENT missing"); return; }

    var SQ = window.SQ;
    var Render = window.Render;

    /* ---------- Render all content ---------- */
    try {
      Render.all(C);
    } catch (err) {
      console.error("Render failed:", err);
    }

    var yearEl = document.getElementById("footer-year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    /* ---------- Router + menus ---------- */
    SQ.initMobileMenu();
    SQ.initMenuKeys();
    SQ.Router.start();

    /* ---------- Ambient background ---------- */
    try { window.initBackground(); } catch (e) { /* background is decorative */ }

    /* ---------- Sound toggle (mute/unmute) ---------- */
    var soundBtn = document.getElementById("sound-toggle");
    var soundLabel = document.getElementById("sound-toggle-label");
    function syncSoundBtn(soundOn) {
      if (!soundBtn) return;
      soundBtn.classList.toggle("is-on", !!soundOn);
      soundBtn.setAttribute("aria-pressed", String(!!soundOn));
      soundBtn.setAttribute("aria-label", soundOn ? "Sound on" : "Sound off");
      soundBtn.setAttribute("title", soundOn ? "Sound on" : "Sound off");
      if (soundLabel) soundLabel.textContent = soundOn ? "Sound on" : "Sound off";
    }
    if (soundBtn) {
      // default: unmuted
      syncSoundBtn(true);
      soundBtn.addEventListener("click", function () {
        if (window.BGPlayer && typeof window.BGPlayer.toggleMute === "function") {
          var muted = window.BGPlayer.toggleMute();
          syncSoundBtn(!muted);
        } else if (window.AmbientAudio) {
          var on = window.AmbientAudio.toggle();
          syncSoundBtn(on);
        }
      });
      window.addEventListener("bgp-mute", function (e) {
        syncSoundBtn(!(e && e.detail && e.detail.muted));
      });
    }

    /* ---------- Project modal ---------- */
    var grid = document.getElementById("project-grid");
    if (grid) {
      grid.addEventListener("click", function (e) {
        var card = e.target.closest(".project-card");
        if (!card || card.tagName === "A") return;
        Render.openProject(Number(card.getAttribute("data-index")));
      });
      grid.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var card = e.target.closest(".project-card");
        if (!card || card.tagName === "A") return;
        e.preventDefault();
        Render.openProject(Number(card.getAttribute("data-index")));
      });
    }
    wireModalClose("project-modal", "project-modal-close", "project-modal-backdrop");

    /* ---------- Memory modal ---------- */
    var memoryModal = "memory-modal";
    var memoryForm = document.getElementById("memory-form");
    var memoryDate = document.getElementById("memory-date");
    var memoryError = document.getElementById("memory-form-error");

    function openMemory() {
      if (memoryError) memoryError.textContent = "";
      if (memoryDate && !memoryDate.value) memoryDate.value = new Date().toISOString().slice(0, 10);
      SQ.openModal(memoryModal);
      var title = document.getElementById("memory-title");
      if (title) setTimeout(function () { title.focus(); }, 60);
    }

    var addBtn = document.getElementById("add-memory-btn");
    if (addBtn) addBtn.addEventListener("click", openMemory);
    var cancelBtn = document.getElementById("memory-cancel-btn");
    if (cancelBtn) cancelBtn.addEventListener("click", function () { SQ.closeModal(memoryModal); });
    wireModalClose(memoryModal, "memory-modal-close", "memory-modal-backdrop");

    if (memoryForm) {
      memoryForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var titleEl = document.getElementById("memory-title");
        var textEl = document.getElementById("memory-text");
        var title = (titleEl.value || "").trim();
        var text = (textEl.value || "").trim();
        if (!title || !text) {
          if (memoryError) memoryError.textContent = "Please add both a title and a note.";
          return;
        }
        try {
          window.LifeStore.add({
            date: memoryDate.value || new Date().toISOString().slice(0, 10),
            mood: document.getElementById("memory-mood").value,
            title: title,
            text: text
          });
          Render.life(C);
          memoryForm.reset();
          SQ.closeModal(memoryModal);
          SQ.toast("Memory saved on this device.", "success");
        } catch (err) {
          if (memoryError) memoryError.textContent = "Could not save — browser storage may be full.";
        }
      });
    }

    /* ---------- Life: delete / export / import / reset ---------- */
    var timeline = document.getElementById("life-timeline");
    if (timeline) {
      timeline.addEventListener("click", function (e) {
        var del = e.target.closest("[data-delete-id]");
        if (!del) return;
        var id = del.getAttribute("data-delete-id");
        window.LifeStore.remove(id);
        Render.life(C);
        SQ.toast("Memory removed.", "info");
      });
    }

    var exportBtn = document.getElementById("export-life-btn");
    if (exportBtn) exportBtn.addEventListener("click", function () {
      if (!window.LifeStore.all().length) { SQ.toast("No saved memories to export yet.", "info"); return; }
      window.LifeStore.exportJSON();
      SQ.toast("Backup downloaded.", "success");
    });

    var importInput = document.getElementById("import-life-input");
    if (importInput) {
      importInput.addEventListener("change", function () {
        var file = importInput.files && importInput.files[0];
        if (!file) return;
        window.LifeStore.importFile(file).then(function (n) {
          Render.life(C);
          SQ.toast("Imported " + n + " memory" + (n === 1 ? "" : "ies") + ".", "success");
        }).catch(function () {
          SQ.toast("That file isn't a valid SOUNDQUEST backup.", "error");
        }).finally(function () { importInput.value = ""; });
      });
    }

    var resetBtn = document.getElementById("reset-life-btn");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      if (!window.LifeStore.all().length) { SQ.toast("No local memories to reset.", "info"); return; }
      if (window.confirm("Delete all memories you added on this device? This cannot be undone.")) {
        window.LifeStore.reset();
        Render.life(C);
        SQ.toast("Local memories cleared.", "info");
      }
    });

    /* ---------- Contact form (mailto, no backend) ---------- */
    var contactForm = document.getElementById("contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = (document.getElementById("contact-name").value || "").trim();
        var email = (document.getElementById("contact-email").value || "").trim();
        var message = (document.getElementById("contact-message").value || "").trim();
        var errEl = document.getElementById("contact-form-error");
        if (!message) {
          if (errEl) errEl.textContent = "Please write a message first.";
          return;
        }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          if (errEl) errEl.textContent = "That email address looks incomplete.";
          return;
        }
        var to = (C.profile && C.profile.email) || "";
        if (!to) {
          if (errEl) errEl.textContent = "Contact email isn't set yet — add it in js/content.js (profile.email).";
          return;
        }
        if (errEl) errEl.textContent = "";
        var subject = "luok / SOUNDQUEST contact" + (name ? " — " + name : "");
        var body = message + "\n\n— " + (name || "A visitor") + (email ? "\n" + email : "");
        window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
        SQ.toast("Opening your email app…", "success");
      });
    }

    /* ---------- Enter the world: start music + transition only here ---------- */
    var enterBtn = document.getElementById("home-enter-btn");
    if (enterBtn) {
      enterBtn.addEventListener("click", function (e) {
        window.__sqEnterWorldNav = true;
        window.__sqWorldMode = !!(e && e.isTrusted); // only real user click
        try {
          if (window.BGPlayer) {
            if (window.BGPlayer.isMuted && window.BGPlayer.isMuted()) window.BGPlayer.unmute();
            if (window.BGPlayer.isPlaying && !window.BGPlayer.isPlaying()) {
              window.BGPlayer.play();
            } else if (window.BGPlayer.play) {
              window.BGPlayer.play();
            }
          } else if (window.AmbientAudio && window.AmbientAudio.start) {
            window.AmbientAudio.start();
          }
        } catch (e) { /* ignore */ }
      });
    }
    // Ensure only Enter the world gets slide transition; nav clicks do not.
    SQ.$$("[data-route]").forEach(function (a) {
      if (a.id === "home-enter-btn") return;
      a.addEventListener("click", function () { window.__sqEnterWorldNav = false; });
    });

    /* ---------- After Enter the world: scroll boundary moves to next/prev page (ordered, both ways) ---------- */
    (function () {
      if (window.__sqWorldMode !== true) window.__sqWorldMode = false;
      var ROUTES = ["home", "music", "work", "life", "about"];
      var lock = false, acc = 0, timer = null;
      function idx() { var i = ROUTES.indexOf((SQ.Router && SQ.Router.current) || "home"); return i < 0 ? 0 : i; }
      function atBottom() { var el = document.scrollingElement || document.documentElement; return (el.scrollTop + window.innerHeight) >= (el.scrollHeight - 10); }
      function atTop() { var el = document.scrollingElement || document.documentElement; return el.scrollTop <= 10; }
      function canScrollInside(target, dy) {
        var el = target;
        while (el && el !== document.body && el !== document.documentElement) {
          if (el.scrollHeight > el.clientHeight + 2) {
            var style = window.getComputedStyle(el), oy = style.overflowY;
            if (oy === "auto" || oy === "scroll" || oy === "overlay") {
              var st = el.scrollTop, max = el.scrollHeight - el.clientHeight;
              if (dy > 0 && st < max - 2) return true;
              if (dy < 0 && st > 2) return true;
            }
          }
          el = el.parentElement;
        }
        return false;
      }
      function go(dir) {
        var i = idx(), next = i + dir;
        if (next < 0 || next >= ROUTES.length) return;
        lock = true; acc = 0;
        window.__sqScrollNav = true;
        SQ.Router.go(ROUTES[next]);
        setTimeout(function () { lock = false; }, 1000);
      }
      window.addEventListener("wheel", function (e) {
        if (!window.__sqWorldMode) return; // only after Enter the world
        if (lock || document.body.classList.contains("modal-open")) return;
        var dy = e.deltaY;
        if (Math.abs(dy) < 2) return;
        if (canScrollInside(e.target, dy)) { acc = 0; return; }
        if ((acc > 0 && dy < 0) || (acc < 0 && dy > 0)) acc = 0;
        acc += dy;
        clearTimeout(timer);
        timer = setTimeout(function () { acc = 0; }, 180);
        if (acc > 90 && atBottom()) { e.preventDefault(); go(1); }
        else if (acc < -90 && atTop()) { e.preventDefault(); go(-1); }
      }, { passive: false });
    })();
  });

  function wireModalClose(modalId, closeId, backdropId) {
    var closeBtn = document.getElementById(closeId);
    if (closeBtn) closeBtn.addEventListener("click", function () { window.SQ.closeModal(modalId); });
    var backdrop = document.getElementById(backdropId);
    if (backdrop) backdrop.addEventListener("click", function () { window.SQ.closeModal(modalId); });
  }
})();
      /* ---------- Top bar scroll state (black bg only when scrolled) ---------- */
  (function () {
    function sync() {
      var scrolled = (window.scrollY || document.documentElement.scrollTop || 0) > 10;
      document.body.classList.toggle("is-scrolled", scrolled);
    }
    window.addEventListener("scroll", sync, { passive: true });
    sync();
  })();

/* ---------- Home immersive idle (5s still mouse = hide UI) ---------- */
  (function () {
    var idleTimer = null;
    var IDLE_MS = 5000;
    function isHome() {
      var h = document.getElementById("screen-home");
      return !!(h && h.classList.contains("is-active"));
    }
    function clearIdle() {
      if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
      document.body.classList.remove("home-immersive");
    }
    function armIdle() {
      if (idleTimer) clearTimeout(idleTimer);
      if (!isHome()) { document.body.classList.remove("home-immersive"); return; }
      idleTimer = setTimeout(function () {
        if (isHome()) document.body.classList.add("home-immersive");
      }, IDLE_MS);
    }
    function onActivity() {
      if (document.body.classList.contains("home-immersive")) document.body.classList.remove("home-immersive");
      armIdle();
    }
    ["mousemove","mousedown","keydown","touchstart","scroll","wheel"].forEach(function (evt) {
      window.addEventListener(evt, onActivity, { passive: true });
    });
    window.addEventListener("hashchange", function () { if (isHome()) armIdle(); else clearIdle(); });
    if (isHome()) armIdle();
  })();

