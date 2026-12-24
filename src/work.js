// Concept projects: scrolling plays each poster's scene once, from 0 to 1.
//   p.m.   the cup's shadow swings round, like a sundial, and lands on the name
//   yawn   the duvet comes up and tucks the card in
//   Last   the pack is long gone when the last runner reaches the finish line
// A scene is a function that takes the poster and returns draw(progress).

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const { clamp, interpolate: mix, mapRange } = gsap.utils;
const smooth = gsap.parseEase("sine.inOut");

/** @param {{ still?: boolean }} options  still: reduced motion, every scene shows its last frame */
export function initWork({ still = false } = {}) {
  const scenes = { ".poster--pm": sundial, ".poster--yawn": bedtime, ".poster--last": race };

  // The posters' own fonts: fetched once the page has loaded, ready before anyone gets this far.
  const fonts = ['italic 1em "Instrument Serif"', '500 1em "Unbounded"', 'italic 800 1em "Barlow Condensed"'];
  window.addEventListener("load", () => fonts.forEach((font) => document.fonts.load(font)), { once: true });

  for (const [selector, scene] of Object.entries(scenes)) {
    const poster = document.querySelector(selector);
    const draw = scene(poster);
    const pos = { at: still ? 1 : 0 };

    // Nothing is drawn until the poster is about to come into view.
    let near = false;
    const show = () => near && draw(pos.at);
    ScrollTrigger.create({
      trigger: poster,
      start: "top 150%",
      end: "bottom -50%",
      onToggle({ isActive }) {
        near = isActive;
        show();
      },
      onRefresh: show, // its size may have changed
    });
    if (still) continue;

    const follow = gsap.quickTo(pos, "at", { duration: 0.35, ease: "power2", onUpdate: show });
    ScrollTrigger.create({
      trigger: poster,
      start: "top 62%",
      end: "center 47%",
      onUpdate: ({ progress }) => follow(progress),
    });
  }
}

/* ---- p.m. ---- */

function sundial(poster) {
  const dial = poster.querySelector(".dial");
  const shadows = dial.querySelectorAll(".dial-shadow:not(.dial-shadow--handle)");
  const handle = dial.querySelector(".dial-shadow--handle");
  const lit = dial.querySelector(".dial-lit");
  const from = [handle.x1.baseVal.value, handle.y1.baseVal.value]; // the handle's tip

  return (progress) => {
    const css = getComputedStyle(dial);
    const angle = mix(parseFloat(css.getPropertyValue("--from")), parseFloat(css.getPropertyValue("--to")), smooth(progress));
    const reach = parseFloat(css.getPropertyValue("--reach"));

    // A shadow is longest early and late, and shortest at noon (straight up).
    const length = reach * mix(0.42, 1, clamp(0, 1, Math.abs(angle) / 34));
    const x = Math.sin((angle * Math.PI) / 180);
    const y = -Math.cos((angle * Math.PI) / 180);

    shadows.forEach((line) => {
      line.setAttribute("x2", x * length);
      line.setAttribute("y2", y * length);
    });
    handle.setAttribute("x2", from[0] + x * length * 0.72);
    handle.setAttribute("y2", from[1] + y * length * 0.72);
    // The side of the coffee nearest the sun sits in the shade of the cup's wall.
    lit.setAttribute("cx", x * 20);
    lit.setAttribute("cy", y * 20);
  };
}

/* ---- yawn ---- */

function bedtime(poster) {
  const duvet = poster.querySelector(".bed-duvet");

  return (progress) => {
    duvet.style.transform = `translate3d(0, ${mix(74, 0, smooth(progress))}%, 0)`;
    poster.classList.toggle("is-asleep", progress > 0.98); // breathing, in work.css
  };
}

/* ---- Last ---- */

const RUNNER = 128; // a runner's height, in the poster's units (1/700 of its height)
const STRIDE = RUNNER * 1.5; // ground covered by one left step + one right step
const LANE = 86;
const PACK = 11;
const PACK_LENGTH = 860;

// One leg through a full stride: [when, thigh angle, knee bend], in radians.
const LEG = [
  [0, 0.45, 0.25], // foot lands
  [0.15, 0.1, 0.55], // weight on it
  [0.32, -0.55, 0.2], // pushes off
  [0.48, -0.2, 1.7], // heel kicks up
  [0.66, 0.85, 1.75], // knee drives forward
  [0.84, 0.85, 0.7], // reaches
  [1, 0.45, 0.25],
];

function legAt(phase) {
  const t = ((phase % 1) + 1) % 1;
  const k = LEG.findIndex(([when]) => when > t);
  const [a, b] = [LEG[k - 1], LEG[k]];
  const s = (1 - Math.cos(((t - a[0]) / (b[0] - a[0])) * Math.PI)) / 2;
  return [mix(a[1], b[1], s), mix(a[2], b[2], s)];
}

const reach = ([x, y], length, angle) => [x + Math.sin(angle) * length, y - Math.cos(angle) * length];

/**
 * A runner from the side, 1 unit tall, feet at 0,0, facing right: the joints of each limb.
 * cheer: 0 = arms pumping, 1 = both arms in the air.
 */
function poseAt(phase, cheer) {
  const hip = [0, 0.53];
  const neck = [0.06, 0.82];
  const limbs = [0, 0.5].map((offset, i) => {
    const [thigh, knee] = legAt(phase + offset);
    const kneeAt = reach(hip, 0.25, thigh);
    const ankle = reach(kneeAt, 0.25, thigh - knee);
    const swing = -0.75 * Math.cos((phase + offset - 0.75) * Math.PI * 2);
    const up = i ? 3.62 : 2.62; // straight up is 3.14
    const shoulder = [neck[0], neck[1] - 0.05];
    const elbow = reach(shoulder, 0.17, mix(swing, up, cheer));
    return {
      leg: [hip, kneeAt, ankle, reach(ankle, 0.08, thigh - knee + 1.4)],
      arm: [shoulder, elbow, reach(elbow, 0.17, mix(swing + 1.55, up, cheer))],
    };
  });
  return { hip, neck, limbs };
}

function race(poster) {
  const canvas = poster.querySelector(".runners");
  const track = poster.querySelector(".track");
  const finish = poster.querySelector(".track-finish");
  const ctx = canvas.getContext("2d");
  const shade = document.createElement("canvas").getContext("2d");

  // Each runner in the pack keeps their place, spread out so nobody overlaps.
  const pack = Array.from({ length: PACK }, (_, i) => ({
    back: (i / (PACK - 1)) * PACK_LENGTH,
    lane: (i * 2 + (i % 2)) % 5,
    phase: (i * 0.37) % 1,
  }));

  const limb = (c, points, width) => {
    c.lineWidth = width;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  const blob = (c, color, x, y, rx, ry = rx) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
  };

  /** The runner's shadow: the side view, laid flat on the ground away from the sun. */
  function drawShadow({ x, y, phase, cheer = 0 }) {
    const { hip, neck, limbs } = poseAt(phase, cheer);
    shade.save();
    shade.translate(x, y);
    shade.transform(RUNNER, 0, RUNNER * 0.36, RUNNER * -1.34, 0, 0);
    for (const { leg, arm } of limbs) {
      limb(shade, leg.slice(0, 2), 0.115);
      limb(shade, leg.slice(1), 0.08);
      limb(shade, arm, 0.062);
    }
    limb(shade, [hip, [neck[0], neck[1] - 0.06]], 0.17);
    blob(shade, "#000", neck[0] + 0.025, neck[1] + 0.105, 0.078);
    shade.restore();
  }

  /** The runner from above: mostly shoulders and head, with the limbs swinging past. */
  function drawBody({ x, y, phase, cheer = 0, shirt }) {
    const { limbs } = poseAt(phase, cheer);
    const skin = "#4a1509";
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(RUNNER, RUNNER);
    ctx.strokeStyle = skin;
    limbs.forEach(({ leg }, i) => limb(ctx, leg.map(([px]) => [px * 0.72, (i ? 1 : -1) * 0.06]), 0.075));
    limbs.forEach(({ arm }, i) => {
      const side = i ? 1 : -1;
      const out = [0.15, mix(0.2, 0.27, cheer), mix(0.13, 0.36, cheer)];
      limb(ctx, arm.map(([px], j) => [px * 0.9, side * out[j]]), 0.058);
    });
    blob(ctx, skin, -0.05, 0, 0.085, 0.11); // shorts
    blob(ctx, shirt, 0.025, 0, 0.078, 0.185);
    blob(ctx, skin, 0.135, 0, 0.074); // leaning forward, so the head leads
    ctx.restore();
  }

  poster.classList.add("is-running"); // the name on the ground stays faint until the end

  return (progress) => {
    const { width, height } = poster.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const u = track.offsetHeight / (LANE * 5);
    for (const c of [ctx, shade]) {
      const [w, h] = [Math.round(width * dpr), Math.round(height * dpr)];
      if (c.canvas.width !== w || c.canvas.height !== h) Object.assign(c.canvas, { width: w, height: h });
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, h);
      c.setTransform(u * dpr, 0, 0, u * dpr, 0, 0);
      c.lineCap = c.lineJoin = "round";
    }

    const end = width / u;
    const line = finish.offsetLeft / u;
    const laneY = (n) => track.offsetTop / u + (n + 0.6) * LANE;

    const front = mapRange(0, 0.6, line + 60, end + PACK_LENGTH + 60, progress);
    const runners = pack.map(({ back, lane, phase }) => ({
      x: front - back,
      y: laneY(lane),
      phase: phase + (front - back) / STRIDE,
      shirt: "#1d0a06",
    }));
    const at = mapRange(0.08, 1, -140, line + 52, Math.max(progress, 0.08));
    runners.push({ x: at, y: laneY(2), phase: 0.6 + (at - line) / STRIDE, cheer: smooth(clamp(0, 1, (progress - 0.86) / 0.14)), shirt: "#fff" });

    const seen = runners.filter(({ x }) => x > -200 && x < end + 60);
    seen.forEach(drawShadow);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.5; // drawn as one sheet, so crossing limbs don't darken twice
    ctx.drawImage(shade.canvas, 0, 0);
    ctx.restore();
    seen.forEach(drawBody);

    poster.classList.toggle("is-finished", progress > 0.9);
  };
}
