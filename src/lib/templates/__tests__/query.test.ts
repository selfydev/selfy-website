import { describe, expect, it } from "vitest";
import { parseQuery, serializeQuery } from "../query";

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
