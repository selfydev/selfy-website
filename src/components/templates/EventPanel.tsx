"use client";

import { getByCode } from "@/data/templates";
import { photosLabel } from "@/lib/templates/spec";
import { primaryButtonClass } from "./ClientEmailPanel";
import SendChecklist from "./SendChecklist";
import { useClient } from "./TemplatesClient";
import { useChoice, useOwnOverlay } from "./use-client-store";

export interface EventPanelProps {
  /** Opens a layout's preview. */
  onOpenLayout(code: string): void;
  /** Shows the digital overlay template. */
  onShowOverlay(): void;
  /** Mobile sheet only: shows a "Questions" link and closes the sheet when it is followed. */
  onNavigate?(): void;
}

const headingClass = "text-[12px] font-medium uppercase tracking-[1.5px] text-[#888888]";
const linkClass = "underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]";

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function YourEvent() {
  const { client, requireClient, clear } = useClient();
  return (
    <div>
      <h2 className={headingClass}>Your event</h2>
      {client ? (
        <div className="mt-2 text-[14px] text-[#1D1D1D]">
          <p className="truncate font-medium">{client.email}</p>
          <p className="text-[#666666]">{client.eventDate ? formatDate(client.eventDate) : "No date given"}</p>
          <button type="button" onClick={clear} className={`mt-1 text-[13px] text-[#888888] ${linkClass}`}>Not you?</button>
        </div>
      ) : (
        <div className="mt-2 text-[14px] text-[#666666]">
          <button type="button" onClick={() => void requireClient()} className={`font-medium text-[#1D1D1D] ${linkClass}`}>
            Add your email
          </button>
        </div>
      )}
    </div>
  );
}

function YourLayout({ onOpenLayout }: Pick<EventPanelProps, "onOpenLayout">) {
  const chosen = useChoice();
  const spec = chosen ? getByCode(chosen) : undefined;
  return (
    <div>
      <h2 className={headingClass}>Print layout</h2>
      {spec ? (
        <button
          type="button"
          onClick={() => onOpenLayout(spec.code)}
          className="mt-2 flex w-full items-center gap-3 rounded-xl bg-[#F5F5F5] p-2 text-left hover:bg-[#EFEFEF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
          <img src={spec.preview} alt="" className="h-12 w-12 shrink-0 rounded-md bg-white object-contain p-1" />
          <span className="min-w-0">
            <span className="block text-[15px] font-medium text-[#1D1D1D]">{spec.code}</span>
            <span className="block text-[12px] leading-snug text-[#666666]">{photosLabel(spec)}</span>
          </span>
        </button>
      ) : (
        <p className="mt-2 text-[14px] text-[#666666]">None yet. Only needed if your package has prints.</p>
      )}
    </div>
  );
}

function YourOverlay({ onShowOverlay }: Pick<EventPanelProps, "onShowOverlay">) {
  const own = useOwnOverlay();
  return (
    <div>
      <h2 className={headingClass}>Digital overlay <span className="normal-case tracking-normal">· every event</span></h2>
      <p className="mt-2 text-[14px] text-[#1D1D1D]">{own ? "Designing your own" : "Standard Selfy overlay"}</p>
      <button type="button" onClick={onShowOverlay} className={`mt-1 text-[13px] text-[#666666] ${linkClass}`}>
        {own ? "Open the overlay template" : "Design your own instead"}
      </button>
    </div>
  );
}

/** Everything about the client's own event: shown as the desktop sidebar and the mobile sheet. */
export default function EventPanel({ onOpenLayout, onShowOverlay, onNavigate }: EventPanelProps) {
  const { requestDesign } = useClient();
  return (
    <div className="flex flex-col gap-5">
      <YourEvent />
      <YourOverlay onShowOverlay={onShowOverlay} />
      <YourLayout onOpenLayout={onOpenLayout} />
      <div className="rounded-xl bg-[#F5F5F5] p-3">
        <p className="text-[13px] leading-snug text-[#666666]">Rather not design it? Send us your wording and we&apos;ll do it.</p>
        <button type="button" onClick={() => requestDesign(null)} className={`${primaryButtonClass} mt-3 w-full py-2.5 text-[14px]`}>
          Design it for me (free)
        </button>
      </div>
      <SendChecklist />
      {onNavigate && (
        <a href="#questions" onClick={onNavigate} className={`text-[14px] font-medium text-[#1D1D1D] ${linkClass}`}>
          Questions
        </a>
      )}
    </div>
  );
}
