"use client";

import { artworkMailto } from "./SendToSelfy";
import { useChoice } from "./use-client-store";

const ITEMS: ReadonlyArray<readonly [string, React.ReactNode]> = [
  ["Use the right size", "Use the blank for your package's size. Check the pixel size, not the DPI tag."],
  ["Design to the edge", "Fill to the edge, but keep text and logos at least 38px (3.2mm) inside the trim."],
  ["Mind strip edges", "On 2×6 strips, keep important content off the outer edges. Two strips print side by side and get cut down the middle."],
  ["Leave photo windows clear", "Guests' photos go there."],
  ["Keep overlays see-through", "Keep the photo area transparent, and keep text away from where faces usually are (the middle third)."],
  ["Outline your fonts", "Turn text into shapes or flatten it, or send us the fonts."],
  [
    "Export at the exact size",
    <>
      A PNG (overlays must be PNG with transparency) or a JPG (prints) at the template&apos;s pixel size. Keep the layout
      code in the file name, for example <code className="rounded bg-[#F0F0F0] px-1 py-0.5 text-[12px]">selfy-4x6-C-smith.png</code>.
    </>,
  ],
  [
    "Send it 7 days before",
    <>
      Email it to <strong className="font-medium">booking@selfy.photo</strong>{" "}at least 7 days before your event, with
      the layout code in the subject. The button below fills this in for you.
    </>,
  ],
];

/** The "Before you send it" checks, one line each, opening for detail. */
export default function SendChecklist() {
  const chosen = useChoice();
  return (
    <div>
      <h2 className="text-[12px] font-medium uppercase tracking-[1.5px] text-[#888888]">Before you send it</h2>
      <ol className="mt-2 flex flex-col">
        {ITEMS.map(([title, detail], i) => (
          <li key={title}>
            <details className="t-details group">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg py-[3px] text-[13.5px] text-[#1D1D1D] hover:text-black [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F0F0F0] text-[11px] font-medium text-[#666666]">
                  {i + 1}
                </span>
                <span className="flex-1">{title}</span>
                <span aria-hidden className="text-[16px] leading-none text-[#AAAAAA] transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="pb-2 pl-8 text-[13px] leading-relaxed text-[#666666]">{detail}</p>
            </details>
          </li>
        ))}
      </ol>
      <a
        href={artworkMailto(chosen)}
        className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-[#1D1D1D]/15 px-5 py-2.5 text-[14px] font-medium text-[#1D1D1D] hover:border-[#1D1D1D]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
      >
        Email it to Selfy
      </a>
    </div>
  );
}
