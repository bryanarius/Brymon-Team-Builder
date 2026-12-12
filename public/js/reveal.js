"use strict";

/*
 * Scroll reveal: [data-reveal] blocks fade up as they scroll into view.
 * Used by the landing and About pages; any page can opt in with the
 * attribute.
 *
 * The hiding CSS (base.css) only applies once this runs, through the
 * js-reveal class on <html>, so without JavaScript everything is simply
 * visible.
 */

(() => {
  const blocks = document.querySelectorAll("[data-reveal]");

  if (blocks.length === 0 || !("IntersectionObserver" in window)) {
    return;
  }

  document.documentElement.classList.add("js-reveal");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.25 },
  );

  blocks.forEach((block) => observer.observe(block));
})();
