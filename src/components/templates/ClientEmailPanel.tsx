"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { isValidEmail, type ClientInfo } from "@/lib/templates/client-store";

export interface ClientEmailPanelProps {
  open: boolean;
  onSubmit(client: ClientInfo): void;
  onCancel(): void;
}

export const fieldClass =
  "w-full rounded-xl border border-[#D5D5D5] bg-white px-4 py-3 text-[15px] text-[#1D1D1D] placeholder:text-[#AAAAAA] focus:border-[#4DA8FF] focus:outline-none focus:ring-2 focus:ring-[#4DA8FF]/30";
export const labelClass = "text-[13px] font-medium text-[#444444]";
export const primaryButtonClass =
  "press-scale inline-flex items-center justify-center rounded-full bg-[#1D1D1D] px-6 py-3 text-[15px] font-medium text-white hover:bg-black disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DA8FF]";

export interface EmailFormProps {
  onSubmit(client: ClientInfo): void;
  /** Leave out to hide the Cancel link, as on the page gate. */
  onCancel?(): void;
  submitLabel?: string;
}

export function EmailForm({ onSubmit, onCancel, submitLabel = "Continue" }: EmailFormProps) {
  const emailId = useId();
  const dateId = useId();
  const errorId = useId();
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const eventDate = String(data.get("eventDate") ?? "");
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    onSubmit(eventDate ? { email, eventDate } : { email });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor={emailId} className={labelClass}>Email you booked with</label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={() => setError(null)}
          className={fieldClass}
        />
        {error && <p id={errorId} className="text-[13px] text-[#C62828]">{error}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={dateId} className={labelClass}>Event date <span className="font-normal text-[#888888]">(optional)</span></label>
        <input id={dateId} name="eventDate" type="date" className={fieldClass} />
      </div>
      <p className="text-[13px] leading-relaxed text-[#666666]">
        No password. We&apos;ll only use this to sort out your templates.{" "}
        <Link href="/privacy-policy#templates" className="underline underline-offset-4 hover:no-underline">Privacy</Link>
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={primaryButtonClass}>{submitLabel}</button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-[15px] font-medium text-[#1D1D1D] underline underline-offset-4 hover:no-underline">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

/** Asks once for the client's email, the first time they download or choose. */
export default function ClientEmailPanel({ open, onSubmit, onCancel }: ClientEmailPanelProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onCancel(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[110] bg-black/40 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className="fixed left-1/2 top-1/2 z-[111] w-[min(440px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-8 transition-[opacity,transform] duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
          style={{ fontFamily: "var(--font-helvetica-now)" }}
        >
          <Dialog.Title className="text-[24px] font-medium tracking-tight text-[#1D1D1D]">Your email</Dialog.Title>
          <Dialog.Description className="mt-2 mb-6 text-[15px] text-[#666666]">
            So we can match your templates to your booking.
          </Dialog.Description>
          {open && <EmailForm onSubmit={onSubmit} onCancel={onCancel} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
