// The tyre: square project tiles glued round the tread of an invisible wheel
// (CSS 3D, driven by GSAP). The wheel is seen tread-on, leans 45° to the left
// and rolls towards the viewer.
//
// Geometry lives in CSS (src/hero.css, .ring-stage custom properties):
//   --lean  the 45° lean,  --tile  tile size = tread width,  --gap  space between tiles,
//   --count  number of tiles (radius is derived so the gaps stay even).
// This file only animates --spin (one tween) and, every frame, dims and blurs
// the tiles as they roll round the back.

import { gsap } from "gsap";

const TURN_SECONDS = 45; // one full turn
const HOVER_TIMESCALE = 0.25;
const BACK_OPACITY = 0.3;
const BACK_BLUR = 2; // px

const rad = (deg) => (deg * Math.PI) / 180;

let current = null;

/**
 * @param {HTMLElement} el  the .ring-stage element
 * @param {{ autoplay?: boolean }} options  autoplay=false: start later with .play()
 * @returns {{ tween: gsap.core.Tween | null, play: () => void }}
 */
export function initRing(el, { autoplay = true } = {}) {
  destroyRing();
  if (!el) return { tween: null, play() {} };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tiles = Array.from(el.querySelectorAll(".ring-tile"));
  const images = tiles.map((t) => t.querySelector("img"));
  const spin = { deg: 0 };

  // Tile count comes from CSS (12, or 8 on small phones).
  let count = tiles.length;
  function readGeometry() {
    count = parseInt(getComputedStyle(el).getPropertyValue("--count"), 10) || tiles.length;
  }

  // ---- every frame: tiles fade and blur as they roll away from you ----
  // A tile at angle θ round the axle is cos θ towards you: 1 at the front, -1 at the back.
  function updateDepth() {
    const step = 360 / count;
    for (let i = 0; i < count; i++) {
      const t = (Math.cos(rad(spin.deg - i * step)) + 1) / 2;
      const eased = t * t * (3 - 2 * t); // smoothstep: crisp front, soft back
      images[i].style.opacity = (BACK_OPACITY + (1 - BACK_OPACITY) * eased).toFixed(3);
      images[i].style.filter = `blur(${(BACK_BLUR * (1 - eased)).toFixed(2)}px)`;
    }
  }

  // ---- one tween: --spin 0 → -360deg over 45s, linear, forever ----
  // Negative so the front of the tread moves down: the tyre rolls towards you.
  const tween = reduceMotion
    ? null
    : gsap.to(spin, {
        deg: -360,
        duration: TURN_SECONDS,
        ease: "none",
        repeat: -1,
        paused: !autoplay,
        onUpdate() {
          el.style.setProperty("--spin", `${spin.deg}deg`);
          updateDepth();
        },
      });

  // ---- turn only while the hero is on screen, so the sections below scroll freely ----
  let started = autoplay;
  let onScreen = true;
  const sync = () => tween?.paused(!(started && onScreen));
  const watcher = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  watcher.observe(el);

  // ---- hover: slow to a quarter speed, then back ----
  const slow = () => tween && gsap.to(tween, { timeScale: HOVER_TIMESCALE, duration: 0.6 });
  const resume = () => tween && gsap.to(tween, { timeScale: 1, duration: 0.6 });
  el.addEventListener("pointerenter", slow);
  el.addEventListener("pointerleave", resume);

  const small = window.matchMedia("(max-width: 479px)");
  const onBreakpoint = () => {
    readGeometry();
    updateDepth();
  };
  small.addEventListener("change", onBreakpoint);

  readGeometry();
  updateDepth();
  if (import.meta.env.DEV) window.__rbRing = tween; // for layout checks

  current = {
    tween,
    cleanup() {
      tween?.kill();
      watcher.disconnect();
      el.removeEventListener("pointerenter", slow);
      el.removeEventListener("pointerleave", resume);
      small.removeEventListener("change", onBreakpoint);
      el.style.removeProperty("--spin");
      images.forEach((img) => img.removeAttribute("style"));
    },
  };

  return {
    tween,
    play() {
      started = true;
      sync();
    },
  };
}

export function destroyRing() {
  current?.cleanup();
  current = null;
}
