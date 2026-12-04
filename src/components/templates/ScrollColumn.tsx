"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface ScrollColumnProps {
  className?: string;
  children: React.ReactNode;
}

/** Pixels from the bottom that still count as the end, so rounding never leaves the hint showing. */
const END_SLACK_PX = 8;
/** How far one click on the hint scrolls, as a share of the visible height. */
const HINT_STEP = 0.7;

/** True while the column has more content below what is on screen. */
function useMoreBelow(ref: React.RefObject<HTMLDivElement | null>): [boolean, () => void] {
  const [more, setMore] = useState(false);
  const check = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setMore(el.scrollHeight - el.scrollTop - el.clientHeight > END_SLACK_PX);
  }, [ref]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    check();
    // Content changes height too (a confirmed choice, an artwork preview), not only the window.
    const observer = new ResizeObserver(check);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [ref, check]);
  return [more, check];
}

/**
 * A column that scrolls on its own on desktop. While there is more below,
 * the bottom fades out and a "More below" pill offers to scroll on.
 * On mobile the column does not scroll, so the hint never shows.
 */
export default function ScrollColumn({ className = "", children }: ScrollColumnProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, check] = useMoreBelow(ref);
  const scrollOn = () => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ top: el.clientHeight * HINT_STEP, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div className="relative md:min-h-0">
      <div ref={ref} onScroll={check} className={`t-scroll md:h-full md:overflow-y-auto md:overscroll-contain ${className}`}>
        {children}
      </div>
      <div
        aria-hidden
        data-shown={more}
        className="t-more-fade pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white to-transparent"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        data-shown={more}
        onClick={scrollOn}
        className="t-more-pill absolute bottom-3 left-1/2 inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1D] px-4 py-2 text-[13px] font-medium text-white shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
      >
        More below
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <path d="M6 2v8M2.5 6.5L6 10l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
