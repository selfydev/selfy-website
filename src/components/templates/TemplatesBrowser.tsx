"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ZIPS } from "@/data/templates";
import { activeFilterCount, clearFilters, parseQuery, serializeQuery, type TemplateQuery } from "@/lib/templates/query";
import { filterTemplates, formatBytes, groupBySize, type SizeGroup } from "@/lib/templates/spec";
import type { PrintSize, TemplateSpec } from "@/lib/templates/types";
import { EventBar, EventSidebar } from "./EventSidebar";
import FilterBar from "./FilterBar";
import { KindNote, KindSwitch } from "./KindSwitch";
import BackdropTab from "./BackdropTab";
import TemplateCard from "./TemplateCard";
import TemplatePreviewDialog from "./TemplatePreviewDialog";
import { useChoice } from "./use-client-store";

export interface TemplatesBrowserProps {
  templates: readonly TemplateSpec[];
  /** Shown under the grid, in the same column (the FAQ). */
  children?: React.ReactNode;
}

const VIEWS: ReadonlyArray<readonly [TemplateQuery["view"], string]> = [
  ["blank", "Blank"],
  ["example", "Examples"],
];

/** Blank or examples: quiet text tabs, so they never compete with the Digital/Print switch. */
function ViewTabs({ value, onChange }: { value: TemplateQuery["view"]; onChange(v: TemplateQuery["view"]): void }) {
  return (
    <div role="radiogroup" aria-label="Show" className="flex items-center gap-4">
      {VIEWS.map(([v, name]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`border-b-2 pb-0.5 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${
            value === v ? "border-[#1D1D1D] text-[#1D1D1D]" : "border-transparent text-[#6E6E6E] hover:text-[#1D1D1D]"
          }`}
        >
          {name}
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
      <span className="text-[#6E6E6E]">{formatBytes(ZIPS[size].bytes)}</span>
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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 id={id} className="text-[20px] font-medium tracking-tight text-[#1D1D1D]">
              <span className="text-[#6E6E6E]">Print ·</span> {group.label}
            </h2>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-medium text-[#666666]">
              {group.items.length} {group.items.length === 1 ? "layout" : "layouts"}
            </span>
          </div>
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
  const filtered = activeFilterCount(query) > 0;
  const resultsKey = [query.kind, query.view, query.size, query.photos, query.event].join("|");
  const isPrint = query.kind === "print";
  const isBackdrop = query.kind === "backdrop";
  // No point offering examples until there are some.
  const hasExamples = useMemo(() => templates.some((t) => t.view === "example"), [templates]);
  const switchKind = (kind: TemplateQuery["kind"]) => update({ kind, view: query.view });

  return (
    <section id="browse" tabIndex={-1} aria-label="Templates" className="scroll-mt-24 px-6 py-12 focus:outline-none lg:px-24 lg:py-16">
      {/* The event panel is about templates, so the backdrop tab uses the full width. */}
      <div className={`mx-auto grid max-w-7xl gap-10 ${isBackdrop ? "" : "lg:grid-cols-[280px_minmax(0,1fr)]"}`}>
        {!isBackdrop && <EventSidebar />}

        <div className="t-unlock-item" style={{ "--reveal-index": 1 } as React.CSSProperties}>
          <KindSwitch kind={query.kind} onChange={switchKind} />
          <KindNote kind={query.kind} />

          {isBackdrop ? (
            <div key="backdrop" className="t-results mt-8">
              <BackdropTab />
            </div>
          ) : (
          <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <FilterBar query={query} onChange={update} />
            {hasExamples && (
              <ViewTabs
                value={query.view}
                onChange={(view) => update({ kind: query.kind, view, size: query.size, photos: query.photos })}
              />
            )}
          </div>

          <p className="sr-only" aria-live="polite">
            {shown.length} {shown.length === 1 ? "template" : "templates"} shown
          </p>

          {/* Keyed by the filters: a new selection remounts the results so they fade in rather than pop. */}
          <div key={resultsKey} className="t-results">
            {shown.length === 0 ? (
              <div className="mt-10 rounded-2xl bg-white p-10 text-center text-[16px] text-[#666666]">
                No templates match.{" "}
                {filtered ? (
                  <button
                    type="button"
                    onClick={() => update(clearFilters(query))}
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
          </div>
          </>
          )}

          {children}
        </div>

        {!isBackdrop && <EventBar />}

        <TemplatePreviewDialog
          spec={open}
          onClose={() => update({ ...query, layout: undefined })}
          onSwitch={(code) => update({ ...query, layout: code })}
        />
      </div>
    </section>
  );
}
