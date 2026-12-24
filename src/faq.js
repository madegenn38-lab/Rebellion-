// FAQs: one answer open at a time. Open a question and its "?" straightens up into a "!".
//
// The mark is drawn, not typed: a bent wire over a dot, traced from Roboto Mono Bold so
// it sits exactly where the real "?" would. Unbending the wire is what makes the "!".

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { everyTime } from "./lead.js";

gsap.registerPlugin(ScrollTrigger);

const { interpolate: mix } = gsap.utils;

// Which way the "?" points at even steps from its foot to its tip, in degrees (90 = straight up).
const bendAt = mix([85, 66, 31, 67, 112, 162, 186, 220, 275]);
const STEPS = 32;

/** @param {{ still?: boolean }} options  still: reduced motion, answers open and close at once */
export function initFaq({ still = false } = {}) {
  const section = document.querySelector(".faq");
  const list = section.querySelector(".faq-list");
  let current = null;
  let settled = 0;

  const asks = gsap.utils.toArray(".ask", list).map((el, i) => {
    const button = el.querySelector("button");
    const draw = drawMark(el.querySelector(".mark"));
    const mark = { straight: 0 };
    const bend = (straight, vars) =>
      gsap.to(mark, { straight, overwrite: true, onUpdate: () => draw(mark.straight), ...vars, ...(still && { duration: 0 }) });

    el.style.setProperty("--i", i);
    button.addEventListener("click", () => show(current === i ? null : i));

    // A question you're pointing at perks up a little.
    const perk = (on) => () => current === i || bend(on ? 0.13 : 0, { duration: 0.35, ease: "power2.out" });
    button.addEventListener("pointerenter", perk(true));
    button.addEventListener("pointerleave", perk(false));

    return (open) => {
      if (el.classList.toggle("is-open", open) || button.ariaExpanded === "true") {
        bend(open ? 1 : 0, open ? { duration: 1.1, ease: "elastic.out(1, 0.55)" } : { duration: 0.45, ease: "power2.inOut" });
      }
      button.ariaExpanded = open;
    };
  });

  /** Opens one question and closes the rest; null closes them all. */
  function show(index) {
    current = index;
    asks.forEach((set, i) => set(i === index));
    // The page got longer or shorter: once it has settled, the section below measures up again.
    clearTimeout(settled);
    settled = setTimeout(() => ScrollTrigger.refresh(true), 700);
  }

  section.classList.add("is-live");
  if (still) {
    list.classList.add("is-in");
    show(0);
    return;
  }

  // The questions rise into view, then the first one opens itself to show what they do.
  let first = null;
  show(null);
  everyTime(
    list,
    "top 80%",
    () => {
      list.classList.add("is-in");
      first = gsap.delayedCall(0.9, () => current === null && show(0));
    },
    () => {
      first.kill();
      list.classList.remove("is-in");
      show(null);
    },
  );
}

/** Lays the drawn mark over the typed "?". Returns draw(straight): 0 = "?", 1 = "!". */
function drawMark(mark) {
  mark.insertAdjacentHTML(
    "beforeend",
    `<svg viewBox="0 -950 600 1000" aria-hidden="true"><path /><ellipse cx="302" cy="-69" rx="79" ry="75" /></svg>`,
  );
  const wire = mark.querySelector("path");

  function draw(straight) {
    const step = mix(861, 462, straight) / STEPS; // the "!" is shorter than the "?" is long
    let x = mix(297, 300, straight);
    let y = mix(210, 249, straight);
    let d = `M${x} ${-y}`;
    for (let i = 0; i < STEPS; i++) {
      const angle = 90 + (bendAt((i + 0.5) / STEPS) - 90) * (1 - straight);
      x += Math.cos((angle * Math.PI) / 180) * step;
      y += Math.sin((angle * Math.PI) / 180) * step;
      d += `L${x.toFixed(1)} ${(-y).toFixed(1)}`;
    }
    wire.setAttribute("d", d);
    wire.style.strokeWidth = mix(126, 140, straight);
  }

  draw(0);
  return draw;
}
