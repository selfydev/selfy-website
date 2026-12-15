"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import type { ClientInfo, ClientStore } from "@/lib/templates/client-store";
import { closedMessage, fetchBooking, postChoice, type PlatformLink } from "@/lib/templates/platform";
import type { TemplateSpec } from "@/lib/templates/types";
import ClientEmailPanel from "./ClientEmailPanel";
import DesignRequestForm from "./DesignRequestForm";
import { clientStore, emitClientChange, useStoredClient } from "./use-client-store";

export interface TemplatesClientValue {
  client: ClientInfo | null;
  /** Resolves with the client, asking for their email first if needed. Null if they cancel. */
  requireClient(): Promise<ClientInfo | null>;
  clear(): void;
  store: ClientStore;
  /** Opens the "Design it for me" form, pre-filled from a template if given. */
  requestDesign(spec: TemplateSpec | null, exampleId?: string): void;
  /** The booking the page was opened from (?t= in a Selfy email or the portal), or null. */
  platform: PlatformLink;
  /** That booking's number, such as SB-2027-0012, once the platform has confirmed the link. */
  bookingNumber: string | null;
}

/** Reads ?t= once and asks the platform which booking it names. A bad link or the platform down leaves the page as it was. */
function useBookingLink(): { platform: PlatformLink; bookingNumber: string | null } {
  const [link, setLink] = useState<{ token: string; bookingNumber: string; closed: string | null } | null>(null);
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("t")?.trim();
    if (!token || token.length > 200) return;
    let live = true;
    void fetchBooking(token).then((booking) => {
      if (!live || !booking) return;
      if (booking.email) {
        clientStore().setClient({ email: booking.email, eventDate: booking.eventDate });
        emitClientChange();
      }
      setLink({ token, bookingNumber: booking.bookingNumber, closed: closedMessage(booking.deadline) });
    });
    return () => { live = false; };
  }, []);
  return useMemo(
    () => ({ platform: link ? { token: link.token, post: (t, c) => postChoice(t, c), closed: link.closed } : null, bookingNumber: link?.bookingNumber ?? null }),
    [link],
  );
}

const TemplatesClientContext = createContext<TemplatesClientValue | null>(null);

export function useClient(): TemplatesClientValue {
  const value = useContext(TemplatesClientContext);
  if (!value) throw new Error("useClient must be used inside TemplatesClientProvider");
  return value;
}

interface DesignTarget {
  spec: TemplateSpec | null;
  exampleId?: string;
}

function DesignDialog({ target, onClose }: { target: DesignTarget | null; onClose(): void }) {
  return (
    <Dialog.Root open={target !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[110] bg-black/40 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className="fixed inset-0 z-[111] overflow-y-auto bg-white p-6 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 md:inset-auto md:left-1/2 md:top-1/2 md:max-h-[92vh] md:w-[min(560px,94vw)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:p-10"
          style={{ fontFamily: "var(--font-helvetica-now)" }}
        >
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-[28px] font-medium tracking-tight text-[#1D1D1D]">Design it for me</Dialog.Title>
              <Dialog.Description className="mt-1 text-[15px] text-[#666666]">
                Free. Tell us what you&apos;d like and we&apos;ll design your template.
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0F0F0] text-[#1D1D1D] hover:bg-[#E5E5E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </Dialog.Close>
          </div>
          {target && <DesignRequestForm spec={target.spec} exampleId={target.exampleId} onDone={onClose} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function TemplatesClientProvider({ children }: { children: React.ReactNode }) {
  const client = useStoredClient();
  const [asking, setAsking] = useState(false);
  const [design, setDesign] = useState<DesignTarget | null>(null);
  const pending = useRef<((c: ClientInfo | null) => void) | null>(null);
  const { platform, bookingNumber } = useBookingLink();

  const settle = useCallback((c: ClientInfo | null) => {
    pending.current?.(c);
    pending.current = null;
    setAsking(false);
  }, []);

  const requireClient = useCallback((): Promise<ClientInfo | null> => {
    const current = clientStore().getClient();
    if (current) return Promise.resolve(current);
    pending.current?.(null);
    setAsking(true);
    return new Promise((resolve) => { pending.current = resolve; });
  }, []);

  const submit = useCallback((c: ClientInfo) => {
    clientStore().setClient(c);
    emitClientChange();
    settle(c);
  }, [settle]);

  const value = useMemo<TemplatesClientValue>(() => ({
    client,
    requireClient,
    clear: () => {
      clientStore().clearClient();
      emitClientChange();
    },
    store: clientStore(),
    requestDesign: (spec, exampleId) => setDesign({ spec, exampleId }),
    platform,
    bookingNumber,
  }), [client, requireClient, platform, bookingNumber]);

  return (
    <TemplatesClientContext.Provider value={value}>
      {children}
      <ClientEmailPanel open={asking} onSubmit={submit} onCancel={() => settle(null)} />
      <DesignDialog target={design} onClose={() => setDesign(null)} />
    </TemplatesClientContext.Provider>
  );
}
