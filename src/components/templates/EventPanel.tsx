"use client";

import { primaryButtonClass } from "./ClientEmailPanel";
import SendChecklist from "./SendChecklist";
import { useClient } from "./TemplatesClient";

export interface EventPanelProps {
  /** Mobile sheet only: shows a "Questions" link and closes the sheet when it is followed. */
  onNavigate?(): void;
}

const headingClass = "text-[12px] font-medium uppercase tracking-[1.5px] text-[#6E6E6E]";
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
          <button type="button" onClick={clear} className={`mt-1 text-[13px] text-[#6E6E6E] ${linkClass}`}>Not you?</button>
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

/** Everything about the client's own event: shown as the desktop sidebar and the mobile sheet. */
export default function EventPanel({ onNavigate }: EventPanelProps) {
  const { requestDesign } = useClient();
  return (
    <div className="flex flex-col gap-5">
      <YourEvent />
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
