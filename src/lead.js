// The statement that opens each section: its lines rise into view every time you
// scroll down to it. Go back up past it and it's ready to play again.

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Calls play() when el scrolls up into view (start, as in ScrollTrigger). Once el is back below
 * the screen, where nobody sees it change, calls rewind(), so that it can play again.
 */
export function everyTime(el, start, play, rewind) {
  let played = false;
  ScrollTrigger.create({
    trigger: el,
    start,
    onEnter() {
      if (!played) play();
      played = true;
    },
  });
  ScrollTrigger.create({
    trigger: el,
    start: "top bottom",
    onLeaveBack() {
      if (played) rewind();
      played = false;
    },
  });
}

/** @param {{ still?: boolean }} options  still: reduced motion, the statements are just there */
export function initLeads({ still = false } = {}) {
  if (still) return;

  gsap.utils.toArray(".lead").forEach((lead) => {
    const texts = [...lead.children];
    const html = texts.map((text) => text.innerHTML);
    let split = null;
    let rise = null;

    /** Back to the plain text, as it was before it was cut into lines. */
    function tidy() {
      rise?.kill();
      split?.revert();
      if (split) texts.forEach((text, i) => (text.innerHTML = html[i]));
      split = null;
    }

    function rewind() {
      tidy();
      gsap.set(texts, { autoAlpha: 0 });
    }

    function play() {
      // SplitText cuts a line at every <br>, even one that's hidden on small screens.
      lead.querySelectorAll("br").forEach((br) => br.getClientRects().length || br.remove());

      split = SplitText.create(texts, { type: "lines", mask: "lines", linesClass: "line" });
      gsap.set(texts, { autoAlpha: 1 });
      rise = gsap.from(split.lines, {
        yPercent: 115,
        duration: 1,
        stagger: 0.09,
        ease: "power3.out",
        onComplete: tidy,
      });
    }

    rewind();
    everyTime(lead, "top 84%", play, rewind);
  });
}
