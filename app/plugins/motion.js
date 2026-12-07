const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const KEYFRAMES = [
  { opacity: 0, transform: "translateY(12px) scale(0.985)" },
  { opacity: 1, transform: "none" },
];
const STEP_MS = 45;
const MAX_STEPS = 10;

const prepareChildren = (el) => {
  let index = 0;
  for (const child of el.children) {
    if (child.__staggerPrepared) continue;
    child.__staggerPrepared = true;

    const animation = child.animate(KEYFRAMES, {
      duration: 550,
      delay: el.__staggerPlayed ? 0 : Math.min(index, MAX_STEPS) * STEP_MS,
      easing: "cubic-bezier(.22,1,.36,1)",
      fill: "backwards",
    });
    index++;

    if (!el.__staggerPlayed) {
      animation.pause();
      el.__staggerPending.push(animation);
    }
  }
};

const play = (el) => {
  if (el.__staggerPlayed) return;
  el.__staggerPlayed = true;
  el.__staggerPending.forEach((animation) => animation.play());
  el.__staggerPending = [];
};

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive("stagger", {
    getSSRProps() {
      return {};
    },
    mounted(el) {
      if (prefersReducedMotion() || typeof el.animate !== "function") return;
      el.__staggerPending = [];
      prepareChildren(el);

      el.__staggerObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            play(el);
            el.__staggerObserver?.disconnect();
          }
        },
        { threshold: 0.01 }
      );
      el.__staggerObserver.observe(el);
    },
    updated(el) {
      if (!el.__staggerPending) return;
      prepareChildren(el);
    },
    beforeUnmount(el) {
      el.__staggerObserver?.disconnect();
      el.__staggerPending?.forEach((animation) => animation.cancel());
    },
  });
});
