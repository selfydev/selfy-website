"use client";

import { useId, useState } from "react";
import { getByCode, TEMPLATES } from "@/data/templates";
import { isValidEmail } from "@/lib/templates/client-store";
import { buildDesignPayload, sendNotification, type DesignBrief } from "@/lib/templates/notify";
import type { TemplateSpec } from "@/lib/templates/types";
import { fieldClass, labelClass, primaryButtonClass } from "./ClientEmailPanel";
import { clientStore, emitClientChange, useStoredClient } from "./use-client-store";

export interface DesignRequestFormProps {
  spec: TemplateSpec | null;
  exampleId?: string;
  onDone(): void;
}

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "failed"; mailto: string };

const PRINT_CODES = TEMPLATES.filter((t) => t.kind === "print" && t.view === "blank").map((t) => t.code);
const YOU_CHOOSE = "you-choose";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();

function briefFrom(data: FormData, exampleId?: string): DesignBrief {
  return {
    email: text(data, "email"),
    eventDate: text(data, "eventDate"),
    code: text(data, "code") || YOU_CHOOSE,
    overlay: data.get("overlay") === "on",
    wording: text(data, "wording"),
    colours: text(data, "colours"),
    exampleId,
    notes: text(data, "notes"),
  };
}

function Field({ label, children, htmlFor }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

function Result({ status, onDone }: { status: Status; onDone(): void }) {
  if (status.kind === "sent") {
    return (
      <div className="flex flex-col items-start gap-5" role="status">
        <p className="text-[18px] text-[#1D1D1D]">Request received. We&apos;ll be in touch.</p>
        <button type="button" onClick={onDone} className={primaryButtonClass}>Done</button>
      </div>
    );
  }
  if (status.kind === "failed") {
    return (
      <p role="alert" className="text-[14px] text-[#C62828]">
        Couldn&apos;t send.{" "}
        <a href={status.mailto} className="font-medium underline underline-offset-4">Email us instead</a>
      </p>
    );
  }
  return null;
}

export default function DesignRequestForm({ spec, exampleId, onDone }: DesignRequestFormProps) {
  const id = useId();
  const client = useStoredClient();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [emailError, setEmailError] = useState<string | null>(null);
  const isPrint = spec?.kind === "print";

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const brief = briefFrom(data, exampleId);
    if (!isValidEmail(brief.email)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    const store = clientStore();
    if (!store.getClient()) {
      store.setClient(brief.eventDate ? { email: brief.email, eventDate: brief.eventDate } : { email: brief.email });
      emitClientChange();
    }
    setStatus({ kind: "sending" });
    const payload = { ...buildDesignPayload(brief, getByCode(brief.code) ?? null), _gotcha: text(data, "_gotcha") };
    const result = await sendNotification(payload);
    setStatus(result.ok ? { kind: "sent" } : { kind: "failed", mailto: result.mailto });
  };

  if (status.kind === "sent") return <Result status={status} onDone={onDone} />;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field label="Email" htmlFor={`${id}-email`}>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={client?.email ?? ""}
          required
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? `${id}-email-error` : undefined}
          onChange={() => setEmailError(null)}
          className={fieldClass}
        />
        {emailError && <p id={`${id}-email-error`} className="text-[13px] text-[#C62828]">{emailError}</p>}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Event date" htmlFor={`${id}-date`}>
          <input id={`${id}-date`} name="eventDate" type="date" defaultValue={client?.eventDate ?? ""} className={fieldClass} />
        </Field>
        <Field label="Print layout" htmlFor={`${id}-code`}>
          <select id={`${id}-code`} name="code" defaultValue={isPrint ? spec.code : YOU_CHOOSE} className={fieldClass}>
            <option value={YOU_CHOOSE}>You choose</option>
            {PRINT_CODES.map((code) => <option key={code} value={code}>{code}</option>)}
          </select>
        </Field>
      </div>
      <label className="flex items-center gap-3 text-[15px] text-[#1D1D1D]">
        <input name="overlay" type="checkbox" defaultChecked={spec?.kind === "digital"} className="h-4 w-4 accent-[#1D1D1D]" />
        Design my on-screen overlay too
      </label>
      <Field label="Names and wording" htmlFor={`${id}-wording`}>
        <textarea id={`${id}-wording`} name="wording" rows={2} placeholder="Jane & Sam, 12.06.27" className={fieldClass} />
      </Field>
      <Field label="Colours or theme" htmlFor={`${id}-colours`}>
        <input id={`${id}-colours`} name="colours" type="text" placeholder="Sage and gold" className={fieldClass} />
      </Field>
      <Field label="Anything else" htmlFor={`${id}-notes`}>
        <textarea id={`${id}-notes`} name="notes" rows={3} className={fieldClass} />
      </Field>
      {/* Honeypot: people never see it, bots fill it in and Formspree drops the submission. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-gotcha`}>Leave this empty</label>
        <input id={`${id}-gotcha`} name="_gotcha" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <p className="text-[13px] text-[#666666]">Have a logo? Email it to booking@selfy.photo.</p>
      <Result status={status} onDone={onDone} />
      <div>
        <button type="submit" disabled={status.kind === "sending"} className={primaryButtonClass}>
          {status.kind === "sending" ? "Sending…" : "Send request"}
        </button>
      </div>
    </form>
  );
}
