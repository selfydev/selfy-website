import { describe, expect, it } from "vitest";
import generated from "@/data/templates.generated.json";
import { EXAMPLES, TEMPLATES, getByCode, getTemplate } from "@/data/templates";
import { LAYOUT_CODES, OVERLAY_CODE } from "../codes";

const blanks = TEMPLATES.filter((t) => t.view === "blank");

describe("TEMPLATES", () => {
  it("gives every generated layout a known code", () => {
    const known = new Set([...Object.values(LAYOUT_CODES), OVERLAY_CODE]);
    for (const l of generated.layouts) expect(known.has(l.code)).toBe(true);
  });

  it("has 27 print blanks and 1 digital blank", () => {
    expect(blanks.filter((t) => t.kind === "print")).toHaveLength(27);
    expect(blanks.filter((t) => t.kind === "digital")).toHaveLength(1);
  });

  it("offers psd, pdf and eps for every blank", () => {
    for (const t of blanks) {
      const formats = t.downloads.map((d) => d.format);
      expect(formats).toEqual(expect.arrayContaining(["psd", "pdf", "eps"]));
      for (const d of t.downloads) expect(d.url.startsWith("/templates/blank/selfy-")).toBe(true);
    }
  });

  it("finds a blank by code", () => {
    expect(getByCode("4x6-C")?.salsaName).toBe("Portrait-4x6-2");
    expect(getByCode("4x6-C")?.photoShape).toBe("portrait");
    expect(getByCode("nope")).toBeUndefined();
  });

  it("finds a template by id", () => {
    expect(getTemplate("4x6-C")?.code).toBe("4x6-C");
    expect(getTemplate("missing")).toBeUndefined();
  });

  it("sets print and overlay specs", () => {
    for (const t of blanks.filter((b) => b.kind === "print")) {
      expect(t.safePx).toBe(38);
      expect(t.dpi).toBe(300);
    }
    const overlay = getByCode(OVERLAY_CODE);
    expect(overlay?.safePx).toBe(64);
    expect(overlay?.kind).toBe("digital");
    expect(overlay?.size).toBe("overlay-1x1");
  });

  it("links every example to a blank layout", () => {
    for (const e of EXAMPLES) expect(getByCode(e.code)).toBeDefined();
  });

  it("is frozen", () => {
    expect(Object.isFrozen(TEMPLATES)).toBe(true);
  });
});
