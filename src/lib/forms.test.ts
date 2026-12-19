import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PLATFORM_BASE_URL,
  newsletterUrl,
  platformBaseUrl,
  platformEnquiryUrl,
  submitForm,
  subscribeNewsletter,
  templatesRequestUrl,
} from "@/lib/forms";
import { sendNotification } from "@/lib/templates/notify";

const PLATFORM_URL = "https://app.selfy.photo/api/public/enquiries";
const PLATFORM_ORIGIN = new URL(PLATFORM_URL).origin;

/**
 * Field names the platform's public enquiry endpoint reads, plus the _gotcha honeypot. A hand copy:
 * the source of truth is publicEnquirySchema in selfy-platform/src/server/enquiries/schemas.ts.
 * Update this list when that schema changes.
 */
const PLATFORM_FIELDS = ["form", "name", "email", "company", "eventType", "partnershipType", "eventDate", "message", "_gotcha"];

type Fields = Record<string, string>;

// Tests run in Node, which has no DOM: a "form" here is a plain field map, and FormData is
// swapped for one that reads it, the way the browser's FormData reads a real <form>.
class FormDataFromFields extends FormData {
  constructor(form?: unknown) {
    super();
    const fields = (form as { fields?: Fields } | undefined)?.fields ?? {};
    for (const [key, value] of Object.entries(fields)) this.append(key, value);
  }
}

const formOf = (fields: Fields) => ({ fields }) as unknown as HTMLFormElement;

const contact = formOf({
  form: "contact", name: "Priya Shah", email: "priya@example.com", company: "Acme",
  eventType: "corporate", message: "Booth for our summer party, please.", _gotcha: "",
});
const partner = formOf({
  form: "partner-application", name: "Sam Lee", company: "Venue Co", email: "sam@example.com",
  partnershipType: "venue", message: "We run a venue in Shoreditch.", _gotcha: "",
});
const newsletter = formOf({ email: " reader@example.com ", _gotcha: "", extra: "ignored" });

const ok = () => new Response('{"ok":true}', { status: 200 });
const failed = () => new Response('{"ok":false}', { status: 500 });

type Answer = () => Response | Promise<Response>;

/** A fetch that answers with `answer` and records every call. */
function stubFetch(answer: Answer = ok) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    void input;
    void init;
    return answer();
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const urlsOf = (fetchMock: ReturnType<typeof stubFetch>) => fetchMock.mock.calls.map(([url]) => String(url));
const initOf = (fetchMock: ReturnType<typeof stubFetch>) => fetchMock.mock.calls[0]?.[1];
const fieldsOf = (fetchMock: ReturnType<typeof stubFetch>) => Object.fromEntries((initOf(fetchMock)?.body as FormData).entries());

beforeEach(() => {
  vi.stubGlobal("FormData", FormDataFromFields);
  vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", PLATFORM_URL);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("platform URLs", () => {
  it("default to the production platform when the enquiry URL is unset, empty, blank or invalid", () => {
    for (const value of [undefined, "", "  ", "not a url"]) {
      vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", value);
      expect(platformBaseUrl()).toBe(DEFAULT_PLATFORM_BASE_URL);
      expect(newsletterUrl()).toBe("https://app.selfy.photo/api/public/newsletter");
      expect(templatesRequestUrl()).toBe("https://app.selfy.photo/api/public/templates/request");
    }
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", "");
    expect(platformEnquiryUrl()).toBe(PLATFORM_URL);
  });

  it("take the base from the enquiry URL's origin, and use the enquiry URL as given", () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", "http://localhost:3000/custom/enquiries?x=1");
    expect(platformBaseUrl()).toBe("http://localhost:3000");
    expect(platformEnquiryUrl()).toBe("http://localhost:3000/custom/enquiries?x=1");
    expect(newsletterUrl()).toBe("http://localhost:3000/api/public/newsletter");
    expect(templatesRequestUrl()).toBe("http://localhost:3000/api/public/templates/request");
  });
});

describe("submitForm", () => {
  it.each([
    ["contact", contact],
    ["partner application", partner],
  ])("posts the %s form to the platform only", async (_label, form) => {
    const fetchMock = stubFetch();
    await expect(submitForm(form)).resolves.toBe(true);
    expect(urlsOf(fetchMock)).toEqual([PLATFORM_URL]);
  });

  it("posts to the default platform when the URL is not set", async () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", "");
    const fetchMock = stubFetch();
    await expect(submitForm(contact)).resolves.toBe(true);
    expect(urlsOf(fetchMock)).toEqual(["https://app.selfy.photo/api/public/enquiries"]);
  });

  it("sends the form's fields as they are, named as the platform reads them", async () => {
    const fetchMock = stubFetch();
    await submitForm(contact);
    expect(fieldsOf(fetchMock)).toEqual((contact as unknown as { fields: Fields }).fields);
  });

  it("sends no custom headers, so no CORS preflight is needed, and gives up after a timeout", async () => {
    const fetchMock = stubFetch();
    await submitForm(contact);
    expect(initOf(fetchMock)?.method).toBe("POST");
    expect(initOf(fetchMock)?.headers).toBeUndefined();
    expect(initOf(fetchMock)?.signal).toBeInstanceOf(AbortSignal);
  });

  it("still sends, without a timeout, where the browser has no AbortSignal.timeout", async () => {
    const timeout = AbortSignal.timeout;
    Object.defineProperty(AbortSignal, "timeout", { value: undefined, configurable: true, writable: true });
    try {
      const fetchMock = stubFetch();
      await expect(submitForm(contact)).resolves.toBe(true);
      expect(initOf(fetchMock)?.signal).toBeUndefined();
    } finally {
      Object.defineProperty(AbortSignal, "timeout", { value: timeout, configurable: true, writable: true });
    }
  });

  it("fails when the platform answers with an error", async () => {
    stubFetch(failed);
    await expect(submitForm(contact)).resolves.toBe(false);
  });

  it("fails when the platform cannot be reached or times out", async () => {
    stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(submitForm(partner)).resolves.toBe(false);
    stubFetch(() => Promise.reject(new DOMException("timed out", "TimeoutError")));
    await expect(submitForm(contact)).resolves.toBe(false);
  });
});

describe("subscribeNewsletter", () => {
  it.each(["blog", "footer"] as const)("posts the %s signup to the platform's newsletter endpoint", async (source) => {
    const fetchMock = stubFetch();
    await expect(subscribeNewsletter(newsletter, source)).resolves.toBe(true);
    expect(urlsOf(fetchMock)).toEqual(["https://app.selfy.photo/api/public/newsletter"]);
    expect(fieldsOf(fetchMock)).toEqual({ email: "reader@example.com", consent: "yes", source, _gotcha: "" });
    expect(initOf(fetchMock)?.headers).toBeUndefined();
  });

  it("passes a filled honeypot on, so the platform can drop the signup", async () => {
    const fetchMock = stubFetch();
    await subscribeNewsletter(formOf({ email: "bot@example.com", _gotcha: "spam" }), "footer");
    expect(fieldsOf(fetchMock)._gotcha).toBe("spam");
  });

  it("uses the configured platform's origin", async () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", "http://localhost:3000/api/public/enquiries");
    const fetchMock = stubFetch();
    await subscribeNewsletter(newsletter, "blog");
    expect(urlsOf(fetchMock)).toEqual(["http://localhost:3000/api/public/newsletter"]);
  });

  it("reports a failed signup", async () => {
    stubFetch(failed);
    await expect(subscribeNewsletter(newsletter, "blog")).resolves.toBe(false);
    stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(subscribeNewsletter(newsletter, "footer")).resolves.toBe(false);
  });
});

describe("templates notices", () => {
  it("go to the platform's templates request endpoint", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => ok());
    const payload = { "Client email": "jane@example.com", _kind: "choice", _subject: "Template choice: 4x6-C", _replyto: "jane@example.com", _gotcha: "" };
    await expect(sendNotification(payload, fetchMock)).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual(["https://app.selfy.photo/api/public/templates/request"]);
  });
});

/** The name="..." attributes of a page's form controls. */
function fieldNamesIn(path: string): string[] {
  const source = readFileSync(path, "utf8");
  return [...new Set([...source.matchAll(/\bname="([^"]+)"/g)].map((match) => match[1]))].sort();
}

describe("enquiry form fields", () => {
  it.each([
    ["contact", "src/app/contact/page.tsx"],
    ["partner application", "src/app/partners/page.tsx"],
  ])("the %s form only uses field names the platform reads, and has the _gotcha honeypot", (_label, path) => {
    const names = fieldNamesIn(path);
    expect(names.filter((name) => !PLATFORM_FIELDS.includes(name))).toEqual([]);
    expect(names).toEqual(expect.arrayContaining(["form", "name", "email", "message", "_gotcha"]));
  });
});

describe("Content Security Policy", () => {
  const csp = (): Map<string, string[]> => {
    const config = JSON.parse(readFileSync("vercel.json", "utf8")) as {
      headers: Array<{ headers: Array<{ key: string; value: string }> }>;
    };
    const value = config.headers.flatMap((rule) => rule.headers).find((h) => h.key === "Content-Security-Policy")?.value ?? "";
    return new Map(
      value.split(";").map((directive) => {
        const [name, ...sources] = directive.trim().split(/\s+/);
        return [name, sources] as const;
      }),
    );
  };

  it("lets the browser post to the platform", () => {
    expect(csp().get("connect-src")).toEqual(expect.arrayContaining(["'self'", PLATFORM_ORIGIN]));
  });

  it("allows the default platform", () => {
    expect(csp().get("connect-src")).toContain(DEFAULT_PLATFORM_BASE_URL);
  });

  it("allows no other form service", () => {
    for (const directive of ["connect-src", "form-action"]) {
      expect(csp().get(directive)?.filter((s) => s.includes("formspree"))).toEqual([]);
    }
    expect(csp().get("form-action")).toEqual(["'self'"]);
  });

  it("allows the origin of the platform URL given in .env.example", () => {
    const line = readFileSync(".env.example", "utf8")
      .split("\n")
      .find((l) => /^#?\s*NEXT_PUBLIC_PLATFORM_ENQUIRY_URL=https:/.test(l));
    expect(line, ".env.example documents the production URL").toBeDefined();
    const origin = new URL(line!.replace(/^#?\s*NEXT_PUBLIC_PLATFORM_ENQUIRY_URL=/, "").trim()).origin;
    expect(origin).toBe(PLATFORM_ORIGIN);
    expect(csp().get("connect-src")).toContain(origin);
  });
});
