import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { initAbout } from "./about.js";
import { initCircle } from "./circle.js";
import { initFaq } from "./faq.js";
import { playIntro } from "./intro.js";
import { initLeads } from "./lead.js";
import { initNorms } from "./norms.js";
import { initRing } from "./ring.js";
import { initWork } from "./work.js";

const html = document.documentElement;
const reduceMotion = html.classList.contains("intro-reduced");
const introPlays = html.classList.contains("intro-play");

// Smooth scroll, except for people who asked for reduced motion.
const lenis = reduceMotion ? null : new Lenis({ autoRaf: true });
lenis?.on("scroll", ScrollTrigger.update);

// The ring waits for the intro (it starts turning as the window opens); otherwise
// it turns straight away. Under reduced motion it never turns (handled in ring.js).
const ring = initRing(document.querySelector(".ring-stage"), { autoplay: !introPlays });

for (const init of [initLeads, initAbout, initNorms, initWork, initFaq, initCircle]) init({ still: reduceMotion, lenis });

if (introPlays) {
  // Lenis stays stopped until the intro hands over.
  lenis?.stop();
  playIntro({
    ring,
    onComplete() {
      lenis?.start();
      ScrollTrigger.refresh();
    },
  });
} else {
  // Reduced motion: the CSS fade already ran.
  document.querySelector(".intro")?.remove();
  document.querySelector(".intro-window")?.remove();
  document.getElementById("main")?.setAttribute("aria-busy", "false");
}
