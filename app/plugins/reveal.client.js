export default defineNuxtPlugin(() => {
  if (typeof window === "undefined") return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const delay = el.dataset.delay ? Number(el.dataset.delay) : 0;
        el.style.setProperty("--rv-delay", `${delay}ms`);
        el.classList.add("reveal-in");
        el.classList.remove("reveal-init");
        io.unobserve(el);
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
  );

  const scan = () => {
    document.querySelectorAll(".reveal:not(.reveal-in):not(.reveal-init)").forEach((el) => {
      el.classList.add("reveal-init");
      io.observe(el);
    });
  };

  let queued = false;
  const queueScan = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scan();
    });
  };

  requestAnimationFrame(scan);
  window.addEventListener("nuxt:page:finish", queueScan);
  new MutationObserver(queueScan).observe(document.body, { childList: true, subtree: true });
});
