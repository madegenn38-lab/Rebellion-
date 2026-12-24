# Rebellion-

this repo is meant to be the beginning of something creative

## Run it

```bash
npm install
npm run dev      # http://localhost:5174
npm run build    # production build in dist/
```

## What's here

- **Opening sequence**: logo tile → wordmark → the logo's outline opens, in one move, as a window
  onto the finished hero. Timeline in `src/intro.js` (each block commented with its time range),
  styles in `src/intro.css`. The hero is painted underneath the whole time and never clipped.
- **Hero**: "Rebel against norms." headline, subline, and a leaning tyre of project tiles that rolls
  slowly towards you (`src/ring.js`, geometry in `src/hero.css` under `.ring-stage`).
  Works without JS (static tyre).
- **Section openers** (`src/lead.js`): the statement at the top of each section rises into view, and does it
  again every time you go back above it and scroll down.
- **About** (`src/about.js`, `src/about.css`): a short statement, then "Agency services", which holds
  the screen while the records change, one per service. To add a service, add a `.service` and a
  `.record` in `index.html` and its sleeve art in `assets/records/`; the scroll length adjusts itself.
- **Norms we break** (`src/norms.js`, `src/norms.css`): the page goes dark and your scroll runs a red pen
  through each norm; the answer rises under it. To add one, copy a `.norm` in `index.html`: what everyone
  says goes in `<del>`, what we say goes in `<ins>`.
- **Concept projects** (`src/work.js`, `src/work.css`): three posters for invented brands, one per service.
  They're a stack of cards: each holds the screen while its scene plays, then the next rises over it and
  pushes it back. A cup's shadow lands on the name, a bank card is tucked into bed, the last runner
  finishes. Words are in `index.html`; the scenes are drawn in code, except the bed, which is
  two pictures in `assets/concepts/` (source in `art/yawn-bed.html`).
- **FAQs** (`src/faq.js`, `src/faq.css`): open a question and its "?" straightens into a "!". To add one, copy
  an `.ask` in `index.html`.
- **Get in our circle** (`src/circle.js`, `src/circle.css`): the hero's tyre rolls in one tile short; send your
  email and your tile fills the gap. **It isn't connected yet, so nothing is saved.** To collect addresses, put
  your newsletter or form service's address in the form's `action` in `index.html`. Until then it plays along on
  your own machine, and the live site says sign-ups aren't open yet. Its pictures are in `assets/circle/`.
- **Fonts**: self-hosted in `assets/fonts/`, declared in `src/fonts.css`.
- Stack: Vite, vanilla JS, GSAP 3 (SplitText, CustomEase, ScrollTrigger), Lenis.

Copy in `[brackets]` is placeholder. `assets/work/tile-0*.jpg` are placeholder project images; the
logo SVGs in `assets/logo/` are outlined from Instrument Sans (wght 560).

The intro plays on every load and refresh. Any click or key fast-forwards it. People who ask for
reduced motion get a short fade instead.
