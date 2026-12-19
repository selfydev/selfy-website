// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import LiveChatCard from "./LiveChatCard";
import { resetChatLoader } from "@/lib/chat/chat-loader";
import { SUPPORT_STATUS_URL } from "@/lib/support-status";

const respond = (body: unknown) =>
  vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) } as unknown as Response);

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN", "tok123");
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  cleanup();
  resetChatLoader();
  document.querySelectorAll("script").forEach((s) => s.remove());
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("LiveChatCard", () => {
  it("shows the hours straight away and no status on the server", () => {
    vi.stubGlobal("fetch", respond({ open: true, nextOpen: null }));
    const html = renderToString(<LiveChatCard />);
    expect(html).toContain("Monday to Friday, 9am to 5pm UK time");
    expect(html).not.toContain("Online now");
    expect(html).not.toContain("Away");
  });

  it("says Online now with a blue dot in hours", async () => {
    vi.setSystemTime(new Date("2026-12-16T12:00:00Z"));
    vi.stubGlobal("fetch", respond({ open: true, nextOpen: null }));
    render(<LiveChatCard />);
    const status = await screen.findByText("Online now");
    expect(status.parentElement?.querySelector("[data-dot]")?.getAttribute("data-dot")).toBe("online");
    expect(screen.queryByText(/Our assistant can answer/)).toBeNull();
  });

  it("says when we are back and offers the assistant out of hours", async () => {
    vi.setSystemTime(new Date("2026-12-19T12:00:00Z")); // Saturday
    vi.stubGlobal("fetch", respond({ open: false, nextOpen: "2026-12-21T09:00:00Z" }));
    render(<LiveChatCard />);
    const status = await screen.findByText("Away until Monday 9am");
    expect(status.parentElement?.querySelector("[data-dot]")?.getAttribute("data-dot")).toBe("away");
    expect(screen.getByText("Our assistant can answer questions and take your enquiry now.")).toBeTruthy();
  });

  it("works it out locally when the platform cannot be reached", async () => {
    vi.setSystemTime(new Date("2026-12-16T12:00:00Z"));
    const blocked = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", blocked);
    render(<LiveChatCard />);
    expect(await screen.findByText("Online now")).toBeTruthy();
    expect(blocked).toHaveBeenCalledWith(SUPPORT_STATUS_URL, expect.anything());
  });

  it("checks again every 60 seconds", async () => {
    vi.useRealTimers();
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(new Date("2026-12-16T16:59:00Z"));
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ open: true, nextOpen: null }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ open: false, nextOpen: "2026-12-17T09:00:00Z" }) });
    vi.stubGlobal("fetch", fetcher);
    render(<LiveChatCard />);
    await screen.findByText("Online now");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(await screen.findByText("Away until tomorrow 9am")).toBeTruthy();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("opens the same chat as the floating button, with the same opening state", async () => {
    vi.stubGlobal("fetch", respond({ open: true, nextOpen: null }));
    render(<LiveChatCard />);
    const button = screen.getByRole("button", { name: "Start a chat" });
    fireEvent.click(button);
    const sdk = document.querySelectorAll('script[src="https://chat.selfy.photo/packs/js/sdk.js"]');
    expect(sdk).toHaveLength(1);
    expect(button.textContent).toBe("Opening chat…");
    expect(button.getAttribute("aria-busy")).toBe("true");
    await act(async () => {});
  });

  it("offers email and the form below when the chat does not load", async () => {
    vi.stubGlobal("fetch", respond({ open: true, nextOpen: null }));
    render(<LiveChatCard />);
    fireEvent.click(screen.getByRole("button", { name: "Start a chat" }));
    act(() => {
      document.querySelector("script")!.dispatchEvent(new Event("error"));
    });
    const note = screen.getByRole("status");
    expect(note.textContent).toContain("hello@selfy.photo");
    expect(note.textContent).toContain("form below");
    await act(async () => {});
  });

  it("renders nothing without a chat token, like the floating button", async () => {
    vi.stubEnv("NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN", "");
    vi.stubGlobal("fetch", respond({ open: true, nextOpen: null }));
    const { container } = render(<LiveChatCard />);
    expect(container.innerHTML).toBe("");
    await act(async () => {});
  });
});
