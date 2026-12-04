import { describe, expect, it } from "vitest";
import { checkArtwork, checkFileType, checkLayout, type ArtworkInfo } from "../check-artwork";
import type { PhotoWindow, TemplateSpec } from "../types";

const win = (x: number, y: number, w: number, h: number): PhotoWindow => ({ x, y, w, h });

const spec = (over: Partial<TemplateSpec>): TemplateSpec => ({
  id: "4x6-C", code: "4x6-C", kind: "print", view: "blank", size: "4x6",
  widthPx: 1200, heightPx: 1800, dpi: 300, safePx: 38, windows: [],
  preview: "/p.webp", downloads: [], ...over,
});

const C = spec({ windows: [win(60, 100, 1080, 700), win(60, 900, 1080, 700)] });
const E = spec({ id: "4x6-E", code: "4x6-E", windows: [win(60, 60, 500, 500), win(640, 60, 500, 500), win(60, 640, 500, 500), win(640, 640, 500, 500)] });
const OVERLAY = spec({ id: "OVERLAY", code: "OVERLAY", kind: "digital", size: "overlay-1x1", widthPx: 2048, heightPx: 2048, dpi: 72, safePx: 64 });

const info = (over: Partial<ArtworkInfo>): ArtworkInfo => ({
  mime: "image/png", bytes: 1e6, widthPx: 1200, heightPx: 1800, hasTransparency: true, ...over,
});

const byId = (checks: readonly { id: string }[], id: string) => checks.find((c) => c.id === id);

describe("checkFileType", () => {
  it.each(["image/heic", "application/pdf", "image/vnd.adobe.photoshop"])("rejects %s", (mime) => {
    expect(checkFileType(mime, 1e6)).toEqual({
      id: "type", level: "error", message: "Export a PNG or JPG from your PSD, AI or PDF to preview it.",
    });
  });

  it("rejects files over 50 MB", () => {
    expect(checkFileType("image/png", 60e6)).toEqual({
      id: "too-large", level: "error", message: "This file is over 50 MB. Export a smaller PNG or JPG.",
    });
  });

  it("accepts a JPG under the limit", () => {
    expect(checkFileType("image/jpeg", 1e6)).toBeNull();
  });
});

describe("checkArtwork", () => {
  it("passes the exact size", () => {
    expect(byId(checkArtwork(info({}), C), "size-match")).toEqual({
      id: "size-match", level: "ok", message: "1200 × 1800 px, the right size.",
    });
  });

  it("warns when the shape is right but the size is not", () => {
    expect(byId(checkArtwork(info({ widthPx: 2400, heightPx: 3600 }), C), "scale")).toEqual({
      id: "scale", level: "warn", message: "Right shape, wrong size. Scale it to 1200 × 1800 px.",
    });
  });

  it("names the sheet when a 6x4 file is dropped on a 4x6 template", () => {
    expect(byId(checkArtwork(info({ widthPx: 1800, heightPx: 1200 }), C), "aspect")).toEqual({
      id: "aspect", level: "error", message: "This is a 6×4 file, but you've picked a 4×6 template.",
    });
  });

  it("uses the generic message for an unknown shape", () => {
    expect(byId(checkArtwork(info({ widthPx: 1000, heightPx: 1700 }), C), "aspect")).toEqual({
      id: "aspect", level: "error", message: "This file's shape doesn't match this template.",
    });
  });

  it("warns when an overlay has no transparency", () => {
    expect(byId(checkArtwork(info({ widthPx: 2048, heightPx: 2048, hasTransparency: false }), OVERLAY), "no-transparency")).toEqual({
      id: "no-transparency", level: "warn", message: "Your overlay has no see-through area, so guests' photos won't show.",
    });
  });

  it("adds no transparency check to an overlay that has it", () => {
    expect(byId(checkArtwork(info({ widthPx: 2048, heightPx: 2048 }), OVERLAY), "no-transparency")).toBeUndefined();
  });

  it("does not check transparency on print", () => {
    expect(byId(checkArtwork(info({ hasTransparency: false }), C), "no-transparency")).toBeUndefined();
  });

  it("returns a new array and leaves the spec unchanged", () => {
    const before = JSON.stringify(C);
    const a = checkArtwork(info({}), C);
    const b = checkArtwork(info({}), C);
    expect(a).not.toBe(b);
    expect(JSON.stringify(C)).toBe(before);
  });
});

describe("checkLayout", () => {
  it("suggests the layout the artwork actually matches", () => {
    expect(checkLayout(E.windows, C, [C, E])).toEqual({
      id: "layout-mismatch", level: "warn", message: "This looks like 4x6-E, not 4x6-C.", switchTo: "4x6-E",
    });
  });

  it("confirms a match with the open layout", () => {
    expect(checkLayout(C.windows, C, [C, E])).toEqual({
      id: "layout-mismatch", level: "ok", message: "Matches layout 4x6-C.",
    });
  });

  it("warns when no window layout is recognised", () => {
    expect(checkLayout([win(0, 0, 10, 10)], C, [C, E])).toEqual({
      id: "layout-unknown", level: "warn", message: "We couldn't spot the photo windows. Make sure you used layout 4x6-C.",
    });
  });
});

describe("pixel helpers", () => {
  it("finds any see-through pixel", async () => {
    const { hasTransparency } = await import("../check-artwork");
    const opaque = new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 255]);
    const clear = new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 254]);
    expect(hasTransparency(opaque)).toBe(false);
    expect(hasTransparency(clear)).toBe(true);
  });

  it("scales windows found on a small copy back to full size", async () => {
    const { scaleWindows } = await import("../check-artwork");
    const found = [{ x: 20, y: 70, w: 181, h: 241 }];
    expect(scaleWindows(found, 1200 / 400)).toEqual([{ x: 60, y: 210, w: 543, h: 723 }]);
  });

  it("picks a preview scale of at most 600 px on the long edge", async () => {
    const { previewScale } = await import("../check-artwork");
    expect(previewScale(1200, 1800)).toBeCloseTo(600 / 1800);
    expect(previewScale(300, 200)).toBe(1);
  });
});
