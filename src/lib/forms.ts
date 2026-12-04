// Formspree endpoint shared by all site forms; submissions are
// distinguished by each form's hidden "form" field.
export const FORMSPREE_ENDPOINT = "https://formspree.io/f/xlgqjlaw";

// Enquiry forms the Selfy platform also takes in. Their field names match what the
// platform reads (form, name, email, company, eventType, partnershipType, message and
// the _gotcha honeypot, which Formspree uses too), so both services get the same post.
const PLATFORM_FORMS: readonly string[] = ["contact", "partner-application"];

/** Longest wait for the platform, so a slow platform cannot hold up a visitor whose Formspree post worked. */
const PLATFORM_TIMEOUT_MS = 10_000;

export type FormStatus = "idle" | "submitting" | "success" | "error";

/** The platform's public enquiry URL, or null while it is not set (Formspree only). Inlined at build time. */
function platformEnquiryUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_PLATFORM_ENQUIRY_URL?.trim();
  return url ? url : null;
}

/** Aborts after `ms`, where the browser supports it (AbortSignal.timeout is missing before Safari 16). */
function timeoutSignal(ms: number): AbortSignal | undefined {
  return typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(ms) : undefined;
}

/** True when the post was accepted; false on an error status or when the service cannot be reached. */
async function post(url: string, init: () => RequestInit): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "POST", ...init() });
    return res.ok;
  } catch {
    return false;
  }
}

// The platform post sends no custom headers: FormData plus the browser's own Origin
// header makes a simple CORS request, which the platform checks against its allow-list.
const postToPlatform = (url: string, body: FormData) =>
  post(url, () => ({ body, signal: timeoutSignal(PLATFORM_TIMEOUT_MS) }));

const postToFormspree = (body: FormData) =>
  post(FORMSPREE_ENDPOINT, () => ({ headers: { Accept: "application/json" }, body }));

/**
 * Sends a site form. Contact and partner enquiries go to Formspree and, once
 * NEXT_PUBLIC_PLATFORM_ENQUIRY_URL is set, to the platform as well, in parallel:
 * the visitor sees success if either accepts it. Every other form goes to Formspree only.
 */
export async function submitForm(form: HTMLFormElement): Promise<boolean> {
  const body = new FormData(form);
  const platformUrl = platformEnquiryUrl();
  if (!platformUrl || !PLATFORM_FORMS.includes(String(body.get("form")))) {
    return postToFormspree(body);
  }
  const results = await Promise.all([postToFormspree(body), postToPlatform(platformUrl, body)]);
  return results.some(Boolean);
}

// Second Formspree form, used only by /templates/, so template emails can't use up
// the contact form's monthly allowance. It delivers to hello@selfy.photo (the free
// plan allows two linked addresses). If a send fails, clients get a mailto to booking@.
export const TEMPLATES_FORMSPREE_FORM_ID = "mjyrbawn";
export const TEMPLATES_FORMSPREE_ENDPOINT = `https://formspree.io/f/${TEMPLATES_FORMSPREE_FORM_ID}`;
