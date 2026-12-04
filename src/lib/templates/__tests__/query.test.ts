import { describe, expect, it } from "vitest";
import { parseQuery, serializeQuery } from "../query";

const parse = (q: string) => parseQuery(new URLSearchParams(q));

describe("parseQuery", () => {
  it("defaults to print blanks", () => {
    expect(parse("")).toEqual({ kind: "print", view: "blank" });
  });

  it("parses digital examples with an event", () => {
    expect(parse("type=digital&view=example&event=wedding")).toEqual({
      kind: "digital", view: "example", event: "wedding",
    });
  });

  it("parses print size and photo count", () => {
    expect(parse("size=2x6-h&photos=3")).toEqual({ kind: "print", view: "blank", size: "2x6-h", photos: 3 });
  });

  it.each(["size=6x6", "photos=abc", "photos=9", "photos=0", "photos=2.5", "event=foo", "type=xyz", "view=all"])(
    "drops the bad value in %s",
    (q) => {
      expect(parse(q)).toEqual({ kind: "print", view: "blank" });
    },
  );

  it("keeps the event only on examples", () => {
    expect(parse("event=wedding")).toEqual({ kind: "print", view: "blank" });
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
    expect(serializeQuery({ kind: "print", view: "blank" })).toBe("");
  });

  it.each([
    "type=digital",
    "view=example&event=wedding",
    "size=4x6&photos=2",
    "type=digital&view=example&event=brand&layout=OVERLAY",
    "size=6x4&layout=6x4-C",
  ])("round-trips %s", (q) => {
    expect(serializeQuery(parse(q))).toBe(q);
  });
});
