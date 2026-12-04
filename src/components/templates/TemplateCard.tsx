import { labelFor, pxToMm } from "@/lib/templates/spec";
import type { TemplateSpec } from "@/lib/templates/types";
import { ChooseButton } from "./UseLayoutButton";

export interface TemplateCardProps {
  template: TemplateSpec;
  isChosen: boolean;
  onOpen(id: string): void;
  onDesign(template: TemplateSpec): void;
}

function sizeLine(t: TemplateSpec): string {
  const px = `${t.widthPx} × ${t.heightPx} px`;
  if (t.kind === "digital") return px;
  return `${px} · ${pxToMm(t.widthPx, t.dpi)} × ${pxToMm(t.heightPx, t.dpi)} mm`;
}

export default function TemplateCard({ template: t, isChosen, onOpen, onDesign }: TemplateCardProps) {
  return (
    <div className={`flex flex-col rounded-2xl bg-white ${isChosen ? "ring-2 ring-[#4DA8FF]" : ""}`}>
      <button
        type="button"
        onClick={() => onOpen(t.id)}
        className="group flex flex-1 flex-col rounded-2xl p-4 text-left transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
      >
        <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-[#F5F5F5] p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, previews are pre-sized webp */}
          <img
            src={t.preview}
            alt=""
            width={t.widthPx}
            height={t.heightPx}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <span className="text-[22px] font-medium tracking-tight text-[#1D1D1D]">{t.title ?? t.code}</span>
          {isChosen && (
            <span className="rounded-full bg-[#4DA8FF]/10 px-2.5 py-1 text-[12px] font-medium text-[#1D6FC2]">Your choice</span>
          )}
        </div>
        {t.title && <span className="text-[13px] text-[#888888]">Layout {t.code}</span>}
        <span className="mt-1 text-[14px] text-[#444444]">{labelFor(t)}</span>
        <span className="mt-1 text-[13px] text-[#888888]">{sizeLine(t)}</span>
        <span className="mt-3 flex flex-wrap gap-1.5">
          {t.downloads.map((d) => (
            <span key={d.format} className="rounded-md bg-[#F5F5F5] px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-[#666666]">
              {d.format}
            </span>
          ))}
        </span>
      </button>
      {t.kind === "print" && t.view === "blank" && (
        <div className="mx-4 mb-1">
          <ChooseButton spec={t} compact />
        </div>
      )}
      <button
        type="button"
        onClick={() => onDesign(t)}
        className="mx-4 mb-3 self-start py-1.5 text-[13px] font-medium text-[#1D1D1D] underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
      >
        Design it for me (free)<span className="sr-only">, {t.title ?? t.code}</span>
      </button>
    </div>
  );
}
