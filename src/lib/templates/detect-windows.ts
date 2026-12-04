import type { PhotoWindow, TemplateSpec } from "./types";

export interface DetectOptions {
  /** Each of r, g and b must exceed this for a pixel to count as open. */
  readonly threshold?: number;
  /** Regions smaller than this fraction of the image are ignored. */
  readonly minAreaRatio?: number;
}

const ALPHA_OPEN = 16;

function isOpen(px: Uint8ClampedArray | Uint8Array, i: number, threshold: number): boolean {
  const o = i * 4;
  if (px[o + 3] < ALPHA_OPEN) return true;
  return px[o] > threshold && px[o + 1] > threshold && px[o + 2] > threshold;
}

/**
 * Finds photo windows: 4-connected regions of near-white or transparent
 * pixels, returned as bounding boxes sorted top-to-bottom, then left-to-right.
 */
export function detectWindows(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  opts: DetectOptions = {},
): readonly PhotoWindow[] {
  const threshold = opts.threshold ?? 235;
  const minArea = (opts.minAreaRatio ?? 0.01) * width * height;
  const total = width * height;
  const seen = new Uint8Array(total);
  const queue = new Int32Array(total);
  const found: PhotoWindow[] = [];

  for (let start = 0; start < total; start++) {
    if (seen[start] || !isOpen(rgba, start, threshold)) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    seen[start] = 1;
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    while (head < tail) {
      const i = queue[head++];
      const x = i % width;
      const y = (i - x) / width;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      const next = [
        x + 1 < width ? i + 1 : -1,
        x > 0 ? i - 1 : -1,
        y + 1 < height ? i + width : -1,
        y > 0 ? i - width : -1,
      ];
      for (const n of next) {
        if (n >= 0 && !seen[n] && isOpen(rgba, n, threshold)) {
          seen[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    if (w * h >= minArea) found.push({ x: x0, y: y0, w, h });
  }

  return [...found].sort((a, b) => a.y - b.y || a.x - b.x);
}

function iou(a: PhotoWindow, b: PhotoWindow): number {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  const union = a.w * a.h + b.w * b.h - inter;
  return union > 0 ? inter / union : 0;
}

const MATCH_THRESHOLD = 0.8;

/** Best candidate whose windows overlap the found ones (mean IoU ≥ 0.8), or null. */
export function matchLayout(
  found: readonly PhotoWindow[],
  candidates: readonly TemplateSpec[],
): { code: string; score: number } | null {
  let best: { code: string; score: number } | null = null;
  for (const c of candidates) {
    if (c.windows.length !== found.length || found.length === 0) continue;
    const score =
      found.reduce((sum, f) => sum + Math.max(...c.windows.map((w) => iou(f, w))), 0) / found.length;
    if (score >= MATCH_THRESHOLD && (!best || score > best.score)) best = { code: c.code, score };
  }
  return best;
}
