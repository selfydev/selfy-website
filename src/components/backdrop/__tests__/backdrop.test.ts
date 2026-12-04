import { describe, expect, it } from "vitest";
import { TYPES, deliveryFor, estimate, sizeMm, tiersFor, workingDaysUntil } from "../pricing";
import { templatePdf } from "../template-pdf";

const FRI_4_DEC = new Date(2026, 11, 4);

describe("workingDaysUntil", () => {
  it("counts weekdays strictly between today and the event", () => {
    expect(workingDaysUntil("2026-12-08", FRI_4_DEC)).toBe(1); // Mon only
    expect(workingDaysUntil("2026-12-11", FRI_4_DEC)).toBe(4); // Mon to Thu
  });
  it("flags today and past dates", () => {
    expect(workingDaysUntil("2026-12-04", FRI_4_DEC)).toBe(-1);
    expect(workingDaysUntil("nope", FRI_4_DEC)).toBeNull();
  });
});

describe("roller banner pricing", () => {
  const standard = TYPES.roller.presets[1];
  const tiers = tiersFor("roller", standard);

  it("uses the exact supplier size", () => {
    expect(sizeMm("roller", standard)).toEqual({ w: 850, h: 2000 });
    expect(sizeMm("roller", TYPES.roller.presets[6])).toEqual({ w: 2000, h: 3000 });
  });

  it("picks the cheapest tier that arrives in time", () => {
    expect(deliveryFor(tiers, 10).kind).toBe("standard");
    expect(deliveryFor(tiers, 3).kind).toBe("express");
    expect(deliveryFor(tiers, 1).kind).toBe("nextDay");
    expect(deliveryFor(tiers, 0).kind).toBe("tooSoon");
  });

  it("adds VAT, then £35 + 25% to the supplier price", () => {
    // 33.06 x 1.2 x 1.25 + 35 = 84.59
    expect(estimate(deliveryFor(tiers, 10))).toEqual({ low: 85, high: 95 });
    expect(estimate(deliveryFor(tiers, 0))).toBeNull();
  });

  it("adds Selfy's rush fee on top of the faster tier", () => {
    // 34.71 x 1.2 x 1.25 + 35 + 30 = 117.07
    expect(estimate(deliveryFor(tiers, 3))).toEqual({ low: 115, high: 130 });
    // 36.45 x 1.2 x 1.25 + 35 + 60 = 149.68
    expect(estimate(deliveryFor(tiers, 1))).toEqual({ low: 150, high: 165 });
  });
});

describe("templatePdf", () => {
  const pdf = templatePdf({ product: "Roller banner", w: 850, h: 2000, safe: 25, lowZone: 150 });

  it("is 1:1 with 3 mm bleed", () => {
    expect(pdf).toContain("/MediaBox [0 0 2426.46 5686.3]");
    expect(pdf).toContain("/TrimBox [8.5 8.5 2417.96 5677.8]");
  });

  it("has a valid cross-reference table", () => {
    const start = Number(/startxref\n(\d+)/.exec(pdf)?.[1]);
    expect(pdf.slice(start, start + 4)).toBe("xref");
    const offsets = [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    offsets.forEach((o, i) => expect(pdf.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`));
  });

  it("keeps the stream length honest", () => {
    const m = /<< \/Length (\d+) >>\nstream\n/.exec(pdf);
    const body = pdf.slice(m!.index + m![0].length);
    expect(body.slice(Number(m![1]), Number(m![1]) + 10)).toBe("\nendstream");
  });
});
