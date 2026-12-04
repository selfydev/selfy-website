import { labelFor, pxToMm, windowSummary } from "@/lib/templates/spec";
import type { TemplateSpec } from "@/lib/templates/types";

function rows(t: TemplateSpec): ReadonlyArray<readonly [string, string]> {
  const print = t.kind === "print";
  const all: Array<readonly [string, string] | null> = [
    ["Layout", t.code],
    ["Size", labelFor(t)],
    ["Pixels", `${t.widthPx} × ${t.heightPx} px`],
    ["Print size", print ? `${pxToMm(t.widthPx, t.dpi)} × ${pxToMm(t.heightPx, t.dpi)} mm` : "Screen only"],
    print ? ["Resolution", `${t.dpi} DPI`] : null,
    print ? ["Bleed", "Built into the template"] : null,
    ["Safe area", print ? `${t.safePx} px (${pxToMm(t.safePx, t.dpi)} mm)` : `${t.safePx} px`],
    t.windows.length > 0 ? ["Photo windows", windowSummary(t.windows)] : null,
  ];
  return all.filter((r): r is readonly [string, string] => r !== null);
}

export default function SpecList({ spec }: { spec: TemplateSpec }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[14px]">
      {rows(spec).map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="text-[#888888]">{term}</dt>
          <dd className="text-[#1D1D1D]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
