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

The site uses free Google Fonts — **Space Grotesk** (display/body),
**Syne** (brand/editorial), **DM Mono** (technical labels), and
**Archivo Black** (stat/art) — with system fallbacks, so it still works
offline. The active skin is **`css/mirror-theme.css`** (MIRROR neon-VHS:
near-black, acid-lime accent, hairline rules, scanlines/noise, chromatic
glitch, marquee ticker). Use the **STYLE MIX** panel (bottom-right) to
live-switch typography, VHS-glitch vs clean, and acid lime / cyan / magenta /
red accents; your picks are saved in the browser.
To use a font file you own (e.g. a licensed Chess Sans), drop it in
`assets/fonts/`, add an `@font-face` block at the top of `css/mirror-theme.css`,
and change `--font-display` / `--font-mono` in its `:root`.

## 🎵 Background music

A persistent player bar plays the tracks listed in `content.js → music[].link`
using SoundCloud's official widget (YouTube links work too). Audio starts on
your first click/keypress anywhere on the site (browser autoplay rule), then
keeps playing as you move between screens — no API key required.

- **PLAY / PAUSE** — toggle playback
- **NEXT ▶▶** — skip to the next track
- **♥ LIKE ON SOUNDCLOUD ↗ / YOUTUBE ↗** — opens the current track's original
  page so you can like/save it there

To add or change music, edit the `music` list in `js/content.js` with real
SoundCloud or YouTube URLs. Each track's `art` field is its SoundCloud
uploaded thumbnail URL (transparent `i1.sndcdn.com/artworks-...` links work
best); it appears on the Music screen and in the player bar.

To play an Instagram reel/video behind the Home page, paste its full
`https://www.instagram.com/reel/...` or `/p/...` URL into `meta.instaReel` in
`js/content.js` (or a local `assets/your-video.mp4` path). It renders muted,
dimmed and grayscale under the hero with a `♥ WATCH ON INSTAGRAM ↗` button.
Leave `instaReel: ""` to keep the plain black background.

## 🚀 Deploy free

- **Netlify Drop:** go to <https://app.netlify.com/drop> and drag this whole
  `soundquest-site` folder in.
- **GitHub Pages:** create a repo, upload the folder contents, enable Pages
  from the `main` branch root.

## 📁 Structure

```
index.html          all screens + modals (static shell)
css/styles.css      base design system + components + responsive + reduced-motion
css/mirror-theme.css active neon-VHS skin (loads last; remove <link> to revert)
js/mirror-controls.js live STYLE MIX panel (font / glitch / accent)
css/bg-player.css   persistent background music bar
js/bg-player.js     SoundCloud/YouTube widget playback + NEXT + LIKE↗
css/ig-background.css + js/ig-background.js  Home Instagram/MP4 background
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
