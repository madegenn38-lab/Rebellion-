// Concept projects: a stack of cards. Each card holds the screen while its scene
// plays; then the next one rises over it and pushes it back.
//   p.m.   the cup's shadow swings round, like a sundial, and lands on the name
//   yawn   the duvet comes up and tucks the card in
//   Last   the pack is long gone when the last runner reaches the finish line
// A scene is a function that takes the poster and returns draw(progress), 0 to 1.
//
// The holding is plain CSS (position: sticky in work.css), as in the services.

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const { clamp, interpolate: mix, mapRange, wrap } = gsap.utils;
const smooth = gsap.parseEase("sine.inOut");
const settle = gsap.parseEase("sine.out");

/** @param {{ still?: boolean }} options  still: reduced motion, no stack, every scene shows its last frame */
export function initWork({ still = false } = {}) {
  const work = document.querySelector(".work");
  const scenes = { ".poster--pm": sundial, ".poster--yawn": bedtime, ".poster--last": race };

  // The posters' own fonts: fetched once the page has loaded, ready before anyone gets this far.
  const fonts = ['italic 1em "Instrument Serif"', '500 1em "Unbounded"', 'italic 800 1em "Barlow Condensed"'];
  window.addEventListener("load", () => fonts.forEach((font) => document.fonts.load(font)), { once: true });

  const concepts = Object.entries(scenes).map(([selector, scene]) => {
    const poster = work.querySelector(selector);
    const slot = poster.closest(".concept");
    const draw = scene(poster);
    const pos = { at: still ? 1 : 0 };

    // Nothing is drawn until the card is about to come into view.
    let near = false;
    const show = () => near && draw(pos.at);
    ScrollTrigger.create({
      trigger: slot,
      start: "top 150%",
      end: "bottom -50%",
      onToggle({ isActive }) {
        near = isActive;
        show();
      },
      onRefresh: show, // its size may have changed
    });

    const follow = still ? null : gsap.quickTo(pos, "at", { duration: 0.35, ease: "power2", onUpdate: show });
    return { slot, poster, follow, card: slot.querySelector(".concept-card") };
  });
  if (still) return;

  // Too short for a whole card (a phone on its side): the cards scroll by instead. An upright phone
  // always gets the stack, whatever its height, or it would switch as the browser's bars come and go.
  const screens = {
    fits: "(min-height: 560px), (orientation: portrait)",
    short: "(max-height: 559.98px) and (orientation: landscape)",
  };
  gsap.matchMedia().add(screens, ({ conditions: { fits } }) => {
    work.classList.toggle("is-live", fits);
    if (fits) stack(work, concepts);
    else concepts.forEach(({ poster, follow }) => play(follow, { trigger: poster, start: "top 62%", end: "center 47%" }));
    return () => concepts.forEach(({ card }) => setDepth(card, 0));
  });
}

/** Ties a poster's scene to a stretch of scroll. */
function play(follow, stretch) {
  ScrollTrigger.create({ ...stretch, onUpdate: ({ progress }) => follow(progress) });
}

function stack(work, concepts) {
  const px = (el, property, pseudo) => parseFloat(getComputedStyle(el, pseudo)[property]);
  const top = () => px(concepts[0].slot, "top"); // where a card stops and holds
  const hold = () => px(work.querySelector(".concepts"), "height", "::after");
  const risen = concepts.map(() => 0);

  concepts.forEach(({ slot, follow }, i) => {
    // The scene starts when the card is half way up and ends well inside its hold.
    play(follow, {
      trigger: slot,
      start: "top 50%",
      end: () => `+=${window.innerHeight * 0.5 - top() + hold() * 0.7}`,
    });

    if (i === 0) return;
    // As this card rises, every card before it goes one step further back.
    const rise = ({ progress }) => {
      risen[i] = settle(progress);
      concepts.slice(0, i).forEach(({ card }, k) => {
        const inFront = risen.slice(k + 1);
        setDepth(card, inFront.reduce((sum, r) => sum + r, 0));
      });
    };
    ScrollTrigger.create({
      trigger: slot,
      start: "top bottom",
      end: () => `top ${top()}px`,
      onUpdate: rise,
      onRefresh: rise,
    });
  });
}

/** depth: how many cards are in front of this one, 0.5 = the next one is half way up. */
function setDepth(card, depth) {
  card.style.setProperty("--depth", depth.toFixed(4));
  card.classList.toggle("is-covered", depth > 0.99);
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
    const length = reach * mix(0.42, 1, clamp(0, 1, Math.abs(angle) / 30));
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

const RUNNER = 128; // a runner's height, in the poster's units (--u in work.css)
const STRIDE = RUNNER * 1.5; // ground covered by one left step + one right step
const LANE = 86;
const PACK = 11;
const PACK_LENGTH = 860;
const FRAMES = 24; // pictures that make up one stride of the pack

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
  const t = wrap(0, 1, phase);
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
function drawShadow(c, { x, y, phase, cheer = 0 }) {
  const { hip, neck, limbs } = poseAt(phase, cheer);
  c.save();
  c.translate(x, y);
  c.transform(RUNNER, 0, RUNNER * 0.36, RUNNER * -1.34, 0, 0);
  c.strokeStyle = "#000";
  for (const { leg, arm } of limbs) {
    limb(c, leg.slice(0, 2), 0.115);
    limb(c, leg.slice(1), 0.08);
    limb(c, arm, 0.062);
  }
  limb(c, [hip, [neck[0], neck[1] - 0.06]], 0.17);
  blob(c, "#000", neck[0] + 0.025, neck[1] + 0.105, 0.078);
  c.restore();
}

/** The runner from above: mostly shoulders and head, with the limbs swinging past. */
function drawBody(c, { x, y, phase, cheer = 0, shirt = "#1d0a06" }) {
  const { limbs } = poseAt(phase, cheer);
  const skin = "#4a1509";
  c.save();
  c.translate(x, y);
  c.scale(RUNNER, RUNNER);
  c.strokeStyle = skin;
  limbs.forEach(({ leg }, i) => limb(c, leg.map(([px]) => [px * 0.72, (i ? 1 : -1) * 0.06]), 0.075));
  limbs.forEach(({ arm }, i) => {
    const side = i ? 1 : -1;
    const out = [0.15, mix(0.2, 0.27, cheer), mix(0.13, 0.36, cheer)];
    limb(c, arm.map(([px], j) => [px * 0.9, side * out[j]]), 0.058);
  });
  blob(c, skin, -0.05, 0, 0.085, 0.11); // shorts
  blob(c, shirt, 0.025, 0, 0.078, 0.185);
  blob(c, skin, 0.135, 0, 0.074); // leaning forward, so the head leads
  c.restore();
}

/**
 * Drawing a whole pack limb by limb is too slow to do on every frame. This keeps one stride as
 * a sheet of FRAMES small pictures, each drawn the first time it's needed, and stamps those.
 * box: the area one picture covers, [left, top, width, height] in units, with the feet at 0,0.
 */
function filmStride(drawRunner, [left, top, width, height], scale) {
  const COLUMNS = 6;
  const sheet = document.createElement("canvas").getContext("2d");
  const [w, h] = [Math.ceil(width * scale), Math.ceil(height * scale)];
  Object.assign(sheet.canvas, { width: w * COLUMNS, height: h * Math.ceil(FRAMES / COLUMNS) });
  sheet.lineCap = sheet.lineJoin = "round";
  const drawn = [];

  return (c, { x, y, phase }) => {
    const frame = Math.floor(wrap(0, 1, phase) * FRAMES);
    const [sx, sy] = [(frame % COLUMNS) * w, Math.floor(frame / COLUMNS) * h];
    if (!drawn[frame]) {
      drawn[frame] = true;
      sheet.setTransform(scale, 0, 0, scale, sx - left * scale, sy - top * scale);
      drawRunner(sheet, { x: 0, y: 0, phase: frame / FRAMES });
    }
    c.drawImage(sheet.canvas, sx, sy, w, h, x + left, y + top, w / scale, h / scale);
  };
}

function race(poster) {
  const track = poster.querySelector(".track");
  const finish = poster.querySelector(".track-finish");
  const ctx = poster.querySelector(".runners").getContext("2d");
  const shade = document.createElement("canvas").getContext("2d");
  let film = {};

  // Each runner in the pack keeps their place, spread out so nobody overlaps. The top lane
  // stays empty: a shadow there would run across the poster's line.
  const pack = Array.from({ length: PACK }, (_, i) => ({
    back: (i / (PACK - 1)) * PACK_LENGTH,
    lane: [1, 3, 2, 4][i % 4],
    phase: (i * 0.37) % 1,
  }));

  poster.classList.add("is-running"); // the name on the ground stays faint until the end

  return (progress) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const u = track.offsetHeight / (LANE * 5);
    const scale = u * dpr;
    for (const c of [ctx, shade]) {
      const [w, h] = [Math.round(poster.offsetWidth * dpr), Math.round(poster.offsetHeight * dpr)];
      if (c.canvas.width !== w || c.canvas.height !== h) Object.assign(c.canvas, { width: w, height: h });
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, h);
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.lineCap = c.lineJoin = "round";
    }
    if (film.scale !== scale) {
      const shadow = filmStride(drawShadow, [-90, -200, 230, 225], scale);
      const body = filmStride(drawBody, [-70, -40, 140, 80], scale);
      film = { scale, shadow, body };
    }

    const end = poster.offsetWidth / u;
    const line = finish.offsetLeft / u;
    const laneY = (n) => track.offsetTop / u + (n + 0.6) * LANE;

    const front = mapRange(0, 0.6, line + 60, end + PACK_LENGTH + 60, progress);
    const others = pack
      .map(({ back, lane, phase }) => ({ x: front - back, y: laneY(lane), phase: phase + (front - back) / STRIDE }))
      .filter(({ x }) => x > -200 && x < end + 60);

    const at = mapRange(0.08, 1, -140, line + 52, Math.max(progress, 0.08));
    const cheer = smooth(clamp(0, 1, (progress - 0.86) / 0.14));
    const last = { x: at, y: laneY(2), phase: 0.6 + (at - line) / STRIDE, cheer, shirt: "#fff" };

    others.forEach((runner) => film.shadow(shade, runner));
    drawShadow(shade, last);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.5; // drawn as one sheet, so crossing limbs don't darken twice
    ctx.drawImage(shade.canvas, 0, 0);
    ctx.restore();
    others.forEach((runner) => film.body(ctx, runner));
    drawBody(ctx, last);

    poster.classList.toggle("is-finished", progress > 0.9);
  };
}
