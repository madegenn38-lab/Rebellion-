import Lenis from "lenis";
import { playIntro } from "./intro.js";
import { initRing } from "./ring.js";

const html = document.documentElement;
const reduceMotion = html.classList.contains("intro-reduced");
const introPlays = html.classList.contains("intro-play");

// Smooth scroll, except for people who asked for reduced motion.
const lenis = reduceMotion ? null : new Lenis({ autoRaf: true });

// The ring waits for the intro (it starts turning as the window opens); otherwise
// it turns straight away. Under reduced motion it never turns (handled in ring.js).
const ring = initRing(document.querySelector(".ring-stage"), { autoplay: !introPlays });

if (introPlays) {
  // Lenis stays stopped until the intro hands over.
  lenis?.stop();
  playIntro({ ring, onComplete: () => lenis?.start() });
} else {
  // Skipped (seen this session) or reduced motion: the CSS fade already ran.
  document.querySelector(".intro")?.remove();
  document.querySelector(".intro-window")?.remove();
  document.getElementById("main")?.setAttribute("aria-busy", "false");
}
