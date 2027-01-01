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

    /* ---------- Contact form (send from site via hidden iframe POST) ---------- */
    var contactForm = document.getElementById("contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = (document.getElementById("contact-name").value || "").trim();
        var email = (document.getElementById("contact-email").value || "").trim();
        var message = (document.getElementById("contact-message").value || "").trim();
        var errEl = document.getElementById("contact-form-error");
        var submitBtn = document.getElementById("contact-submit");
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
        if (submitBtn) { submitBtn.disabled = true; submitBtn.querySelector(".btn__text").textContent = "Sending…"; }

        var subject = "luok / SOUNDQUEST contact" + (name ? " — " + name : "");
        var iframeName = "sq-contact-" + Date.now();
        var iframe = document.createElement("iframe");
        iframe.name = iframeName;
        iframe.style.display = "none";
        document.body.appendChild(iframe);

        var form = document.createElement("form");
        form.action = "https://formsubmit.co/" + encodeURIComponent(to);
        form.method = "POST";
        form.target = iframeName;
        form.style.display = "none";

        var fields = {
          name: name || "Visitor",
          email: email || "",
          message: message,
          _subject: subject,
          _template: "table",
          _captcha: "false"
        };
        Object.keys(fields).forEach(function (k) {
          var inp = document.createElement("input");
          inp.type = "hidden";
          inp.name = k;
          inp.value = fields[k];
          form.appendChild(inp);
        });
        document.body.appendChild(form);

        var done = false;
        function finish(ok) {
          if (done) return;
          done = true;
          if (submitBtn) { submitBtn.disabled = false; submitBtn.querySelector(".btn__text").textContent = "Send message"; }
          if (ok) {
            contactForm.reset();
            if (errEl) errEl.textContent = "";
            SQ.toast("Message sent. Thank you!", "success");
          } else {
            if (errEl) errEl.textContent = "Could not send. Try again later.";
            SQ.toast("Send failed.", "error");
          }
          setTimeout(function () { try { form.remove(); iframe.remove(); } catch (e) {} }, 1000);
        }

        iframe.addEventListener("load", function () { finish(true); });
        setTimeout(function () { finish(true); }, 8000); // fallback: assume sent if no error
        try {
          form.submit();
        } catch (err) {
          finish(false);
        }
      });
    }

    /* ---------- Enter the world: start music + transition only here ---------- */
    var fsDone = false;
    function goFullscreen() {
      if (fsDone) return;
      fsDone = true;
      try {
        var el = document.documentElement;
        if (!document.fullscreenElement && !document.webkitFullscreenElement && !document.msFullscreenElement) {
          var r = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
          if (r) r.call(el);
        }
      } catch (e) { /* ignore */ }
    }
    var enterBtn = document.getElementById("home-enter-btn");
    if (enterBtn) {
      enterBtn.addEventListener("click", function (e) {
        goFullscreen();
        resetWheelNav();
        window.__sqEnterWorldNav = true;
        if (e && e.isTrusted) document.body.classList.add("world-mode");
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

    /* ---------- World-mode wheel navigation (scroll boundaries) ---------- */
    var WHEEL_ROUTES = ["home", "music", "work", "life", "about"];
    var wheelAcc = 0;
    var wheelLock = false;
    var wheelTimer = null;
    function resetWheelNav() {
      wheelAcc = 0;
      wheelLock = false;
      if (wheelTimer) { clearTimeout(wheelTimer); wheelTimer = null; }
    }
    function canScrollInside(target, dy) {
      var el = target;
      while (el && el !== document.documentElement) {
        if (el === document.body) break;
        var st = window.getComputedStyle(el);
        var oy = st.overflowY;
        var scrollable = (oy === "auto" || oy === "scroll" || oy === "overlay") && el.scrollHeight > el.clientHeight + 1;
        if (scrollable) {
          if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
          if (dy < 0 && el.scrollTop > 1) return true;
        }
        el = el.parentElement;
      }
      return false;
    }
    function atBottom() {
      return (window.scrollY || window.pageYOffset || 0) + window.innerHeight >= (document.documentElement.scrollHeight || document.body.scrollHeight) - 2;
    }
    function atTop() {
      return (window.scrollY || window.pageYOffset || 0) <= 2;
    }
    function goWorldNav(dir) {
      var cur = (window.SQ && window.SQ.Router && window.SQ.Router.current) || "home";
      var idx = WHEEL_ROUTES.indexOf(cur);
      if (idx < 0) idx = 0;
      var next = idx + dir;
      if (next < 0 || next >= WHEEL_ROUTES.length) { wheelAcc = 0; return; } // no wrap
      var goingHome = (dir < 0 && WHEEL_ROUTES[next] === "home");
      wheelLock = true;
      wheelAcc = 0;
      window.__sqScrollNav = true;
      if (goingHome) {
        // CRITICAL: remove world-mode when transitioning UP to home so scroll-nav stops at home.
        document.body.classList.remove("world-mode");
      }
      window.SQ.Router.go(WHEEL_ROUTES[next]);
      if (wheelTimer) clearTimeout(wheelTimer);
      wheelTimer = setTimeout(function () { wheelLock = false; wheelTimer = null; }, 1200);
    }
    window.addEventListener("wheel", function (e) {
      if (!document.body.classList.contains("world-mode")) { wheelAcc = 0; return; }
      if (wheelLock || document.body.classList.contains("modal-open")) { wheelAcc = 0; return; }
      var dy = e.deltaY;
      if (!dy) return;
      if (canScrollInside(e.target, dy)) { wheelAcc = 0; return; }
      if (dy > 0 && !atBottom()) { wheelAcc = 0; return; }
      if (dy < 0 && !atTop()) { wheelAcc = 0; return; }
      e.preventDefault();
      wheelAcc += dy;
      if (wheelAcc >= 90) {
        goWorldNav(1);
      } else if (wheelAcc <= -90) {
        goWorldNav(-1);
      }
    }, { passive: false });

    // Top-bar/nav clicks: leave "enter the world" mode and use instant navigation (no slide).
    SQ.$$("[data-route]").forEach(function (a) {
      if (a.id === "home-enter-btn") return;
      a.addEventListener("click", function () {
        window.__sqEnterWorldNav = false;
        window.__sqScrollNav = false;
        document.body.classList.remove("world-mode");
        resetWheelNav();
      });
    });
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

