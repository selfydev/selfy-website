/**
 * The one Chatwoot loader every chat button uses (the floating button and the contact page's
 * "Start a chat"), so the SDK loads once and both buttons agree on whether it is ready.
 *
 * The widget takes a couple of seconds to start, and toggling it before it is ready shows an
 * empty panel, so nothing opens until "chatwoot:ready". A click before then marks that button as
 * opening; if the chat has not started within CHAT_WAIT_MS (often a blocking extension), that
 * button is marked stuck so it can offer email and the form. Loading carries on, so a later click
 * still opens the chat if it does start.
 */

export const CHAT_BASE_URL = "https://chat.selfy.photo";
export const CHAT_SDK_URL = `${CHAT_BASE_URL}/packs/js/sdk.js`;

/** How long a click waits for the chat before telling the visitor other ways to reach us. */
export const CHAT_WAIT_MS = 8000;

/** Which button asked. The floating button toggles; any other button only ever opens. */
export type ChatOrigin = "launcher" | "contact";

export type ChatPhase = "idle" | "loading" | "ready";

export interface ChatState {
  phase: ChatPhase;
  /** The button waiting for the chat to open, if any. */
  opening: ChatOrigin | null;
  /** The button whose wait ran out or whose load failed, if any. */
  stuck: ChatOrigin | null;
}

type ChatwootWindow = Window & {
  chatwootSDK?: { run: (config: { websiteToken: string; baseUrl: string }) => void };
  $chatwoot?: { toggle: (state?: "open" | "close") => void };
  chatwootSettings?: { hideMessageBubble?: boolean; position?: string };
};

export const INITIAL_CHAT_STATE: ChatState = { phase: "idle", opening: null, stuck: null };

let state: ChatState = INITIAL_CHAT_STATE;
let script: HTMLScriptElement | null = null;
let waitTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

const win = () => window as ChatwootWindow;

const setState = (next: Partial<ChatState>) => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};

const stopWaiting = () => {
  if (waitTimer) clearTimeout(waitTimer);
  waitTimer = null;
};

const onReady = () => {
  stopWaiting();
  const wanted = state.opening !== null;
  setState({ phase: "ready", opening: null, stuck: null });
  if (wanted) win().$chatwoot?.toggle("open");
};

const onError = () => {
  script?.remove();
  script = null;
  window.removeEventListener("chatwoot:ready", onReady);
  stopWaiting();
  setState({ phase: "idle", opening: null, stuck: state.opening });
};

/** If our script was taken out of the page, start again rather than wait for ever. */
const resyncWithPage = () => {
  if (state.phase !== "idle" && !(script && script.isConnected)) resetChatLoader();
};

export const getChatState = (): ChatState => state;

export const subscribeChat = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Starts loading the chat without opening it (on hover or focus), so a click opens quickly. */
export const preloadChat = (token: string): void => {
  resyncWithPage();
  if (state.phase !== "idle") return;
  // Must be set before the SDK loads so only our own buttons are shown.
  win().chatwootSettings = { ...win().chatwootSettings, hideMessageBubble: true, position: "right" };
  window.addEventListener("chatwoot:ready", onReady, { once: true });
  const el = document.createElement("script");
  el.src = CHAT_SDK_URL;
  el.async = true;
  el.onload = () => {
    win().chatwootSDK?.run({ websiteToken: token, baseUrl: CHAT_BASE_URL });
  };
  el.onerror = onError;
  script = el;
  setState({ phase: "loading" });
  document.body.appendChild(el);
};

const giveUp = () => {
  waitTimer = null;
  setState({ opening: null, stuck: state.opening });
};

/** Opens the chat, loading it first if needed. */
export const openChat = (token: string, origin: ChatOrigin): void => {
  resyncWithPage();
  if (state.phase === "ready") {
    setState({ stuck: null });
    if (origin === "launcher") win().$chatwoot?.toggle();
    else win().$chatwoot?.toggle("open");
    return;
  }
  stopWaiting();
  setState({ opening: origin, stuck: null });
  waitTimer = setTimeout(giveUp, CHAT_WAIT_MS);
  preloadChat(token);
};

/** Forgets everything: used when the script has gone, and between tests. */
export const resetChatLoader = (): void => {
  stopWaiting();
  window.removeEventListener("chatwoot:ready", onReady);
  if (script) script.onerror = null;
  script = null;
  state = INITIAL_CHAT_STATE;
  listeners.forEach((listener) => listener());
};
