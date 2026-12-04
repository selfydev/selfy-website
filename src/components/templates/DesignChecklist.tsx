"use client";

import { artworkMailto } from "./SendToSelfy";
import { useChoice } from "./use-client-store";

const ITEMS: readonly React.ReactNode[] = [
  "Use the blank for your package's size. Check the pixel size, not the DPI tag.",
  "Design to the edge. Keep text and logos at least 38px (3.2mm) inside the trim.",
  "On 2×6 strips, keep important content off the outer edges. Two strips print side by side and get cut down the middle.",
  "Leave the photo windows clear. Guests' photos go there.",
  "Overlays: keep the photo area transparent, and keep text away from where faces usually are (the middle third).",
  "Turn text into shapes or flatten it, or send us the fonts.",
  <>
    Export a PNG (overlays must be PNG with transparency) or a JPG (prints) at the exact pixel size. Keep the layout
    code in the file name, for example <code className="rounded bg-[#F0F0F0] px-1.5 py-0.5 text-[14px]">selfy-4x6-C-smith-wedding.png</code>.
  </>,
  <>
    Email it to <strong className="font-medium">booking@selfy.photo</strong>{" "}at least 7 days before your event, with
    the layout code in the subject. The &ldquo;Email it to Selfy&rdquo; button fills this in for you.
  </>,
];

export default function DesignChecklist() {
  const chosen = useChoice();
  return (
    <section id="checklist" aria-labelledby="checklist-title" className="scroll-mt-24 px-6 lg:px-24 py-16">
      <div className="mx-auto max-w-4xl rounded-2xl bg-white p-8 md:p-12">
        <h2 id="checklist-title" className="text-[32px] font-medium tracking-tight text-[#1D1D1D]">Before you send it</h2>
        <ol className="mt-8 flex flex-col gap-5">
          {ITEMS.map((item, i) => (
            <li key={i} className="flex gap-4 text-[16px] leading-relaxed text-[#444444]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1D1D1D] text-[13px] font-medium text-white" aria-hidden>
                {i + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
        <a
          href={artworkMailto(chosen)}
          className="mt-8 inline-flex items-center rounded-full bg-[#1D1D1D] px-6 py-3 text-[15px] font-medium text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
        >
          Email it to Selfy
        </a>
      </div>
    </section>
  );
}
