"use client";

import { useId, useState } from "react";
import Segmented from "@/components/templates/Segmented";
import BackdropDrawing, { DRAWING_ASPECT } from "./BackdropDrawing";
import { useAspect } from "./use-aspect";
import DatePicker from "./DatePicker";
import {
  TYPES,
  deliveryFor,
  earliestEventDate,
  estimate,
  formatCm,
  formatFt,
  sizeMm,
  tiersFor,
  workingDaysUntil,
  type BackdropType,
  type Size,
} from "./pricing";
import { BLEED_MM, templateFileName, templatePdf } from "./template-pdf";
import { useTween } from "./use-tween";

const TYPE_OPTIONS = (Object.keys(TYPES) as BackdropType[]).map((t) => [t, TYPES[t].name] as const);
const DEFAULT_PRESET: Record<BackdropType, number> = { roller: 1, vinyl: 2 };
/** Keep text and logos this far inside the edge, in mm. */
const SAFE_MM: Record<BackdropType, number> = { roller: 25, vinyl: 40 };
const PHONE = { href: "tel:+442034882312", label: "020 3488 2312" };

const longDate = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : iso;
};

/** Shown in place of the delivery note when the event is too close to print for. */
/** "2pm" or "12pm" from a 24 hour cutoff. */
const clockLabel = (hour: number) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

function TooSoon({ date, earliest, cutoff }: { date: string; earliest: string; cutoff: number }) {
  return (
    <div role="alert" className="t-enter mt-3 rounded-2xl bg-[#1D1D1D] p-5 text-white">
      <div className="flex items-center gap-2.5">
        <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
          <circle cx="10" cy="10" r="8.25" stroke="#4DA8FF" strokeWidth="1.5" />
          <path d="M10 5.5V10l3 2" stroke="#4DA8FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="text-[16px] font-medium">Too late for a printed backdrop</p>
      </div>
      <p className="mt-2.5 text-[14px] leading-relaxed text-white/75">
        Your event is on {longDate(date)}. Printing and delivery take at least a working day, not counting weekends and bank holidays,
        and orders after {clockLabel(cutoff)} start the next working day. The earliest event we can print for is{" "}
        <span className="font-medium text-white">{longDate(earliest)}</span>. You can still add our sequin backdrop (£30, included in Signature and Ultimate).
      </p>
      <a
        href={PHONE.href}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-medium text-[#1D1D1D] hover:bg-[#EAEAEA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
      >
        Call us on {PHONE.label}
      </a>
    </div>
  );
}
/** The bottom of a roller banner sits near the floor and the base. */
const ROLLER_LOW_MM = 150;
const STEP_FT = 0.5;

type Artwork = "mine" | "design";
const ARTWORK_OPTIONS = [
  ["mine", "I have artwork"],
  ["design", "Design it for me"],
] as const;

const sizeLabel = (s: Size) => `${formatFt(s.w).replace(" ft", "")} × ${formatFt(s.h)}`;
const sameSize = (a: Size, b: Size) => Math.abs(a.w - b.w) < 0.01 && Math.abs(a.h - b.h) < 0.01;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  const className = "mb-3 block text-[13px] font-medium uppercase tracking-[1.5px] text-[#6E6E6E]";
  return htmlFor ? <label htmlFor={htmlFor} className={className}>{children}</label> : <p className={className}>{children}</p>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick(): void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${
        active ? "bg-[#1D1D1D] text-white" : "bg-[#F5F5F5] text-[#1D1D1D] hover:bg-[#EAEAEA]"
      }`}
    >
      {children}
    </button>
  );
}

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange(n: number): void;
}

function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const id = useId();
  const set = (n: number) => onChange(clamp(Math.round(n * 2) / 2, min, max));
  const button = "flex h-9 w-9 items-center justify-center rounded-full bg-white text-[18px] text-[#1D1D1D] hover:bg-[#EAEAEA] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#4DA8FF]";
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] text-[#6E6E6E]">{label}</label>
      <div className="flex items-center gap-1 rounded-full bg-[#F5F5F5] p-1">
        <button type="button" aria-label={`Less ${label.toLowerCase()}`} className={button} disabled={value <= min} onClick={() => set(value - STEP_FT)}>−</button>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={STEP_FT}
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n) && n > 0) set(n);
          }}
          className="w-14 bg-transparent text-center text-[15px] font-medium text-[#1D1D1D] [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="pr-1 text-[13px] text-[#6E6E6E]">ft</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} className={button} disabled={value >= max} onClick={() => set(value + STEP_FT)}>+</button>
      </div>
      <span className="pl-3 text-[12px] text-[#6E6E6E]">{formatCm(value)}</span>
    </div>
  );
}

function downloadTemplate(type: BackdropType, size: Size): void {
  const mm = sizeMm(type, size);
  const product = TYPES[type].name;
  const pdf = templatePdf({ product, w: mm.w, h: mm.h, safe: SAFE_MM[type], lowZone: type === "roller" ? ROLLER_LOW_MM : undefined });
  const url = URL.createObjectURL(new Blob([Uint8Array.from(pdf, (c) => c.charCodeAt(0))], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = templateFileName(product, mm.w, mm.h);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function TemplateDownload({ type, size }: { type: BackdropType; size: Size }) {
  const mm = sizeMm(type, size);
  return (
    <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-[#F5F5F5] py-3 pl-4 pr-3">
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-[#1D1D1D]">Print template</p>
        <p className="text-[13px] text-[#6E6E6E]">
          PDF at full size, {mm.w + BLEED_MM * 2} × {mm.h + BLEED_MM * 2} mm with bleed
        </p>
      </div>
      <button
        type="button"
        onClick={() => downloadTemplate(type, size)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1D1D1D] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
      >
        <span aria-hidden>↓</span> Download
      </button>
    </div>
  );
}

function Price({ low, high }: { low: number; high: number }) {
  const [l, h] = useTween([low, high]);
  return (
    <span>
      £{Math.round(l)}–£{Math.round(h)}
    </span>
  );
}

function mailto(type: BackdropType, size: Size, date: string, artwork: Artwork, range: string): string {
  const body = [
    "Hi Selfy,",
    "",
    "I'd like a quote for a custom backdrop.",
    "",
    `Type: ${TYPES[type].name}`,
    `Size: ${formatFt(size.w)} wide × ${formatFt(size.h)} high (${formatCm(size.w)} × ${formatCm(size.h)})`,
    `Event date: ${date || "not set"}`,
    `Artwork: ${artwork === "mine" ? "I have artwork, attached" : "Please design it. Logos, fonts and colours attached"}`,
    `Estimate on the website: ${range}`,
    "",
    "Thanks",
  ].join("\n");
  return `mailto:booking@selfy.photo?subject=${encodeURIComponent(`Backdrop quote: ${TYPES[type].name}, ${sizeLabel(size)}`)}&body=${encodeURIComponent(body)}`;
}

export interface BackdropBuilderProps {
  /** The event date already given, YYYY-MM-DD. */
  initialDate?: string;
  onDateChange?(iso: string): void;
}

export default function BackdropBuilder({ initialDate = "", onDateChange }: BackdropBuilderProps) {
  const dateId = useId();
  const [stageRef, stageAspect] = useAspect<HTMLDivElement>(DRAWING_ASPECT);
  const [type, setType] = useState<BackdropType>("roller");
  const [size, setSize] = useState<Size>(TYPES.roller.presets[DEFAULT_PRESET.roller]);
  const [custom, setCustom] = useState(false);
  const [date, setDateState] = useState(initialDate);
  const setDate = (iso: string) => {
    setDateState(iso);
    onDateChange?.(iso);
  };
  const [artwork, setArtwork] = useState<Artwork>("mine");

  const info = TYPES[type];
  const tiers = tiersFor(type, size);
  const delivery = deliveryFor(tiers, date ? workingDaysUntil(date, new Date(), info.cutoffHour) : null);
  const earliest = earliestEventDate(tiers, new Date(), info.cutoffHour);
  const price = estimate(delivery);
  const range = price ? `£${price.low}–£${price.high}` : "to be quoted";
  const rush = delivery.kind === "express" || delivery.kind === "nextDay";
  const blocked = delivery.kind === "tooSoon";

  const chooseType = (next: BackdropType) => {
    setType(next);
    const limits = TYPES[next].custom;
    if (custom && limits) {
      setSize({ w: clamp(size.w, limits.min.w, limits.max.w), h: clamp(size.h, limits.min.h, limits.max.h) });
      return;
    }
    setCustom(false);
    setSize(TYPES[next].presets[DEFAULT_PRESET[next]]);
  };

  return (
    <div className="@container">
    <div className="grid gap-8 rounded-2xl bg-white p-5 @3xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] @3xl:p-8">
      <div className="flex flex-col gap-3">
        <div ref={stageRef} className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#F5F5F5] @3xl:aspect-auto @3xl:min-h-[360px] @3xl:flex-1">
          <div className={`absolute inset-0 transition-opacity duration-300 ${blocked ? "opacity-25" : ""}`}>
            <BackdropDrawing type={type} size={size} aspect={stageAspect} />
          </div>
          {blocked && (
            <p className="t-enter absolute inset-x-0 top-1/2 mx-auto w-fit -translate-y-1/2 rounded-full bg-white px-4 py-2 text-[14px] font-medium text-[#1D1D1D] shadow-sm">
              Not available for this date
            </p>
          )}
        </div>
        <p className="text-[13px] text-[#6E6E6E]">Drawn to scale next to a person 5 ft 9 in tall.{type === "vinyl" ? " The stand's legs adjust, so the banner can sit higher or lower." : ""} Blue dashes show the safe area: keep text and logos inside.</p>
      </div>

      <div className="flex flex-col gap-7">
        <div>
          <Label htmlFor={dateId}>Event date</Label>
          <DatePicker id={dateId} value={date} onChange={setDate} earliest={earliest} invalid={blocked} />
          {blocked ? (
            <TooSoon date={date} earliest={earliest} cutoff={info.cutoffHour} />
          ) : (
            <p role="status" className={`mt-2.5 rounded-xl text-[14px] ${rush ? "bg-[#EAF4FF] p-3 text-[#1D1D1D]" : "text-[#444444]"}`}>
              <span className="font-medium">{delivery.label}.</span> {delivery.note}
              {delivery.kind === "nextDay" && ` Order before ${clockLabel(info.cutoffHour)} UK time.`}
            </p>
          )}
        </div>

        <div inert={blocked} aria-hidden={blocked} className={`flex flex-col gap-7 transition-[opacity,filter] duration-300 ${blocked ? "opacity-30 grayscale" : ""}`}>
        <div>
          <Label>Type</Label>
          <Segmented<BackdropType> label="Backdrop type" value={type} options={TYPE_OPTIONS} onChange={chooseType} surface="popup" size="sm" />
          <p key={type} className="t-enter mt-2.5 text-[14px] text-[#444444]">{info.blurb}</p>
        </div>

        <div>
          <Label>Size</Label>
          <div role="group" aria-label="Size" className="flex flex-wrap gap-2">
            {info.presets.map((p) => (
              <Chip key={sizeLabel(p)} active={!custom && sameSize(p, size)} onClick={() => { setCustom(false); setSize(p); }}>
                {sizeLabel(p)}
              </Chip>
            ))}
            {info.custom && (
              <Chip active={custom} onClick={() => setCustom(true)}>Custom</Chip>
            )}
          </div>
          {custom && info.custom && (
            <div className="t-enter mt-4 flex flex-wrap gap-4">
              <Stepper label="Width" value={size.w} min={info.custom.min.w} max={info.custom.max.w} onChange={(w) => setSize({ ...size, w })} />
              <Stepper label="Height" value={size.h} min={info.custom.min.h} max={info.custom.max.h} onChange={(h) => setSize({ ...size, h })} />
            </div>
          )}
          {!info.custom && <p className="mt-2.5 text-[13px] text-[#6E6E6E]">Roller banners come in these sizes. Need another size? Choose a vinyl banner.</p>}
          <TemplateDownload type={type} size={size} />
        </div>

        <div>
          <Label>Artwork</Label>
          <Segmented<Artwork> label="Artwork" value={artwork} options={ARTWORK_OPTIONS} onChange={setArtwork} surface="popup" size="sm" />
          <p key={artwork} className="t-enter mt-2.5 text-[14px] text-[#444444]">
            {artwork === "mine"
              ? "Download the template above, add your design and send us a print-ready PDF."
              : "Free. Send us your logos, fonts, colours and wording and we'll design it to fit your template."}
          </p>
        </div>

        <div className="rounded-2xl bg-[#1D1D1D] p-6 text-white">
          <p className="text-[13px] font-medium uppercase tracking-[1.5px] text-white/60">Estimated price</p>
          <p className="mt-2 text-[36px] font-medium leading-none tracking-tight">
            {price ? <Price low={price.low} high={price.high} /> : "Call us"}
          </p>
          <p className="mt-3 text-[14px] leading-relaxed text-white/70">
            {type === "roller" ? "Printing, stand and delivery" : "Printing, hems, eyelets and delivery"}{rush ? `, including ${delivery.label.toLowerCase()}` : ""}. A guide only: we&apos;ll confirm the final price with your quote.
          </p>
          {date ? (
            <a
              href={mailto(type, size, date, artwork, range)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-[15px] font-medium text-[#1D1D1D] hover:bg-[#EAEAEA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
            >
              Email us for a quote <span aria-hidden>→</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => document.getElementById(dateId)?.focus()}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-white/15 px-6 py-3.5 text-[15px] font-medium text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
            >
              Add your event date
            </button>
          )}
        </div>
        </div>
      </div>
    </div>
    </div>
  );
}
