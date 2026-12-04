"use client";

import { useState, useSyncExternalStore } from "react";
import type { ClientInfo } from "@/lib/templates/client-store";
import { EmailForm } from "./ClientEmailPanel";
import { clientStore, emitClientChange, useStoredClient } from "./use-client-store";

export interface TemplatesGateProps {
  children: React.ReactNode;
}

const noopSubscribe = () => () => {};

/** False on the server and during hydration, true after. Stops the gate flashing for returning clients. */
function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

const INSIDE = [
  ["Digital overlay", "Sits on every photo. Every event has one."],
  ["Print layouts", "Only if your package includes prints."],
  ["Printed backdrop", "Optional. See sizes and a price guide."],
  ["Free design help", "Send us your wording and we'll design it."],
] as const;

function EmailGate({ onUnlock }: { onUnlock(client: ClientInfo): void }) {
  return (
    <div className="t-enter mx-auto grid max-w-4xl gap-10 rounded-2xl bg-white p-8 md:grid-cols-[minmax(0,1fr)_240px] md:p-12">
      <div>
        <h2 className="text-[28px] font-medium leading-tight tracking-tight text-[#1D1D1D] md:text-[32px]">
          Enter your email
        </h2>
        <p className="mt-3 mb-8 text-[16px] leading-relaxed text-[#666666]">
          Use the email you&apos;ve booked with, or the one you&apos;re booking with. It&apos;s how we match your templates to your event.
        </p>
        <EmailForm onSubmit={onUnlock} submitLabel="See my templates" />
      </div>
      <div className="border-t border-black/5 pt-8 md:border-l md:border-t-0 md:pl-10 md:pt-0">
        <h3 className="text-[12px] font-medium uppercase tracking-[1.5px] text-[#6E6E6E]">Inside</h3>
        <ul className="mt-4 flex flex-col gap-4">
          {INSIDE.map(([title, text]) => (
            <li key={title}>
              <p className="text-[15px] font-medium text-[#1D1D1D]">{title}</p>
              <p className="text-[14px] leading-snug text-[#666666]">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Shows the templates only once the client has given the email they booked with.
 * Client-side only: it keeps the page for clients, it does not check the booking.
 */
export default function TemplatesGate({ children }: TemplatesGateProps) {
  const client = useStoredClient();
  const hydrated = useHydrated();
  const [unlocked, setUnlocked] = useState(false);

  const unlock = (c: ClientInfo) => {
    clientStore().setClient(c);
    emitClientChange();
    setUnlocked(true);
    // The form goes away with focus in it: hand focus to the page it opened.
    requestAnimationFrame(() => document.getElementById("browse")?.focus({ preventScroll: true }));
  };

  if (!hydrated) return <div className="min-h-[60vh]" aria-hidden />;
  if (!client) {
    return (
      <section aria-label="Enter your email" className="px-6 py-12 lg:px-24 lg:py-16">
        <EmailGate onUnlock={unlock} />
      </section>
    );
  }
  return <div className={unlocked ? "t-unlocking" : undefined}>{children}</div>;
}
