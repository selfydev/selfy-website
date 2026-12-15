// The Selfy platform side of the template library (Task TL). A booking's emails and portal link
// here with ?t=<token>; the library reads the booking to prefill the client, and saves the choice
// to the booking so Selfy sees it on the admin dashboard. Never throws: when the platform is down
// the library works as before and the Formspree email still goes.

/** https://app.selfy.photo/api/public/templates in production; unset leaves the platform out. */
export const PLATFORM_TEMPLATES_URL = process.env.NEXT_PUBLIC_PLATFORM_TEMPLATES_URL?.trim() || null;

const TIMEOUT_MS = 5000;

/** What the client picked, as the platform stores it. */
export type PlatformChoice =
  | { kind: "layout"; code: string }
  | { kind: "design"; code: string; overlay: boolean; wording: string; colours: string; notes: string; exampleId?: string };

export interface BookingLink {
  bookingNumber: string;
  email: string | null;
  /** "YYYY-MM-DD" */
  eventDate: string;
  /** The last London day to choose, "YYYY-MM-DD". */
  deadline: string;
  choice: PlatformChoice | null;
}

export type PostResult = { status: "saved" } | { status: "closed"; message: string } | { status: "failed" };

export interface PlatformOptions {
  base?: string | null;
  fetchImpl?: typeof fetch;
}

async function call(url: string, init: RequestInit, fetchImpl: typeof fetch): Promise<{ status: number; body: Record<string, unknown> } | null> {
  try {
    const response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body: unknown = await response.json().catch(() => null);
    return { status: response.status, body: body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {} };
  } catch {
    return null;
  }
}

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

function bookingOf(body: Record<string, unknown>): BookingLink | null {
  const { bookingNumber, email, eventDate, deadline, choice } = body;
  if (body.ok !== true || typeof bookingNumber !== "string" || !isDate(eventDate) || !isDate(deadline)) return null;
  return {
    bookingNumber,
    email: typeof email === "string" && email.length > 0 ? email : null,
    eventDate,
    deadline,
    choice: choice !== null && typeof choice === "object" ? (choice as PlatformChoice) : null,
  };
}

/** The booking a link's token names, or null for a bad or expired token, or the platform down. */
export async function fetchBooking(token: string, { base = PLATFORM_TEMPLATES_URL, fetchImpl = fetch }: PlatformOptions = {}): Promise<BookingLink | null> {
  if (!base) return null;
  const reply = await call(`${base}/booking?t=${encodeURIComponent(token)}`, { method: "GET" }, fetchImpl);
  return reply?.status === 200 ? bookingOf(reply.body) : null;
}

/** Saves the choice to the booking. "closed" carries the platform's words for the client. */
export async function postChoice(token: string, choice: PlatformChoice, { base = PLATFORM_TEMPLATES_URL, fetchImpl = fetch }: PlatformOptions = {}): Promise<PostResult> {
  if (!base) return { status: "failed" };
  const reply = await call(
    `${base}/choice`,
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: token, choice }) },
    fetchImpl,
  );
  if (reply?.status === 200) return { status: "saved" };
  if (reply?.status === 409 && typeof reply.body.error === "string") return { status: "closed", message: reply.body.error };
  return { status: "failed" };
}

/** The link's token for chooseLayout and the design form, or null when the page has none. */
export type PlatformLink = {
  token: string;
  post(token: string, choice: PlatformChoice): Promise<PostResult>;
  /** Set when the booking's deadline has already passed: nothing is sent, the client sees this. */
  closed?: string | null;
} | null;

/** The platform's own words when a choice comes too late (its 409). */
export const CLOSED_MESSAGE = "Your design deadline has passed. Please email booking@selfy.photo.";

/** Today's date in London, as YYYY-MM-DD. */
function londonToday(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** The closed message once London has reached the deadline day (the platform closes then too), else null. */
export function closedMessage(deadline: string, now: Date = new Date()): string | null {
  return londonToday(now) >= deadline ? CLOSED_MESSAGE : null;
}
