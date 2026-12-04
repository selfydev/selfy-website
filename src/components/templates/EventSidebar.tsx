"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import EventPanel, { type EventPanelProps } from "./EventPanel";
import { useChoice, useOwnOverlay } from "./use-client-store";

type SidebarProps = Omit<EventPanelProps, "onNavigate">;

/** Desktop: a sidebar that stays in view while the grid scrolls. */
export function EventSidebar(props: SidebarProps) {
  return (
    <aside aria-label="Your event" className="t-unlock-item hidden lg:block">
      <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl bg-white p-5">
        <EventPanel {...props} />
      </div>
    </aside>
  );
}

/** Mobile: a bar fixed to the bottom of the screen that opens the same panel as a sheet. */
export function EventBar({ onOpenLayout, onShowOverlay }: SidebarProps) {
  const [open, setOpen] = useState(false);
  const chosen = useChoice();
  const ownOverlay = useOwnOverlay();
  const close = () => setOpen(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <div style={{ "--reveal-index": 2 } as React.CSSProperties} className="t-unlock-item fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <Dialog.Trigger className="flex w-full items-center justify-between gap-3 press-scale rounded-full bg-[#1D1D1D] py-2 pl-5 pr-2 text-left text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]">
          <span className="min-w-0 truncate text-[14px]">
            <span className="text-white/60">Overlay </span>
            <span className="font-medium">{ownOverlay ? "your own" : "standard"}</span>
            <span className="text-white/60"> · Print </span>
            <span className="font-medium">{chosen ?? "none"}</span>
          </span>
          <span className="shrink-0 rounded-full bg-white px-4 py-2 text-[13px] font-medium text-[#1D1D1D]">Details</span>
        </Dialog.Trigger>
      </div>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[90] bg-black/40 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className="fixed inset-x-0 bottom-0 z-[91] max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-4 transition-transform duration-300 data-[ending-style]:translate-y-full data-[starting-style]:translate-y-full"
          style={{ fontFamily: "var(--font-helvetica-now)" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-[20px] font-medium tracking-tight text-[#1D1D1D]">Your templates</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F0F0F0] text-[#1D1D1D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </Dialog.Close>
          </div>
          <EventPanel
            onOpenLayout={(code) => { close(); onOpenLayout(code); }}
            onShowOverlay={() => { close(); onShowOverlay(); }}
            onNavigate={close}
          />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
