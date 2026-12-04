import { describe, expect, it } from "vitest";
import { detectWindows, matchLayout } from "../detect-windows";
import type { PhotoWindow, TemplateSpec } from "../types";

const W = 400;
const H = 300;

function image(fill: [number, number, number, number]): Uint8ClampedArray {
  const px = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) px.set(fill, i * 4);
  return px;
}

function paint(px: Uint8ClampedArray, r: PhotoWindow, c: [number, number, number, number]) {
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) px.set(c, (y * W + x) * 4);
}

const A1 = { x: 20, y: 20, w: 150, h: 100 };
const A2 = { x: 200, y: 20, w: 150, h: 100 };

function candidate(code: string, windows: PhotoWindow[]): TemplateSpec {
  return {
    id: code, code, kind: "print", view: "blank", size: "6x4", widthPx: W, heightPx: H,
    dpi: 300, safePx: 38, windows, preview: "", downloads: [],
  };
}

describe("detectWindows", () => {
  it("finds white rectangles on grey, sorted", () => {
    const px = image([100, 100, 100, 255]);
    paint(px, A2, [255, 255, 255, 255]);
    paint(px, A1, [250, 250, 250, 255]);
    expect(detectWindows(px, W, H)).toEqual([A1, A2]);
  });
  it("treats transparent pixels as windows", () => {
    const px = image([100, 100, 100, 255]);
    paint(px, A1, [0, 0, 0, 0]);
    expect(detectWindows(px, W, H)).toEqual([A1]);
  });
  it("ignores small white specks", () => {
    const px = image([100, 100, 100, 255]);
    paint(px, { x: 5, y: 5, w: 10, h: 10 }, [255, 255, 255, 255]);
    expect(detectWindows(px, W, H)).toEqual([]);
  });
  it("returns the whole image when all white", () => {
    expect(detectWindows(image([255, 255, 255, 255]), W, H)).toEqual([{ x: 0, y: 0, w: W, h: H }]);
  });
});

describe("matchLayout", () => {
  const a = candidate("A", [A1, A2]);
  const b = candidate("B", [{ x: 20, y: 20, w: 330, h: 100 }]);
  const c = candidate("C", [{ x: 20, y: 150, w: 150, h: 100 }, { x: 200, y: 150, w: 150, h: 100 }]);

  it("picks the closest candidate with the same count", () => {
    const m = matchLayout([A1, A2], [a, b]);
    expect(m?.code).toBe("A");
    expect(m!.score).toBeGreaterThanOrEqual(0.9);
  });
  it("returns null below 0.8", () => {
    expect(matchLayout([A1, A2], [c])).toBeNull();
  });
  it("returns null when no candidate has the same count", () => {
    expect(matchLayout([A1, A2, { x: 0, y: 200, w: 50, h: 50 }], [a, b])).toBeNull();
  });
});
