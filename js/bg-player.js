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
    var muted = false;

        /* ---------- Bind to integrated header controls (or fall back) ---------- */
    var playBtn = document.getElementById("bgp-play") || document.getElementById("hp-play");
    var nextBtn = document.getElementById("bgp-next") || document.getElementById("hp-next");
    var openLink = document.getElementById("bgp-open");
    var idxEl = document.getElementById("bgp-idx");
    var titleEl = document.getElementById("bgp-title");
    var genreEl = document.getElementById("bgp-genre");
    var artEl = document.getElementById("bgp-art") || document.getElementById("hp-art");
    var bar = document.getElementById("hp") || document.getElementById("bgp");

    // now-playing swipe label
    var nowEl = document.getElementById("hp-now");
    if (!nowEl) {
      nowEl = document.createElement("div");
      nowEl.className = "hp__now";
      nowEl.id = "hp-now";
      nowEl.setAttribute("aria-live", "polite");
      nowEl.innerHTML = '<span class="hp__now-text" id="hp-now-text"></span>';
      document.body.appendChild(nowEl);
    }
    var nowText = document.getElementById("hp-now-text");
    var nowTimer = null;
    var lastAnnounced = "";

    function announceTrack(title, force) {
      if (!nowEl || !nowText) return;
      var key = String(current) + ":" + title;
      if (!force && key === lastAnnounced) return;
      lastAnnounced = key;
      nowText.textContent = title;
      nowEl.classList.remove("is-show", "is-hide");
      if (bar) bar.classList.add("is-announcing");
      // restart animation
      void nowEl.offsetWidth;
      nowEl.classList.add("is-show");
      if (nowTimer) clearTimeout(nowTimer);
      nowTimer = setTimeout(function () {
        nowEl.classList.remove("is-show");
        nowEl.classList.add("is-hide");
        setTimeout(function(){ nowEl.classList.remove("is-hide"); if (bar) bar.classList.remove("is-announcing"); }, 700);
      }, 5000);
    }

    // hidden widget host for SoundCloud/YouTube iframe
    var host = document.getElementById("bgp-widget");
    if (!host) {
      host = document.createElement("div");
      host.className = "bgp__widget";
      host.id = "bgp-widget";
      host.setAttribute("aria-hidden", "true");
      document.body.appendChild(host);
    }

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

    function sendVolume(vol) {
      if (!iframe || !iframe.contentWindow) return;
      try {
        if (widgetType === "soundcloud") {
          iframe.contentWindow.postMessage(JSON.stringify({ method: "setVolume", value: vol }), "*");
        } else if (widgetType === "youtube") {
          var fn = vol === 0 ? "mute" : "unMute";
          iframe.contentWindow.postMessage(JSON.stringify({ event: "command", func: fn, args: "" }), "https://www.youtube.com");
          if (vol > 0) iframe.contentWindow.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [vol] }), "https://www.youtube.com");
        }
      } catch (e) {}
    }

    function setMuted(v) {
      muted = !!v;
      sendVolume(muted ? 0 : 100);
      try { window.dispatchEvent(new CustomEvent("bgp-mute", { detail: { muted: muted } })); } catch (e) {}
      return muted;
    }

    function updateUI() {
      var t = tracks[current];
      if (idxEl) idxEl.textContent = String(current + 1).padStart(2, "0") + "/" + String(tracks.length).padStart(2, "0");
      if (titleEl) titleEl.textContent = t.title;
      if (genreEl) genreEl.textContent = (t.genre && t.genre !== "-" ? t.genre : "Track") + (t.artist ? " · " + t.artist : "");
      if (artEl) {
        if (t.art) { artEl.src = t.art; artEl.hidden = false; }
        else { artEl.removeAttribute("src"); artEl.hidden = true; }
      }
      if (playBtn) {
        playBtn.classList.toggle("is-playing", playing);
        playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
        playBtn.setAttribute("title", playing ? "Pause" : "Play");
        // if it's the old text button, keep text fallback
        if (playBtn.querySelector('.hp__icon--play')) { /* icon mode */ }
        else { playBtn.textContent = playing ? "PAUSE" : "PLAY"; }
      }
      if (bar) bar.classList.toggle("is-playing", playing);
      if (openLink) { openLink.href = t.link || ""; }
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
        if (autoplay) { pendingPlay = true; playing = true; updateUI(); announceTrack(t.title, true); }
        else { playing = false; updateUI(); }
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
      announceTrack(tracks[current].title);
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
          if (muted) sendVolume(0);
        } else if (d.method === "play") {
          playing = true; if (muted) sendVolume(0); updateUI();
          announceTrack(tracks[current].title);
        } else if (d.method === "pause") {
          playing = false; updateUI();
        }
      }
    });

    /* ---------- Controls ---------- */
    if (playBtn) playBtn.addEventListener("click", function () {
      if (playing) pause(); else play();
    });

    if (nextBtn) nextBtn.addEventListener("click", function () {
      started = true;
      loadTrack(current + 1, true);
      toast("Next: " + tracks[current].title, "info");
      announceTrack(tracks[current].title, true);
    });

    if (openLink) openLink.addEventListener("click", function () { started = true; });

    /* Auto-play on open/reload (best effort) + fallback to first gesture */
    function tryAutoPlay() {
      if (started) return;
      started = true;
      loadTrack(current, true);
    }
    // try on load (may be blocked by browser policy)
    setTimeout(tryAutoPlay, 600);
    // fallback: first user gesture starts playback if blocked/not started
    function firstGesture() {
      if (!started) { started = true; loadTrack(current, true); }
      else if (!playing) { play(); }
      document.removeEventListener("pointerdown", firstGesture);
      document.removeEventListener("keydown", firstGesture);
    }
    document.addEventListener("pointerdown", firstGesture, { once: true });
    document.addEventListener("keydown", firstGesture, { once: true });

    window.BGPlayer = {
      play: play,
      pause: pause,
      toggle: function () { if (playing) pause(); else play(); return playing; },
      isPlaying: function () { return playing; },
      next: function () { started = true; loadTrack(current + 1, true); toast("Next: " + tracks[current].title, "info"); },
      mute: function () { return setMuted(true); },
      unmute: function () { return setMuted(false); },
      toggleMute: function () { return setMuted(!muted); },
      isMuted: function () { return muted; },
      refreshTracks: function (newTracks) {
        var list = (newTracks || []).filter(function (t) { return t && t.link; });
        if (!list.length) return;
        var curUrl = tracks[current] && tracks[current].link;
        tracks = list;
        var found = -1;
        if (curUrl) { for (var i = 0; i < tracks.length; i++) { if (tracks[i].link === curUrl) { found = i; break; } } }
        current = found >= 0 ? found : 0;
      }
    };

    /* Load (but do not autoplay) the first track. */
    loadTrack(0, false);
  });
})();
