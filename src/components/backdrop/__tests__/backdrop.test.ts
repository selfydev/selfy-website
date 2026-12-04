import { describe, expect, it } from "vitest";
import { TYPES, deliveryFor, earliestEventDate, estimate, sizeMm, tiersFor, workingDaysUntil } from "../pricing";
import { templatePdf } from "../template-pdf";

// 10:00 UK time (GMT in December), before every cutoff.
const FRI_4_DEC = new Date(Date.UTC(2026, 11, 4, 10));
const at = (iso: string, hourUk: number) => new Date(`${iso}T${String(hourUk).padStart(2, "0")}:00:00Z`);

describe("workingDaysUntil", () => {
  it("counts weekdays strictly between today and the event", () => {
    expect(workingDaysUntil("2026-12-08", FRI_4_DEC)).toBe(1); // Mon only
    expect(workingDaysUntil("2026-12-11", FRI_4_DEC)).toBe(4); // Mon to Thu
  });
  it("skips bank holidays", () => {
    // Thu 24 Dec to Wed 30 Dec: Fri 25 and Mon 28 are bank holidays, so only Tue 29 counts.
    expect(workingDaysUntil("2026-12-30", at("2026-12-24", 10))).toBe(1);
  });

  it("loses today after the printer's cutoff", () => {
    expect(workingDaysUntil("2026-12-08", at("2026-12-04", 13), 14)).toBe(1);
    expect(workingDaysUntil("2026-12-08", at("2026-12-04", 15), 14)).toBe(0);
  });

  it("loses today when ordering on a weekend or bank holiday", () => {
    // Sat 5 Dec: the order starts Monday, so a Tuesday event has no full day.
    expect(workingDaysUntil("2026-12-08", at("2026-12-05", 10), 14)).toBe(0);
    expect(workingDaysUntil("2026-12-30", at("2026-12-25", 10), 14)).toBe(0);
  });

  it("uses UK time for the cutoff in summer", () => {
    // 13:30 UTC is 14:30 BST, past a 2pm cutoff.
    expect(workingDaysUntil("2027-06-08", new Date(Date.UTC(2027, 5, 4, 13, 30)), 14)).toBe(0);
  });

  it("finds the earliest event date after the cutoff", () => {
    const tiers = tiersFor("roller", TYPES.roller.presets[1]);
    expect(earliestEventDate(tiers, at("2026-12-04", 10), 14)).toBe("2026-12-08");
    expect(earliestEventDate(tiers, at("2026-12-04", 15), 14)).toBe("2026-12-09");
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

describe("vinyl banner pricing", () => {
  it("uses a general UK rate: £20 + £13 per m² + £10 delivery, ex VAT", () => {
    // 8 x 4 ft = 2.973 m². 20 + 38.65 + 10 = 68.65; x 1.2 x 1.25 + 35 = 137.97
    const [standard] = tiersFor("vinyl", { w: 8, h: 4 });
    expect(standard.price).toBeCloseTo(68.65, 1);
    expect(estimate(deliveryFor(tiersFor("vinyl", { w: 8, h: 4 }), 10))).toEqual({ low: 140, high: 150 });
  });

  it("charges more for faster printing", () => {
    const [standard, express, nextDay] = tiersFor("vinyl", { w: 8, h: 4 });
    expect([standard.days, express.days, nextDay.days]).toEqual([5, 3, 1]);
    expect(express.price).toBeCloseTo(standard.price * 1.25, 2);
    expect(nextDay.price).toBeCloseTo(standard.price * 1.5, 2);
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
