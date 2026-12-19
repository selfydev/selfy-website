"use client";

import type { CSSProperties } from "react";
import { useChatOpener } from "@/lib/chat/useChatOpener";
import { awayLabel } from "@/lib/support-status";
import { useSupportStatus } from "./useSupportStatus";

const FONT = "var(--font-helvetica-now)";
const MUTED = "#6E6E6E";
const ONLINE_DOT = "#006ED6";
const AWAY_DOT = "#A3A3A3";

const headingStyle: CSSProperties = { fontFamily: FONT, fontSize: "28px", fontWeight: 500, color: "#1D1D1D" };
const bodyStyle: CSSProperties = { fontFamily: FONT, fontSize: "15px", color: MUTED, lineHeight: 1.6 };

const StatusLine = () => {
  const { status, checkedAt } = useSupportStatus();
  if (!status || !checkedAt) return null;
  const online = status.open;
  const label = online
    ? "Online now"
    : status.nextOpen
      ? `Away until ${awayLabel(status.nextOpen, checkedAt)}`
      : "Away";
  return (
    <div className="mt-5">
      <p className="flex items-center gap-2" style={{ fontFamily: FONT, fontSize: "15px", fontWeight: 500, color: "#1D1D1D" }}>
        <span
          aria-hidden="true"
          data-dot={online ? "online" : "away"}
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: online ? ONLINE_DOT : AWAY_DOT }}
        />
        <span>{label}</span>
      </p>
      {!online && (
        <p className="mt-2" style={bodyStyle}>
          Our assistant can answer questions and take your enquiry now.
        </p>
      )}
    </div>
  );
};

/** The contact page's first card: live chat, with the team's status and the shared chat opener. */
const LiveChatCard = ({ style }: { style?: CSSProperties }) => {
  const { available, opening, stuck, open, preload } = useChatOpener("contact");
  if (!available) return null;

  return (
    <div className="reveal-item flex flex-col rounded-2xl bg-white p-8 lg:p-10" style={style}>
      <h2 style={headingStyle}>Live chat</h2>
      <p className="mt-2" style={bodyStyle}>
        Monday to Friday, 9am to 5pm UK time
      </p>
      <div aria-live="polite">
        <StatusLine />
      </div>
      <div className="mt-auto pt-8">
        <button
          type="button"
          onClick={open}
          onPointerEnter={preload}
          onFocus={preload}
          aria-busy={opening || undefined}
          className="press-scale inline-flex min-h-[48px] w-full items-center justify-center rounded-full px-8 text-white transition-colors hover:bg-[#005EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1D] sm:w-auto"
          style={{ backgroundColor: "#006ED6", fontFamily: FONT, fontSize: "15px", fontWeight: 500 }}
        >
          {opening ? "Opening chat…" : "Start a chat"}
        </button>
        {stuck && (
          <p role="status" className="mt-4" style={{ ...bodyStyle, fontSize: "14px", color: "#1D1D1D" }}>
            Chat isn&apos;t loading. Email{" "}
            <a className="underline" href="mailto:hello@selfy.photo">
              hello@selfy.photo
            </a>{" "}
            or use the{" "}
            <a className="underline" href="#contact-form">
              form below
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
};

export default LiveChatCard;
