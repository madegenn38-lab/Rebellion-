// Slanted 3D ring of project tiles (CSS 3D, driven by GSAP).
//
// The geometry lives in CSS (src/hero.css, .ring-stage custom properties):
//   --tilt-x / --tilt-z  the slant,  --radius  the loop size,  --step  degrees between tiles
// This file only animates --spin (one tween) and, every tick, fades and blurs
// the tiles at the back of the loop.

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
  const small = window.matchMedia("(max-width: 479px)");
  const tiles = Array.from(el.querySelectorAll(".ring-tile"));
  const images = tiles.map((t) => t.querySelector("img"));
  const spin = { deg: 0 };

  // Tilt and tile spacing come from CSS so there is one source of truth.
  let tiltX = 0;
  let tiltZ = 0;
  let step = 30;
  let count = tiles.length;
  function readGeometry() {
    const cs = getComputedStyle(el);
    tiltX = parseFloat(cs.getPropertyValue("--tilt-x")) || 68;
    tiltZ = parseFloat(cs.getPropertyValue("--tilt-z")) || -18;
    step = small.matches ? 45 : 30;
    count = small.matches ? 8 : 12;
  }

  // Depth of a tile on the tilted loop, 0 (back) → 1 (front).
  // A tile at angle φ sits at (sin φ, 0, cos φ). CSS applies rotateZ(tz) first
  // (y becomes sin φ · sin tz), then rotateX(tx) (z becomes y·sin tx + z·cos tx).
  // Positive z points at the viewer; dividing by the largest possible z gives -1…1.
  function depth(phiDeg) {
    const phi = rad(phiDeg);
    const tx = rad(tiltX);
    const tz = rad(tiltZ);
    const y1 = Math.sin(phi) * Math.sin(tz); // after rotateZ
    const z = y1 * Math.sin(tx) + Math.cos(phi) * Math.cos(tx); // after rotateX
    const max = Math.hypot(Math.sin(tz) * Math.sin(tx), Math.cos(tx));
    return (z / max + 1) / 2;
  }

  // ---- every tick: back tiles at 30% opacity with a 2px blur ----
  function updateDepth() {
    for (let i = 0; i < count; i++) {
      const t = depth(i * step + spin.deg);
      const eased = t * t * (3 - 2 * t); // smoothstep: crisp front, soft back
      images[i].style.opacity = (BACK_OPACITY + (1 - BACK_OPACITY) * eased).toFixed(3);
      images[i].style.filter = `blur(${(BACK_BLUR * (1 - eased)).toFixed(2)}px)`;
    }
  }

  // ---- one tween: --spin 0 → 360deg over 45s, linear, forever ----
  const tween = reduceMotion
    ? null
    : gsap.to(spin, {
        deg: 360,
        duration: TURN_SECONDS,
        ease: "none",
        repeat: -1,
        paused: !autoplay,
        onUpdate: () => el.style.setProperty("--spin", `${spin.deg}deg`),
      });

  // ---- hover: slow to a quarter speed, then back ----
  const slow = () => tween && gsap.to(tween, { timeScale: HOVER_TIMESCALE, duration: 0.6 });
  const resume = () => tween && gsap.to(tween, { timeScale: 1, duration: 0.6 });
  el.addEventListener("pointerenter", slow);
  el.addEventListener("pointerleave", resume);

  const onBreakpoint = () => {
    readGeometry();
    updateDepth();
  };
  small.addEventListener("change", onBreakpoint);

  readGeometry();
  updateDepth();
  if (tween) gsap.ticker.add(updateDepth);

  current = {
    el,
    tween,
    cleanup() {
      tween?.kill();
      gsap.ticker.remove(updateDepth);
      el.removeEventListener("pointerenter", slow);
      el.removeEventListener("pointerleave", resume);
      small.removeEventListener("change", onBreakpoint);
      el.style.removeProperty("--spin");
      images.forEach((img) => img.removeAttribute("style"));
    },
  };

  return {
    tween,
    play: () => tween?.play(),
  };
}

export function destroyRing() {
  current?.cleanup();
  current = null;
}
