// Where the site's forms are sent. Everything goes to the Selfy platform.
//
// - Contact and partner enquiries: POST the form's FormData to the platform's public enquiry
//   endpoint. The visitor sees success only once the platform accepts it.
// - Newsletter signups (blog and footer): POST FormData (email, consent, source and the
//   _gotcha honeypot) to the platform's newsletter endpoint.
// - Templates page notices: JSON to the platform's templates request endpoint, sent from
//   src/lib/templates/notify.ts.
//
// The platform's address comes from NEXT_PUBLIC_PLATFORM_ENQUIRY_URL (its origin) when that is
// set at build time, else the production platform. FormData posts send no custom headers, so
// they stay simple CORS requests; the platform checks the browser's Origin against its allow-list.

/** The production platform, used when NEXT_PUBLIC_PLATFORM_ENQUIRY_URL is not set. */
export const DEFAULT_PLATFORM_BASE_URL = "https://app.selfy.photo";

const ENQUIRY_PATH = "/api/public/enquiries";
const NEWSLETTER_PATH = "/api/public/newsletter";
const TEMPLATES_REQUEST_PATH = "/api/public/templates/request";

/** Longest wait for the platform before the visitor is told it failed. */
const PLATFORM_TIMEOUT_MS = 10_000;

export type FormStatus = "idle" | "submitting" | "success" | "error";

/** Where a newsletter signup came from, as the platform records it. */
export type NewsletterSource = "blog" | "footer";

/** The enquiry URL as set at build time (inlined by Next.js), or null when unset or blank. */
function configuredEnquiryUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_PLATFORM_ENQUIRY_URL?.trim();
  return url ? url : null;
}

/** The platform's origin: taken from NEXT_PUBLIC_PLATFORM_ENQUIRY_URL when set and valid, else production. */
export function platformBaseUrl(): string {
  const configured = configuredEnquiryUrl();
  if (!configured) return DEFAULT_PLATFORM_BASE_URL;
  try {
    return new URL(configured).origin;
  } catch {
    return DEFAULT_PLATFORM_BASE_URL;
  }
}

/** Contact and partner enquiries: the configured URL as given, else the platform's default path. */
export function platformEnquiryUrl(): string {
  return configuredEnquiryUrl() ?? `${platformBaseUrl()}${ENQUIRY_PATH}`;
}

export const newsletterUrl = (): string => `${platformBaseUrl()}${NEWSLETTER_PATH}`;

export const templatesRequestUrl = (): string => `${platformBaseUrl()}${TEMPLATES_REQUEST_PATH}`;

/** Aborts after `ms`, where the browser supports it (AbortSignal.timeout is missing before Safari 16). */
export function timeoutSignal(ms: number = PLATFORM_TIMEOUT_MS): AbortSignal | undefined {
  return typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(ms) : undefined;
}

/**
 * Posts FormData to the platform with no custom headers (a simple CORS request).
 * True when accepted; false on an error status, a timeout or when the platform cannot be reached.
 */
async function postFormData(url: string, body: FormData): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "POST", body, signal: timeoutSignal() });
    return res.ok;
  } catch {
    return false;
  }
}

/** Sends a contact or partner enquiry form to the platform. True only when the platform accepts it. */
export async function submitForm(form: HTMLFormElement): Promise<boolean> {
  return postFormData(platformEnquiryUrl(), new FormData(form));
}

/**
 * Signs the email in a newsletter form up on the platform. Only the email and the honeypot are read
 * from the form; consent is "yes" because the visitor pressed the button next to the consent wording.
 */
export async function subscribeNewsletter(form: HTMLFormElement, source: NewsletterSource): Promise<boolean> {
  const fields = new FormData(form);
  const body = new FormData();
  body.append("email", String(fields.get("email") ?? "").trim());
  body.append("consent", "yes");
  body.append("source", source);
  body.append("_gotcha", String(fields.get("_gotcha") ?? ""));
  return postFormData(newsletterUrl(), body);
}
