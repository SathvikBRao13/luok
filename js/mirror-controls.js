/* SOUNDQUEST — MIRROR live style controls (font / treatment / accent). */
(function () {
  "use strict";

  var KEY = "soundquest.style.v1";
  var DEFAULTS = { font: "space", style: "glitch", tone: "lime" };

  function read() {
    try {
      return Object.assign({}, DEFAULTS, JSON.parse(window.localStorage.getItem(KEY) || "{}"));
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function save(p) {
    try { window.localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
  }

  function apply(p) {
    var b = document.body;
    b.classList.remove("mq-glitch", "mq-clean",
      "mq-font-syne", "mq-font-archivo", "mq-font-mono");
    b.setAttribute("data-accent", p.tone || "lime");
    b.classList.add(p.style === "clean" ? "mq-clean" : "mq-glitch");
    if (p.font === "syne") b.classList.add("mq-font-syne");
    else if (p.font === "archivo") b.classList.add("mq-font-archivo");
    else if (p.font === "mono") b.classList.add("mq-font-mono");
  }

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    var prefs = read();
    apply(prefs);

    var panel = document.createElement("aside");
    panel.className = "mq-ctrl" + (window.innerWidth < 820 ? " is-collapsed" : "");
    panel.setAttribute("aria-label", "Live style controls");
    panel.innerHTML =
      '<button type="button" class="mq-ctrl__head"><span>STYLE MIX <b>✳</b></span><span aria-hidden="true">▾</span></button>' +
      '<div class="mq-ctrl__body">' +
        '<label for="mq-font">Typography</label>' +
        '<select id="mq-font">' +
          '<option value="space">Space Grotesk — modern</option>' +
          '<option value="syne">Syne — editorial</option>' +
          '<option value="mono">DM Mono — terminal</option>' +
          '<option value="archivo">Archivo Black — heavy</option>' +
        '</select>' +
        '<label for="mq-style">Visual treatment</label>' +
        '<select id="mq-style">' +
          '<option value="glitch">VHS / glitch</option>' +
          '<option value="clean">Clean AMOLED</option>' +
        '</select>' +
        '<label for="mq-tone">Neon accent</label>' +
        '<select id="mq-tone">' +
          '<option value="lime">Acid lime</option>' +
          '<option value="cyan">Electric cyan</option>' +
          '<option value="magenta">Hot magenta</option>' +
          '<option value="red">Signal red</option>' +
        '</select>' +
        '<small>LIVE STYLE CONTROLS · TRY A MIX</small>' +
      '</div>';
    document.body.appendChild(panel);

    panel.querySelector(".mq-ctrl__head").addEventListener("click", function () {
      panel.classList.toggle("is-collapsed");
    });

    var f = panel.querySelector("#mq-font");
    var s = panel.querySelector("#mq-style");
    var t = panel.querySelector("#mq-tone");
    f.value = prefs.font; s.value = prefs.style; t.value = prefs.tone;

    function update() {
      var p = { font: f.value, style: s.value, tone: t.value };
      apply(p);
      save(p);
    }
    f.addEventListener("change", update);
    s.addEventListener("change", update);
    t.addEventListener("change", update);
  });
})();
