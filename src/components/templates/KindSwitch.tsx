"use client";

import { useEffect, useRef, useState } from "react";
import type { TemplateKind } from "@/lib/templates/types";

export interface KindSwitchProps {
  kind: TemplateKind;
  onChange(kind: TemplateKind): void;
}

/** Digital first: every event has an overlay; prints come only with print packages. */
const KINDS: ReadonlyArray<{ kind: TemplateKind; title: string; sub: string }> = [
  { kind: "digital", title: "Digital", sub: "Overlay · every event" },
  { kind: "print", title: "Print", sub: "Only with print packages" },
];

/** True once the element above the sticky bar has scrolled off the top. */
function useStuck(): [React.RefObject<HTMLDivElement | null>, boolean] {
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [sentinel, stuck];
}

/** The Digital/Print switch. Sticks to the top of the screen so it is always clear which one you're in. */
export function KindSwitch({ kind, onChange }: KindSwitchProps) {
  const [sentinel, stuck] = useStuck();
  const isPrint = kind === "print";
  return (
    <>
      <div ref={sentinel} aria-hidden className="h-px" />
      <div data-stuck={stuck} className="t-kind-bar sticky top-0 z-30 -mx-2 -mt-3 bg-[#F5F5F5] px-2 py-3">
        <div role="radiogroup" aria-label="Template type" className="relative grid grid-cols-2 rounded-2xl bg-white p-1">
          <span
            aria-hidden
            className="t-kind-pill absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-[#1D1D1D]"
            style={{ transform: isPrint ? "translateX(100%)" : "translateX(0)" }}
          />
          {KINDS.map((k) => {
            const active = k.kind === kind;
            return (
              <button
                key={k.kind}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange(k.kind)}
                className={`t-kind-tab press-scale relative flex flex-col items-start rounded-xl px-4 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] sm:px-5 sm:py-3 ${
                  active ? "text-white" : "text-[#1D1D1D]"
                }`}
              >
                <span className="text-[16px] font-medium sm:text-[18px]">{k.title}</span>
                <span className={`text-[12px] sm:text-[13px] ${active ? "text-white/70" : "text-[#888888]"}`}>{k.sub}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

const BANNERS = {
  digital: {
    title: "You're viewing the digital overlay",
    body: "It sits over every photo, on screen and in your digital gallery. Every event has one, so start here.",
    link: "Prints in your package too? See the print layouts",
    to: "print",
    className: "bg-[#EAF4FF]",
  },
  print: {
    title: "You're viewing print layouts",
    body: "These are only for the paper prints. Your digital overlay is a separate template, and every event has one.",
    link: "Need your overlay? Go to Digital",
    to: "digital",
    className: "bg-[#F1ECE4]",
  },
} as const;

/** Says plainly which templates are on screen, with a way to the other kind. */
export function KindBanner({ kind, onChange }: KindSwitchProps) {
  const b = BANNERS[kind];
  return (
    <div key={kind} role="status" className={`t-enter mt-3 rounded-2xl p-5 ${b.className}`}>
      <p className="text-[17px] font-medium text-[#1D1D1D]">{b.title}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-[#444444]">
        {b.body} Each template comes as PSD, PDF, AI and EPS.
      </p>
      <button
        type="button"
        onClick={() => onChange(b.to)}
        className="mt-3 text-[14px] font-medium text-[#1D1D1D] underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
      >
        {b.link} <span aria-hidden>→</span>
      </button>
    </div>
  );
}
