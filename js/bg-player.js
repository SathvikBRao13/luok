/* SOUNDQUEST — persistent background music player (SoundCloud / YouTube). */
(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    var C = window.SITE_CONTENT;
    var tracks = (C && C.music ? C.music : []).filter(function (t) { return t && t.link; });
    if (!tracks.length) return;

    var esc = window.SQ ? window.SQ.esc : function (s) { return String(s == null ? "" : s); };
    var toast = window.SQ && window.SQ.toast ? window.SQ.toast : function () {};

    var current = 0;
    var playing = false;
    var pendingPlay = false;
    var started = false;
    var loadSeq = 0;
    var widgetType = "";
    var iframe = null;

    /* ---------- Build bar ---------- */
    var bar = document.createElement("div");
    bar.className = "bgp";
    bar.id = "bgp";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Background music player");
    bar.innerHTML =
      '<div class="bgp__inner">' +
        '<div class="bgp__now">' +
          '<img class="bgp__art" id="bgp-art" alt="" hidden>' +
          '<span class="bgp__eq eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span></span>' +
          '<span class="bgp__idx" id="bgp-idx"></span>' +
          '<span class="bgp__title" id="bgp-title"></span>' +
          '<span class="bgp__genre" id="bgp-genre"></span>' +
        "</div>" +
        '<div class="bgp__actions">' +
          '<button type="button" class="bgp__btn" id="bgp-play" aria-label="Play or pause">▶ PLAY</button>' +
          '<button type="button" class="bgp__btn" id="bgp-next" aria-label="Skip to next track">NEXT ▶▶</button>' +
          '<a class="bgp__btn bgp__btn--like" id="bgp-open" target="_blank" rel="noopener noreferrer">♥ OPEN ↗</a>' +
        "</div>" +
      "</div>" +
      '<div class="bgp__widget" id="bgp-widget" aria-hidden="true"></div>';
    document.body.appendChild(bar);

    var host = document.getElementById("bgp-widget");
    var playBtn = document.getElementById("bgp-play");
    var nextBtn = document.getElementById("bgp-next");
    var openLink = document.getElementById("bgp-open");
    var idxEl = document.getElementById("bgp-idx");
    var titleEl = document.getElementById("bgp-title");
    var genreEl = document.getElementById("bgp-genre");
    var artEl = document.getElementById("bgp-art");

    /* ---------- Resolve a playable embeddable URL ---------- */
    function youtubeId(url) {
      var m = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(url);
      return m ? m[1] : "";
    }

    function resolveWidget(track) {
      var url = track.link || "";
      if (/soundcloud\.com/i.test(url)) {
        var mapped = window.SOUNDQUEST_WIDGETS && window.SOUNDQUEST_WIDGETS[url];
        if (mapped) return Promise.resolve({ type: "soundcloud", src: mapped });
        var oe = "https://soundcloud.com/oembed?format=json&url=" + encodeURIComponent(url);
        return fetch(oe, { mode: "cors" })
          .then(function (r) { if (!r.ok) throw new Error("oembed"); return r.json(); })
          .then(function (d) {
            var m = /src="([^"]+)"/.exec(d.html || "");
            if (!m) throw new Error("no widget");
            var src = m[1].replace(/&amp;/g, "&").replace(/([?&])auto_play=[^&]*&?/g, "$1");
            return { type: "soundcloud", src: src.replace(/[?&]$/, "") };
          });
      }
      var vid = youtubeId(url);
      if (vid) {
        return Promise.resolve({
          type: "youtube",
          src: "https://www.youtube.com/embed/" + vid + "?playsinline=1&enablejsapi=1"
        });
      }
      return Promise.resolve(null);
    }

    function sendCommand(method) {
      if (!iframe || !iframe.contentWindow) return;
      try {
        if (widgetType === "soundcloud") {
          iframe.contentWindow.postMessage(JSON.stringify({ method: method }), "*");
        } else if (widgetType === "youtube") {
          var fn = method === "play" ? "playVideo" : "pauseVideo";
          iframe.contentWindow.postMessage(JSON.stringify({ event: "command", func: fn, args: "" }), "https://www.youtube.com");
        }
      } catch (e) {}
    }

    function updateUI() {
      var t = tracks[current];
      idxEl.textContent = String(current + 1).padStart(2, "0") + "/" + String(tracks.length).padStart(2, "0");
      titleEl.textContent = t.title;
      genreEl.textContent = (t.genre && t.genre !== "—" ? t.genre : "Track") + (t.artist ? " · " + t.artist : "");
      if (t.art) {
        artEl.src = t.art;
        artEl.hidden = false;
      } else {
        artEl.removeAttribute("src");
        artEl.hidden = true;
      }
      playBtn.textContent = playing ? "❚❚ PAUSE" : "▶ PLAY";
      bar.classList.toggle("is-playing", playing);

      var url = t.link || "";
      var label = "♥ OPEN ↗";
      if (/soundcloud\.com/i.test(url)) label = "♥ LIKE ON SOUNDCLOUD ↗";
      else if (/youtube\.com|youtu\.be/i.test(url)) label = "♥ LIKE ON YOUTUBE ↗";
      else label = "♥ OPEN TRACK ↗";
      openLink.textContent = label;
      openLink.href = url;
      try { window.dispatchEvent(new CustomEvent("bgp-state", { detail: { playing: playing } })); } catch (e) {}
    }

    function loadTrack(index, autoplay) {
      var seq = ++loadSeq;
      current = ((index % tracks.length) + tracks.length) % tracks.length;
      var t = tracks[current];
      playing = false;
      pendingPlay = !!autoplay;
      updateUI();

      resolveWidget(t).then(function (w) {
        if (seq !== loadSeq) return; // a newer track was requested meanwhile
        if (!w) {
          iframe = null;
          widgetType = "";
          host.innerHTML = "";
          toast("This track has a link but no embeddable audio — use OPEN ↗.", "info");
          return;
        }
        widgetType = w.type;
        host.innerHTML = "";
        iframe = document.createElement("iframe");
        iframe.setAttribute("title", "Audio player: " + t.title);
        iframe.setAttribute("frameborder", "0");
        iframe.setAttribute("allow", "autoplay; encrypted-media");
        iframe.src = w.src + (w.type === "soundcloud"
          ? (w.src.indexOf("?") >= 0 ? "&" : "?") + "auto_play=" + (autoplay ? "true" : "false")
          : (autoplay ? "&autoplay=1" : "&autoplay=0"));
        host.appendChild(iframe);
        if (autoplay) playing = true;
        updateUI();
      }).catch(function () {
        if (seq !== loadSeq) return;
        iframe = null;
        widgetType = "";
        host.innerHTML = "";
        toast("Couldn't load audio for this track — use OPEN ↗ to hear it.", "error");
      });
    }

    function play() {
      started = true;
      if (!iframe) {
        loadTrack(current, true);
        return;
      }
      pendingPlay = true;
      sendCommand("play");
      playing = true;
      updateUI();
    }

    function pause() {
      pendingPlay = false;
      sendCommand("pause");
      playing = false;
      updateUI();
    }

    /* ---------- Widget events ---------- */
    window.addEventListener("message", function (e) {
      if (widgetType === "soundcloud" && e.origin === "https://w.soundcloud.com") {
        var d;
        try { d = JSON.parse(e.data); } catch (err) { return; }
        if (d.method === "ready" && pendingPlay) {
          pendingPlay = false;
          sendCommand("play");
        } else if (d.method === "play") {
          playing = true; updateUI();
        } else if (d.method === "pause") {
          playing = false; updateUI();
        }
      }
    });

    /* ---------- Controls ---------- */
    playBtn.addEventListener("click", function () {
      if (playing) pause(); else play();
    });

    nextBtn.addEventListener("click", function () {
      started = true;
      loadTrack(current + 1, true);
      toast("Next: " + tracks[current].title, "info");
    });

    openLink.addEventListener("click", function () { started = true; });

    /* Start on first user gesture anywhere on the page (browser autoplay rule). */
    function firstGesture() {
      if (started) return;
      started = true;
      document.removeEventListener("pointerdown", firstGesture);
      document.removeEventListener("keydown", firstGesture);
      play();
      toast("♪ " + tracks[current].title + " — NEXT to skip, ♥ to like", "success");
    }
    document.addEventListener("pointerdown", firstGesture, { once: true });
    document.addEventListener("keydown", firstGesture, { once: true });

    window.BGPlayer = {
      play: play,
      pause: pause,
      toggle: function () { if (playing) pause(); else play(); return playing; },
      isPlaying: function () { return playing; },
      next: function () { started = true; loadTrack(current + 1, true); toast("Next: " + tracks[current].title, "info"); }
    };

    /* Load (but do not autoplay) the first track. */
    loadTrack(0, false);
  });
})();
