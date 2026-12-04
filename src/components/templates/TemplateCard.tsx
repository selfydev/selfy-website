import { photosLabel } from "@/lib/templates/spec";
import type { TemplateSpec } from "@/lib/templates/types";

export interface TemplateCardProps {
  template: TemplateSpec;
  isChosen: boolean;
  onOpen(id: string): void;
}

function sizeLine(t: TemplateSpec): string {
  return `${t.widthPx} × ${t.heightPx} px`;
}

/** Marks the preview loaded so it fades in, including images the browser already had. */
function markLoaded(img: HTMLImageElement | null) {
  if (img?.complete) img.dataset.loaded = "true";
}

export default function TemplateCard({ template: t, isChosen, onOpen }: TemplateCardProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(t.id)}
      className={`group flex h-full w-full flex-col rounded-2xl bg-white p-3 text-left t-card hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${isChosen ? "ring-2 ring-[#4DA8FF]" : ""}`}
    >
      <span className="flex aspect-square w-full items-center justify-center rounded-xl bg-[#F5F5F5] p-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, previews are pre-sized webp */}
        <img
          src={t.preview}
          alt=""
          width={t.widthPx}
          height={t.heightPx}
          loading="lazy"
          decoding="async"
          ref={markLoaded}
          onLoad={(e) => { e.currentTarget.dataset.loaded = "true"; }}
          className="t-img h-full w-full object-contain"
        />
      </span>
      <span className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-[17px] font-medium tracking-tight text-[#1D1D1D]">{t.title ?? t.code}</span>
        {isChosen && (
          <span className="rounded-full bg-[#4DA8FF]/10 px-2 py-0.5 text-[11px] font-medium text-[#1D6FC2]">Your layout</span>
        )}
      </span>
      {t.title && <span className="text-[13px] text-[#6E6E6E]">Layout {t.code}</span>}
      <span className="mt-0.5 text-[13px] text-[#444444]">{photosLabel(t)}</span>
      {t.kind === "print" && <span className="mt-0.5 hidden text-[12px] text-[#6E6E6E] sm:block">{sizeLine(t)}</span>}
    </button>
  );
}
