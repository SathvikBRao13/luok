/* SOUNDQUEST — Instagram reel/post (or local MP4) background on Home. */
(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  function toEmbed(url) {
    var u = String(url == null ? "" : url).trim();
    if (!u) return null;
    if (/\.mp4(\?|$)/i.test(u) || /^assets\//i.test(u)) {
      return { type: "video", src: u, open: "" };
    }
    var m = /instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i.exec(u);
    if (m) {
      var kind = m[1].toLowerCase();
      return {
        type: "iframe",
        src: "https://www.instagram.com/" + kind + "/" + m[2] + "/embed/",
        open: u
      };
    }
    return null;
  }

  function syncVisibility() {
    var host = document.getElementById("ig-bg");
    if (!host || !host.dataset.ready) return;
    var home = document.getElementById("screen-home");
    var active = !!(home && home.classList.contains("is-active"));
    host.classList.toggle("is-active", active);
  }

  function initInstagramBackground(url, openUrl) {
    var host = document.getElementById("ig-bg");
    if (!host) return;
    if (host.parentElement !== document.body) document.body.appendChild(host);
    host.innerHTML = "";
    host.dataset.ready = "";
    var old = document.getElementById("home-ig-link");
    if (old) old.remove();

    var info = toEmbed(url);
    if (!info) {
      host.classList.remove("is-active");
      return;
    }
    host.dataset.ready = "1";
    syncVisibility();
    window.addEventListener("hashchange", syncVisibility);

    var el;
    if (info.type === "video") {
      el = document.createElement("video");
      el.src = info.src;
      el.autoplay = true;
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      el.setAttribute("muted", "");
      el.setAttribute("playsinline", "");
      var p = el.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
      document.addEventListener("pointerdown", function tryPlay() {
        document.removeEventListener("pointerdown", tryPlay);
        if (el.paused) el.play().catch(function () {});
      }, { once: true });
    } else {
      el = document.createElement("iframe");
      el.src = info.src;
      el.setAttribute("allow", "autoplay; encrypted-media; fullscreen");
      el.setAttribute("loading", "eager");
      el.setAttribute("scrolling", "no");
      el.setAttribute("tabindex", "-1");
      el.addEventListener("load", function () {
        try { window.scrollTo(0, 0); } catch (e) {}
      });
    }
    host.appendChild(el);

    // Reel CTA removed; Instagram button lives in home markup.
  }

  // Heartbeat: hovering the home menu items (Music/Work/Life/About) briefly
  // restores the reel/video's original colors; it reverts afterwards.
  (function () {
    var host = document.getElementById("ig-bg");
    if (!host) return;
    var links = document.querySelectorAll(".game-menu__link");
    var timer = null;
    function setColored(on) {
      host.classList.toggle("ig-bg--color", on);
    }
    function arm() {
      setColored(true);
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { setColored(false); }, 1000);
    }
    links.forEach(function (a) {
      a.addEventListener("mouseenter", arm);
      a.addEventListener("mouseleave", function () {
        setColored(false);
        if (timer) { clearTimeout(timer); timer = null; }
      });
    });
  })();

  window.initInstagramBackground = initInstagramBackground;
  ready(function () {
    var c = window.SITE_CONTENT;
    var m = c && c.meta ? c.meta : {};
    initInstagramBackground(m.instaVideo || m.instaReel || "", m.instaReel || "");
  });
})();
