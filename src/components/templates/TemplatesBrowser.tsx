"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ZIPS } from "@/data/templates";
import { parseQuery, serializeQuery, type TemplateQuery } from "@/lib/templates/query";
import { filterTemplates, formatBytes } from "@/lib/templates/spec";
import type { PrintSize, TemplateSpec } from "@/lib/templates/types";
import FilterBar from "./FilterBar";
import TemplateCard from "./TemplateCard";
import TemplatePreviewDialog from "./TemplatePreviewDialog";
import { useClient } from "./TemplatesClient";
import { useChoice } from "./use-client-store";

export interface TemplatesBrowserProps {
  templates: readonly TemplateSpec[];
}

const ZIP_LABELS: Record<PrintSize, string> = {
  "4x6": "4×6",
  "6x4": "6×4",
  "2x6": "2×6 strip",
  "2x6-h": "2×6 horizontal",
};
const ALL_SIZES = Object.keys(ZIP_LABELS) as PrintSize[];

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
          className={`rounded-full px-5 py-2 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF] ${
            value === v ? "bg-[#1D1D1D] text-white" : "text-[#1D1D1D] hover:bg-[#F0F0F0]"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function ZipLinks({ size }: { size?: PrintSize }) {
  const sizes = size ? [size] : ALL_SIZES;
  return (
    <div className="mt-10 flex flex-wrap gap-3">
      {sizes.map((s) => (
        <a
          key={s}
          href={ZIPS[s].url}
          download
          className="inline-flex items-center gap-2 rounded-full border border-[#1D1D1D]/15 bg-white px-5 py-3 text-[14px] font-medium text-[#1D1D1D] hover:border-[#1D1D1D]/40"
        >
          Download all {ZIP_LABELS[s]} blanks (.zip)
          <span className="text-[#888888]">{formatBytes(ZIPS[s].bytes)}</span>
        </a>
      ))}
    </div>
  );
}

export default function TemplatesBrowser({ templates }: TemplatesBrowserProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = useMemo(() => parseQuery(new URLSearchParams(params.toString())), [params]);
  const chosen = useChoice();
  const { requestDesign } = useClient();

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
  const filtered = Boolean(query.size || query.photos || query.event);

  return (
    <section id="browse" aria-label="Templates" className="scroll-mt-24 px-6 lg:px-24 py-16">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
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

        <div className="mt-8">
          <FilterBar query={query} onChange={update} />
        </div>

        <p className="sr-only" aria-live="polite">
          {shown.length} {shown.length === 1 ? "template" : "templates"} shown
        </p>

        {shown.length === 0 ? (
          <div className="mt-12 rounded-2xl bg-white p-10 text-center text-[16px] text-[#666666]">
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
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((t) => (
              <TemplateCard
                key={t.id}
                template={t}
                isChosen={t.view === "blank" && t.code === chosen}
                onOpen={(id) => update({ ...query, layout: id })}
                onDesign={(t) => requestDesign(t, t.view === "example" ? t.id : undefined)}
              />
            ))}
          </div>
        )}

        {query.kind === "print" && query.view === "blank" && <ZipLinks size={query.size} />}

        <TemplatePreviewDialog
          spec={open}
          onClose={() => update({ ...query, layout: undefined })}
          onSwitch={(code) => update({ ...query, layout: code })}
        />
      </div>
    </section>
  );
}
