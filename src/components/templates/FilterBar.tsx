import type { TemplateQuery } from "@/lib/templates/query";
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
      className={`rounded-full px-4 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${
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
      <span className="mr-1 text-[13px] font-medium uppercase tracking-[1.5px] text-[#888888]">{label}</span>
      {children}
    </div>
  );
}

export default function FilterBar({ query, onChange }: FilterBarProps) {
  const set = (patch: Partial<TemplateQuery>) => onChange({ ...query, ...patch, layout: undefined });
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:gap-x-10">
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
  );
}
