import generated from "./templates.generated.json";
import { photoShapeOf } from "@/lib/templates/spec";
import type {
  DownloadFile,
  EventType,
  PhotoWindow,
  PrintSize,
  TemplateKind,
  TemplateSize,
  TemplateSpec,
} from "@/lib/templates/types";

const PRINT_SAFE_PX = 38;
const OVERLAY_SAFE_PX = 64;

/** A curated example, entered by hand. Its preview and size come from the build. */
export interface ExampleEntry {
  readonly id: string;
  readonly title: string;
  readonly kind: TemplateKind;
  /** Code of the blank layout this example is built on. */
  readonly code: string;
  readonly eventTypes: readonly EventType[];
  readonly downloads: readonly DownloadFile[];
}

interface GeneratedItem {
  readonly size: string;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly windows: readonly PhotoWindow[];
  readonly preview: string;
}
interface GeneratedLayout extends GeneratedItem {
  readonly code: string;
  readonly salsaName: string;
  readonly downloads: readonly DownloadFile[];
}
interface GeneratedExample extends GeneratedItem {
  readonly id: string;
}

/** Filled in with Sam's 10 to 20 curated examples (plan Task 12). */
export const EXAMPLES: readonly ExampleEntry[] = Object.freeze([]);

function specFor(size: TemplateSize) {
  return size === "overlay-1x1"
    ? { kind: "digital" as const, dpi: 72 as const, safePx: OVERLAY_SAFE_PX }
    : { kind: "print" as const, dpi: 300 as const, safePx: PRINT_SAFE_PX };
}

function blankFrom(l: GeneratedLayout): TemplateSpec {
  const size = l.size as TemplateSize;
  return Object.freeze({
    id: l.code,
    code: l.code,
    view: "blank" as const,
    size,
    ...specFor(size),
    widthPx: l.widthPx,
    heightPx: l.heightPx,
    windows: l.windows,
    photoShape: photoShapeOf(l.windows),
    salsaName: l.salsaName,
    preview: l.preview,
    downloads: l.downloads,
  });
}

function exampleFrom(e: ExampleEntry, blanks: ReadonlyMap<string, TemplateSpec>): TemplateSpec {
  const blank = blanks.get(e.code);
  if (!blank) throw new Error(`Example ${e.id}: no blank layout with code ${e.code}`);
  const built = (generated.examples as readonly GeneratedExample[]).find((g) => g.id === e.id);
  if (!built) throw new Error(`Example ${e.id}: no preview. Run npm run templates:build -- --examples <folder>`);
  const size = built.size as TemplateSize;
  return Object.freeze({
    id: e.id,
    code: e.code,
    view: "example" as const,
    size,
    ...specFor(size),
    kind: e.kind,
    widthPx: built.widthPx,
    heightPx: built.heightPx,
    windows: built.windows.length > 0 ? built.windows : blank.windows,
    photoShape: blank.photoShape,
    eventTypes: e.eventTypes,
    title: e.title,
    salsaName: blank.salsaName,
    preview: built.preview,
    downloads: e.downloads,
  });
}

const SHEET_ORDER: readonly TemplateSize[] = ["4x6", "6x4", "2x6", "2x6-h", "overlay-1x1"];
const bySheetThenCode = (a: TemplateSpec, b: TemplateSpec) =>
  SHEET_ORDER.indexOf(a.size) - SHEET_ORDER.indexOf(b.size) || a.code.localeCompare(b.code);

const BLANKS = (generated.layouts as readonly GeneratedLayout[]).map(blankFrom).sort(bySheetThenCode);
const BY_CODE: ReadonlyMap<string, TemplateSpec> = new Map(BLANKS.map((b) => [b.code, b]));

export const TEMPLATES: readonly TemplateSpec[] = Object.freeze([
  ...BLANKS,
  ...EXAMPLES.map((e) => exampleFrom(e, BY_CODE)),
]);

const BY_ID: ReadonlyMap<string, TemplateSpec> = new Map(TEMPLATES.map((t) => [t.id, t]));

export function getTemplate(id: string): TemplateSpec | undefined {
  return BY_ID.get(id);
}

/** Blank layouts only. */
export function getByCode(code: string): TemplateSpec | undefined {
  return BY_CODE.get(code);
}

/** One zip of every blank per print size. */
export const ZIPS: Readonly<Record<PrintSize, { readonly url: string; readonly bytes: number }>> = Object.freeze(
  generated.zips as Record<PrintSize, { url: string; bytes: number }>,
);
