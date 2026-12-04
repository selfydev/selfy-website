"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ZIPS } from "@/data/templates";
import { parseQuery, serializeQuery, type TemplateQuery } from "@/lib/templates/query";
import { filterTemplates, formatBytes, groupBySize, type SizeGroup } from "@/lib/templates/spec";
import type { PrintSize, TemplateSpec } from "@/lib/templates/types";
import { EventBar, EventSidebar } from "./EventSidebar";
import FilterBar from "./FilterBar";
import { KindBanner, KindSwitch } from "./KindSwitch";
import Segmented from "./Segmented";
import TemplateCard from "./TemplateCard";
import TemplatePreviewDialog from "./TemplatePreviewDialog";
import { useChoice } from "./use-client-store";

export interface TemplatesBrowserProps {
  templates: readonly TemplateSpec[];
  /** Shown under the grid, in the same column (the FAQ). */
  children?: React.ReactNode;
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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 id={id} className="text-[20px] font-medium tracking-tight text-[#1D1D1D]">
              <span className="text-[#888888]">Print ·</span> {group.label}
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
  const filtered = Boolean(query.size || query.photos || query.event);
  const isPrint = query.kind === "print";
  const switchKind = (kind: TemplateQuery["kind"]) => update({ kind, view: query.view });

  return (
    <section id="browse" tabIndex={-1} aria-label="Templates" className="scroll-mt-24 px-6 py-12 focus:outline-none lg:px-24 lg:py-16">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[280px_minmax(0,1fr)]">
        <EventSidebar />

        <div className="t-unlock-item" style={{ "--reveal-index": 1 } as React.CSSProperties}>
          <KindSwitch kind={query.kind} onChange={switchKind} />
          <KindBanner kind={query.kind} onChange={switchKind} />

          <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-10">
            <Segmented
              label="Show"
              value={query.view}
              options={[["blank", "Blank"], ["example", "Examples"]]}
              onChange={(view) => update({ kind: query.kind, view, size: query.size, photos: query.photos })}
            />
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

        <EventBar />

        <TemplatePreviewDialog
          spec={open}
          onClose={() => update({ ...query, layout: undefined })}
          onSwitch={(code) => update({ ...query, layout: code })}
        />
      </div>
    </section>
  );
}
