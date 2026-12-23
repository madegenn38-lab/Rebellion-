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
- **Hero**: video background, headline, stat and two link cards. `src/hero.css`; works without JS.
- Stack: Vite, vanilla JS, GSAP 3 + SplitText, Lenis.

Copy in `[brackets]` is placeholder. `assets/hero.mp4`, `assets/hero.jpg` and `assets/cards/*` are
placeholder media; the logo SVGs in `assets/logo/` are outlined from Instrument Sans (wght 560).

The intro plays once per browser session (`sessionStorage` key `rb_intro_seen`). To replay it,
open a new tab or clear that key.
