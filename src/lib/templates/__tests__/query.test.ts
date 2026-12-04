import { describe, expect, it } from "vitest";
import { activeFilterCount, clearFilters, parseQuery, serializeQuery } from "../query";

const parse = (q: string) => parseQuery(new URLSearchParams(q));

describe("parseQuery", () => {
  it("defaults to digital blanks, since every event has an overlay", () => {
    expect(parse("")).toEqual({ kind: "digital", view: "blank" });
  });

  it("parses digital examples with an event", () => {
    expect(parse("type=digital&view=example&event=wedding")).toEqual({
      kind: "digital", view: "example", event: "wedding",
    });
  });

  it("parses print size and photo count", () => {
    expect(parse("type=print&size=2x6-h&photos=3")).toEqual({ kind: "print", view: "blank", size: "2x6-h", photos: 3 });
  });

  it.each(["size=6x6", "photos=abc", "photos=9", "photos=0", "photos=2.5", "event=foo", "view=all"])(
    "drops the bad value in type=print&%s",
    (q) => {
      expect(parse(`type=print&${q}`)).toEqual({ kind: "print", view: "blank" });
    },
  );

  it("opens the backdrop tab and ignores template filters there", () => {
    expect(parse("type=backdrop&size=4x6&photos=2")).toEqual({ kind: "backdrop", view: "blank" });
    expect(serializeQuery({ kind: "backdrop", view: "blank" })).toBe("type=backdrop");
  });

  it("falls back to digital for an unknown type", () => {
    expect(parse("type=xyz")).toEqual({ kind: "digital", view: "blank" });
  });

  it("keeps the event only on examples", () => {
    expect(parse("type=print&event=wedding")).toEqual({ kind: "print", view: "blank" });
  });

  it("keeps the layout code as given", () => {
    expect(parse("layout=4x6-C").layout).toBe("4x6-C");
    expect(parse("layout=ZZZ").layout).toBe("ZZZ");
  });

  it("drops an empty or very long layout code", () => {
    expect(parse("layout=").layout).toBeUndefined();
    expect(parse(`layout=${"x".repeat(100)}`).layout).toBeUndefined();
  });

  it("drops size and photos for digital", () => {
    expect(parse("type=digital&size=4x6&photos=2")).toEqual({ kind: "digital", view: "blank" });
  });
});

describe("serializeQuery", () => {
  it("writes the default state as an empty string", () => {
    expect(serializeQuery({ kind: "digital", view: "blank" })).toBe("");
  });

  it.each([
    "type=print",
    "view=example&event=wedding",
    "type=print&size=4x6&photos=2",
    "view=example&event=brand&layout=OVERLAY",
    "type=print&size=6x4&layout=6x4-C",
  ])("round-trips %s", (q) => {
    expect(serializeQuery(parse(q))).toBe(q);
  });
});

describe("activeFilterCount", () => {
  it("is zero with only kind and view", () => {
    expect(activeFilterCount(parse("type=print"))).toBe(0);
  });

  it("counts size, photos and event", () => {
    expect(activeFilterCount(parse("type=print&size=2x6&photos=2"))).toBe(2);
    expect(activeFilterCount(parse("view=example&event=wedding"))).toBe(1);
  });
});

describe("clearFilters", () => {
  it("keeps kind and view, drops filters and any open layout", () => {
    expect(clearFilters({ kind: "print", view: "example", size: "2x6", photos: 2, event: "party", layout: "2x6-A" })).toEqual({
      kind: "print",
      view: "example",
    });
  });
});
