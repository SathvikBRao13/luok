/* SOUNDQUEST — renders every screen from window.SITE_CONTENT + LifeStore. */
(function () {
  "use strict";

  var esc = window.SQ.esc;
  var $ = window.SQ.$;

  var GLYPHS = ["♙", "♖", "♗", "♘", "♕", "♔"];
  var MOOD_COLORS = {
    Studio: "#dcdcdc", Win: "#ffffff", Life: "#b6b6b6",
    Travel: "#9d9d9d", Idea: "#e8e8e8", Other: "#8c8c8c"
  };

  function accentOf(item, i) { return (item && item.accent) || ["#7c5cff", "#22d3ee", "#e7c377", "#ff7ab6", "#f59e6c"][(i || 0) % 5]; }

  function waveBars(seed) {
    var out = "";
    for (var i = 0; i < 16; i++) {
      var h = 6 + Math.abs(Math.sin((i + 1) * (seed + 2) * 1.7)) * 24;
      out += '<rect x="' + (i * 5 + 1) + '" y="' + (32 - h) + '" width="2.6" height="' + h.toFixed(1) + '" rx="1.3" fill="rgba(255,255,255,0.55)"/>';
    }
    return out;
  }

  function formatDate(s) {
    var parts = String(s || "").split("-");
    if (parts.length !== 3) return esc(s || "");
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return esc(s);
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  var ICONS = {
    email: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3 7 9 6 9-6"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22.5 7.2a3 3 0 0 0-2.1-2.1C18.5 4.6 12 4.6 12 4.6s-6.5 0-8.4.5A3 3 0 0 0 1.5 7.2 31 31 0 0 0 1 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.4.5 8.4.5s6.5 0 8.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 23 12a31 31 0 0 0-.5-4.8ZM9.8 15.3V8.7l5.7 3.3-5.7 3.3Z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>',
    discord: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M20.32 4.37A19.8 19.8 0 0 0 15.42 2.85a.08.08 0 0 0-.08.04c-.21.38-.45.87-.61 1.25a18.27 18.27 0 0 0-5.46 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.9 1.52.07.07 0 0 0-.03.03C.52 9.05-.33 13.58.09 18.05a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .09-.03c.46-.63.87-1.3 1.22-2.01a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.13c.13-.1.25-.2.37-.3a.08.08 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.07 0a.08.08 0 0 1 .08.01c.12.1.25.2.37.3a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.88.9a.08.08 0 0 0-.04.11c.36.71.77 1.38 1.22 2.01a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.17-.84-9.66-3.55-13.65a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42 0-1.33.95-2.42 2.15-2.42 1.22 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42z"/></svg>',
    soundcloud: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M2 14v3h1.4v-3H2Zm2.4-1.5v4.5h1.4v-4.5H4.4Zm2.5-2v6.5h1.4v-6.5H6.9Zm2.5-1.6v8.1h1.4V8.9H9.4Zm2.5-1.4v9.5h1.4V7.5h-1.4Zm2.6-.9c-.3 0-.6 0-.9.1V17h6.9a3.5 3.5 0 0 0 .4-7 4.6 4.6 0 0 0-6.4-3.4Z"/></svg>',
    github: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>',
    website: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.1.1l2.8-2.8a5 5 0 0 0-7.1-7.1L11.4 4.6"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2.8 2.8a5 5 0 0 0 7.1 7.1l1.4-1.4"/></svg>'
  };

  function linkButton(link, cls) {
    if (!link || !link.url) return "";
    var external = /^https?:/i.test(link.url);
    return '<a class="' + (cls || "btn btn--ghost btn--small") + '" href="' + esc(link.url) + '"' +
      (external ? ' target="_blank" rel="noopener noreferrer"' : "") + '>' +
      '<span>' + esc(link.label || "Open") + '</span><span class="btn__arrow" aria-hidden="true">↗</span></a>';
  }

  var Render = {
    projects: [],

    /* ---------------- HOME ---------------- */
    home: function (c) {
      var p = c.profile, m = c.meta;
      var setText = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };

      setText("brand-name", m.brand || "");
      setText("footer-brand", m.brand || "");
      setText("home-brand-text", m.brand || "");
      document.title = m.siteTitle || (m.brand + " — Portfolio");

      setText("home-artist-name", p.name);
      setText("home-tagline", m.tagline);
      setText("home-intro", (p.bio && p.bio[0]) || "");
      setText("home-eyebrow-text", "UNDERGROUND");

      var t0 = c.music[0];
      if (t0) {
        setText("home-now-title", t0.title);
        setText("home-now-meta", t0.genre + " · " + t0.year);
      }
      var s0 = p.stats && p.stats[0];
      if (s0) {
        setText("home-stat-value", s0.value);
        setText("home-stat-label", s0.label.toLowerCase());
      }
      setText("footer-name", p.name);
    },

    /* ---------------- MUSIC ---------------- */
    music: function (c) {
      var p = c.profile;
      var setText = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };

      setText("music-artist-name", p.artistName || p.name);
      setText("music-roles", (p.roles || []).join(" · "));
      setText("music-location-text", p.location);

      var skills = $("#music-skills");
      if (skills) skills.innerHTML = (c.skills || []).map(function (s) {
        return '<span class="chip">' + esc(s) + "</span>";
      }).join("");

      setText("music-count", (c.music || []).length + " tracks");

      var featured = $("#featured-track");
      if (featured && c.music[0]) {
        var f = c.music[0], fa = accentOf(f, 0);
        featured.innerHTML =
          '<div class="featured-track__inner">' +
            '<div class="featured-track__visual">' +
              '<div class="featured-track__visual-bg featured-track__visual-bg--sharp"></div>' +
              (f.art ? '<img class="featured-track__art" src="' + esc(f.art) + '" alt="" loading="lazy">' : "") +
              '<span class="featured-track__visual-label">Featured track</span>' +
              '<h3 class="featured-track__visual-title">' + esc(f.title) + "</h3>" +
            "</div>" +
            '<div class="featured-track__content">' +
              '<p class="featured-track__meta">' + esc(f.genre) + " · " + esc(f.year) + " · " + esc(f.role) + "</p>" +
              '<p class="featured-track__desc">' + esc(f.description) + "</p>" +
              '<div class="featured-track__actions">' +
                (f.link
                  ? '<a class="btn btn--primary btn--small" href="' + esc(f.link) + '" target="_blank" rel="noopener noreferrer"><span>Listen now</span><span class="btn__arrow">↗</span></a>'
                  : '<span class="btn btn--ghost btn--small" aria-disabled="true">Demo soon</span>') +
              "</div>" +
            "</div>" +
          "</div>";
      }

      var list = $("#track-list");
      if (list) {
        list.innerHTML = (c.music || []).map(function (t, i) {
          var a = accentOf(t, i);
          var num = String(i + 1).padStart(2, "0");
          var action = t.link
            ? '<a class="track-link" href="' + esc(t.link) + '" target="_blank" rel="noopener noreferrer">Listen <span aria-hidden="true">↗</span></a>'
            : '<span class="track-link is-disabled" aria-disabled="true">Demo soon</span>';
          return '<article class="track-row reveal-item" style="--i:' + Math.min(i, 6) + '">' +
            '<div class="track-cover">' +
              '<div class="track-cover__bg track-cover__bg--sharp"></div>' +
              (t.art ? '<img class="track-cover__img" src="' + esc(t.art) + '" alt="" loading="lazy">' : "") +
              '<span class="track-cover__num">' + num + "</span>" +
              '<span class="track-cover__glyph" aria-hidden="true">♪</span>' +
              '<svg class="track-cover__wave" viewBox="0 0 82 34" preserveAspectRatio="none" aria-hidden="true">' + waveBars(i + 1) + "</svg>" +
            "</div>" +
            '<div class="track-main">' +
              '<div class="track-top"><div>' +
                '<h3 class="track-title">' + esc(t.title) + "</h3>" +
                '<div class="track-meta"><span>' + esc(t.genre) + "</span><span>" + esc(t.year) + "</span><span>" + esc(t.role) + "</span></div>" +
              "</div>" +
              '<span class="track-eq eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span></span>' +
              "</div>" +
              '<p class="track-desc">' + esc(t.description) + "</p>" +
            "</div>" +
            '<div class="track-side">' + action + "</div>" +
          "</article>";
        }).join("");
      }
    },

    /* ---------------- WORK ---------------- */
    work: function (c) {
      this.projects = c.projects || [];
      var bar = $("#work-filters");
      var grid = $("#project-grid");
      var empty = $("#work-empty");
      if (!grid) return;

      var cats = [];
      this.projects.forEach(function (p) { if (p.category && cats.indexOf(p.category) < 0) cats.push(p.category); });

      function count(cat) {
        return cat === "All" ? Render.projects.length : Render.projects.filter(function (p) { return p.category === cat; }).length;
      }

      if (bar) {
        var chips = ["All"].concat(cats);
        bar.innerHTML = chips.map(function (cat, i) {
          return '<button type="button" class="filter-chip' + (i === 0 ? " is-active" : "") + '" data-filter="' + esc(cat) + '">' +
            esc(cat) + ' <span class="filter-chip__count">' + count(cat) + "</span></button>";
        }).join("");

        bar.addEventListener("click", function (e) {
          var chip = e.target.closest(".filter-chip");
          if (!chip) return;
          SQ.$$(".filter-chip", bar).forEach(function (x) { x.classList.remove("is-active"); });
          chip.classList.add("is-active");
          var f = chip.getAttribute("data-filter");
          var visible = 0;
          SQ.$$(".project-card", grid).forEach(function (card) {
            var show = f === "All" || card.getAttribute("data-category") === f;
            card.style.display = show ? "" : "none";
            if (show) visible++;
          });
          if (empty) empty.hidden = visible !== 0;
        });
      }

      grid.innerHTML = this.projects.map(function (p, i) {
        var glyph = GLYPHS[i % GLYPHS.length];
        var link = p.links && p.links[0] && /^https?:/i.test(p.links[0].url || "") ? p.links[0].url : "";
        var tag = link ? "a" : "article";
        var attrs = link
          ? 'href="' + esc(link) + '" target="_blank" rel="noopener noreferrer"'
          : 'tabindex="0" role="button" data-index="' + i + '"';
        var label = link
          ? 'Open on GitHub <span class="project-card__cta-arrow" aria-hidden="true">↗</span>'
          : 'View details <span class="project-card__cta-arrow" aria-hidden="true">→</span>';
        return '<' + tag + ' class="project-card reveal-item" style="--i:' + (i % 3) + '" ' +
          'data-category="' + esc(p.category) + '" aria-label="' + esc(p.title) + ' — ' + (link ? "open GitHub repository" : "open details") + '" ' + attrs + '>' +
          '<div class="project-card__cover">' +
            '<div class="project-card__cover-bg project-card__cover-bg--sharp"></div>' +
            (p.image ? '<img class="project-card__img" src="' + esc(p.image) + '" alt="" loading="lazy">' : "") +
            '<div class="project-card__cover-inner">' +
              '<div class="project-card__cover-top"><span class="project-card__category">' + esc(p.category) + '</span><span class="project-card__year">' + esc(p.year) + "</span></div>" +
              (p.image ? "" : '<span class="project-card__glyph" aria-hidden="true">' + glyph + "</span>") +
            "</div>" +
          "</div>" +
          '<div class="project-card__body">' +
            '<h3 class="project-card__title">' + esc(p.title) + "</h3>" +
            '<p class="project-card__desc">' + esc(p.summary) + "</p>" +
            '<div class="project-card__tags">' + (p.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("") + "</div>" +
            '<span class="project-card__cta">' + label + "</span>" +
          "</div>" +
        "</" + tag + ">";
      }).join("");

      if (empty) empty.hidden = this.projects.length !== 0;
    },

    openProject: function (index) {
      var p = this.projects[index];
      if (!p) return;
      $("#project-modal-category").textContent = p.category + " · " + p.year;
      $("#project-modal-title").textContent = p.title;
      var body = $("#project-modal-body");
      var tags = (p.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("");
      var paras = (p.details || p.summary || "").split(/\n+/).filter(Boolean)
        .map(function (d) { return '<p class="modal__p">' + esc(d) + "</p>"; }).join("");
      var links = (p.links || []).map(function (l) { return linkButton(l, "btn btn--primary btn--small"); }).join("");
      body.innerHTML =
        '<div class="modal__tags">' + tags + "</div>" +
        paras +
        (links ? '<div class="modal__actions">' + links + "</div>" : "");
      window.SQ.openModal("project-modal");
    },

    /* ---------------- LIFE ---------------- */
    life: function (c) {
      var timeline = $("#life-timeline");
      if (!timeline) return;

      var permanent = (c.life || []).map(function (e, i) {
        return { id: "c-" + i, date: e.date, title: e.title, mood: e.mood, text: e.text, permanent: true };
      });
      var yours = (window.LifeStore ? window.LifeStore.all() : []).map(function (e) {
        return { id: e.id, date: e.date, title: e.title, mood: e.mood, text: e.text, permanent: false };
      });

      var entries = permanent.concat(yours).sort(function (a, b) {
        return String(b.date).localeCompare(String(a.date));
      });

      timeline.innerHTML = entries.map(function (e) {
        var color = MOOD_COLORS[e.mood] || MOOD_COLORS.Other;
        var del = e.permanent ? "" :
          '<button type="button" class="timeline__delete" data-delete-id="' + esc(e.id) + '" aria-label="Delete this memory" title="Delete">✕</button>';
        var badge = e.permanent ? "" : '<span class="timeline__you">you</span>';
        return '<article class="timeline__item">' +
          '<span class="timeline__dot" style="border-color:' + color + ';box-shadow:0 0 0 4px ' + color + '22"></span>' +
          '<div class="timeline__card panel">' +
            '<div class="timeline__meta">' +
              '<time class="timeline__date" datetime="' + esc(e.date) + '">' + formatDate(e.date) + "</time>" +
              '<span class="timeline__mood" style="color:' + color + ';border-color:' + color + '55;background:' + color + '14">' + esc(e.mood || "Life") + "</span>" +
              badge + del +
            "</div>" +
            '<h3 class="timeline__title">' + esc(e.title) + "</h3>" +
            '<p class="timeline__text">' + esc(e.text) + "</p>" +
          "</div>" +
        "</article>";
      }).join("");
    },

    /* ---------------- ABOUT ---------------- */
    about: function (c) {
      var p = c.profile;
      var setText = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };

      setText("about-name", "Sathvik");
      setText("about-roles", (p.roles || []).join(" · "));

      var bio = $("#about-bio-text");
      if (bio) bio.innerHTML = (p.bio || []).map(function (para) { return "<p>" + esc(para) + "</p>"; }).join("");

      var stats = $("#about-stats");
      if (stats) stats.innerHTML = (p.stats || []).map(function (s) {
        return '<div class="stat-card"><span class="stat-card__value">' + esc(s.value) + '</span><span class="stat-card__label">' + esc(s.label) + "</span></div>";
      }).join("");

      var skills = $("#about-skills");
      if (skills) skills.innerHTML = (c.skills || []).map(function (s) { return '<span class="chip chip--accent">' + esc(s) + "</span>"; }).join("");

      var links = $("#contact-links");
      if (links) {
        links.innerHTML = (c.links || []).filter(function (l) { return l && l.url; }).map(function (l) {
          var icon = ICONS[(l.type || "link").toLowerCase()] || ICONS.link;
          var external = /^https?:/i.test(l.url);
          return '<a class="contact-link" href="' + esc(l.url) + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" +
            icon + "<span>" + esc(l.label || l.type || "Link") + "</span>" +
            '<span class="contact-link__arrow" aria-hidden="true">↗</span></a>';
        }).join("");
      }
    },

    all: function (c) {
      this.home(c);
      this.music(c);
      this.work(c);
      this.life(c);
      this.about(c);
    }
  };

  window.Render = Render;
})();
