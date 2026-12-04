"use client";

import { useEffect, useRef, useState } from "react";

const TWEEN_MS = 450;
const easeOutQuint = (t: number) => 1 - (1 - t) ** 5;

/** Tweens a list of numbers towards a target, picking up from wherever it is when the target changes. */
export function useTween(target: readonly number[]): number[] {
  const [value, setValue] = useState<number[]>([...target]);
  const current = useRef<number[]>([...target]);
  const key = target.join(",");
  useEffect(() => {
    const goal = key.split(",").map(Number);
    // Reduced motion: jump straight to the end on the first frame.
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : TWEEN_MS;
    const from = [...current.current];
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      const e = easeOutQuint(t);
      const next = goal.map((g, i) => from[i] + (g - from[i]) * e);
      current.current = next;
      setValue(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [key]);
  return value;
}

