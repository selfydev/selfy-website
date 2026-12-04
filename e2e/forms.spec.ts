import { expect, test, type FormspreeMock, type PlatformMock } from "./fixtures";
import type { Page } from "@playwright/test";

// The site may be built with or without NEXT_PUBLIC_PLATFORM_ENQUIRY_URL. Without it, enquiries go
// to Formspree only; with it, to Formspree and the platform. Either way, what the visitor sees
// depends only on whether at least one of them accepted the message.
const PLATFORM_ON = Boolean(process.env.NEXT_PUBLIC_PLATFORM_ENQUIRY_URL?.trim());

// The "fully booked" popup covers the page on a first visit; these tests are about the forms.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("selfy:booking-notice:v1", "hidden"));
});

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

function expectEnquiryPosts(formspree: FormspreeMock, platform: PlatformMock, form: string) {
  expect(formspree.posts).toHaveLength(1);
  expect(formspree.posts[0]).toMatchObject({ form, _gotcha: "" });
  expect(platform.posts).toHaveLength(PLATFORM_ON ? 1 : 0);
  if (PLATFORM_ON) expect(platform.posts[0]).toEqual(formspree.posts[0]);
}

test.describe("contact form", () => {
  test("sends the enquiry and thanks the visitor", async ({ page, formspree, platform }) => {
    await fillContact(page);
    await page.getByRole("button", { name: /send/i }).click();
    await expect(page.getByText("Your message is on its way.")).toBeVisible();
    expectEnquiryPosts(formspree, platform, "contact");
    expect(formspree.posts[0]).toMatchObject({ name: "Priya Shah", email: "priya@example.com", eventType: "corporate" });
  });

  test("still thanks the visitor when the platform is down", async ({ page, platform }) => {
    platform.failWith(500);
    await fillContact(page);
    await page.getByRole("button", { name: /send/i }).click();
    await expect(page.getByText("Your message is on its way.")).toBeVisible();
  });

  test("asks the visitor to email when nothing accepts the message", async ({ page, formspree, platform }) => {
    formspree.failWith(500);
    platform.failWith(500);
    await fillContact(page);
    await page.getByRole("button", { name: /send/i }).click();
    await expect(page.getByText(/Something went wrong/)).toBeVisible();
    await expect(page.locator("#contact-message")).toHaveValue("A booth for our summer party, please.");
  });
});

test.describe("partner application", () => {
  test("sends the application and thanks the visitor", async ({ page, formspree, platform }) => {
    await fillPartner(page);
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByText("Our partnerships team will be in touch soon.")).toBeVisible();
    expectEnquiryPosts(formspree, platform, "partner-application");
    expect(formspree.posts[0]).toMatchObject({ partnershipType: "venue", company: "Venue Co" });
  });

  test("shows the error when nothing accepts the application", async ({ page, formspree, platform }) => {
    formspree.failWith(500);
    platform.failWith(500);
    await fillPartner(page);
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByText(/Something went wrong/)).toBeVisible();
  });
});

test.describe("footer newsletter signup", () => {
  test("subscribes through Formspree only", async ({ page, formspree, platform }) => {
    await page.goto("/about/");
    const footer = page.locator("footer");
    await footer.getByLabel("Email address").fill("reader@example.com");
    await footer.getByRole("button", { name: "Subscribe to newsletter" }).click();
    await expect(footer.getByText("Subscribed")).toBeVisible();
    expect(formspree.posts).toEqual([expect.objectContaining({ form: "newsletter", email: "reader@example.com" })]);
    expect(platform.posts).toHaveLength(0);
  });

  test("shows the error when Formspree fails", async ({ page, formspree }) => {
    formspree.failWith(500);
    await page.goto("/about/");
    const footer = page.locator("footer");
    await footer.getByLabel("Email address").fill("reader@example.com");
    await footer.getByRole("button", { name: "Subscribe to newsletter" }).click();
    await expect(footer.getByText(/Something went wrong/)).toBeVisible();
  });
});

test.describe("blog newsletter signup", () => {
  test("subscribes through Formspree only", async ({ page, formspree, platform }) => {
    await page.goto("/blog/");
    const main = page.locator("main");
    await main.getByLabel("Email address").fill("reader@example.com");
    await main.getByRole("button", { name: "Notify me" }).click();
    await expect(main.getByRole("status")).toContainText("you're on the list");
    expect(formspree.posts).toEqual([expect.objectContaining({ form: "newsletter", email: "reader@example.com" })]);
    expect(platform.posts).toHaveLength(0);
  });

  test("shows the error when Formspree fails", async ({ page, formspree }) => {
    formspree.failWith(500);
    await page.goto("/blog/");
    const main = page.locator("main");
    await main.getByLabel("Email address").fill("reader@example.com");
    await main.getByRole("button", { name: "Notify me" }).click();
    await expect(main.getByText(/Something went wrong/)).toBeVisible();
  });
});
