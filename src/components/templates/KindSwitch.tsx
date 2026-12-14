"use client";

import type { BrowseKind } from "@/lib/templates/types";

export interface KindSwitchProps {
  kind: BrowseKind;
  onChange(kind: BrowseKind): void;
}

/** Digital first: every event has an overlay; prints come only with print packages; a printed backdrop is an add-on. */
const KINDS: ReadonlyArray<{ kind: BrowseKind; title: string; sub: string }> = [
  { kind: "digital", title: "Digital", sub: "Overlay · every event" },
  { kind: "print", title: "Print", sub: "Only with print packages" },
  { kind: "backdrop", title: "Backdrop", sub: "Printed add-on" },
];

/** The Digital/Print/Backdrop switch. */
export function KindSwitch({ kind, onChange }: KindSwitchProps) {
  const index = KINDS.findIndex((k) => k.kind === kind);
  return (
    <div role="radiogroup" aria-label="Template type" className="relative grid grid-cols-3 rounded-2xl bg-white p-1">
      <span
        aria-hidden
        className="t-kind-pill absolute inset-y-1 left-1 w-[calc((100%-8px)/3)] rounded-xl bg-[#1D1D1D]"
        style={{ transform: `translateX(${index * 100}%)` }}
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
            className={`t-kind-tab relative flex flex-col items-start rounded-xl px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] sm:px-5 sm:py-3 ${
              active ? "text-white" : "text-[#1D1D1D]"
            }`}
          >
            <span className="text-[16px] font-medium sm:text-[18px]">{k.title}</span>
            <span className={`text-[12px] sm:text-[13px] ${active ? "text-white/70" : "text-[#6E6E6E]"}`}>{k.sub}</span>
          </button>
        );
      })}
    </div>
  );
}

const NOTES = {
  digital: "Every event gets the standard Selfy overlay. Download this only if you want your own.",
  print: "Only for events with prints. Your overlay is a separate template, under Digital.",
  backdrop: "Our sequin backdrop is included in Signature and Ultimate, or £30 as an add-on. Want one printed with your own design? Pick a type and size for a price guide.",
} as const;

/** One line under the switch saying what is on screen. The switch itself does the switching. */
export function KindNote({ kind }: { kind: BrowseKind }) {
  return (
    <p key={kind} role="status" className="t-enter mt-3 px-1 text-[14px] leading-relaxed text-[#666666]">
      {NOTES[kind]}
    </p>
  );
}
