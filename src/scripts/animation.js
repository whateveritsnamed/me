const motion = matchMedia("(prefers-reduced-motion: no-preference)");

function enter(element, delay) {
  if (!motion.matches) return;
  for (const animation of element.getAnimations()) animation.cancel();
  element.animate([
    { opacity: 0, transform: "translateY(-1rem)" },
    { opacity: 1, transform: "none" }
  ], { duration: 680, easing: "cubic-bezier(0.22, 0.8, 0.32, 1)", delay, fill: "backwards" });
}
