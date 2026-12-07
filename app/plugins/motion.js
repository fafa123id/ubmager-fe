const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const MODES = {
  full: {
    keyframes: [
      { opacity: 0, transform: "translateY(12px) scale(0.985)" },
      { opacity: 1, transform: "none" },
    ],
    duration: 550,
    step: 45,
    maxSteps: 10,
  },
  quick: {
    keyframes: [
      { opacity: 0, transform: "translateY(6px)" },
      { opacity: 1, transform: "none" },
    ],
    duration: 320,
    step: 22,
    maxSteps: 8,
  },
};

const prepareChildren = (el) => {
  const mode = el.__staggerMode;
  let index = 0;
  for (const child of el.children) {
    if (child.__staggerPrepared) continue;
    child.__staggerPrepared = true;

    const animation = child.animate(mode.keyframes, {
      duration: mode.duration,
      delay: el.__staggerPlayed ? 0 : Math.min(index, mode.maxSteps) * mode.step,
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
    mounted(el, binding) {
      if (prefersReducedMotion() || typeof el.animate !== "function") return;
      el.__staggerMode = MODES[binding.value] || MODES.full;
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
