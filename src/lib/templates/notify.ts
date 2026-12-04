import { TEMPLATES_FORMSPREE_ENDPOINT } from "@/lib/forms";
import type { ClientInfo } from "./client-store";
import { labelFor } from "./spec";
import type { TemplateSpec } from "./types";

const BOOKING_EMAIL = "booking@selfy.photo";

export type ChoicePayload = {
  form: "template-choice";
  email: string;
  event_date: string;
  code: string;
  layout: string;
  salsa_name: string;
  previous_code: string;
  _subject: string;
  _replyto: string;
  _gotcha: string;
};

export interface DesignBrief {
  email: string;
  eventDate: string;
  code: string | "you-choose";
  overlay: boolean;
  wording: string;
  colours: string;
  exampleId?: string;
  notes: string;
}

export type SendResult = { ok: true } | { ok: false; mailto: string };

export function buildChoicePayload(
  client: ClientInfo,
  spec: TemplateSpec,
  previousCode: string | null,
): ChoicePayload {
  const subject = previousCode
    ? `Template changed: ${previousCode} → ${spec.code}`
    : `Template choice: ${spec.code}`;
  return {
    form: "template-choice",
    email: client.email,
    event_date: client.eventDate ?? "",
    code: spec.code,
    layout: labelFor(spec),
    salsa_name: spec.salsaName ?? "",
    previous_code: previousCode ?? "",
    _subject: subject,
    _replyto: client.email,
    _gotcha: "",
  };
}

export function buildDesignPayload(brief: DesignBrief, spec: TemplateSpec | null): Record<string, string> {
  const chosen = brief.code !== "you-choose" && spec !== null;
  return {
    form: "template-design",
    email: brief.email,
    event_date: brief.eventDate,
    code: brief.code,
    layout: chosen ? labelFor(spec) : "Selfy to choose",
    salsa_name: chosen ? spec.salsaName ?? "" : "",
    overlay: brief.overlay ? "yes" : "no",
    wording: brief.wording,
    colours: brief.colours,
    example_id: brief.exampleId ?? "",
    notes: brief.notes,
    _subject: chosen ? `Design request: ${brief.code}` : "Design request: layout to be chosen",
    _replyto: brief.email,
    _gotcha: "",
  };
}

/** An email the client can send themselves when the form service is down. Hidden fields are left out. */
export function buildMailtoFallback(subject: string, fields: Record<string, string>): string {
  const body = Object.entries(fields)
    .filter(([key]) => !key.startsWith("_"))
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
  return `mailto:${BOOKING_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function sendNotification(
  payload: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
): Promise<SendResult> {
  const fallback = (): SendResult => ({ ok: false, mailto: buildMailtoFallback(payload._subject ?? "Templates", payload) });
  const body = new FormData();
  for (const [key, value] of Object.entries(payload)) body.append(key, value);
  try {
    const res = await fetchImpl(TEMPLATES_FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: { Accept: "application/json" },
      body,
    });
    return res.ok ? { ok: true } : fallback();
  } catch {
    return fallback();
  }
}
