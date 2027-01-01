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

  function initInstagramBackground(url) {
    var host = document.getElementById("ig-bg");
    if (!host) return;
    host.innerHTML = "";
    var old = document.getElementById("home-ig-link");
    if (old) old.remove();

    var info = toEmbed(url);
    if (!info) {
      host.classList.remove("is-active");
      return;
    }
    host.classList.add("is-active");

    var el;
    if (info.type === "video") {
      el = document.createElement("video");
      el.src = info.src;
      el.autoplay = true;
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      el.setAttribute("muted", "");
      var p = el.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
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

    if (info.open) {
      var cta = document.querySelector(".home-cta");
      if (cta) {
        var a = document.createElement("a");
        a.id = "home-ig-link";
        a.className = "btn btn--ghost";
        a.href = info.open;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = "♥ WATCH ON INSTAGRAM ↗";
        cta.appendChild(a);
      }
    }
  }

  window.initInstagramBackground = initInstagramBackground;
  ready(function () {
    var c = window.SITE_CONTENT;
    initInstagramBackground(c && c.meta ? c.meta.instaReel : "");
  });
})();
