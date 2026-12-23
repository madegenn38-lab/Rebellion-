// Opening sequence: logo tile → wordmark → the wordmark box becomes a window
// that opens onto the hero (word-sized → 58vw×58vh → full screen).
// One GSAP timeline; every block below is commented with its time range.

import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

const SESSION_KEY = "rb_intro_seen";
const MAX_VIDEO_WAIT = 2.5; // seconds after page start
const START_AT = 0.4; // the icon tile is already shown by CSS on first paint

const $ = (sel) => document.querySelector(sel);
const lerp = (a, b, t) => a + (b - a) * t;
const lerpRect = (a, b, t) => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
});

function wait(seconds) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, seconds) * 1000));
}

function videoReady(video) {
  return new Promise((resolve) => {
    if (!video || video.readyState >= 4) return resolve();
    video.addEventListener("canplaythrough", resolve, { once: true });
    video.addEventListener("error", resolve, { once: true });
  });
}

/** Centred mid-size window: 58vw × 58vh, or 86vw × 44vh under 768px. */
function midRect(vw, vh) {
  const small = vw < 768;
  const w = vw * (small ? 0.86 : 0.58);
  const h = vh * (small ? 0.44 : 0.58);
  return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
}

export function playIntro({ onComplete } = {}) {
  window.__rbIntroStarted = true;

  const html = document.documentElement;
  const main = $("#main");
  const intro = $(".intro");
  const introWindow = $(".intro-window");
  const frame = $(".intro-frame");
  const icon = $(".intro-icon");
  const word = $(".intro-word");
  const wordText = $(".intro-word-text");
  const hero = $(".hero");
  const media = $(".hero-media");
  const video = $(".hero-video");
  const navItems = [$(".nav-logo"), $(".menu-label"), $(".burger")];
  const stat = $(".hero-stat");
  const statNum = $(".hero-stat-num");
  const cards = gsap.utils.toArray(".hero-card");

  main.setAttribute("aria-busy", "true");

  let tl = null;
  let finished = false;
  let skipRequested = false;
  // 0 → 1: word rect → mid rect; then 0 → 1: mid rect → full screen.
  const win = { open: false, toMid: 0, toFull: 0 };

  // ---- window geometry (re-read every frame, so it survives resizes) ----
  function applyWindow() {
    if (!win.open) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const wr = word.getBoundingClientRect();
    const wordRect = { x: wr.left, y: wr.top, w: wr.width, h: wr.height };
    const full = { x: 0, y: 0, w: vw, h: vh };
    const r = lerpRect(lerpRect(wordRect, midRect(vw, vh), win.toMid), full, win.toFull);
    const radius = 8 * (1 - win.toFull);

    const top = r.y;
    const right = vw - (r.x + r.w);
    const bottom = vh - (r.y + r.h);
    const left = r.x;
    hero.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius}px)`;

    frame.style.left = `${r.x}px`;
    frame.style.top = `${r.y}px`;
    frame.style.width = `${r.w}px`;
    frame.style.height = `${r.h}px`;
    frame.style.borderRadius = `${radius}px`;
  }

  window.addEventListener("resize", applyWindow);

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

  // ---- 3.80: hand the page over ----
  function finish() {
    if (finished) return;
    finished = true;
    window.removeEventListener("pointerdown", fastForward);
    window.removeEventListener("keydown", fastForward);
    window.removeEventListener("resize", applyWindow);

    intro.remove();
    introWindow.remove();
    hero.style.clipPath = "";
    html.classList.remove("intro-play", "is-loading");
    html.classList.add("intro-done");
    main.setAttribute("aria-busy", "false");
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* private mode: the intro just plays again next time */
    }
    onComplete?.();
  }

  function build() {
    const chars = SplitText.create(wordText, { type: "chars", mask: "chars" }).chars;
    // Natural width of the outlined word box (text + padding + 2px borders),
    // measured after splitting so the masks are included.
    const naturalWidth = wordText.offsetWidth + 4;
    const lines = SplitText.create(".hero-line", { type: "lines", mask: "lines" }).lines;
    const counter = { value: 0 };
    const target = Number(statNum.dataset.count) || 0;

    tl = gsap.timeline({ paused: true });

    // ---- 0.00–0.35  icon tile fades in from scale 0.8 ----
    // (Also done by CSS on first paint; playback starts at START_AT.)
    tl.fromTo(
      icon,
      { opacity: 0, scale: 0.8 },
      { opacity: 1, scale: 1, duration: 0.35, ease: "expo.out", immediateRender: false },
      0,
    );

    // ---- 0.45–1.05  word box grows to the right (lockup stays centred) ----
    tl.set(word, { borderWidth: 2 }, 0.45);
    tl.fromTo(word, { width: 0 }, { width: naturalWidth, duration: 0.6, ease: "power4.inOut" }, 0.45);

    // ---- 0.60–1.15  wordmark characters rise into their masks ----
    const charStagger = 0.035;
    const charDur = Math.max(0.25, 0.55 - charStagger * (chars.length - 1));
    tl.fromTo(
      chars,
      { yPercent: 110 },
      { yPercent: 0, duration: charDur, stagger: charStagger, ease: "power3.out" },
      0.6,
    );

    // ---- 1.15–1.55  hold ----

    // ---- 1.55–1.90  icon collapses; only the outlined word box remains ----
    tl.to(icon, { width: 0, duration: 0.35, ease: "power3.inOut" }, 1.55);
    tl.to(word, { borderRadius: 8, duration: 0.35, ease: "power3.inOut" }, 1.55);

    // ---- 1.90  the word box becomes a window onto the hero ----
    tl.call(
      () => {
        win.open = true;
        intro.classList.add("is-open"); // ink background off, box becomes a hole
        gsap.set(frame, { opacity: 1 });
        applyWindow();
      },
      null,
      1.9,
    );

    // ---- 1.90–2.60  window opens to the centred mid rect; wordmark dims ----
    tl.to(win, { toMid: 1, duration: 0.7, ease: "power4.inOut", onUpdate: applyWindow }, 1.9);
    tl.to(wordText, { opacity: 0.35, duration: 0.7, ease: "power2.out" }, 1.9);

    // ---- 1.90–3.60  video pushes out: scale 1.12 → 1 ----
    tl.fromTo(media, { scale: 1.12 }, { scale: 1, duration: 1.7, ease: "power2.out" }, 1.9);

    // ---- 2.60–3.40  window opens to full screen, corners square off ----
    tl.to(win, { toFull: 1, duration: 0.8, ease: "expo.inOut", onUpdate: applyWindow }, 2.6);
    // ---- 3.15–3.40  frame fades out over the last 0.25s ----
    tl.to(frame, { opacity: 0, duration: 0.25, ease: "none" }, 3.15);

    // ---- 3.00–3.40  centred wordmark leaves; nav comes in ----
    tl.to(wordText, { opacity: 0, y: -8, duration: 0.4, ease: "power2.inOut" }, 3.0);
    tl.fromTo(
      navItems,
      { opacity: 0, y: -10 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.06, ease: "power3.out" },
      3.0,
    );

    // ---- 3.10–3.70  headline lines rise; stat fades in and counts up ----
    tl.fromTo(
      lines,
      { yPercent: 105 },
      { yPercent: 0, duration: 0.6 - 0.08 * (lines.length - 1), stagger: 0.08, ease: "power4.out" },
      3.1,
    );
    tl.fromTo(stat, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power2.out" }, 3.1);
    tl.fromTo(
      counter,
      { value: 0 },
      {
        value: target,
        duration: 0.8,
        ease: "power2.out",
        onUpdate: () => (statNum.textContent = Math.round(counter.value)),
      },
      3.1,
    );

    // ---- 3.25–3.80  link cards slide up 24px and fade in ----
    tl.fromTo(
      cards,
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.45, stagger: 0.1, ease: "power3.out" },
      3.25,
    );

    // ---- 3.80  clean up and hand over to the page ----
    tl.call(finish, null, 3.8);

    // Hero content starts hidden (the hero is fully clipped until 1.90 anyway).
    gsap.set(navItems, { opacity: 0 });
    gsap.set(stat, { opacity: 0 });
    gsap.set(cards, { opacity: 0 });
    gsap.set(lines, { yPercent: 105 });
    statNum.textContent = "0";

    if (import.meta.env.DEV) window.__rbIntroTl = tl; // for frame-by-frame checks

    tl.play(START_AT);
    if (skipRequested) fastForward();
  }

  // ---- start after fonts + (video can play through OR 2.5s), whichever first ----
  const elapsed = performance.now() / 1000;
  Promise.all([
    document.fonts.ready,
    Promise.race([videoReady(video), wait(MAX_VIDEO_WAIT - elapsed)]),
  ]).then(build);
}
