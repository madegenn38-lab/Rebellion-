// Get in our circle. The lights go out and the hero's tyre rolls in from the left, seen
// side-on and one tile short; its light picks the words out of the dark. The gap is yours:
// send your email and your tile fills it, the wheel can turn, and the light takes the screen.
//
// To start collecting addresses, put your newsletter or form service's address in the
// form's action (index.html). Until then nothing is saved: on your own machine the form
// plays the whole thing anyway, and on the live site it says sign-ups aren't open yet.

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const TURN_SECONDS = 60; // one full turn, once you're in
const SWAY = 1.5; // degrees it rocks either way while it waits
const EMAIL = /^\S+@\S+\.\S{2,}$/;

/**
 * @param {{ still?: boolean, lenis?: import("lenis").default | null }} options
 *   still: reduced motion, the wheel is already there; lenis: the page's smooth scroll
 */
export function initCircle({ still = false, lenis = null } = {}) {
  const main = document.getElementById("main");
  const section = document.querySelector(".circle");
  const [stage, light, ring, gap, you, copy, form, note, done] = [
    ".circle-stage",
    ".wheel-light",
    ".wheel-ring",
    ".wheel-gap",
    ".wheel-you",
    ".circle-copy",
    ".circle-form",
    ".circle-note",
    ".circle-done",
  ].map((name) => section.querySelector(name));
  const { email, enter } = form.elements;
  let joined = false;

  // ---- lights out, as for the norms; once you're in they stay on ----
  ScrollTrigger.create({
    trigger: section,
    start: "top 60%",
    onToggle: ({ isActive }) => joined || main.classList.toggle("is-dark", isActive),
  });

  // ---- the wheel ----
  const wheel = { x: 0, phase: 0, turn: 0, light: 1 };
  let radius = 1;

  function draw() {
    const roll = (wheel.x / radius) * (180 / Math.PI); // it rolls, it doesn't slide
    const at = `translate3d(${wheel.x}px, 0, 0)`;
    light.style.transform = `${at} scale(${wheel.light})`;
    ring.style.transform = `${at} rotate(${roll + wheel.turn + SWAY * Math.sin(wheel.phase)}deg)`;
  }

  // One tile short, it can't get going: it rocks in place, and holds still while you type.
  const sway = gsap.to(wheel, { phase: Math.PI * 2, duration: 4.5, ease: "none", repeat: -1, paused: true, onUpdate: draw });
  let roll = null;

  if (!still) {
    section.classList.add("is-live");
    const follow = gsap.quickTo(wheel, "x", { duration: 0.45, ease: "power2", onUpdate: draw });
    let away = 0; // how far left it starts: just off the screen
    const moveTo = ({ progress }) => {
      if (joined) return;
      follow((progress - 1) * away);
      sway.paused(progress < 0.99);
    };
    roll = ScrollTrigger.create({
      trigger: section,
      start: "top 45%",
      end: "bottom bottom",
      onUpdate: moveTo,
      onRefresh(self) {
        radius = ring.offsetWidth / 2;
        away = section.offsetWidth / 2 + radius * 1.1;
        moveTo(self);
      },
    });
    form.addEventListener("focusin", () => {
      if (roll.progress < 1) lenis.scrollTo(roll.end, { duration: 0.8, force: true }); // they got here before the light
      gsap.to(sway, { timeScale: 0, duration: 0.4, overwrite: true });
    });
    form.addEventListener("focusout", () => gsap.to(sway, { timeScale: 1, duration: 0.8, overwrite: true }));
  }

  // The pictures load a little before they're needed, not when the first one rolls into view.
  ScrollTrigger.create({
    trigger: section,
    start: "top 300%",
    once: true,
    onEnter: () => ring.querySelectorAll("img").forEach((img) => (img.loading = "eager")),
  });

  // Clicked mid-glide, the smooth scroll would carry on past the jump. This stops it at the top.
  section.querySelector(".foot a").addEventListener("click", () => lenis?.scrollTo(0, { immediate: true, force: true }));

  // ---- the form ----
  const usual = note.textContent;
  const spot = gap.textContent;

  function say(words, wrong) {
    note.textContent = words;
    note.classList.toggle("is-wrong", wrong);
    email.setAttribute("aria-invalid", wrong);
  }

  function refuse(words) {
    say(words, true);
    email.focus();
    if (!still) gsap.to(wheel, { keyframes: { turn: [0, -5, 4, -3, 1.5, 0], easeEach: "sine.inOut" }, duration: 0.6, onUpdate: draw });
  }

  form.noValidate = true; // our own words instead of the browser's bubble
  email.addEventListener("input", () => {
    const [letter] = email.value.trim().toUpperCase();
    gap.textContent = letter ?? spot;
    gap.classList.toggle("has-letter", Boolean(letter));
    say(usual, false);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (joined || enter.disabled) return;
    const { wrong, failed, closed } = form.dataset;
    const url = form.getAttribute("action");
    if (!EMAIL.test(email.value.trim())) return refuse(wrong);
    if (!url && !import.meta.env.DEV) return refuse(closed);

    enter.disabled = true;
    try {
      if (url) {
        const reply = await fetch(url, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (!reply.ok) throw new Error(`Sign-up failed: ${reply.status}`);
      } else {
        console.info("Get in our circle: the form has no action yet, so this address wasn't saved.");
      }
      join();
    } catch (error) {
      console.error(error);
      refuse(failed);
    } finally {
      enter.disabled = false;
    }
  });

  // ---- you're in ----
  function join() {
    joined = true;
    you.textContent = gap.textContent;
    done.firstElementChild.hidden = false;
    done.focus({ preventScroll: true });
    section.classList.add("is-joined");
    if (still) {
      main.classList.remove("is-dark");
      return;
    }

    const middle = (el) => el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2;
    const cover = (Math.hypot(stage.offsetWidth, stage.offsetHeight) / light.offsetWidth) * 1.1;
    sway.pause();
    gsap.killTweensOf(wheel);
    const spin = gsap.to(wheel, { turn: 360, duration: TURN_SECONDS, ease: "none", repeat: -1, paused: true, onUpdate: draw });

    gsap
      .timeline()
      // Your tile leaves the arrow and lands in the gap...
      .fromTo(you, { "--fly": `${middle(enter) - middle(gap)}px`, "--grow": 0.25 }, { "--fly": "0px", "--grow": 1, duration: 0.5, ease: "power2.in" })
      .to(wheel, { x: 0, duration: 0.4 }, 0)
      .fromTo(copy, { visibility: "visible", opacity: 1 }, { opacity: 0, duration: 0.4 }, 0.05)
      .set(copy, { visibility: "hidden" })
      // ...the wheel gets going...
      .add(() => {
        gsap.fromTo(spin, { timeScale: 48 }, { timeScale: 1, duration: 3, ease: "expo.out" });
        ScrollTrigger.create({ trigger: section, start: "top bottom", onToggle: ({ isActive }) => spin.paused(!isActive) });
        spin.play();
      }, 0.5)
      // ...and its light takes the whole screen.
      .to(wheel, { light: cover, duration: 1.1, ease: "power3.inOut", onUpdate: draw }, 0.45)
      .add(() => main.classList.remove("is-dark"), 0.9)
      .from(done.querySelectorAll("p > *"), { yPercent: 120, duration: 1, ease: "power4.out", stagger: 0.1 }, 0.85)
      .to(light, { autoAlpha: 0, duration: 0.6 }, 2);
  }
}
