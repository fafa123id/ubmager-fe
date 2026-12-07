const findCartTarget = () => {
  const targets = [...document.querySelectorAll("[data-cart-target]")];
  return targets.find((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
};

const curvePoints = (from, to, steps = 14) => {
  const lift = Math.max(120, Math.abs(to.y - from.y) * 0.45);
  const control = {
    x: from.x + (to.x - from.x) * 0.35,
    y: Math.min(from.y, to.y) - lift,
  };
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const inv = 1 - t;
    return {
      t,
      x: inv * inv * from.x + 2 * inv * t * control.x + t * t * to.x,
      y: inv * inv * from.y + 2 * inv * t * control.y + t * t * to.y,
    };
  });
};

export const useFlyToCart = () => {
  const bump = useState("cart_bump", () => 0);

  const catchInCart = () => {
    bump.value++;
  };

  const fly = (sourceEl, imageUrl = null) =>
    new Promise((resolve) => {
      if (typeof window === "undefined") return resolve();

      const target = findCartTarget();
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!sourceEl || !target || reduced) {
        catchInCart();
        return resolve();
      }

      const src = sourceEl.getBoundingClientRect();
      const dst = target.getBoundingClientRect();
      const size = Math.min(Math.max(Math.min(src.width, src.height), 56), 140);

      const ghost = document.createElement("div");
      ghost.setAttribute("aria-hidden", "true");
      Object.assign(ghost.style, {
        position: "fixed",
        left: "0px",
        top: "0px",
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "18px",
        zIndex: "9999",
        pointerEvents: "none",
        overflow: "hidden",
        boxShadow: "0 18px 40px -12px rgba(56,189,248,.55), 0 0 0 1px rgba(255,255,255,.18)",
        background: "linear-gradient(135deg,#0ea5e9,#4f46e5)",
        willChange: "transform, opacity, border-radius",
      });

      const image = imageUrl || sourceEl.querySelector?.("img")?.currentSrc || sourceEl.currentSrc;
      if (image) {
        const img = document.createElement("img");
        img.src = image;
        Object.assign(img.style, { width: "100%", height: "100%", objectFit: "cover" });
        ghost.appendChild(img);
      }
      document.body.appendChild(ghost);

      const from = { x: src.left + src.width / 2 - size / 2, y: src.top + src.height / 2 - size / 2 };
      const to = { x: dst.left + dst.width / 2 - size / 2, y: dst.top + dst.height / 2 - size / 2 };

      const keyframes = curvePoints(from, to).map(({ t, x, y }) => ({
        transform: `translate(${x}px, ${y}px) scale(${1 - t * 0.82}) rotate(${t * -14}deg)`,
        borderRadius: `${18 + t * 40}px`,
        opacity: t > 0.9 ? 0.4 : 1,
        offset: t,
      }));
      keyframes[0].transform = `translate(${from.x}px, ${from.y}px) scale(0.92)`;

      const animation = ghost.animate(keyframes, {
        duration: 780,
        easing: "cubic-bezier(.55,.06,.35,1)",
        fill: "forwards",
      });

      animation.onfinish = () => {
        ghost.remove();
        catchInCart();
        resolve();
      };
    });

  return { fly, bump, catchInCart };
};
