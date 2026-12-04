"use client";

import { useEffect, useRef, useState } from "react";

/** Width / height of an element, kept up to date as it resizes. Starts at `fallback`. */
export function useAspect<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [aspect, setAspect] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setAspect(width / height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, aspect] as const;
}
