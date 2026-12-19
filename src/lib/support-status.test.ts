import { describe, expect, it, vi } from "vitest";
import {
  SUPPORT_STATUS_URL,
  awayLabel,
  fetchSupportStatus,
  localSupportStatus,
  parseSupportStatus,
} from "./support-status";

const at = (iso: string) => new Date(iso);

describe("localSupportStatus (Monday to Friday, 9am to 5pm UK time)", () => {
  it("is open at 16:59 and closed at 17:00 on a weekday (winter, GMT)", () => {
    expect(localSupportStatus(at("2026-12-18T16:59:00Z")).open).toBe(true);
    expect(localSupportStatus(at("2026-12-18T17:00:00Z")).open).toBe(false);
  });

  it("is closed at 08:59 and open at 09:00 on a weekday (summer, BST)", () => {
    expect(localSupportStatus(at("2026-07-15T07:59:00Z")).open).toBe(false);
    expect(localSupportStatus(at("2026-07-15T08:00:00Z")).open).toBe(true);
  });

  it("is closed all Saturday and Sunday, and next opens Monday 9am", () => {
    const sat = localSupportStatus(at("2026-12-19T12:00:00Z"));
    const sun = localSupportStatus(at("2026-12-20T12:00:00Z"));
    expect(sat.open).toBe(false);
    expect(sun.open).toBe(false);
    expect(sat.nextOpen?.toISOString()).toBe("2026-12-21T09:00:00.000Z");
    expect(sun.nextOpen?.toISOString()).toBe("2026-12-21T09:00:00.000Z");
  });

  it("opens before 9am today when it is an early weekday morning", () => {
    const s = localSupportStatus(at("2026-12-16T06:30:00Z"));
    expect(s.open).toBe(false);
    expect(s.nextOpen?.toISOString()).toBe("2026-12-16T09:00:00.000Z");
  });

  it("follows the spring clock change (29 March 2026)", () => {
    // Friday 27 March, 17:00 GMT: closed, next open Monday 30 March 9am BST = 08:00 UTC.
    const fri = localSupportStatus(at("2026-03-27T17:00:00Z"));
    expect(fri.open).toBe(false);
    expect(fri.nextOpen?.toISOString()).toBe("2026-03-30T08:00:00.000Z");
    expect(localSupportStatus(at("2026-03-30T07:59:00Z")).open).toBe(false);
    expect(localSupportStatus(at("2026-03-30T08:00:00Z")).open).toBe(true);
    expect(localSupportStatus(at("2026-03-30T15:59:00Z")).open).toBe(true);
    expect(localSupportStatus(at("2026-03-30T16:00:00Z")).open).toBe(false);
  });

  it("follows the autumn clock change (25 October 2026)", () => {
    // Friday 23 October, 17:30 BST: next open Monday 26 October 9am GMT = 09:00 UTC.
    const fri = localSupportStatus(at("2026-10-23T16:30:00Z"));
    expect(fri.open).toBe(false);
    expect(fri.nextOpen?.toISOString()).toBe("2026-10-26T09:00:00.000Z");
    expect(localSupportStatus(at("2026-10-26T08:59:00Z")).open).toBe(false);
    expect(localSupportStatus(at("2026-10-26T09:00:00Z")).open).toBe(true);
  });

  it("has no next opening while open", () => {
    expect(localSupportStatus(at("2026-12-16T12:00:00Z")).nextOpen).toBeNull();
  });
});

describe("awayLabel", () => {
  it("says today, tomorrow or the weekday", () => {
    const now = at("2026-12-16T06:30:00Z"); // Wednesday
    expect(awayLabel(at("2026-12-16T09:00:00Z"), now)).toBe("today 9am");
    expect(awayLabel(at("2026-12-17T09:00:00Z"), at("2026-12-16T18:00:00Z"))).toBe("tomorrow 9am");
    expect(awayLabel(at("2026-12-21T09:00:00Z"), at("2026-12-19T12:00:00Z"))).toBe("Monday 9am");
  });

  it("uses UK time, not UTC, around midnight in summer", () => {
    // Thursday 23:30 UTC is Friday 00:30 BST, so Friday 9am BST is "today".
    expect(awayLabel(at("2026-07-17T08:00:00Z"), at("2026-07-16T23:30:00Z"))).toBe("today 9am");
  });

  it("names the date when the next opening is a week or more away", () => {
    expect(awayLabel(at("2027-01-04T09:00:00Z"), at("2026-12-24T17:30:00Z"))).toBe("Monday 4 January 9am");
  });

  it("shows minutes when the opening is not on the hour", () => {
    expect(awayLabel(at("2026-12-17T09:30:00Z"), at("2026-12-16T18:00:00Z"))).toBe("tomorrow 9:30am");
  });
});

describe("parseSupportStatus", () => {
  it("accepts the platform shape", () => {
    expect(parseSupportStatus({ open: true, nextOpen: null })).toEqual({ open: true, nextOpen: null });
    expect(parseSupportStatus({ open: false, nextOpen: "2026-12-29T09:00:00Z" })?.nextOpen?.toISOString()).toBe(
      "2026-12-29T09:00:00.000Z",
    );
  });

  it("rejects anything else", () => {
    expect(parseSupportStatus(null)).toBeNull();
    expect(parseSupportStatus({ open: "yes" })).toBeNull();
    expect(parseSupportStatus({ open: false, nextOpen: "not a date" })).toBeNull();
    expect(parseSupportStatus({ open: false, nextOpen: 12 })).toBeNull();
  });
});

describe("fetchSupportStatus", () => {
  const ok = (body: unknown) =>
    vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) } as unknown as Response);

  it("calls the platform endpoint", async () => {
    const fetcher = ok({ open: true, nextOpen: null });
    await fetchSupportStatus(at("2026-12-16T12:00:00Z"), fetcher);
    expect(fetcher).toHaveBeenCalledWith(SUPPORT_STATUS_URL, expect.objectContaining({ mode: "cors" }));
  });

  it("uses a fetched bank holiday over the local hours", async () => {
    // Monday 28 December 2026 is a bank holiday: local hours would say open.
    const now = at("2026-12-28T10:00:00Z");
    expect(localSupportStatus(now).open).toBe(true);
    const s = await fetchSupportStatus(now, ok({ open: false, nextOpen: "2026-12-29T09:00:00Z" }));
    expect(s.open).toBe(false);
    expect(awayLabel(s.nextOpen!, now)).toBe("tomorrow 9am");
  });

  it("falls back to local hours when the fetch fails or is blocked", async () => {
    const now = at("2026-12-19T12:00:00Z");
    const blocked = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await fetchSupportStatus(now, blocked)).toEqual(localSupportStatus(now));
  });

  it("falls back on a bad status or a bad body", async () => {
    const now = at("2026-12-16T12:00:00Z");
    const notFound = vi.fn().mockResolvedValue({ ok: false, json: () => Promise.resolve({}) } as unknown as Response);
    expect(await fetchSupportStatus(now, notFound)).toEqual(localSupportStatus(now));
    expect(await fetchSupportStatus(now, ok({ nope: 1 }))).toEqual(localSupportStatus(now));
    const badJson = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.reject(new SyntaxError("x")) } as unknown as Response);
    expect(await fetchSupportStatus(now, badJson)).toEqual(localSupportStatus(now));
  });
});
