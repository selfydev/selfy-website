import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FORMSPREE_ENDPOINT, TEMPLATES_FORMSPREE_ENDPOINT, submitForm } from "@/lib/forms";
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
const newsletter = formOf({ form: "newsletter", email: "reader@example.com" });

const ok = () => new Response('{"ok":true}', { status: 200 });
const failed = () => new Response('{"ok":false}', { status: 500 });

type Answer = () => Response | Promise<Response>;

/** A fetch that answers each URL with its own response, and records every call. */
function stubFetch(answers: { formspree?: Answer; platform?: Answer }) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    void init;
    const url = String(input);
    if (url === FORMSPREE_ENDPOINT) return (answers.formspree ?? ok)();
    if (url === PLATFORM_URL) return (answers.platform ?? ok)();
    throw new Error(`unexpected fetch to ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const urlsOf = (fetchMock: ReturnType<typeof stubFetch>) => fetchMock.mock.calls.map(([url]) => String(url));
const bodyOf = (fetchMock: ReturnType<typeof stubFetch>, url: string) =>
  fetchMock.mock.calls.find(([u]) => String(u) === url)?.[1]?.body as FormData;

beforeEach(() => {
  vi.stubGlobal("FormData", FormDataFromFields);
  vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", PLATFORM_URL);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("submitForm with the platform URL set", () => {
  it("posts a contact form to Formspree and the platform", async () => {
    const fetchMock = stubFetch({});
    await expect(submitForm(contact)).resolves.toBe(true);
    expect(urlsOf(fetchMock).sort()).toEqual([FORMSPREE_ENDPOINT, PLATFORM_URL].sort());
  });

  it("posts a partner application to Formspree and the platform", async () => {
    const fetchMock = stubFetch({});
    await expect(submitForm(partner)).resolves.toBe(true);
    expect(urlsOf(fetchMock).sort()).toEqual([FORMSPREE_ENDPOINT, PLATFORM_URL].sort());
  });

  it("sends both services the same fields, named as the platform reads them", async () => {
    const fetchMock = stubFetch({});
    await submitForm(contact);
    const formspree = Object.fromEntries(bodyOf(fetchMock, FORMSPREE_ENDPOINT).entries());
    const platform = Object.fromEntries(bodyOf(fetchMock, PLATFORM_URL).entries());
    expect(platform).toEqual(formspree);
    expect(platform).toEqual((contact as unknown as { fields: Fields }).fields);
  });

  it("asks Formspree for JSON and sends the platform no custom headers, so no CORS preflight is needed", async () => {
    const fetchMock = stubFetch({});
    await submitForm(contact);
    const init = (url: string) => fetchMock.mock.calls.find(([u]) => String(u) === url)?.[1];
    expect(init(FORMSPREE_ENDPOINT)).toMatchObject({ method: "POST", headers: { Accept: "application/json" } });
    expect(init(PLATFORM_URL)?.method).toBe("POST");
    expect(init(PLATFORM_URL)?.headers).toBeUndefined();
    expect(init(PLATFORM_URL)?.signal).toBeInstanceOf(AbortSignal);
  });

  it("succeeds when only the platform succeeds", async () => {
    stubFetch({ formspree: failed });
    await expect(submitForm(contact)).resolves.toBe(true);
  });

  it("succeeds when only Formspree succeeds", async () => {
    stubFetch({ platform: failed });
    await expect(submitForm(contact)).resolves.toBe(true);
  });

  it("succeeds when the platform cannot be reached or times out but Formspree succeeds", async () => {
    stubFetch({ platform: () => Promise.reject(new DOMException("timed out", "TimeoutError")) });
    await expect(submitForm(partner)).resolves.toBe(true);
  });

  it("succeeds when Formspree cannot be reached but the platform succeeds", async () => {
    stubFetch({ formspree: () => Promise.reject(new TypeError("Failed to fetch")) });
    await expect(submitForm(partner)).resolves.toBe(true);
  });

  it("still sends to the platform, without a timeout, where the browser has no AbortSignal.timeout", async () => {
    const timeout = AbortSignal.timeout;
    Object.defineProperty(AbortSignal, "timeout", { value: undefined, configurable: true, writable: true });
    try {
      const fetchMock = stubFetch({});
      await expect(submitForm(contact)).resolves.toBe(true);
      expect(urlsOf(fetchMock)).toContain(PLATFORM_URL);
    } finally {
      Object.defineProperty(AbortSignal, "timeout", { value: timeout, configurable: true, writable: true });
    }
  });

  it("fails when both fail", async () => {
    stubFetch({ formspree: failed, platform: failed });
    await expect(submitForm(contact)).resolves.toBe(false);
  });

  it("fails when neither can be reached", async () => {
    const offline = () => Promise.reject(new TypeError("Failed to fetch"));
    stubFetch({ formspree: offline, platform: offline });
    await expect(submitForm(partner)).resolves.toBe(false);
  });

  it("posts a newsletter signup to Formspree only", async () => {
    const fetchMock = stubFetch({});
    await expect(submitForm(newsletter)).resolves.toBe(true);
    expect(urlsOf(fetchMock)).toEqual([FORMSPREE_ENDPOINT]);
  });

  it("reports a failed newsletter signup, even though the platform is up", async () => {
    stubFetch({ formspree: failed });
    await expect(submitForm(newsletter)).resolves.toBe(false);
  });
});

/** A response that arrives only when the test says so, to control which service answers first. */
function deferred() {
  let answer: (res: Response) => void = () => {};
  const response = new Promise<Response>((resolve) => { answer = resolve; });
  return { response: () => response, answer };
}

const WAITED = "still waiting";
/** The form's result if it is ready within a few milliseconds, otherwise WAITED. */
const settledSoon = (result: Promise<boolean>) =>
  Promise.race([result, new Promise<string>((resolve) => setTimeout(() => resolve(WAITED), 20))]);

describe("submitForm answers on the first accepted post", () => {
  it("shows success once Formspree accepts, without waiting for a slow platform, and leaves the platform post running", async () => {
    const platform = deferred();
    const fetchMock = stubFetch({ platform: platform.response });
    await expect(settledSoon(submitForm(contact))).resolves.toBe(true);
    const signal = fetchMock.mock.calls.find(([url]) => String(url) === PLATFORM_URL)?.[1]?.signal;
    expect(signal?.aborted).toBe(false);
    platform.answer(ok());
  });

  it("shows success once the platform accepts, without waiting for a slow Formspree", async () => {
    const formspree = deferred();
    stubFetch({ formspree: formspree.response });
    await expect(settledSoon(submitForm(partner))).resolves.toBe(true);
    formspree.answer(ok());
  });

  it("waits for the platform when Formspree fails first, and succeeds if the platform accepts", async () => {
    const platform = deferred();
    stubFetch({ formspree: failed, platform: platform.response });
    const result = submitForm(contact);
    await expect(settledSoon(result)).resolves.toBe(WAITED);
    platform.answer(ok());
    await expect(result).resolves.toBe(true);
  });

  it("waits for Formspree when the platform fails first, and succeeds if Formspree accepts", async () => {
    const formspree = deferred();
    stubFetch({ formspree: formspree.response, platform: failed });
    const result = submitForm(partner);
    await expect(settledSoon(result)).resolves.toBe(WAITED);
    formspree.answer(ok());
    await expect(result).resolves.toBe(true);
  });

  it("fails once the second post fails too", async () => {
    const platform = deferred();
    stubFetch({ formspree: failed, platform: platform.response });
    const result = submitForm(contact);
    await expect(settledSoon(result)).resolves.toBe(WAITED);
    platform.answer(failed());
    await expect(result).resolves.toBe(false);
  });
});

describe("submitForm without the platform URL", () => {
  it.each([
    ["unset", undefined],
    ["empty", ""],
    ["blank", "  "],
  ])("posts a contact form to Formspree only when the URL is %s", async (_label, value) => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", value);
    const fetchMock = stubFetch({});
    await expect(submitForm(contact)).resolves.toBe(true);
    expect(urlsOf(fetchMock)).toEqual([FORMSPREE_ENDPOINT]);
  });

  it("reports a Formspree failure as a failure", async () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", "");
    stubFetch({ formspree: failed });
    await expect(submitForm(partner)).resolves.toBe(false);
  });

  it("posts a newsletter signup to Formspree only", async () => {
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_ENQUIRY_URL", "");
    const fetchMock = stubFetch({});
    await expect(submitForm(newsletter)).resolves.toBe(true);
    expect(urlsOf(fetchMock)).toEqual([FORMSPREE_ENDPOINT]);
  });
});

describe("templates notifications", () => {
  it("still go to the templates Formspree form only, with the platform URL set", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => ok());
    await expect(sendNotification({ _subject: "Template choice: 4x6-C", "Client email": "jane@example.com" }, fetchMock))
      .resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([TEMPLATES_FORMSPREE_ENDPOINT]);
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

  it("lets the browser post to Formspree and to the platform", () => {
    expect(csp().get("connect-src")).toEqual(expect.arrayContaining(["'self'", "https://formspree.io", PLATFORM_ORIGIN]));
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
