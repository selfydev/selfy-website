import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

// Every project posts to the platform: desktop and mobile serve out/ (no
// NEXT_PUBLIC_PLATFORM_ENQUIRY_URL, so the default platform), the platform project serves
// out-platform/ (the URL set). The fixtures catch every post, whatever the host.

async function fillContact(page: Page) {
  await page.goto("/contact/");
  await page.locator("#contact-name").fill("Priya Shah");
  await page.locator("#contact-email").fill("priya@example.com");
  await page.locator("#contact-company").fill("Acme");
  await page.locator("#contact-event-type").selectOption("corporate");
  await page.locator("#contact-message").fill("A booth for our summer party, please.");
}

async function fillPartner(page: Page) {
  await page.goto("/partners/");
  await page.locator("#partner-name").fill("Sam Lee");
  await page.locator("#partner-company").fill("Venue Co");
  await page.locator("#partner-email").fill("sam@example.com");
  await page.locator("#partner-partnership-type").selectOption("venue");
  await page.locator("#partner-message").fill("We run a venue in Shoreditch.");
}

test.describe("contact form", () => {
  test("sends the enquiry to the platform and thanks the visitor", async ({ page, enquiries }) => {
    await fillContact(page);
    await page.getByRole("button", { name: /send/i }).click();
    await expect(page.getByText("Your message is on its way.")).toBeVisible();
    expect(enquiries.posts).toEqual([
      expect.objectContaining({ form: "contact", name: "Priya Shah", email: "priya@example.com", eventType: "corporate", _gotcha: "" }),
    ]);
  });

  test("asks the visitor to email when the platform does not accept the message", async ({ page, enquiries }) => {
    enquiries.failWith(500);
    await fillContact(page);
    await page.getByRole("button", { name: /send/i }).click();
    await expect(page.getByText(/Something went wrong/)).toBeVisible();
    await expect(page.locator("#contact-message")).toHaveValue("A booth for our summer party, please.");
    expect(enquiries.posts).toHaveLength(1);
  });
});

test.describe("partner application", () => {
  test("sends the application to the platform and thanks the visitor", async ({ page, enquiries }) => {
    await fillPartner(page);
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByText("Our partnerships team will be in touch soon.")).toBeVisible();
    expect(enquiries.posts).toEqual([
      expect.objectContaining({ form: "partner-application", partnershipType: "venue", company: "Venue Co", _gotcha: "" }),
    ]);
  });

  test("shows the error when the platform does not accept the application", async ({ page, enquiries }) => {
    enquiries.failWith(500);
    await fillPartner(page);
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByText(/Something went wrong/)).toBeVisible();
  });
});

const signup = (source: string) => ({ email: "reader@example.com", consent: "yes", source, _gotcha: "" });

test.describe("footer newsletter signup", () => {
  test("subscribes on the platform, with consent wording beside the button", async ({ page, newsletter, enquiries }) => {
    await page.goto("/about/");
    const footer = page.locator("footer");
    await expect(footer.getByText("Unsubscribe any time.")).toBeVisible();
    await footer.getByLabel("Email address").fill("reader@example.com");
    await footer.getByRole("button", { name: "Subscribe to newsletter" }).click();
    await expect(footer.getByText("Subscribed")).toBeVisible();
    expect(newsletter.posts).toEqual([signup("footer")]);
    expect(enquiries.posts).toHaveLength(0);
  });

  test("shows the error when the platform fails", async ({ page, newsletter }) => {
    newsletter.failWith(500);
    await page.goto("/about/");
    const footer = page.locator("footer");
    await footer.getByLabel("Email address").fill("reader@example.com");
    await footer.getByRole("button", { name: "Subscribe to newsletter" }).click();
    await expect(footer.getByText(/Something went wrong/)).toBeVisible();
  });
});

test.describe("blog newsletter signup", () => {
  test("subscribes on the platform, with consent wording beside the button", async ({ page, newsletter, enquiries }) => {
    await page.goto("/blog/");
    const main = page.locator("main");
    await expect(main.getByText("Unsubscribe any time.")).toBeVisible();
    await main.getByLabel("Email address").fill("reader@example.com");
    await main.getByRole("button", { name: "Notify me" }).click();
    await expect(main.getByRole("status")).toContainText("you're on the list");
    expect(newsletter.posts).toEqual([signup("blog")]);
    expect(enquiries.posts).toHaveLength(0);
  });

  test("shows the error when the platform fails", async ({ page, newsletter }) => {
    newsletter.failWith(500);
    await page.goto("/blog/");
    const main = page.locator("main");
    await main.getByLabel("Email address").fill("reader@example.com");
    await main.getByRole("button", { name: "Notify me" }).click();
    await expect(main.getByText(/Something went wrong/)).toBeVisible();
  });
});
