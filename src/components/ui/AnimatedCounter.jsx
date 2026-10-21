import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";

/** Counts up to `value` without re-rendering React on every frame. */
export default function AnimatedCounter({ value, duration = 1.2 }) {
  const ref = useRef(null);
  const from = useRef(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) { el.textContent = value.toLocaleString(); return; }
    const controls = animate(from.current, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => { el.textContent = Math.round(v).toLocaleString(); },
    });
    from.current = value;
    return () => controls.stop();
  }, [value, duration, reduce]);
  return <span ref={ref}>0</span>;
}
