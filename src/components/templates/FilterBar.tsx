import { useRef } from "react";
import { activeFilterCount, clearFilters, type TemplateQuery } from "@/lib/templates/query";
import type { EventType, PrintSize } from "@/lib/templates/types";

export interface FilterBarProps {
  query: TemplateQuery;
  onChange(next: TemplateQuery): void;
}

const SIZES: ReadonlyArray<readonly [PrintSize, string]> = [
  ["4x6", "4×6"],
  ["6x4", "6×4"],
  ["2x6", "2×6 strip"],
  ["2x6-h", "2×6 horizontal"],
];
const PHOTOS = [1, 2, 3, 4] as const;
const EVENTS: ReadonlyArray<readonly [EventType, string]> = [
  ["wedding", "Wedding"],
  ["corporate", "Corporate"],
  ["brand", "Brand"],
  ["party", "Party"],
  ["exhibition", "Exhibition"],
  ["seasonal", "Seasonal"],
];

interface ChipProps {
  active: boolean;
  onClick(): void;
  children: React.ReactNode;
}

function Chip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${
        active ? "bg-[#1D1D1D] text-white" : "bg-white text-[#1D1D1D] hover:bg-[#EAEAEA]"
      }`}
    >
      {children}
    </button>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[13px] text-[#888888]">{label}</span>
      {children}
    </div>
  );
}

function ClearFilters({ shown, onClick }: { shown: boolean; onClick(): void }) {
  // Always takes its space, hidden when nothing is on, so showing it never moves the page.
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${shown ? "" : "invisible"} inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#1D1D1D]/15 px-3.5 py-[5px] text-[13px] font-medium text-[#1D1D1D] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]`}
    >
      <svg aria-hidden viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M3 3l6 6M9 3l-6 6" />
      </svg>
      Clear filters
    </button>
  );
}

export default function FilterBar({ query, onChange }: FilterBarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (patch: Partial<TemplateQuery>) => onChange({ ...query, ...patch, layout: undefined });
  const count = activeFilterCount(query);
  const clear = () => {
    onChange(clearFilters(query));
    // The button goes away with focus in it: hand focus to the first chip.
    requestAnimationFrame(() => ref.current?.querySelector("button")?.focus());
  };
  if (query.kind !== "print" && query.view !== "example") return null;
  return (
    <div className="flex min-w-0 flex-1 items-start justify-between gap-6">
      <div ref={ref} className="flex flex-wrap items-center gap-x-8 gap-y-3">
        {query.kind === "print" && (
          <>
            <Group label="Size">
              <Chip active={!query.size} onClick={() => set({ size: undefined })}>All</Chip>
              {SIZES.map(([size, label]) => (
                <Chip key={size} active={query.size === size} onClick={() => set({ size })}>{label}</Chip>
              ))}
            </Group>
            <Group label="Photos">
              {PHOTOS.map((n) => (
                <Chip key={n} active={query.photos === n} onClick={() => set({ photos: query.photos === n ? undefined : n })}>
                  {n}
                </Chip>
              ))}
            </Group>
          </>
        )}
        {query.view === "example" && (
          <Group label="Event">
            {EVENTS.map(([event, label]) => (
              <Chip key={event} active={query.event === event} onClick={() => set({ event: query.event === event ? undefined : event })}>
                {label}
              </Chip>
            ))}
          </Group>
        )}
    </div>
    <ClearFilters shown={count > 0} onClick={clear} />
    </div>
  );
}
