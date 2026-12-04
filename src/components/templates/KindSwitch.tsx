"use client";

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

/** The Digital/Print switch. */
export function KindSwitch({ kind, onChange }: KindSwitchProps) {
  const isPrint = kind === "print";
  return (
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
            className={`t-kind-tab relative flex flex-col items-start rounded-xl px-4 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] sm:px-5 sm:py-3 ${
              active ? "text-white" : "text-[#1D1D1D]"
            }`}
          >
            <span className="text-[16px] font-medium sm:text-[18px]">{k.title}</span>
            <span className={`text-[12px] sm:text-[13px] ${active ? "text-white/70" : "text-[#888888]"}`}>{k.sub}</span>
          </button>
        );
      })}
    </div>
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
    className: "bg-white",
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
