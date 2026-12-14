import { test as base, expect, type Page, type Request } from "@playwright/test";

export const CLIENT_KEY = "selfy.templates.client";
export const CLIENT = { email: "jane@example.com" };

export interface FormspreeMock {
  /** Every form post the page tried to send, as field maps. */
  readonly posts: Array<Record<string, string>>;
  /** Makes the next posts fail with this HTTP status. */
  failWith(status: number): void;
}

function fieldsOf(request: Request): Record<string, string> {
  const body = request.postData() ?? "";
  const boundary = /boundary=(.+)$/.exec(request.headers()["content-type"] ?? "")?.[1];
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

/** The Selfy platform's enquiry endpoint, used only when the site is built with NEXT_PUBLIC_PLATFORM_ENQUIRY_URL. */
export type PlatformMock = FormspreeMock;

export const test = base.extend<{ formspree: FormspreeMock; platform: PlatformMock }>({
  // No test may reach the real form service: every Formspree call is caught here.
  formspree: [
    async ({ page }, use) => {
      const posts: Array<Record<string, string>> = [];
      let status = 200;
      await page.route("https://formspree.io/**", async (route) => {
        posts.push(fieldsOf(route.request()));
        await route.fulfill({ status, contentType: "application/json", body: status === 200 ? '{"ok":true}' : '{"error":"down"}' });
      });
      await use({ posts, failWith: (s) => { status = s; } });
    },
    { auto: true },
  ],
  // Nor the platform: any post to its public enquiry endpoint, on whatever host, is caught here.
  platform: [
    async ({ page }, use) => {
      const posts: Array<Record<string, string>> = [];
      let status = 201;
      await page.route("**/api/public/enquiries**", async (route) => {
        posts.push(fieldsOf(route.request()));
        await route.fulfill({
          status,
          contentType: "application/json",
          headers: { "Access-Control-Allow-Origin": "*" },
          body: status < 300 ? '{"ok":true}' : '{"ok":false,"error":"down"}',
        });
      });
      await use({ posts, failWith: (s) => { status = s; } });
    },
    { auto: true },
  ],
});

export { expect };
