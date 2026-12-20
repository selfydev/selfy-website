import { templatesRequestUrl, timeoutSignal } from "@/lib/forms";
import { getByCode } from "@/data/templates";
import type { ClientInfo } from "./client-store";
import { labelFor } from "./spec";
import type { TemplateSpec } from "./types";

const BOOKING_EMAIL = "booking@selfy.photo";
const TEMPLATES_URL = "https://selfy.photo/templates/";
const REPLY_NOTE = "Reply to this email to reach the client.";
const NOT_GIVEN = "Not given";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * A notice for Selfy: labelled lines, in the order the email lists them, plus hidden keys
 * (starting "_") that say what kind of notice it is and who it is from. Hidden keys never
 * show as lines.
 */
export type NotificationPayload = Record<string, string>;

/** A first layout choice, a change of layout, or a "Design it for me" request. */
export type NoticeKind = "choice" | "change" | "design-request";

const NOTICE_KINDS: readonly string[] = ["choice", "change", "design-request"] satisfies NoticeKind[];

/** The JSON body the platform's templates request endpoint reads. */
export interface TemplatesRequest {
  kind: NoticeKind;
  email: string;
  /** "YYYY-MM-DD", only when the client gave a date. */
  eventDate?: string;
  subject: string;
  lines: Record<string, string>;
  _gotcha: string;
}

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

/** "2027-06-12" becomes "Saturday 12 June 2027". Anything else is passed through as typed. */
export function formatEventDate(iso: string | undefined): string {
  if (!iso) return "Not given yet";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1) return iso;
  return `${DAYS[date.getUTCDay()]} ${day} ${MONTHS[month - 1]} ${year}`;
}

const layoutLine = (spec: TemplateSpec): string => `${spec.code} (${labelFor(spec)})`;
/** Links to a print layout, opened over the print grid. */
const layoutUrl = (code: string): string => `${TEMPLATES_URL}?type=print&layout=${encodeURIComponent(code)}`;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const hidden = (kind: NoticeKind, email: string, subject: string, eventDate: string | undefined) => ({
  _kind: kind,
  _subject: subject,
  _replyto: email,
  ...(eventDate && ISO_DATE.test(eventDate) && { _eventDate: eventDate }),
  _gotcha: "",
});

function choiceNextStep(spec: TemplateSpec, previous: TemplateSpec | undefined): string {
  const salsa = spec.salsaName ?? spec.code;
  const setUp = previous
    ? `Swap the event from Salsa template ${previous.salsaName ?? previous.code} to ${salsa}.`
    : `Set the event up with Salsa template ${salsa}.`;
  return `${setUp} Their artwork should arrive at ${BOOKING_EMAIL}: check it against ${spec.code}. ${REPLY_NOTE}`;
}

export function buildChoicePayload(
  client: ClientInfo,
  spec: TemplateSpec,
  previousCode: string | null,
): NotificationPayload {
  const previous = previousCode ? getByCode(previousCode) : undefined;
  const happened = previousCode
    ? `${client.email} changed their print layout from ${previousCode} to ${spec.code}.`
    : `${client.email} chose print layout ${spec.code} on the templates page.`;
  const subject = previousCode
    ? `Template changed: ${previousCode} → ${spec.code}`
    : `Template choice: ${spec.code}`;
  return {
    "What happened": happened,
    "Client email": client.email,
    "Event date": formatEventDate(client.eventDate),
    "Print layout": layoutLine(spec),
    ...(previousCode && { "Previous layout": previous ? layoutLine(previous) : previousCode }),
    ...(spec.salsaName && { "Salsa template": spec.salsaName }),
    "On-screen overlay": "Standard Selfy overlay, unless they email their own artwork.",
    "See the layout": layoutUrl(spec.code),
    "What to do next": choiceNextStep(spec, previous),
    ...hidden(previousCode ? "change" : "choice", client.email, subject, client.eventDate),
  };
}

export function buildDesignPayload(brief: DesignBrief, spec: TemplateSpec | null): NotificationPayload {
  const chosen = brief.code !== "you-choose" && spec !== null ? spec : null;
  const what = brief.overlay ? "print template and on-screen overlay" : "print template";
  return {
    "What happened": `${brief.email} asked Selfy to design their ${what} (free).`,
    "Client email": brief.email,
    "Event date": formatEventDate(brief.eventDate),
    "Print layout": chosen ? layoutLine(chosen) : "Selfy to choose. Pick one that suits their wording and event.",
    ...(chosen?.salsaName && { "Salsa template": chosen.salsaName }),
    "On-screen overlay": brief.overlay ? "Yes, design one too" : "No, print only",
    "Names and wording": brief.wording || NOT_GIVEN,
    "Colours or theme": brief.colours || NOT_GIVEN,
    ...(brief.exampleId && { "Inspired by example": brief.exampleId }),
    ...(brief.notes && { "Anything else": brief.notes }),
    ...(chosen && { "See the layout": layoutUrl(chosen.code) }),
    "What to do next": `Design it and email the client a proof. Any logo will come to ${BOOKING_EMAIL}. ${REPLY_NOTE}`,
    ...hidden(
      "design-request",
      brief.email,
      chosen ? `Design request: ${chosen.code}` : "Design request: layout to be chosen",
      brief.eventDate,
    ),
  };
}

/** An email the client can send themselves when the platform is down. Hidden fields are left out. */
export function buildMailtoFallback(subject: string, fields: Record<string, string>): string {
  const body = Object.entries(fields)
    .filter(([key]) => !key.startsWith("_"))
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
  return `mailto:${BOOKING_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** The platform request for a payload, or null when the payload does not say what kind of notice it is. */
export function buildTemplatesRequest(payload: NotificationPayload): TemplatesRequest | null {
  const kind = payload._kind;
  if (!kind || !NOTICE_KINDS.includes(kind)) return null;
  const lines = Object.fromEntries(Object.entries(payload).filter(([key]) => !key.startsWith("_")));
  const eventDate = payload._eventDate;
  return {
    kind: kind as NoticeKind,
    email: payload._replyto ?? "",
    ...(eventDate && ISO_DATE.test(eventDate) && { eventDate }),
    subject: payload._subject ?? "Templates",
    lines,
    _gotcha: payload._gotcha ?? "",
  };
}

/** Sends a notice to the platform as JSON. On any failure the client gets a mailto to booking@ instead. */
export async function sendNotification(
  payload: NotificationPayload,
  fetchImpl: typeof fetch = fetch,
): Promise<SendResult> {
  const fallback = (): SendResult => ({ ok: false, mailto: buildMailtoFallback(payload._subject ?? "Templates", payload) });
  const request = buildTemplatesRequest(payload);
  if (!request) return fallback();
  try {
    const res = await fetchImpl(templatesRequestUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: timeoutSignal(),
    });
    return res.ok ? { ok: true } : fallback();
  } catch {
    return fallback();
  }
}
