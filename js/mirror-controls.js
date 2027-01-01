/* SOUNDQUEST — locked visual style: Syne / Clean AMOLED / Signal red. */
(function () {
  "use strict";
  var b = document.body;
  b.setAttribute("data-accent", "red");
  b.classList.remove("mq-glitch", "mq-font-archivo", "mq-font-mono");
  b.classList.add("mq-clean", "mq-font-syne");
  try { window.localStorage.removeItem("soundquest.style.v1"); } catch (e) {}
})();
