/* SOUNDQUEST — lightweight animated waveform + particle background. */
(function () {
  "use strict";

  function initBackground() {
    var canvas = document.getElementById("bg-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = 0, h = 0, particles = [];
    var t = 0, rafId = null, running = true;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      var count = w < 720 ? 24 : 46;
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.8 + Math.random() * 2.1,
          vy: -(0.08 + Math.random() * 0.28),
          vx: (Math.random() - 0.5) * 0.12,
          a: 0.12 + Math.random() * 0.4,
          hue: "226,226,232"
        });
      }
    }

    function drawWave(yBase, amp, speed, color, width) {
      ctx.beginPath();
      for (var x = 0; x <= w; x += 10) {
        var y = yBase +
          Math.sin(x * 0.006 + t * speed) * amp +
          Math.sin(x * 0.021 - t * speed * 1.7) * amp * 0.35;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    function frame() {
      t += 0.012;
      ctx.clearRect(0, 0, w, h);

      drawWave(h * 0.82, 26, 0.9, "rgba(255,255,255,0.10)", 1.4);
      drawWave(h * 0.86, 18, 1.3, "rgba(255,255,255,0.07)", 1.2);

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.y += p.vy;
        p.x += p.vx;
        if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
        if (p.x < -12) p.x = w + 12;
        if (p.x > w + 12) p.x = -12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + p.hue + "," + p.a + ")";
        ctx.fill();
      }
      rafId = requestAnimationFrame(frame);
    }

    function renderStatic() {
      t = 0.6;
      ctx.clearRect(0, 0, w, h);
      drawWave(h * 0.82, 26, 0.9, "rgba(255,255,255,0.10)", 1.4);
      drawWave(h * 0.86, 18, 1.3, "rgba(255,255,255,0.07)", 1.2);
      particles.forEach(function (p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + p.hue + "," + p.a + ")";
        ctx.fill();
      });
    }

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 160);
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!running && !reduced) {
        running = true;
        rafId = requestAnimationFrame(frame);
      }
    });

    resize();
    if (reduced) {
      renderStatic();
    } else {
      rafId = requestAnimationFrame(frame);
    }
  }

  window.initBackground = initBackground;
})();
