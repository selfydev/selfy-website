import type { PhotoShape, PhotoWindow, TemplateFilters, TemplateSize, TemplateSpec } from "./types";

const MM_PER_INCH = 25.4;

/** Pixel length to millimetres at the given DPI, rounded to 1 decimal place. */
export function pxToMm(px: number, dpi = 300): number {
  return Math.round((px / dpi) * MM_PER_INCH * 10) / 10;
}

const SIZES: ReadonlyArray<readonly [number, number, TemplateSize]> = [
  [1200, 1800, "4x6"],
  [1800, 1200, "6x4"],
  [600, 1800, "2x6"],
  [1800, 600, "2x6-h"],
  [2048, 2048, "overlay-1x1"],
];

export function sizeFromPixels(w: number, h: number): TemplateSize | null {
  return SIZES.find(([sw, sh]) => sw === w && sh === h)?.[2] ?? null;
}

export function photoShapeOf(windows: readonly PhotoWindow[]): PhotoShape | undefined {
  const first = windows[0];
  if (!first) return undefined;
  const ratio = first.w / first.h;
  if (ratio > 1.1) return "landscape";
  if (ratio < 0.9) return "portrait";
  return "square";
}

const SHEET_LABELS: Record<TemplateSize, string> = {
  "4x6": "4×6 portrait",
  "6x4": "6×4 landscape",
  "2x6": "2×6 strip",
  "2x6-h": "2×6 strip, horizontal",
  "overlay-1x1": "Digital overlay",
};

export function labelFor(t: TemplateSpec): string {
  if (t.size === "overlay-1x1") return `${SHEET_LABELS[t.size]} · ${t.widthPx} × ${t.heightPx}`;
  const count = t.windows.length;
  const photos = `${count} ${count === 1 ? "photo" : "photos"}`;
  const shape = t.photoShape ?? photoShapeOf(t.windows);
  return shape ? `${SHEET_LABELS[t.size]} · ${photos} · ${shape} photos` : `${SHEET_LABELS[t.size]} · ${photos}`;
}

export function filterTemplates(
  all: readonly TemplateSpec[],
  f: TemplateFilters,
): readonly TemplateSpec[] {
  return all.filter(
    (t) =>
      t.kind === f.kind &&
      t.view === f.view &&
      (f.size === undefined || t.size === f.size) &&
      (f.photos === undefined || t.windows.length === f.photos) &&
      (f.view !== "example" || f.event === undefined || (t.eventTypes ?? []).includes(f.event)),
  );
}

export function formatBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(n / 1024)} KB`;
}

/** "542 × 723 (×3), 480 × 480" */
export function windowSummary(windows: readonly PhotoWindow[]): string {
  const counts = windows.reduce<ReadonlyMap<string, number>>((acc, w) => {
    const key = `${w.w} × ${w.h}`;
    return new Map(acc).set(key, (acc.get(key) ?? 0) + 1);
  }, new Map());
  return [...counts].map(([size, n]) => (n > 1 ? `${size} (×${n})` : size)).join(", ");
}
