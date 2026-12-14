"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import BookingPopup from "./BookingPopup";
import BookingBar from "./BookingBar";
import { STORAGE_KEY, BAR_HEIGHT_VAR, POPUP_IMAGE, type NoticePhase } from "./content";

// Pages for clients who have already booked: "fully booked" would confuse them.
const HIDDEN_ON = ["/templates"];

// Time the CSS transitions take before we unmount / advance phase.
const TRANSITION_MS = 300;
// The popup closes on the quick modal token (--motion-quick).
const POPUP_CLOSE_MS = 150;
// Let the page settle (hero copy rising in) before the popup arrives.
const POPUP_DELAY_MS = 1200;

export type PopupState = "idle" | "open" | "closing";

// Resolve once the page has loaded and the popup image is decoded, so the card
// never opens with an empty image slot.
const whenPageReady = (imageSrc: string): Promise<void> => {
  const loaded = new Promise<void>((resolve) => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", () => resolve(), { once: true });
  });
  const image = new window.Image();
  image.src = imageSrc;
  const decoded = image.decode().catch(() => undefined);
  return Promise.all([loaded, decoded]).then(() => undefined);
};

type InternalPhase = "loading" | NoticePhase;

const readStoredPhase = (): NoticePhase => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "bar" || stored === "hidden") return stored;
  } catch {
    // localStorage unavailable (private mode / blocked) — treat as first visit.
  }
  return "popup";
};

const writeStoredPhase = (phase: NoticePhase) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, phase);
  } catch {
    // Best-effort only.
  }
};

const setBarHeightVar = (px: number) => {
  document.documentElement.style.setProperty(BAR_HEIGHT_VAR, `${px}px`);
  // Let the fixed Header re-evaluate its top offset even when the user isn't
  // scrolling (e.g. the bar appearing/animating while pinned at the top).
  window.dispatchEvent(new CustomEvent("selfy:sb-height"));
};

const BookingNotice = () => {
  const [phase, setPhase] = useState<InternalPhase>("loading");
  const [popupState, setPopupState] = useState<PopupState>("idle");
  const [barOpen, setBarOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const hiddenHere = HIDDEN_ON.some((p) => pathname?.startsWith(p));

  // Decide the initial phase from storage after mount (avoids hydration flash), on the
  // next frame rather than inside the effect itself, so mounting renders only once.
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const frame = requestAnimationFrame(() => {
      const initial = readStoredPhase();
      if (initial === "popup") {
        // Mount only once the page is ready, then open on the next frame so the
        // enter transition runs from the resting closed state.
        whenPageReady(POPUP_IMAGE).then(() => {
          timer = window.setTimeout(() => {
            if (cancelled) return;
            setPhase("popup");
            requestAnimationFrame(() => {
              if (!cancelled) setPopupState("open");
            });
          }, POPUP_DELAY_MS);
        });
        return;
      }
      setPhase(initial);
      if (initial === "bar") requestAnimationFrame(() => setBarOpen(true));
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  // Keep the header offset variable in sync with the live bar height while the
  // bar is on screen; reset to 0 whenever it is not.
  useEffect(() => {
    // hiddenHere is a dependency so the offset is measured again after leaving a page that hides the bar.
    if (hiddenHere || phase !== "bar" || !barOpen || !barRef.current) {
      setBarHeightVar(0);
      return;
    }
    const el = barRef.current;
    const sync = () => setBarHeightVar(el.offsetHeight);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => {
      observer.disconnect();
      setBarHeightVar(0);
    };
  }, [phase, barOpen, hiddenHere]);

  const advanceToBar = () => {
    if (popupState !== "open") return;
    writeStoredPhase("bar");
    setPopupState("closing");
    window.setTimeout(() => {
      setPopupState("idle");
      setPhase("bar");
      requestAnimationFrame(() => setBarOpen(true));
    }, POPUP_CLOSE_MS);
  };

  const dismissPopup = () => advanceToBar();

  // Contact button also advances to the bar; the <Link> handles navigation.
  const contactFromPopup = () => {
    writeStoredPhase("bar");
    setPhase("bar");
    setBarOpen(true);
  };

  const closeBar = () => {
    setBarOpen(false);
    window.setTimeout(() => {
      writeStoredPhase("hidden");
      setPhase("hidden");
      setBarHeightVar(0);
    }, TRANSITION_MS);
  };

  if (hiddenHere) return null;

  return (
    <>
      {phase === "bar" && (
        <div ref={barRef}>
          <BookingBar open={barOpen} onClose={closeBar} />
        </div>
      )}
      {phase === "popup" && (
        <BookingPopup
          state={popupState}
          onDismiss={dismissPopup}
          onContact={contactFromPopup}
        />
      )}
    </>
  );
};

export default BookingNotice;
