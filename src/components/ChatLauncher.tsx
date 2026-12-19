"use client";

import { useChatOpener } from "@/lib/chat/useChatOpener";

export { CHAT_BASE_URL, CHAT_WAIT_MS } from "@/lib/chat/chat-loader";

/** The floating "Chat with us" button. Loading and opening live in the shared chat loader. */
const ChatLauncher = () => {
  const { available, opening, stuck, open, preload } = useChatOpener("launcher");

  if (!available) return null;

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
        onClick={open}
        onPointerEnter={preload}
        onFocus={preload}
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
