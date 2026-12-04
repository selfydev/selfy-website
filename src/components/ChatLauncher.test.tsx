// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ChatLauncher from "./ChatLauncher";

const chatScripts = () =>
  Array.from(document.querySelectorAll("script")).filter((s) =>
    (s.getAttribute("src") ?? "").includes("chat.selfy.photo"),
  );

type ChatWindow = Window & {
  chatwootSDK?: { run: ReturnType<typeof vi.fn> };
  $chatwoot?: { toggle: ReturnType<typeof vi.fn> };
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN", "tok123");
  const w = window as ChatWindow;
  w.chatwootSDK = { run: vi.fn() };
  w.$chatwoot = { toggle: vi.fn() };
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  document.querySelectorAll("script").forEach((s) => s.remove());
  const w = window as ChatWindow;
  delete w.chatwootSDK;
  delete w.$chatwoot;
});

describe("ChatLauncher", () => {
  it("injects no script before a click", () => {
    render(<ChatLauncher />);
    expect(chatScripts()).toHaveLength(0);
  });

  it("injects exactly one script across repeated clicks", () => {
    render(<ChatLauncher />);
    const button = screen.getByRole("button", { name: "Chat with us" });
    fireEvent.click(button);
    expect(chatScripts()).toHaveLength(1);
    expect(chatScripts()[0].getAttribute("src")).toBe(
      "https://chat.selfy.photo/packs/js/sdk.js",
    );
    fireEvent.click(button);
    expect(chatScripts()).toHaveLength(1);
  });

  it("runs the SDK on script load then opens, and later clicks only toggle", () => {
    render(<ChatLauncher />);
    const button = screen.getByRole("button", { name: "Chat with us" });
    fireEvent.click(button);
    const w = window as ChatWindow;
    chatScripts()[0].dispatchEvent(new Event("load"));
    expect(w.chatwootSDK!.run).toHaveBeenCalledWith({
      websiteToken: "tok123",
      baseUrl: "https://chat.selfy.photo",
    });
    window.dispatchEvent(new Event("chatwoot:ready"));
    expect(w.$chatwoot!.toggle).toHaveBeenCalledWith("open");
    fireEvent.click(button);
    expect(w.chatwootSDK!.run).toHaveBeenCalledTimes(1);
    expect(w.$chatwoot!.toggle).toHaveBeenCalledTimes(2);
  });

  it("renders nothing when the website token is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN", "");
    const { container } = render(<ChatLauncher />);
    expect(container.innerHTML).toBe("");
  });
});
