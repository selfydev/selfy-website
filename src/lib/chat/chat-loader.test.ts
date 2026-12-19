// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHAT_SDK_URL,
  CHAT_WAIT_MS,
  getChatState,
  openChat,
  preloadChat,
  resetChatLoader,
  subscribeChat,
} from "./chat-loader";

type ChatWindow = Window & {
  chatwootSDK?: { run: ReturnType<typeof vi.fn> };
  $chatwoot?: { toggle: ReturnType<typeof vi.fn> };
  chatwootSettings?: { hideMessageBubble?: boolean };
};

const scripts = () => Array.from(document.querySelectorAll(`script[src="${CHAT_SDK_URL}"]`));
const ready = () => window.dispatchEvent(new Event("chatwoot:ready"));
const w = () => window as ChatWindow;

beforeEach(() => {
  w().chatwootSDK = { run: vi.fn() };
  w().$chatwoot = { toggle: vi.fn() };
});

afterEach(() => {
  resetChatLoader();
  document.querySelectorAll("script").forEach((s) => s.remove());
  delete w().chatwootSDK;
  delete w().$chatwoot;
  delete w().chatwootSettings;
  vi.useRealTimers();
});

describe("chat loader shared by every chat button", () => {
  it("loads the SDK once, whichever button asks first", () => {
    preloadChat("tok");
    openChat("tok", "contact");
    openChat("tok", "launcher");
    expect(scripts()).toHaveLength(1);
    scripts()[0].dispatchEvent(new Event("load"));
    expect(w().chatwootSDK!.run).toHaveBeenCalledWith({ websiteToken: "tok", baseUrl: "https://chat.selfy.photo" });
  });

  it("marks only the button that was clicked as opening, then opens once ready", () => {
    openChat("tok", "contact");
    expect(getChatState()).toMatchObject({ phase: "loading", opening: "contact", stuck: null });
    ready();
    expect(getChatState()).toMatchObject({ phase: "ready", opening: null });
    expect(w().$chatwoot!.toggle).toHaveBeenCalledWith("open");
  });

  it("opens the chat (never toggles it shut) from the contact page once ready", () => {
    openChat("tok", "contact");
    ready();
    openChat("tok", "contact");
    expect(w().$chatwoot!.toggle).toHaveBeenLastCalledWith("open");
  });

  it("toggles from the floating button once ready, as before", () => {
    openChat("tok", "launcher");
    ready();
    openChat("tok", "launcher");
    expect(w().$chatwoot!.toggle).toHaveBeenLastCalledWith();
  });

  it("tells subscribers about each change", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeChat(listener);
    openChat("tok", "contact");
    expect(listener).toHaveBeenCalled();
    unsubscribe();
    listener.mockClear();
    ready();
    expect(listener).not.toHaveBeenCalled();
  });

  it("gives up after CHAT_WAIT_MS and marks the clicked button as stuck", () => {
    vi.useFakeTimers();
    openChat("tok", "contact");
    vi.advanceTimersByTime(CHAT_WAIT_MS);
    expect(getChatState()).toMatchObject({ opening: null, stuck: "contact" });
    ready();
    expect(w().$chatwoot!.toggle).not.toHaveBeenCalled();
    expect(getChatState().stuck).toBeNull();
  });

  it("lets a later click try again after the script fails", () => {
    openChat("tok", "launcher");
    scripts()[0].dispatchEvent(new Event("error"));
    expect(scripts()).toHaveLength(0);
    expect(getChatState()).toMatchObject({ phase: "idle", opening: null, stuck: "launcher" });
    openChat("tok", "launcher");
    expect(scripts()).toHaveLength(1);
  });

  it("starts again if the script was taken out of the page", () => {
    openChat("tok", "launcher");
    scripts()[0].remove();
    openChat("tok", "launcher");
    expect(scripts()).toHaveLength(1);
  });

  it("hides the default bubble before the script goes in", () => {
    preloadChat("tok");
    expect(w().chatwootSettings).toMatchObject({ hideMessageBubble: true });
  });
});
