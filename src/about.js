// About: the statement rises into view (as does the one that opens each later
// section), then "Agency services" holds the screen while the records change,
// one per service, as you scroll.
//
// The holding itself is plain CSS (position: sticky in about.css), so nothing
// ever fights the scroll. This file turns scroll distance into one number,
// `pos.at` (0 = first record on top, 1 = second, 1.5 = halfway to the third),
// and render() draws that number.

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const HOLD = 0.4; // steps of scroll before the first record leaves (the last one gets the other 0.6)
const PILE = 34; // each waiting sleeve sits this far below the one above it, % of its size
const TILT = [0, 3.5, -2.5]; // degrees a sleeve leans while it waits its turn
const OUT = 60; // how far a record comes out, % of its width: its centre just clears the sleeve
const ROLL = -160; // degrees it rolls on the way

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = gsap.parseEase("power2.inOut");
/** How far t has got through the stretch from a to b, eased (0 → 1). */
const through = (t, a, b) => smooth(clamp01((t - a) / (b - a)));

/** @param {{ still?: boolean }} options  still: reduced motion, leave everything laid out as it is */
export function initAbout({ still = false } = {}) {
  if (still) return;
  gsap.utils.toArray(".lead").forEach(revealLead);
  runServices();
}

function revealLead(lead) {
  const texts = [...lead.children];
  gsap.set(texts, { autoAlpha: 0 });

  ScrollTrigger.create({
    trigger: lead,
    start: "top 84%",
    once: true,
    onEnter() {
      // SplitText cuts a line at every <br>, even one that's hidden on small screens.
      const html = texts.map((text) => text.innerHTML);
      lead.querySelectorAll("br").forEach((br) => br.getClientRects().length || br.remove());

      const split = SplitText.create(texts, { type: "lines", mask: "lines", linesClass: "line" });
      gsap.set(texts, { autoAlpha: 1 });
      gsap.from(split.lines, {
        yPercent: 115,
        duration: 1,
        stagger: 0.09,
        ease: "power3.out",
        onComplete() {
          split.revert();
          texts.forEach((text, i) => (text.innerHTML = html[i]));
        },
      });
    },
  });
}

function runServices() {
  const section = document.querySelector(".services");
  const pile = section.querySelector(".records");
  const services = gsap.utils.toArray(".service", section);
  const records = gsap.utils.toArray(".record", section).map((el, i) => {
    el.style.setProperty("--i", i);
    return {
      el,
      vinyl: el.querySelector(".vinyl"),
      roll: el.querySelector(".vinyl-roll"),
      tilt: TILT[i % TILT.length],
    };
  });
  const last = records.length - 1;

  section.style.setProperty("--steps", records.length);
  section.classList.add("is-live");

  const pos = { at: 0 };
  const arrival = { at: 0 }; // 0 → 1 once, when the section takes the screen: the first record rolls out
  let here = false;
  let active = null;
  let exit = 160; // how far up a finished sleeve goes, % of its size
  const stacked = window.matchMedia("(max-width: 899px)"); // words above the records (about.css)

  function render() {
    const k = Math.min(Math.floor(pos.at), last);
    const t = pos.at - k; // 0 → 1 on the way from record k to the next one

    // Three beats, slightly overlapped: the record rolls back in, the pile
    // moves up by one, the next record rolls out.
    const rollIn = through(t, 0, 0.4);
    const lifted = k + through(t, 0.2, 0.82);
    const rollOut = through(t, 0.6, 1);

    records.forEach(({ el, vinyl, roll, tilt }, i) => {
      const place = i - lifted; // 0 = on top, 1 = next in the pile, -1 = gone
      const y = place < 0 ? place * exit : place * PILE;
      const lean = place < 0 ? place * 7 : Math.min(place, 1) * tilt;
      el.style.transform = `translate3d(0, ${y}%, 0) rotate(${lean}deg)`;
      el.style.visibility = place <= -1 ? "hidden" : "visible";
      el.style.opacity = stacked.matches ? clamp01(1 + place * 1.25) : 1;

      let out = i === k ? 1 - rollIn : i === k + 1 ? rollOut : 0;
      if (i === 0) out *= arrival.at;
      vinyl.style.transform = `translate3d(${-OUT * out}%, 0, 0)`;
      roll.style.transform = `rotate(${ROLL * out}deg)`;
    });

    setActive(here ? Math.round(pos.at) : -1);
  }

  /** Opens one service's write-up and starts its record; -1 closes them all. */
  function setActive(index) {
    if (index === active) return;
    active = index;
    services.forEach((el, i) => el.classList.toggle("is-active", i === index));
    records.forEach(({ el }, i) => el.classList.toggle("is-playing", i === index));
  }

  function measure() {
    // Off the top of the screen; on small screens the words are up there, so it
    // lifts a little and fades instead of crossing them.
    const size = pile.offsetHeight;
    exit = stacked.matches ? 45 : ((pile.offsetTop + size) / size) * 100 + 25;
    render();
  }

  // ---- scroll → position. Stop part-way and it settles on the nearest record ----
  const follow = gsap.quickTo(pos, "at", { duration: 0.5, ease: "power3", onUpdate: render });
  let idle = 0;

  ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: "bottom bottom",
    onRefresh: measure,
    onUpdate({ progress }) {
      const at = gsap.utils.clamp(0, last, progress * records.length - HOLD);
      follow(at);
      clearTimeout(idle);
      idle = setTimeout(() => follow(Math.round(at)), 160);
    },
  });

  // ---- the section takes the screen: the first record rolls out, its write-up drops down ----
  function arrive(on) {
    here = on;
    gsap.to(arrival, {
      at: on ? 1 : 0,
      duration: on ? 1.1 : 0.5,
      ease: "power2.inOut",
      overwrite: true,
      onUpdate: render,
    });
    render();
  }
  ScrollTrigger.create({
    trigger: section,
    start: "top 8%",
    onEnter: () => arrive(true),
    onLeaveBack: () => arrive(false),
  });

  measure();
  if (import.meta.env.DEV) window.__rbAbout = { pos, render, follow }; // for layout checks
}
