// Norms we break: the lights go out while the section is on screen, and scrolling
// draws the red pen through each norm. Once a norm is crossed out, our answer
// rises under it. Scroll back up and it all rewinds.

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

/** @param {{ still?: boolean }} options  still: reduced motion, every norm shows as already answered */
export function initNorms({ still = false } = {}) {
  ScrollTrigger.create({
    trigger: ".norms",
    start: "top 60%",
    end: "bottom 60%",
    toggleClass: { targets: "#main", className: "is-dark" },
  });
  if (still) return;

  gsap.utils.toArray(".norm").forEach((norm) => {
    const said = norm.querySelector("del");
    const answer = SplitText.create(norm.querySelector("ins"), { type: "chars" });
    const rise = gsap.from(answer.chars, {
      yPercent: 125,
      duration: 0.8,
      ease: "power4.out",
      stagger: 0.022,
      paused: true,
    });

    said.style.setProperty("--cut", 0);
    ScrollTrigger.create({
      trigger: norm,
      start: "top 68%",
      end: "top 44%",
      onUpdate({ progress }) {
        said.style.setProperty("--cut", progress.toFixed(4));
        if (progress > 0.88) rise.timeScale(1).play();
        else rise.timeScale(1.6).reverse();
      },
    });
  });
}
