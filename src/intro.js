// Opening sequence: logo tile → wordmark → the logo's outline opens as a window
// onto the hero, in one move, until it leaves past the edges of the screen.
//
// The tile's entrance (0.6s) is CSS, so it runs from first paint while the fonts
// and images load. Everything after it is one GSAP timeline; each block below is
// commented with its time range, counted from the moment the tile has landed.

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(CustomEase, SplitText);

// Same curve as --ease in hero.css.
CustomEase.create("intro", "0.6, 0, 0, 1");

const MAX_WAIT = 2.5; // seconds after page start; then play with whatever has loaded
const OPEN = 1.3; // when the window starts to open
const OPEN_FOR = 1.2; // how long it takes
const RADIUS = 8; // px, same as the logo's corners
const PAST_EDGE = 24; // px the outline travels beyond the screen, so it leaves cleanly

const $ = (sel) => document.querySelector(sel);
const lerp = (a, b, t) => a + (b - a) * t;

function wait(seconds) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, seconds) * 1000));
}

function imagesReady(images) {
  return Promise.all(
    images.map((img) => (img.complete ? Promise.resolve() : img.decode().catch(() => {}))),
  );
}

function fontsReady() {
  return Promise.all([
    document.fonts.load('560 24px "Instrument Sans"'),
    document.fonts.load('700 96px "Roboto Mono"'),
    document.fonts.load('400 13px "Space Mono"'),
  ]).catch(() => {});
}

/**
 * @param {{ ring?: { play: () => void }, onComplete?: () => void }} options
 *   ring: the ring from initRing(…, { autoplay: false }); it starts turning as the window opens.
 */
export function playIntro({ ring, onComplete } = {}) {
  window.__rbIntroStarted = true;

  const html = document.documentElement;
  const main = $("#main");
  const intro = $(".intro");
  const introWindow = $(".intro-window");
  const frame = $(".intro-frame");
  const lockup = $(".intro-lockup");
  const icon = $(".intro-icon");
  const word = $(".intro-word");
  const wordText = $(".intro-word-text");
  const navItems = [$(".nav-logo"), $(".nav-tagline"), $(".nav-hire"), $(".menu-btn")];
  const sub = $(".hero-sub");
  const scrollCue = $(".hero-scroll");
  const tileImages = gsap.utils.toArray(".ring-tile img");

  main.setAttribute("aria-busy", "true");

  let tl = null;
  let title = null; // SplitText of the headline
  let finished = false;
  let skipRequested = false;

  // ---- window geometry: 0 = the logo's outline, 1 = just past the screen ----
  const win = { open: false, p: 0, from: null, to: null };

  function measureWindow() {
    const r = lockup.getBoundingClientRect();
    win.from = { x: r.left, y: r.top, w: r.width, h: r.height };
    win.to = {
      x: -PAST_EDGE,
      y: -PAST_EDGE,
      w: introWindow.clientWidth + PAST_EDGE * 2,
      h: introWindow.clientHeight + PAST_EDGE * 2,
    };
  }

  function applyWindow() {
    if (!win.open) return;
    const { from, to, p } = win;
    frame.style.left = `${lerp(from.x, to.x, p)}px`;
    frame.style.top = `${lerp(from.y, to.y, p)}px`;
    frame.style.width = `${lerp(from.w, to.w, p)}px`;
    frame.style.height = `${lerp(from.h, to.h, p)}px`;
  }

  function openWindow() {
    measureWindow();
    win.open = true;
    frame.style.borderRadius = `${RADIUS}px`;
    html.classList.add("intro-open"); // the outline moves from the logo to the frame
    applyWindow();
    ring?.play();
  }

  function onResize() {
    if (!win.open) return;
    measureWindow();
    applyWindow();
  }
  window.addEventListener("resize", onResize);

  // ---- fast-forward on any click or key ----
  function fastForward() {
    if (finished) return;
    if (!tl) {
      skipRequested = true;
      return;
    }
    tl.pause();
    gsap.to(tl, { progress: 1, duration: 0.3, ease: "power1.inOut" });
  }
  window.addEventListener("pointerdown", fastForward);
  window.addEventListener("keydown", fastForward);

  // ---- hand the page over ----
  function finish() {
    if (finished) return;
    finished = true;
    window.removeEventListener("pointerdown", fastForward);
    window.removeEventListener("keydown", fastForward);
    window.removeEventListener("resize", onResize);

    intro.remove();
    introWindow.remove();
    title?.revert(); // back to the plain headline: no masks left behind
    gsap.set([...navItems, sub, scrollCue], { clearProps: "all" });
    html.classList.remove("intro-play", "intro-open", "intro-landed", "is-loading");
    html.classList.add("intro-done");
    main.setAttribute("aria-busy", "false");
    onComplete?.();
  }

  function build() {
    const chars = SplitText.create(wordText, { type: "chars", mask: "chars" }).chars;
    title = SplitText.create(".hero-line", { type: "lines", mask: "lines" });
    // Measured after splitting, so the masks are included.
    const wordWidth = Math.ceil(wordText.getBoundingClientRect().width);

    tl = gsap.timeline({ paused: true });

    // ---- 0.00–0.70  the outline grows to the right (the logo stays centred) ----
    tl.to(word, { width: wordWidth, duration: 0.7, ease: "intro" }, 0);
    // ---- 0.15–0.88  and the letters rise into it ----
    tl.fromTo(
      chars,
      { yPercent: 110 },
      { yPercent: 0, duration: 0.5, stagger: 0.025, ease: "power3.out" },
      0.15,
    );

    // ---- 0.95–1.30  the tile folds away; only the outlined name is left ----
    tl.to(icon, { width: 0, duration: 0.35, ease: "intro" }, 0.95);

    // ---- 1.30–2.50  the outline opens as a window, in one move, off the screen ----
    tl.call(openWindow, null, OPEN);
    tl.to(win, { p: 1, duration: OPEN_FOR, ease: "intro", onUpdate: applyWindow }, OPEN);
    // ---- 1.30–1.85  its dark inside clears, and the wordmark goes with it ----
    tl.to(frame, { backgroundColor: "rgba(17, 17, 17, 0)", duration: 0.55, ease: "intro" }, OPEN);
    tl.to(wordText, { opacity: 0, duration: 0.28, ease: "intro" }, OPEN);

    // The hero moves into place while the window opens, and is settled by the
    // time the window has passed. The tyre is already there, rolling.

    // ---- 1.30–2.12  headline lines rise (nearly home before the window reaches them) ----
    tl.fromTo(
      title.lines,
      { yPercent: 105 },
      { yPercent: 0, duration: 0.7, stagger: 0.06, ease: "power3.out" },
      OPEN,
    );
    // ---- 1.75–2.33  nav: wordmark, tagline, "Hire us", menu ----
    tl.fromTo(
      navItems,
      { opacity: 0, y: -10 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.06, ease: "power3.out" },
      OPEN + 0.45,
    );
    // ---- 1.75–2.25  subline ----
    tl.fromTo(
      sub,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" },
      OPEN + 0.45,
    );
    // ---- 1.95–2.45  scroll cue ----
    tl.fromTo(
      scrollCue,
      { opacity: 0 },
      { opacity: 1, duration: 0.5, ease: "power2.out" },
      OPEN + 0.65,
    );

    // ---- 2.15  the window reaches the edge of the screen; the scrollbar's strip goes light too ----
    tl.call(() => html.classList.add("intro-landed"), null, OPEN + 0.85);

    // ---- 2.50  clean up and hand over to the page ----
    tl.call(finish, null, OPEN + OPEN_FOR);

    if (import.meta.env.DEV) window.__rbIntroTl = tl; // for frame-by-frame checks

    tl.play();
    if (skipRequested) fastForward();
  }

  // ---- start once the tile has landed AND (fonts + tyre images are in, or 2.5s is up) ----
  const tileLanded = Promise.all(
    intro.getAnimations({ subtree: true }).map((a) => a.finished),
  ).catch(() => {});
  const assets = Promise.all([fontsReady(), imagesReady(tileImages)]);
  const giveUp = wait(MAX_WAIT - performance.now() / 1000);

  Promise.all([tileLanded, Promise.race([assets, giveUp])])
    .then(build)
    .catch((error) => {
      console.error(error);
      finish(); // never leave anyone stuck on the loader
    });
}
