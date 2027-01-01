/* SOUNDQUEST — tiny generative lo-fi groove (WebAudio, user-started). */
(function () {
  "use strict";

  var AmbientAudio = {
    ctx: null,
    master: null,
    noiseBuffer: null,
    timer: null,
    step: 0,
    nextTime: 0,
    bpm: 92,
    enabled: false,

    ensure: function () {
      if (this.ctx) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error("WebAudio unavailable");
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0;
      var comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 4;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      var len = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = this.noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    },

    kick: function (t) {
      var c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.24);
    },

    hat: function (t, accent) {
      var c = this.ctx, src = c.createBufferSource(), f = c.createHighpassFilter(), g = c.createGain();
      src.buffer = this.noiseBuffer;
      f.frequency.value = 7200;
      var v = accent ? 0.16 : 0.08;
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t); src.stop(t + 0.06);
    },

    bass: function (t, freq, dur) {
      var c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createLowpassFilter();
      o.type = "triangle";
      o.frequency.value = freq;
      f.frequency.value = 420;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(f); f.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.05);
    },

    chord: function (t, freqs) {
      var c = this.ctx;
      freqs.forEach(function (fr) {
        var o = c.createOscillator(), g = c.createGain(), f = c.createLowpassFilter();
        o.type = "sawtooth";
        o.frequency.value = fr;
        f.frequency.value = 1100;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.035, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        o.connect(f); f.connect(g); g.connect(AmbientAudio.master);
        o.start(t); o.stop(t + 1.0);
      });
    },

    scheduleStep: function (s, t) {
      // 16-step loop, one bar.
      if (s % 4 === 0) this.kick(t);
      if (s % 2 === 0) this.hat(t, s % 4 === 2);
      var bassNotes = { 0: 55.0, 6: 55.0, 8: 43.65, 14: 49.0 }; // A1, A1, F1, G1
      if (bassNotes[s]) this.bass(t, bassNotes[s], 0.42);
      if (s === 2 || s === 10) this.chord(t, [220.0, 261.63, 329.63]); // Am7-ish
    },

    tick: function () {
      if (!this.ctx) return;
      var stepDur = 60 / this.bpm / 4; // 16th notes
      while (this.nextTime < this.ctx.currentTime + 0.14) {
        this.scheduleStep(this.step, this.nextTime);
        this.nextTime += stepDur;
        this.step = (this.step + 1) % 16;
      }
    },

    start: function () {
      this.ensure();
      if (this.ctx.state === "suspended") this.ctx.resume();
      this.enabled = true;
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.08;
      var now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.16, now, 0.4);
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(this.tick.bind(this), 30);
    },

    stop: function () {
      this.enabled = false;
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (this.ctx) this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    },

    toggle: function () {
      try {
        if (this.enabled) this.stop();
        else this.start();
      } catch (e) {
        this.enabled = false;
        if (window.SQ && window.SQ.toast) window.SQ.toast("Ambient audio isn't available in this browser.", "error");
      }
      return this.enabled;
    }
  };

  window.AmbientAudio = AmbientAudio;
})();
