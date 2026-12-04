"use client";

import { useRef } from "react";

const CHAT_BASE_URL = "https://chat.selfy.photo";
const SDK_URL = `${CHAT_BASE_URL}/packs/js/sdk.js`;

type ChatwootWindow = Window & {
  chatwootSDK?: {
    run: (config: { websiteToken: string; baseUrl: string }) => void;
  };
  $chatwoot?: { toggle: (state?: "open" | "close") => void };
};

const ChatLauncher = () => {
  const token = process.env.NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN;
  const started = useRef(false);

  if (!token) return null;

  const load = () => {
    const w = window as ChatwootWindow;
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => {
      window.addEventListener(
        "chatwoot:ready",
        () => w.$chatwoot?.toggle("open"),
        { once: true },
      );
      w.chatwootSDK?.run({ websiteToken: token, baseUrl: CHAT_BASE_URL });
    };
    script.onerror = () => {
      script.remove();
      started.current = false;
    };
    document.body.appendChild(script);
  };

  const handleClick = () => {
    if (!started.current) {
      started.current = true;
      load();
      return;
    }
    (window as ChatwootWindow).$chatwoot?.toggle("open");
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Chat with us"
      className="fixed z-50 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-5 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1D]"
      style={{
        right: "16px",
        bottom: "max(16px, env(safe-area-inset-bottom))",
        backgroundColor: "#4DA8FF",
        color: "#FFFFFF",
        fontFamily: "var(--font-helvetica-now)",
        fontSize: "15px",
        fontWeight: 500,
        boxShadow: "0 4px 16px rgba(29, 29, 29, 0.18)",
      }}
    >
      Chat with us
    </button>
  );
};

export default ChatLauncher;
