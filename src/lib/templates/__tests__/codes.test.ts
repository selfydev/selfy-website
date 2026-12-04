import { describe, expect, it } from "vitest";
import { LAYOUT_CODES } from "../codes";

describe("LAYOUT_CODES", () => {
  const entries = Object.entries(LAYOUT_CODES);
  it("has 28 entries", () => expect(entries).toHaveLength(28));
  it("has unique codes", () => expect(new Set(Object.values(LAYOUT_CODES)).size).toBe(28));
  it("uses the code scheme", () => {
    for (const code of Object.values(LAYOUT_CODES)) {
      expect(code).toMatch(/^(4x6|6x4|2x6|2x6H)-[A-L]$|^OVERLAY$/);
    }
  });
  it("excludes 6x6", () => {
    for (const name of Object.keys(LAYOUT_CODES)) expect(name).not.toContain("6x6");
  });
  it("maps Salsa names from the plan table", () => {
    expect(LAYOUT_CODES["Portrait-4x6-2"]).toBe("4x6-C");
    expect(LAYOUT_CODES["New Layout Type 8_Square-6x4"]).toBe("6x4-L");
    expect(LAYOUT_CODES["Landscape-2x6-1"]).toBe("2x6H-C");
  });
});
