import { describe, expect, it } from "vitest";
import {
  filterTemplates,
  formatBytes,
  groupBySize,
  photosLabel,
  labelFor,
  photoShapeOf,
  pxToMm,
  sizeFromPixels,
} from "../spec";
import type { PhotoWindow, TemplateSpec } from "../types";

const win = (w: number, h: number, x = 0, y = 0): PhotoWindow => ({ x, y, w, h });

function spec(overrides: Partial<TemplateSpec>): TemplateSpec {
  return {
    id: "t",
    code: "4x6-C",
    kind: "print",
    view: "blank",
    size: "4x6",
    widthPx: 1200,
    heightPx: 1800,
    dpi: 300,
    safePx: 38,
    windows: [win(542, 723), win(542, 723), win(542, 723)],
    preview: "/p.webp",
    downloads: [],
    ...overrides,
  };
}

describe("pxToMm", () => {
  it("converts at 300 DPI to one decimal", () => {
    expect(pxToMm(1200)).toBe(101.6);
    expect(pxToMm(1800)).toBe(152.4);
    expect(pxToMm(600)).toBe(50.8);
  });
});

describe("sizeFromPixels", () => {
  it("recognises every supported size", () => {
    expect(sizeFromPixels(1200, 1800)).toBe("4x6");
    expect(sizeFromPixels(1800, 1200)).toBe("6x4");
    expect(sizeFromPixels(600, 1800)).toBe("2x6");
    expect(sizeFromPixels(1800, 600)).toBe("2x6-h");
    expect(sizeFromPixels(2048, 2048)).toBe("overlay-1x1");
  });
  it("rejects 6x6 and unknown sizes", () => {
    expect(sizeFromPixels(1800, 1800)).toBeNull();
    expect(sizeFromPixels(100, 100)).toBeNull();
  });
});

describe("photoShapeOf", () => {
  it("classifies by window aspect", () => {
    expect(photoShapeOf([win(542, 723)])).toBe("portrait");
    expect(photoShapeOf([win(1080, 808)])).toBe("landscape");
    expect(photoShapeOf([win(480, 480)])).toBe("square");
    expect(photoShapeOf([])).toBeUndefined();
  });
});

describe("labelFor", () => {
  it("describes print sheets", () => {
    expect(labelFor(spec({}))).toBe("4×6 portrait · 3 photos · portrait photos");
    expect(labelFor(spec({ size: "6x4", widthPx: 1800, heightPx: 1200 }))).toMatch(/^6×4 landscape · /);
    expect(labelFor(spec({ size: "2x6", widthPx: 600 }))).toMatch(/^2×6 strip · /);
    expect(labelFor(spec({ size: "2x6-h", widthPx: 1800, heightPx: 600 }))).toMatch(/^2×6 strip, horizontal · /);
  });
  it("uses singular for one photo", () => {
    expect(labelFor(spec({ windows: [win(1016, 1016)] }))).toBe("4×6 portrait · 1 photo · square photo");
  });
  it("describes the overlay", () => {
    expect(
      labelFor(spec({ kind: "digital", size: "overlay-1x1", widthPx: 2048, heightPx: 2048, windows: [] })),
    ).toBe("Digital overlay · 2048 × 2048");
  });
});

describe("filterTemplates", () => {
  const all: readonly TemplateSpec[] = [
    spec({ id: "a" }),
    spec({ id: "b", size: "6x4", windows: [win(1, 1)] }),
    spec({ id: "c", kind: "digital", size: "overlay-1x1", windows: [] }),
    spec({ id: "d", view: "example", eventTypes: ["wedding"] }),
    spec({ id: "e", view: "example", eventTypes: ["corporate"] }),
  ];
  const ids = (r: readonly TemplateSpec[]) => r.map((t) => t.id);

  it("filters by kind and view", () => {
    expect(ids(filterTemplates(all, { kind: "print", view: "blank" }))).toEqual(["a", "b"]);
    expect(ids(filterTemplates(all, { kind: "digital", view: "blank" }))).toEqual(["c"]);
  });
  it("applies size and photo count", () => {
    expect(ids(filterTemplates(all, { kind: "print", view: "blank", size: "6x4" }))).toEqual(["b"]);
    expect(ids(filterTemplates(all, { kind: "print", view: "blank", photos: 3 }))).toEqual(["a"]);
  });
  it("applies event only to examples", () => {
    expect(ids(filterTemplates(all, { kind: "print", view: "example", event: "wedding" }))).toEqual(["d"]);
    expect(ids(filterTemplates(all, { kind: "print", view: "blank", event: "wedding" }))).toEqual(["a", "b"]);
  });
  it("returns a new array", () => {
    expect(filterTemplates(all, { kind: "print", view: "blank" })).not.toBe(all);
  });
});

describe("formatBytes", () => {
  it("formats KB and MB", () => {
    expect(formatBytes(642000)).toBe("627 KB");
    expect(formatBytes(3_500_000)).toBe("3.3 MB");
  });
});

describe("windowSummary", () => {
  it("groups equal windows and keeps the first-seen order", async () => {
    const { windowSummary } = await import("../spec");
    const w = (x: number, ww: number, h: number) => ({ x, y: 0, w: ww, h });
    expect(windowSummary([w(0, 542, 723), w(1, 542, 723), w(2, 542, 723)])).toBe("542 × 723 (×3)");
    expect(windowSummary([w(0, 1080, 700), w(1, 500, 500), w(2, 500, 500)])).toBe("1080 × 700, 500 × 500 (×2)");
    expect(windowSummary([])).toBe("");
  });
});

describe("groupBySize", () => {
  it("groups templates by sheet size, keeping their order, with a heading for each", () => {
    const a = spec({ id: "a", size: "4x6" });
    const b = spec({ id: "b", size: "6x4" });
    const c = spec({ id: "c", size: "4x6" });
    const groups = groupBySize([a, b, c]);
    expect(groups.map((g) => [g.size, g.label, g.items.map((t) => t.id)])).toEqual([
      ["4x6", "4×6 portrait", ["a", "c"]],
      ["6x4", "6×4 landscape", ["b"]],
    ]);
  });

  it("returns no groups for no templates", () => {
    expect(groupBySize([])).toEqual([]);
  });
});

describe("photosLabel", () => {
  it("describes the photo windows without the sheet size", () => {
    expect(photosLabel(spec({ windows: [win(542, 723), win(542, 723)] }))).toBe("2 photos · portrait photos");
    expect(photosLabel(spec({ windows: [win(500, 500)] }))).toBe("1 photo · square photo");
  });

  it("gives the pixel size for the overlay", () => {
    expect(photosLabel(spec({ kind: "digital", size: "overlay-1x1", widthPx: 2048, heightPx: 2048, windows: [] }))).toBe("2048 × 2048 px");
  });
});
