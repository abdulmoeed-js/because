"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";

const colours = ["#C7B5FF", "#4B2A9C", "#EEE7FF", "#22104A", "#FFD66B"];

/** A short purple confetti burst from the centre of its parent. Decorative only. */
export function Confetti({ pieces = 18, seed = 1 }: { pieces?: number; seed?: number }) {
  const reduce = useReducedMotion();
  // Deterministic pseudo-random spread so renders are pure.
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin((i + 1) * 9301 + seed * 49297 + n * 233) * 10000;
          return x - Math.floor(x);
        };
        const angle = (i / pieces) * Math.PI * 2 + r(1) * 0.5;
        const dist = 70 + r(2) * 90;
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 30,
          rotate: r(3) * 540 - 270,
          size: 6 + Math.round(r(4) * 5),
          round: r(5) > 0.6,
          colour: colours[i % colours.length],
          delay: r(6) * 0.08,
        };
      }),
    [pieces, seed],
  );
  if (reduce) return null;
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute"
          style={{ width: b.size, height: b.size * (b.round ? 1 : 0.5), background: b.colour, borderRadius: b.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 60], opacity: [1, 1, 0], rotate: b.rotate, scale: 1 }}
          transition={{ duration: 1.1, delay: b.delay, ease: "easeOut" }}
        />
      ))}
    </span>
  );
}
