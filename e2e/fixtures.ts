import { test as base, expect, type Page, type Request } from "@playwright/test";

export const CLIENT_KEY = "selfy.templates.client";
export const CLIENT = { email: "jane@example.com" };

export interface PlatformMock {
  /** Every post the page tried to send to this endpoint: form fields, or the JSON body. */
  readonly posts: Array<Record<string, unknown>>;
  /** Makes the next posts fail with this HTTP status. */
  failWith(status: number): void;
}

function fieldsOf(request: Request): Record<string, unknown> {
  const contentType = request.headers()["content-type"] ?? "";
  if (contentType.startsWith("application/json")) return (request.postDataJSON() ?? {}) as Record<string, unknown>;
  const body = request.postData() ?? "";
  const boundary = /boundary=(.+)$/.exec(contentType)?.[1];
  if (!boundary) return {};
  const fields: Record<string, string> = {};
  for (const part of body.split(`--${boundary}`)) {
    const match = /name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n$/.exec(part);
    if (match) fields[match[1]] = match[2];
  }
  return fields;
}

/** Seeds the email gate so the templates page opens unlocked. */
export async function seedClient(page: Page, client: object = CLIENT): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem("e2e-seeded")) {
        localStorage.setItem(key, value);
        sessionStorage.setItem("e2e-seeded", "1");
      }
    },
    [CLIENT_KEY, JSON.stringify(client)] as const,
  );
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

/** Catches every call to one of the platform's public endpoints, on whatever host, and answers it. */
function platformEndpoint(path: string) {
  return async ({ page }: { page: Page }, use: (mock: PlatformMock) => Promise<void>) => {
    const posts: Array<Record<string, unknown>> = [];
    let status = 201;
    await page.route(`**${path}**`, async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: CORS });
        return;
      }
      posts.push(fieldsOf(request));
      await route.fulfill({
        status,
        contentType: "application/json",
        headers: CORS,
        body: status < 300 ? '{"ok":true}' : '{"ok":false,"error":"down"}',
      });
    });
    await use({ posts, failWith: (s) => { status = s; } });
  };
}

// No test may reach the real platform: every post to its public endpoints is caught here.
export const test = base.extend<{ enquiries: PlatformMock; newsletter: PlatformMock; templates: PlatformMock }>({
  enquiries: [platformEndpoint("/api/public/enquiries"), { auto: true }],
  newsletter: [platformEndpoint("/api/public/newsletter"), { auto: true }],
  templates: [platformEndpoint("/api/public/templates/request"), { auto: true }],
});

export { expect };
