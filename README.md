# Rebellion-

this repo is meant to be the beginning of something creative

## Run it

```bash
npm install
npm run dev      # http://localhost:5174
npm run build    # production build in dist/
```

## What's here

- **Opening sequence**: logo tile → wordmark → the wordmark box opens as a window onto the hero.
  Timeline in `src/intro.js` (each block commented with its time range), styles in `src/intro.css`.
- **Hero**: "Rebel against norms." headline, subline, Who/What/For block and a slanted 3D ring of
  project tiles that turns slowly (`src/ring.js`, geometry in `src/hero.css` under `.ring-stage`).
  Works without JS (static ring).
- Stack: Vite, vanilla JS, GSAP 3 + SplitText, Lenis.

Copy in `[brackets]` is placeholder. `assets/work/tile-0*.jpg` are placeholder project images; the
logo SVGs in `assets/logo/` are outlined from Instrument Sans (wght 560).

The intro plays once per browser session (`sessionStorage` key `rb_intro_seen`). To replay it,
open a new tab or clear that key.
