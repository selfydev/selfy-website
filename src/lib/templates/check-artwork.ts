import { matchLayout } from "./detect-windows";
import type { PhotoWindow, TemplateSize, TemplateSpec } from "./types";

export interface ArtworkInfo {
  readonly mime: string;
  readonly bytes: number;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly hasTransparency: boolean;
}

export type CheckId =
  | "type"
  | "too-large"
  | "size-match"
  | "scale"
  | "aspect"
  | "no-transparency"
  | "layout-mismatch"
  | "layout-unknown";

export interface ArtworkCheck {
  readonly id: CheckId;
  readonly level: "ok" | "warn" | "error";
  readonly message: string;
  readonly switchTo?: string;
}

export const MAX_ARTWORK_BYTES = 50 * 1024 * 1024;

const PREVIEWABLE = new Set(["image/png", "image/jpeg"]);
const ASPECT_TOLERANCE = 0.01;

/** Sheet names used in messages, with their width-to-height ratio. */
const SHEETS: ReadonlyArray<readonly [TemplateSize, string, number]> = [
  ["4x6", "4×6", 1200 / 1800],
  ["6x4", "6×4", 1800 / 1200],
  ["2x6", "2×6", 600 / 1800],
  ["2x6-h", "6×2", 1800 / 600],
  ["overlay-1x1", "square", 1],
];

const sheetName = (size: TemplateSize) => SHEETS.find(([s]) => s === size)?.[1] ?? size;
const sameRatio = (a: number, b: number) => Math.abs(a - b) <= ASPECT_TOLERANCE;

/** Runs before the file is decoded. Null means the file can be previewed. */
export function checkFileType(mime: string, bytes: number): ArtworkCheck | null {
  if (!PREVIEWABLE.has(mime)) {
    return { id: "type", level: "error", message: "Export a PNG or JPG from your PSD, AI or PDF to preview it." };
  }
  if (bytes > MAX_ARTWORK_BYTES) {
    return { id: "too-large", level: "error", message: "This file is over 50 MB. Export a smaller PNG or JPG." };
  }
  return null;
}

function checkSize(info: ArtworkInfo, spec: TemplateSpec): ArtworkCheck {
  if (info.widthPx === spec.widthPx && info.heightPx === spec.heightPx) {
    return { id: "size-match", level: "ok", message: `${spec.widthPx} × ${spec.heightPx} px, the right size.` };
  }
  const ratio = info.widthPx / info.heightPx;
  if (sameRatio(ratio, spec.widthPx / spec.heightPx)) {
    return { id: "scale", level: "warn", message: `Right shape, wrong size. Scale it to ${spec.widthPx} × ${spec.heightPx} px.` };
  }
  const other = SHEETS.find(([size, , r]) => size !== spec.size && sameRatio(ratio, r));
  const message = other
    ? `This is a ${other[1]} file, but you've picked a ${sheetName(spec.size)} template.`
    : "This file's shape doesn't match this template.";
  return { id: "aspect", level: "error", message };
}

export function checkArtwork(info: ArtworkInfo, spec: TemplateSpec): readonly ArtworkCheck[] {
  const size = checkSize(info, spec);
  const transparency: ArtworkCheck[] =
    spec.kind === "digital" && !info.hasTransparency
      ? [{ id: "no-transparency", level: "warn", message: "Your overlay has no see-through area, so guests' photos won't show." }]
      : [];
  return [size, ...transparency];
}

export function checkLayout(
  found: readonly PhotoWindow[],
  spec: TemplateSpec,
  sameSize: readonly TemplateSpec[],
): ArtworkCheck {
  const match = matchLayout(found, sameSize);
  if (!match) {
    return { id: "layout-unknown", level: "warn", message: `We couldn't spot the photo windows. Make sure you used layout ${spec.code}.` };
  }
  if (match.code === spec.code) {
    return { id: "layout-mismatch", level: "ok", message: `Matches layout ${spec.code}.` };
  }
  return { id: "layout-mismatch", level: "warn", message: `This looks like ${match.code}, not ${spec.code}.`, switchTo: match.code };
}

/** Longest edge of the copy we analyse in the browser. */
export const ANALYSIS_LONG_EDGE = 600;

/** Factor to shrink an image so its long edge is at most ANALYSIS_LONG_EDGE. Never enlarges. */
export function previewScale(widthPx: number, heightPx: number): number {
  return Math.min(1, ANALYSIS_LONG_EDGE / Math.max(widthPx, heightPx));
}

export function hasTransparency(rgba: Uint8ClampedArray): boolean {
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 255) return true;
  return false;
}

/** Windows found on a shrunk copy, mapped back to full-size pixels. */
export function scaleWindows(windows: readonly PhotoWindow[], factor: number): readonly PhotoWindow[] {
  return windows.map((w) => ({
    x: Math.round(w.x * factor),
    y: Math.round(w.y * factor),
    w: Math.round(w.w * factor),
    h: Math.round(w.h * factor),
  }));
}
