"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ZIPS } from "@/data/templates";
import { parseQuery, serializeQuery, type TemplateQuery } from "@/lib/templates/query";
import { filterTemplates, formatBytes, groupBySize, type SizeGroup } from "@/lib/templates/spec";
import type { PrintSize, TemplateSpec } from "@/lib/templates/types";
import { EventBar, EventSidebar } from "./EventSidebar";
import FilterBar from "./FilterBar";
import TemplateCard from "./TemplateCard";
import TemplatePreviewDialog from "./TemplatePreviewDialog";
import { useChoice } from "./use-client-store";

export interface TemplatesBrowserProps {
  templates: readonly TemplateSpec[];
  /** Shown under the grid, in the same column (the FAQ). */
  children?: React.ReactNode;
}

const KIND_HINTS = {
  print: "Prints in your package? Pick a print layout. Your on-screen overlay is under Digital. Every template comes as PSD, PDF, AI and EPS.",
  digital: "The overlay sits over every photo on screen and in your digital gallery. It comes as PSD, PDF, AI and EPS.",
} as const;

interface SegmentProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange(v: T): void;
}

function Segment<T extends string>({ label, value, options, onChange }: SegmentProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-white p-1">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`rounded-full px-4 py-1.5 text-[14px] font-medium sm:px-5 sm:py-2 sm:text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${
            value === v ? "bg-[#1D1D1D] text-white" : "text-[#1D1D1D] hover:bg-[#F0F0F0]"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

const isPrintSize = (size: string): size is PrintSize => size in ZIPS;

function ZipLink({ size, count }: { size: PrintSize; count: number }) {
  return (
    <a
      href={ZIPS[size].url}
      download
      className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1D1D1D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
    >
      <span aria-hidden>↓</span>
      <span className="underline underline-offset-4 group-hover:no-underline">Download all {count} (.zip)</span>
      <span className="text-[#888888]">{formatBytes(ZIPS[size].bytes)}</span>
    </a>
  );
}

interface GroupProps {
  group: SizeGroup;
  heading: boolean;
  zip: boolean;
  chosen: string | null;
  onOpen(id: string): void;
}

function Group({ group, heading, zip, chosen, onOpen }: GroupProps) {
  const id = `group-${group.size}`;
  return (
    <section aria-labelledby={heading ? id : undefined} className="mt-10 first:mt-8">
      {heading && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id={id} className="text-[20px] font-medium tracking-tight text-[#1D1D1D]">
            {group.label} <span className="text-[15px] text-[#888888]">{group.items.length}</span>
          </h2>
          {zip && isPrintSize(group.size) && <ZipLink size={group.size} count={group.items.length} />}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
        {group.items.map((t) => (
          <TemplateCard key={t.id} template={t} isChosen={t.view === "blank" && t.code === chosen} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}

export default function TemplatesBrowser({ templates, children }: TemplatesBrowserProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = useMemo(() => parseQuery(new URLSearchParams(params.toString())), [params]);
  const chosen = useChoice();

  const update = useCallback(
    (next: TemplateQuery) => {
      const qs = serializeQuery(next);
      // Native history keeps useSearchParams in sync without a server round trip.
      // router.replace stalls in the static export when the page was opened with a query string.
      window.history.replaceState(null, "", `${pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
    },
    [pathname],
  );

  const open = useMemo(
    () => (query.layout ? templates.find((t) => t.id === query.layout) ?? null : null),
    [templates, query.layout],
  );

  const shown = useMemo(() => filterTemplates(templates, query), [templates, query]);
  const groups = useMemo(() => groupBySize(shown), [shown]);
  const filtered = Boolean(query.size || query.photos || query.event);
  const isPrint = query.kind === "print";
  const openLayout = (code: string) => update({ kind: "print", view: "blank", layout: code });
  const showOverlay = () => {
    update({ kind: "digital", view: "blank", layout: "OVERLAY" });
  };

  return (
    <section id="browse" aria-label="Templates" className="scroll-mt-24 px-6 lg:px-24 py-12 lg:py-16">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[280px_minmax(0,1fr)]">
        <EventSidebar onOpenLayout={openLayout} onShowOverlay={showOverlay} />

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segment
              label="Template type"
              value={query.kind}
              options={[["print", "Print"], ["digital", "Digital"]]}
              onChange={(kind) => update({ kind, view: query.view })}
            />
            <Segment
              label="Show"
              value={query.view}
              options={[["blank", "Blank"], ["example", "Examples"]]}
              onChange={(view) => update({ kind: query.kind, view, size: query.size, photos: query.photos })}
            />
          </div>
          <p className="mt-4 text-[14px] text-[#666666]">{KIND_HINTS[query.kind]}</p>

          <div className="mt-6">
            <FilterBar query={query} onChange={update} />
          </div>

          <p className="sr-only" aria-live="polite">
            {shown.length} {shown.length === 1 ? "template" : "templates"} shown
          </p>

          {shown.length === 0 ? (
            <div className="mt-10 rounded-2xl bg-white p-10 text-center text-[16px] text-[#666666]">
              No templates match.{" "}
              {filtered ? (
                <button
                  type="button"
                  onClick={() => update({ kind: query.kind, view: query.view })}
                  className="font-medium text-[#1D1D1D] underline underline-offset-4"
                >
                  Clear filters
                </button>
              ) : (
                query.view === "example" && "Examples are coming soon. The blanks have everything you need."
              )}
            </div>
          ) : (
            groups.map((g) => (
              <Group
                key={g.size}
                group={g}
                heading={isPrint}
                zip={query.view === "blank"}
                chosen={chosen}
                onOpen={(id) => update({ ...query, layout: id })}
              />
            ))
          )}

          {children}
        </div>

        <EventBar onOpenLayout={openLayout} onShowOverlay={showOverlay} />

        <TemplatePreviewDialog
          spec={open}
          onClose={() => update({ ...query, layout: undefined })}
          onSwitch={(code) => update({ ...query, layout: code })}
        />
      </div>
    </section>
  );
}
