import type { BrowseKind, EventType, PrintSize, TemplateFilters, TemplateView } from "./types";

export type TemplateQuery = TemplateFilters & { readonly layout?: string };

const KINDS: readonly BrowseKind[] = ["print", "digital", "backdrop"];
const VIEWS: readonly TemplateView[] = ["blank", "example"];
const SIZES: readonly PrintSize[] = ["4x6", "6x4", "2x6", "2x6-h"];
const PHOTOS = [1, 2, 3, 4] as const;
const EVENTS: readonly EventType[] = ["wedding", "corporate", "brand", "party", "exhibition", "seasonal"];
const MAX_LAYOUT_LENGTH = 20;

function oneOf<T extends string | number>(allowed: readonly T[], raw: string | null): T | undefined {
  if (raw === null) return undefined;
  return allowed.find((a) => String(a) === raw);
}

/** Reads filters from the URL. Anything unknown falls back to the default: digital, since every event has an overlay. */
export function parseQuery(params: URLSearchParams): TemplateQuery {
  const kind = oneOf(KINDS, params.get("type")) ?? "digital";
  const view = (kind !== "backdrop" && oneOf(VIEWS, params.get("view"))) || "blank";
  const size = kind === "print" ? oneOf(SIZES, params.get("size")) : undefined;
  const photos = kind === "print" ? oneOf(PHOTOS, params.get("photos")) : undefined;
  const event = view === "example" ? oneOf(EVENTS, params.get("event")) : undefined;
  const rawLayout = params.get("layout");
  const layout = rawLayout && rawLayout.length <= MAX_LAYOUT_LENGTH ? rawLayout : undefined;
  return {
    kind,
    view,
    ...(size && { size }),
    ...(photos && { photos }),
    ...(event && { event }),
    ...(layout && { layout }),
  };
}

/** Writes filters back to a query string, leaving out defaults. */
export function serializeQuery(f: TemplateQuery): string {
  const params = new URLSearchParams();
  if (f.kind !== "digital") params.set("type", f.kind);
  if (f.view !== "blank") params.set("view", f.view);
  if (f.kind === "print" && f.size) params.set("size", f.size);
  if (f.kind === "print" && f.photos) params.set("photos", String(f.photos));
  if (f.view === "example" && f.event) params.set("event", f.event);
  if (f.layout) params.set("layout", f.layout);
  return params.toString();
}

/** How many narrowing filters are on. Kind and view are tabs, not filters. */
export function activeFilterCount(q: TemplateQuery): number {
  return [q.size, q.photos, q.event].filter(Boolean).length;
}

/** The same tab with every filter off and nothing open. */
export function clearFilters(q: TemplateQuery): TemplateQuery {
  return { kind: q.kind, view: q.view };
}
