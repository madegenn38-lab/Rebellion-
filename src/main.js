import Lenis from "lenis";
import { playIntro } from "./intro.js";

const html = document.documentElement;
const reduceMotion = html.classList.contains("intro-reduced");

// Smooth scroll, except for people who asked for reduced motion.
const lenis = reduceMotion ? null : new Lenis({ autoRaf: true });

if (html.classList.contains("intro-play")) {
  // Lenis stays stopped until the intro hands over.
  lenis?.stop();
  playIntro({ onComplete: () => lenis?.start() });
} else {
  // Skipped (seen this session) or reduced motion: the CSS fade already ran.
  document.querySelector(".intro")?.remove();
  document.querySelector(".intro-window")?.remove();
  document.getElementById("main")?.setAttribute("aria-busy", "false");
}
