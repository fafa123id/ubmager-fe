const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const markChildren = (el) => {
  let index = 0;
  for (const child of el.children) {
    if (child.dataset.staggered) continue;
    child.dataset.staggered = "1";
    child.classList.add("stagger-item");
    child.style.setProperty("--i", String(Math.min(index, 10)));
    index++;
    if (el.__staggerPlayed) {
      child.style.setProperty("--i", "0");
    }
  }
};

const play = (el) => {
  if (el.__staggerPlayed) return;
  el.__staggerPlayed = true;
  el.classList.add("stagger-play");
};

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive("stagger", {
    getSSRProps() {
      return {};
    },
    mounted(el) {
      if (prefersReducedMotion()) return;
      markChildren(el);

      el.__staggerObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            play(el);
            el.__staggerObserver?.disconnect();
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.01 }
      );
      el.__staggerObserver.observe(el);
    },
    updated(el) {
      if (prefersReducedMotion()) return;
      markChildren(el);
    },
    beforeUnmount(el) {
      el.__staggerObserver?.disconnect();
    },
  });
});
