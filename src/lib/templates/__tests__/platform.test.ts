import { describe, expect, it, vi } from "vitest";
import { fetchBooking, postChoice, type PlatformChoice } from "../platform";

const BASE = "https://app.selfy.photo/api/public/templates";
const TOKEN = "b1.2027-06-12.sig";
const LAYOUT: PlatformChoice = { kind: "layout", code: "4x6-A" };

const json = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

describe("fetchBooking", () => {
  it("returns the booking for a good token", async () => {
    const fetchImpl = vi.fn<typeof fetch>(() => json(200, { ok: true, bookingNumber: "SB-2027-0012", email: "jo@example.com", eventDate: "2027-06-12", deadline: "2027-06-05", choice: null }));
    expect(await fetchBooking(TOKEN, { base: BASE, fetchImpl })).toEqual({ bookingNumber: "SB-2027-0012", email: "jo@example.com", eventDate: "2027-06-12", deadline: "2027-06-05", choice: null });
    expect(String(fetchImpl.mock.calls[0][0])).toBe(`${BASE}/booking?t=${encodeURIComponent(TOKEN)}`);
  });

  it("returns null on 404 or network error", async () => {
    expect(await fetchBooking(TOKEN, { base: BASE, fetchImpl: () => json(404, { ok: false }) })).toBeNull();
    expect(await fetchBooking(TOKEN, { base: BASE, fetchImpl: () => Promise.reject(new TypeError("offline")) })).toBeNull();
    expect(await fetchBooking(TOKEN, { base: BASE, fetchImpl: () => json(200, { ok: true, bookingNumber: 12 }) })).toBeNull();
  });

  it("returns null when no platform URL is set", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    expect(await fetchBooking(TOKEN, { base: null, fetchImpl })).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("postChoice", () => {
  it("maps 200, 409, 500", async () => {
    const post = (status: number, body: unknown) => postChoice(TOKEN, LAYOUT, { base: BASE, fetchImpl: () => json(status, body) });
    expect(await post(200, { ok: true })).toEqual({ status: "saved" });
    expect(await post(409, { ok: false, error: "Your design deadline has passed. Please email booking@selfy.photo." })).toEqual({
      status: "closed",
      message: "Your design deadline has passed. Please email booking@selfy.photo.",
    });
    expect(await post(500, { ok: false })).toEqual({ status: "failed" });
  });

  it("posts the token and choice as JSON", async () => {
    const fetchImpl = vi.fn<typeof fetch>(() => json(200, { ok: true }));
    await postChoice(TOKEN, LAYOUT, { base: BASE, fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toBe(`${BASE}/choice`);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ t: TOKEN, choice: LAYOUT });
  });

  it("never throws: a network error is a failure", async () => {
    expect(await postChoice(TOKEN, LAYOUT, { base: BASE, fetchImpl: () => Promise.reject(new Error("down")) })).toEqual({ status: "failed" });
  });
});
