# ♞ SOUNDQUEST — music-themed game-menu portfolio

A fast, dependency-free static website that presents music, projects, and a life
journal through an animated **game-title-style menu**. No build step, no
framework, no package install.

## ▶ Open it

**Easiest:** double-click `index.html` — it works from `file://`.

For the most accurate local test (and before deploying), serve the folder:

```powershell
cd "C:\Users\dvw13\OneDrive\Documents\Default Project\soundquest-site"
python -m http.server 8137
# then open http://localhost:8137
```

## ✏️ Edit your content (the only file you need)

Open **`js/content.js`** in any text editor. It contains clearly labelled
sections:

- `meta` — site/brand name and tagline
- `profile` — your name, roles, city, email, bio paragraphs, stats
- `links` — email / YouTube / Instagram / SoundCloud / GitHub / website
  (leave `url: ""` to hide a button)
- `skills` — chips on Music and About
- `music` — tracks (title, genre, year, role, description, link, accent color)
- `projects` — Work cards + detail popup content
- `life` — permanent journal entries shown on the Life timeline

Save and refresh the browser. Keep quotes/commas/brackets intact.

## 🧠 Add memories from the website

On the **Life** screen, **Add a memory** saves entries to this browser's
`localStorage` (key `soundquest.life.v1`). Those entries exist only on this
device/browser — use **Export JSON** to back them up and **Import JSON** to
restore. To make a memory permanent for every visitor, copy it into the `life`
list in `js/content.js`.

## 🎨 Fonts

The site uses free Google Fonts — **Monoton** (neon-tube hero name),
**Orbitron** (display headings), **Chakra Petch** (technical labels/numbers),
and **Inter** (body) — with system-font fallbacks, so it still looks right
offline. Three optional skin layers load after `styles.css`:
`sharp-theme.css` (greater.co-style sharp black + grain), `tv-theme.css`
(B&W CRT scanlines/static), and `neon-theme.css` (the active Super-AMOLED
neon cyan/magenta look, loaded last). Remove any `<link>` in `index.html`
to revert that layer.
To use a font file you own (e.g. a licensed Chess Sans), drop it in
`assets/fonts/`, add an `@font-face` block at the top of `css/sharp-theme.css`,
and change `--font-display` / `--font-mono` in its `:root`.

## 🚀 Deploy free

- **Netlify Drop:** go to <https://app.netlify.com/drop> and drag this whole
  `soundquest-site` folder in.
- **GitHub Pages:** create a repo, upload the folder contents, enable Pages
  from the `main` branch root.

## 📁 Structure

```
index.html          all screens + modals (static shell)
css/styles.css      base design system + components + responsive + reduced-motion
css/sharp-theme.css sharp black editorial skin + film grain
css/tv-theme.css    black & white CRT-TV layer: grayscale + scanlines/static/flicker
css/neon-theme.css  Super-AMOLED neon layer: Orbitron/Monoton + cyan/magenta glow (loads last)
js/content.js       ← EDIT THIS: all text, links, lists
js/storage.js       local life-journal storage + JSON backup
js/audio.js         optional generative ambient beat (starts only on click)
js/background.js    animated waveform/particle canvas
js/ui.js            helpers, toasts, modals, hash router, menus
js/render.js        renders content.js into every screen
js/main.js          wires everything together
assets/favicon.svg  original chess-note mark
```

Keyboard: `Tab`/`↑↓` + `Enter` to move through the main menu, `Esc` closes
modals. The layout is responsive and respects reduced-motion settings.
