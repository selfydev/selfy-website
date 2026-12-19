"use client";

import { useEffect, useRef, useState } from "react";

export const CHAT_BASE_URL = "https://chat.selfy.photo";
const SDK_URL = `${CHAT_BASE_URL}/packs/js/sdk.js`;

type ChatwootWindow = Window & {
  chatwootSDK?: {
    run: (config: { websiteToken: string; baseUrl: string }) => void;
  };
  $chatwoot?: { toggle: (state?: "open" | "close") => void };
  chatwootSettings?: { hideMessageBubble?: boolean; position?: string };
};

type Phase = "idle" | "loading" | "ready";

/** How long a click waits for the chat before telling the visitor other ways to reach us. */
export const CHAT_WAIT_MS = 8000;

const ChatLauncher = () => {
  const token = process.env.NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN;
  const phase = useRef<Phase>("idle");
  // Set when the visitor clicked before the chat finished loading: open it once ready.
  const openWhenReady = useRef(false);
  const [opening, setOpening] = useState(false);
  const [stuck, setStuck] = useState(false);
  const readyListener = useRef<(() => void) | null>(null);
  const waitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (readyListener.current)
        window.removeEventListener("chatwoot:ready", readyListener.current);
      if (waitTimer.current) clearTimeout(waitTimer.current);
    },
    [],
  );

  const stopWaiting = () => {
    if (waitTimer.current) clearTimeout(waitTimer.current);
    waitTimer.current = null;
  };

  if (!token) return null;

  const w = () => window as ChatwootWindow;

  const onReady = () => {
    phase.current = "ready";
    stopWaiting();
    setOpening(false);
    setStuck(false);
    if (openWhenReady.current) {
      openWhenReady.current = false;
      w().$chatwoot?.toggle("open");
    }
  };

  // Loads the chat once. The widget takes a couple of seconds to start, and toggling it
  // before it is ready shows an empty panel, so nothing toggles until "chatwoot:ready".
  const load = () => {
    if (phase.current !== "idle") return;
    phase.current = "loading";
    // Must be set before the SDK loads so only our own button is shown.
    w().chatwootSettings = {
      ...w().chatwootSettings,
      hideMessageBubble: true,
      position: "right",
    };
    readyListener.current = onReady;
    window.addEventListener("chatwoot:ready", onReady, { once: true });
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => {
      w().chatwootSDK?.run({ websiteToken: token, baseUrl: CHAT_BASE_URL });
    };
    script.onerror = () => {
      script.remove();
      window.removeEventListener("chatwoot:ready", onReady);
      phase.current = "idle";
      openWhenReady.current = false;
      stopWaiting();
      setOpening(false);
      setStuck(true);
    };
    document.body.appendChild(script);
  };

  // Some browsers (often a blocking extension) never let the chat start. Rather than
  // say "Opening chat…" for ever, stop after CHAT_WAIT_MS and offer email and the form.
  // Loading carries on, so a later click still opens the chat if it does start.
  const giveUp = () => {
    waitTimer.current = null;
    openWhenReady.current = false;
    setOpening(false);
    setStuck(true);
  };

  const handleClick = () => {
    setStuck(false);
    if (phase.current === "ready") {
      w().$chatwoot?.toggle();
      return;
    }
    openWhenReady.current = true;
    setOpening(true);
    stopWaiting();
    waitTimer.current = setTimeout(giveUp, CHAT_WAIT_MS);
    load();
  };

  return (
    <>
      {stuck && (
        <div
          role="status"
          className="fixed z-50 max-w-[280px] rounded-2xl bg-white p-4 text-[14px] leading-snug text-[#1D1D1D]"
          style={{
            right: "16px",
            bottom: "calc(max(16px, env(safe-area-inset-bottom)) + 60px)",
            boxShadow: "0 4px 16px rgba(29, 29, 29, 0.18)",
          }}
        >
          Chat isn&apos;t loading. Email{" "}
          <a className="underline" href="mailto:hello@selfy.photo">
            hello@selfy.photo
          </a>{" "}
          or use the{" "}
          <a className="underline" href="/contact">
            contact form
          </a>
          .
        </div>
      )}
      <button
        type="button"
        onClick={handleClick}
        onPointerEnter={load}
        onFocus={load}
        aria-label="Chat with us"
        aria-busy={opening || undefined}
        className="fixed z-50 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-5 transition-colors hover:bg-[#005EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1D]"
        style={{
          right: "16px",
          bottom: "max(16px, env(safe-area-inset-bottom))",
          backgroundColor: "#006ED6",
          color: "#FFFFFF",
          fontFamily: "var(--font-helvetica-now)",
          fontSize: "15px",
          fontWeight: 500,
          boxShadow: "0 4px 16px rgba(29, 29, 29, 0.18)",
        }}
      >
        {opening ? "Opening chat…" : "Chat with us"}
      </button>
    </>
  );
};

export default ChatLauncher;
