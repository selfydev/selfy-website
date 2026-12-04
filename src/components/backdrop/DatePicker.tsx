"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

/** YYYY-MM-DD from local calendar parts. */
const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const fromIso = (iso: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const FULL = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const SHORT_PARTS = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
/** "Tue 8 Dec 2026", without the comma en-GB adds. */
const short = (d: Date) => {
  const p = Object.fromEntries(SHORT_PARTS.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.weekday} ${p.day} ${p.month} ${p.year}`;
};

/** Six Monday-first weeks covering the month. */
function monthGrid(month: Date): Date[] {
  const first = startOfMonth(month);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_: unknown, i: number) => addDays(start, i));
}

export interface DatePickerProps {
  id: string;
  value: string;
  onChange(iso: string): void;
  /** Dates before this (YYYY-MM-DD) are shown as too soon. They stay selectable so the reason can be explained. */
  earliest?: string;
  invalid?: boolean;
}

const KEY_STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** A calendar popover in the site's style. Past dates can't be picked. */
export default function DatePicker({ id, value, onChange, earliest, invalid }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const today = new Date();
  const todayIso = toIso(today);
  const selected = fromIso(value);
  const [focus, setFocus] = useState<Date>(selected ?? today);
  const month = startOfMonth(focus);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  // Keep keyboard focus on the active day as it moves.
  useEffect(() => {
    if (open) grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
  }, [open, focus]);

  const toggle = () => {
    if (!open) setFocus(selected ?? today);
    setOpen(!open);
  };

  const pick = (d: Date) => {
    onChange(toIso(d));
    close(true);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") return close(true);
    const step = KEY_STEP[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const next = addDays(focus, step);
    if (toIso(next) >= todayIso) setFocus(next);
  };

  const canGoBack = month > startOfMonth(today);
  const navButton =
    "flex h-9 w-9 items-center justify-center rounded-full text-[#1D1D1D] hover:bg-[#F5F5F5] disabled:opacity-25 focus-visible:outline-2 focus-visible:outline-[#4DA8FF]";

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={`flex w-full items-center justify-between rounded-xl bg-[#F5F5F5] px-4 py-3 text-left text-[15px] focus-visible:outline-2 focus-visible:outline-[#4DA8FF] ${
          selected ? "text-[#1D1D1D]" : "text-[#6E6E6E]"
        } ${invalid ? "ring-1 ring-[#1D1D1D]" : ""}`}
      >
        {selected ? short(selected) : "Choose a date"}
        <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#1D1D1D" strokeWidth="1.5">
          <rect x="2.5" y="3.5" width="13" height="12" rx="2" />
          <path d="M2.5 7.5h13M6 2v3M12 2v3" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose your event date"
          onKeyDown={onKey}
          className="absolute left-0 top-full z-30 mt-2 w-full max-w-[340px] origin-top rounded-2xl bg-white p-4 shadow-[0_12px_40px_rgb(0_0_0/0.14)] ring-1 ring-black/5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-[0.97] starting:opacity-0 motion-reduce:transition-opacity motion-reduce:starting:scale-100"
        >
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Previous month" disabled={!canGoBack} onClick={() => setFocus(addMonths(month, -1))} className={navButton}>
              <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <p aria-live="polite" className="text-[15px] font-medium text-[#1D1D1D]">{MONTH.format(month)}</p>
            <button type="button" aria-label="Next month" onClick={() => setFocus(addMonths(month, 1))} className={navButton}>
              <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m6 3 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[12px] text-[#6E6E6E]" aria-hidden>
            {WEEKDAYS.map((d) => <span key={d} className="py-1.5">{d}</span>)}
          </div>
          <div ref={grid} role="group" aria-label={MONTH.format(month)} className="grid grid-cols-7 gap-y-0.5">
            {monthGrid(month).map((d) => {
              const iso = toIso(d);
              const inMonth = d.getMonth() === month.getMonth();
              const past = iso < todayIso;
              const soon = !past && earliest !== undefined && iso < earliest;
              const isSelected = iso === value;
              const isFocus = iso === toIso(focus);
              if (!inMonth) return <span key={iso} aria-hidden />;
              return (
                <button
                  key={iso}
                  type="button"
                  tabIndex={isFocus ? 0 : -1}
                  disabled={past}
                  aria-pressed={isSelected}
                  aria-label={`${FULL.format(d)}${soon ? ", too soon to print" : ""}`}
                  onClick={() => pick(d)}
                  className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full text-[14px] focus-visible:outline-2 focus-visible:outline-[#4DA8FF] disabled:text-[#C8C8C8] ${
                    isSelected
                      ? "bg-[#1D1D1D] font-medium text-white"
                      : soon
                        ? "text-[#A0A0A0] line-through decoration-[#C8C8C8] hover:bg-[#F5F5F5]"
                        : "text-[#1D1D1D] hover:bg-[#F5F5F5]"
                  }`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
          {earliest && earliest > todayIso && (
            <p className="mt-3 border-t border-[#F0F0F0] pt-3 text-[13px] text-[#6E6E6E]">Crossed-out dates are too soon to print.</p>
          )}
        </div>
      )}
    </div>
  );
}
