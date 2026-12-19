// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import ChatLauncher, { CHAT_WAIT_MS } from "./ChatLauncher";

const chatScripts = () =>
  Array.from(document.querySelectorAll("script")).filter((s) =>
    (s.getAttribute("src") ?? "").includes("chat.selfy.photo"),
  );

type ChatWindow = Window & {
  chatwootSDK?: { run: ReturnType<typeof vi.fn> };
  $chatwoot?: { toggle: ReturnType<typeof vi.fn> };
  chatwootSettings?: { hideMessageBubble?: boolean };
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
  delete w.chatwootSettings;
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
    act(() => {
      window.dispatchEvent(new Event("chatwoot:ready"));
    });
    expect(w.$chatwoot!.toggle).toHaveBeenCalledWith("open");
    fireEvent.click(button);
    expect(w.chatwootSDK!.run).toHaveBeenCalledTimes(1);
    expect(w.$chatwoot!.toggle).toHaveBeenCalledTimes(2);
    expect(w.$chatwoot!.toggle).toHaveBeenLastCalledWith();
  });

  it("ignores clicks while the chat is still loading, then opens once ready", () => {
    render(<ChatLauncher />);
    const button = screen.getByRole("button", { name: "Chat with us" });
    fireEvent.click(button);
    const w = window as ChatWindow;
    chatScripts()[0].dispatchEvent(new Event("load"));
    fireEvent.click(button);
    fireEvent.click(button);
    expect(w.$chatwoot!.toggle).not.toHaveBeenCalled();
    act(() => {
      window.dispatchEvent(new Event("chatwoot:ready"));
    });
    expect(w.$chatwoot!.toggle).toHaveBeenCalledTimes(1);
    expect(w.$chatwoot!.toggle).toHaveBeenCalledWith("open");
  });

  it("says it is opening while the chat loads", () => {
    render(<ChatLauncher />);
    const button = screen.getByRole("button", { name: "Chat with us" });
    fireEvent.click(button);
    expect(button.textContent).toBe("Opening chat…");
    expect(button.getAttribute("aria-busy")).toBe("true");
    chatScripts()[0].dispatchEvent(new Event("load"));
    act(() => {
      window.dispatchEvent(new Event("chatwoot:ready"));
    });
    expect(button.textContent).toBe("Chat with us");
    expect(button.getAttribute("aria-busy")).toBeNull();
  });

  it("starts loading on hover without opening, so a click opens straight away", () => {
    render(<ChatLauncher />);
    const button = screen.getByRole("button", { name: "Chat with us" });
    fireEvent.pointerEnter(button);
    expect(chatScripts()).toHaveLength(1);
    const w = window as ChatWindow;
    chatScripts()[0].dispatchEvent(new Event("load"));
    act(() => {
      window.dispatchEvent(new Event("chatwoot:ready"));
    });
    expect(w.$chatwoot!.toggle).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(w.$chatwoot!.toggle).toHaveBeenCalledTimes(1);
    expect(chatScripts()).toHaveLength(1);
  });

  it("lets the visitor try again if the chat fails to load", () => {
    render(<ChatLauncher />);
    const button = screen.getByRole("button", { name: "Chat with us" });
    fireEvent.click(button);
    act(() => {
      chatScripts()[0].dispatchEvent(new Event("error"));
    });
    expect(chatScripts()).toHaveLength(0);
    expect(button.textContent).toBe("Chat with us");
    fireEvent.click(button);
    expect(chatScripts()).toHaveLength(1);
  });

  it("stops waiting after a while and offers email and the contact form", () => {
    vi.useFakeTimers();
    try {
      render(<ChatLauncher />);
      const button = screen.getByRole("button", { name: "Chat with us" });
      fireEvent.click(button);
      chatScripts()[0].dispatchEvent(new Event("load"));
      act(() => {
        vi.advanceTimersByTime(CHAT_WAIT_MS);
      });
      expect(button.textContent).toBe("Chat with us");
      expect(screen.getByRole("status").textContent).toContain(
        "hello@selfy.photo",
      );
      const w = window as ChatWindow;
      act(() => {
        window.dispatchEvent(new Event("chatwoot:ready"));
      });
      expect(w.$chatwoot!.toggle).not.toHaveBeenCalled();
      expect(screen.queryByRole("status")).toBeNull();
      fireEvent.click(button);
      expect(w.$chatwoot!.toggle).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows the fallback note when the chat script fails", () => {
    render(<ChatLauncher />);
    fireEvent.click(screen.getByRole("button", { name: "Chat with us" }));
    act(() => {
      chatScripts()[0].dispatchEvent(new Event("error"));
    });
    expect(screen.getByRole("status").textContent).toContain("contact form");
  });

  it("hides the default bubble before the script is injected", () => {
    const w = window as ChatWindow;
    let settingsAtInject: unknown;
    const original = document.body.appendChild.bind(document.body);
    const spy = vi
      .spyOn(document.body, "appendChild")
      .mockImplementation((node) => {
        if (node instanceof HTMLScriptElement) {
          settingsAtInject = { ...w.chatwootSettings };
        }
        return original(node);
      });
    render(<ChatLauncher />);
    expect(w.chatwootSettings).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Chat with us" }));
    spy.mockRestore();
    expect(settingsAtInject).toMatchObject({ hideMessageBubble: true });
  });

  it("renders nothing when the website token is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN", "");
    const { container } = render(<ChatLauncher />);
    expect(container.innerHTML).toBe("");
  });
});
