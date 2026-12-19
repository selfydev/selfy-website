import { describe, expect, it, vi } from "vitest";
import { chooseLayout } from "../choose-layout";
import { createClientStore } from "../client-store";
import type { SendResult } from "../notify";
import type { TemplateSpec } from "../types";

const spec = (code: string): TemplateSpec => ({
  id: code, code, kind: "print", view: "blank", size: "4x6",
  widthPx: 1200, heightPx: 1800, dpi: 300, safePx: 38, windows: [], preview: "/p.webp", downloads: [],
});
const overlay: TemplateSpec = { ...spec("OVERLAY"), kind: "digital", size: "overlay-1x1", widthPx: 2048, heightPx: 2048, dpi: 72, safePx: 64 };
const client = { email: "Jane@Example.com", eventDate: "2027-06-12" };
type Send = (payload: Record<string, string>) => Promise<SendResult>;
const ok: Send = () => Promise.resolve({ ok: true });
const down = (): Promise<SendResult> => Promise.resolve({ ok: false, mailto: "mailto:booking@selfy.photo?subject=x" });

describe("chooseLayout", () => {
  it("sends a first choice, then remembers it as chosen and sent", async () => {
    const store = createClientStore(null);
    const send = vi.fn<Send>(ok);
    const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send });
    expect(result).toEqual({ status: "noted" });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][0]._subject).toBe("Template choice: 4x6-C");
    expect(store.getChoice()).toBe("4x6-C");
    expect(store.wasSent("jane@example.com", "4x6-C")).toBe(true);
  });

  it("names the previous layout when the client changes their mind", async () => {
    const store = createClientStore(null);
    store.setChoice("4x6-E");
    const send = vi.fn<Send>(ok);
    await chooseLayout({ store, client, spec: spec("4x6-C"), send });
    expect(send.mock.calls[0][0]._subject).toBe("Template changed: 4x6-E → 4x6-C");
  });

  it("does not resend a layout already sent for this email", async () => {
    const store = createClientStore(null);
    store.markSent("jane@example.com", "4x6-C");
    store.setChoice("4x6-E");
    const send = vi.fn<Send>(ok);
    const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send });
    expect(result).toEqual({ status: "noted" });
    expect(send).not.toHaveBeenCalled();
    expect(store.getChoice()).toBe("4x6-C");
  });

  it("treats re-picking the current layout under a new email as a first choice", async () => {
    const store = createClientStore(null);
    store.setChoice("4x6-C");
    const send = vi.fn<Send>(ok);
    await chooseLayout({ store, client, spec: spec("4x6-C"), send });
    expect(send.mock.calls[0][0]._subject).toBe("Template choice: 4x6-C");
  });

  it("keeps nothing when the send fails, so a later click retries", async () => {
    const store = createClientStore(null);
    store.setChoice("4x6-E");
    const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send: down });
    expect(result).toEqual({ status: "failed", mailto: "mailto:booking@selfy.photo?subject=x" });
    expect(store.getChoice()).toBe("4x6-E");
    expect(store.wasSent("jane@example.com", "4x6-C")).toBe(false);

    const retry = await chooseLayout({ store, client, spec: spec("4x6-C"), send: vi.fn<Send>(ok) });
    expect(retry).toEqual({ status: "noted" });
    expect(store.wasSent("jane@example.com", "4x6-C")).toBe(true);
  });

  it("sends again when the client goes back to an earlier layout", async () => {
    const store = createClientStore(null);
    const send = vi.fn<Send>(ok);
    for (const code of ["4x6-A", "4x6-B", "4x6-A"]) await chooseLayout({ store, client, spec: spec(code), send });
    expect(send.mock.calls.map(([p]) => p._subject)).toEqual([
      "Template choice: 4x6-A",
      "Template changed: 4x6-A → 4x6-B",
      "Template changed: 4x6-B → 4x6-A",
    ]);
  });

  it("leaves the overlay alone: every event has one, so there is nothing to choose", async () => {
    const store = createClientStore(null);
    store.setChoice("4x6-C");
    const send = vi.fn<Send>(ok);
    const result = await chooseLayout({ store, client, spec: overlay, send });
    expect(result).toEqual({ status: "noted" });
    expect(send).not.toHaveBeenCalled();
    expect(store.getChoice()).toBe("4x6-C");
  });

  it("sends the same layout for a new email after the client is cleared", async () => {
    const store = createClientStore(null);
    const send = vi.fn<Send>(ok);
    await chooseLayout({ store, client, spec: spec("4x6-C"), send });
    store.clearClient();
    await chooseLayout({ store, client: { email: "fixed@example.com" }, spec: spec("4x6-C"), send });
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1][0]._subject).toBe("Template choice: 4x6-C");
  });

  describe("with a booking link", () => {
    type Post = NonNullable<Parameters<typeof chooseLayout>[0]["platform"]>["post"];
    it("with a token, chooseLayout posts to the platform booking and sends the notice", async () => {
      const store = createClientStore(null);
      const send = vi.fn<Send>(ok);
      const post = vi.fn<Post>(() => Promise.resolve({ status: "saved" }));
      const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send, platform: { token: "tok", post } });
      expect(result).toEqual({ status: "noted" });
      expect(send).toHaveBeenCalledOnce();
      expect(post).toHaveBeenCalledWith("tok", { kind: "layout", code: "4x6-C" });
    });

    it("without a token, only the notice", async () => {
      const store = createClientStore(null);
      const send = vi.fn<Send>(ok);
      const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send, platform: null });
      expect(result).toEqual({ status: "noted" });
      expect(send).toHaveBeenCalledOnce();
    });

    it("booking save down: the notice still goes and the client sees success", async () => {
      const store = createClientStore(null);
      const send = vi.fn<Send>(ok);
      const post = vi.fn<Post>(() => Promise.resolve({ status: "failed" }));
      const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send, platform: { token: "tok", post } });
      expect(result).toEqual({ status: "noted" });
      expect(send).toHaveBeenCalledOnce();
    });

    it("notice down but the booking saved: still a success", async () => {
      const store = createClientStore(null);
      const post = vi.fn<Post>(() => Promise.resolve({ status: "saved" }));
      const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send: down, platform: { token: "tok", post } });
      expect(result).toEqual({ status: "noted" });
    });

    it("a closed booking shows the platform's message", async () => {
      const store = createClientStore(null);
      const post = vi.fn<Post>(() => Promise.resolve({ status: "closed", message: "Deadline passed." }));
      const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send: vi.fn<Send>(ok), platform: { token: "tok", post } });
      expect(result).toEqual({ status: "closed", message: "Deadline passed." });
      expect(store.getChoice()).toBeNull();
    });

    it("a link already past its deadline shows the message without emailing or posting", async () => {
      const store = createClientStore(null);
      const post = vi.fn<Post>(() => Promise.resolve({ status: "saved" }));
      const send = vi.fn<Send>(ok);
      const result = await chooseLayout({ store, client, spec: spec("4x6-C"), send, platform: { token: "tok", post, closed: "Deadline passed." } });
      expect(result).toEqual({ status: "closed", message: "Deadline passed." });
      expect(send).not.toHaveBeenCalled();
      expect(post).not.toHaveBeenCalled();
      expect(store.getChoice()).toBeNull();
    });
  });
});
