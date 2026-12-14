"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { PopupState } from "./BookingNotice";
import Image from "next/image";
import Link from "next/link";
import {
  POPUP_IMAGE,
  POPUP_IMAGE_ALT,
  HEADING,
  BODY,
  CONTACT_HREF,
  POPUP_CTA,
} from "./content";

interface BookingPopupProps {
  // idle: mounted, not yet shown; open: animated in; closing: animating out.
  state: PopupState;
  // Dismiss without navigating (× or backdrop / Esc).
  onDismiss: () => void;
  // Dismiss because the user is heading to contact (button click).
  onContact: () => void;
}

const stateClass = (state: PopupState): string =>
  state === "open" ? "is-open" : state === "closing" ? "is-closing" : "";

const BookingPopup = ({ state, onDismiss, onContact }: BookingPopupProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const motion = stateClass(state);

  // Lock body scroll while the popup is mounted.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Close on Escape; move focus into the dialog on mount.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    document.addEventListener("keydown", handleKeyDown);
    cardRef.current?.focus();
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-notice-heading"
    >
      {/* Backdrop */}
      <div
        className={`t-modal-backdrop absolute inset-0 bg-black/40 backdrop-blur-sm ${motion}`}
        onClick={onDismiss}
        aria-hidden="true"
      />

      {/* Card */}
      <div
        ref={cardRef}
        tabIndex={-1}
        className={`t-modal relative z-10 w-full max-w-[420px] overflow-hidden rounded-[20px] bg-white shadow-2xl outline-none ${motion}`}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close"
          className="press-scale absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-black backdrop-blur-sm hover:bg-white"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        {/* Top ~30%: full-width image */}
        <div className="relative h-44 w-full sm:h-48">
          <Image
            src={POPUP_IMAGE}
            alt={POPUP_IMAGE_ALT}
            fill
            sizes="420px"
            className="object-cover"
            priority
          />
        </div>

        {/* Text + action */}
        <div className="px-7 pb-8 pt-6 text-center">
          <h2
            id="booking-notice-heading"
            className="t-modal-item font-[family-name:var(--font-helvetica-now)] text-[26px] font-medium"
            style={{ color: "#1D1D1D", letterSpacing: "-0.5px" }}
          >
            {HEADING}
          </h2>
          <p
            className="t-modal-item mx-auto mt-3 max-w-[320px] font-[family-name:var(--font-helvetica-now)] text-[15px] leading-relaxed"
            style={{ color: "rgba(29, 29, 29, 0.6)", "--reveal-index": 1 } as CSSProperties}
          >
            {BODY}
          </p>
          <div className="t-modal-item mt-6" style={{ "--reveal-index": 2 } as CSSProperties}>
            <Link
              href={CONTACT_HREF}
              onClick={onContact}
              className="press-scale inline-block w-full rounded-full bg-black px-8 py-3.5 text-sm font-medium text-white hover:bg-black/80"
            >
              {POPUP_CTA}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingPopup;
