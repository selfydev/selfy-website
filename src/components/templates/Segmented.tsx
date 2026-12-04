"use client";

export interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange(value: T): void;
  /** "page" sits on the grey page; "popup" sits on white. */
  surface?: "page" | "popup";
  size?: "md" | "sm";
}

/**
 * A single choice from a few options. Equal-width segments, so the dark pill
 * can slide between them instead of two buttons fading at once.
 */
export default function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  surface = "page",
  size = "md",
}: SegmentedProps<T>) {
  const index = Math.max(0, options.findIndex(([v]) => v === value));
  const track = surface === "page" ? "bg-white" : "bg-[#F5F5F5]";
  const text = size === "md" ? "px-4 py-1.5 text-[14px] sm:px-5 sm:py-2 sm:text-[15px]" : "px-3 py-1.5 text-[13px]";
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`relative inline-grid self-start rounded-full p-1 ${track}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="t-kind-pill absolute inset-y-1 left-1 rounded-full bg-[#1D1D1D]"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map(([v, name]) => {
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(v)}
            className={`t-kind-tab relative whitespace-nowrap rounded-full font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${text} ${
              active ? "text-white" : "text-[#1D1D1D] hover:text-[#666666]"
            }`}
          >
            {name}
          </button>
        );
      })}
    </div>
  );
}
