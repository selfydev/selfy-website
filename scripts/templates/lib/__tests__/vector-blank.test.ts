import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildEps, buildPdf, type BlankDrawing } from "../vector-blank";

const base: BlankDrawing = {
  widthPx: 1800,
  heightPx: 1200,
  dpi: 300,
  background: { r: 95, g: 99, b: 104 },
  windows: [
    { x: 60, y: 520, w: 824, h: 620 },
    { x: 916, y: 520, w: 824, h: 620 },
  ],
  safePx: 38,
  code: "6x4-C",
  cutLines: "none",
  faceZone: false,
};

describe("buildPdf", () => {
  it("makes one page at the print size in points", async () => {
    const doc = await PDFDocument.load(await buildPdf(base));
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBe(432);
    expect(height).toBe(288);
  });
});

describe("buildEps", () => {
  const eps = buildEps(base);
  it("has an EPS header and bounding box", () => {
    expect(eps.startsWith("%!PS-Adobe-3.0 EPSF-3.0")).toBe(true);
    expect(eps).toContain("%%BoundingBox: 0 0 432 288");
  });
  it("fills the background and each window", () => {
    expect(eps.match(/rectfill/g)).toHaveLength(3);
  });
  it("labels windows and the layout code", () => {
    expect(eps).toContain("(824 x 620)");
    expect(eps).toContain("(selfy 6x4-C)");
  });
  it("draws both strip cut lines", () => {
    const strip = buildEps({ ...base, widthPx: 600, heightPx: 1800, cutLines: "vertical-strip" });
    expect(strip.match(/% cut/g)).toHaveLength(2);
  });
  it("draws the face zone for overlays without a background", () => {
    const overlay = buildEps({
      ...base, widthPx: 2048, heightPx: 2048, background: null, windows: [], faceZone: true, safePx: 64,
    });
    expect(overlay).toContain("% face zone");
    expect(overlay.match(/rectfill/g)).toBeNull();
  });
});
