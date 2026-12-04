import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CLIENT, expect, seedClient, test } from "./fixtures";

// Mon 7 Dec 2026, 10:00 UK time: before every printer cutoff.
const NOW = new Date("2026-12-07T10:00:00Z");

const status = (page: Page) => page.getByRole("status").filter({ hasText: "printing." });
const dateField = (page: Page) => page.getByLabel("Event date");
const calendar = (page: Page) => page.getByRole("dialog", { name: "Choose your event date" });
const day = (page: Page, d: number, month = "December 2026") =>
  calendar(page).getByRole("button", { name: new RegExp(`\\b${d} ${month}`) });
const price = (page: Page) => page.getByText("Estimated price").locator("..");

async function pickDate(page: Page, d: number) {
  await dateField(page).click();
  await day(page, d).click();
  await expect(calendar(page)).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await seedClient(page);
  await page.goto("/templates/?type=backdrop");
});

test.describe("on the templates page", () => {
  test("is a tab behind the email gate", async ({ page, browser, baseURL }) => {
    const other = await browser.newContext({ baseURL });
    const fresh = await other.newPage();
    await fresh.goto("/templates/?type=backdrop");
    await expect(fresh.getByRole("heading", { name: "Enter your email" })).toBeVisible();
    await expect(fresh.getByText("Estimated price")).toHaveCount(0);
    await other.close();

    await expect(page.getByRole("radio", { name: /Backdrop/ })).toHaveAttribute("aria-checked", "true");
    await expect(dateField(page)).toBeVisible();
  });

  test("switches between templates and backdrop", async ({ page }) => {
    const tabs = page.getByRole("radiogroup", { name: "Template type" });
    await tabs.getByRole("radio", { name: /Digital/ }).click();
    await expect(dateField(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/templates\/$/);
    await expect(page.getByText(/Before you send it|Your templates/).locator("visible=true").first()).toBeVisible();
    await tabs.getByRole("radio", { name: /Backdrop/ }).click();
    await expect(dateField(page)).toBeVisible();
    await expect(page.getByText("Before you send it")).toHaveCount(0);
    await expect(page.getByText("Your templates")).toHaveCount(0);
    await expect(page).toHaveURL(/type=backdrop/);
  });

  test("shares the event date with the client's details", async ({ page }) => {
    await pickDate(page, 21);
    const stored = await page.evaluate(() => localStorage.getItem("selfy.templates.client"));
    expect(JSON.parse(stored ?? "{}")).toEqual({ email: CLIENT.email, eventDate: "2026-12-21" });
    await page.reload();
    await expect(dateField(page)).toHaveText("Mon 21 Dec 2026");
  });
});

test.describe("date picker", () => {
  test("opens a calendar, picks a date and closes", async ({ page }) => {
    await expect(dateField(page)).toHaveText("Choose a date");
    await dateField(page).click();
    await expect(calendar(page)).toBeVisible();
    await expect(calendar(page).getByText("December 2026")).toBeVisible();
    await day(page, 21).click();
    await expect(calendar(page)).toHaveCount(0);
    await expect(dateField(page)).toHaveText("Mon 21 Dec 2026");
    await expect(dateField(page)).toBeFocused();
  });

  test("past dates and months can't be picked; too-soon dates are marked", async ({ page }) => {
    await dateField(page).click();
    await expect(day(page, 4)).toBeDisabled();
    await expect(calendar(page).getByRole("button", { name: "Previous month" })).toBeDisabled();
    await expect(day(page, 8)).toHaveAccessibleName(/too soon to print/);
    await expect(day(page, 9)).not.toHaveAccessibleName(/too soon/);
    await expect(calendar(page).getByText("Crossed-out dates are too soon to print.")).toBeVisible();
  });

  test("moves between months", async ({ page }) => {
    await dateField(page).click();
    await calendar(page).getByRole("button", { name: "Next month" }).click();
    await expect(calendar(page).getByText("January 2027")).toBeVisible();
    await day(page, 15, "January 2027").click();
    await expect(dateField(page)).toHaveText("Fri 15 Jan 2027");
  });

  test("works with the keyboard", async ({ page }) => {
    await dateField(page).focus();
    await page.keyboard.press("Enter");
    await expect(day(page, 7)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await expect(day(page, 15)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dateField(page)).toHaveText("Tue 15 Dec 2026");

    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(calendar(page)).toHaveCount(0);
    await expect(dateField(page)).toBeFocused();
  });

  test("closes when clicking outside", async ({ page }) => {
    await dateField(page).click();
    await page.getByRole("heading", { name: "Design templates" }).click();
    await expect(calendar(page)).toHaveCount(0);
  });
});

test.describe("roller banner price", () => {
  test("shows standard pricing and asks for a date before quoting", async ({ page }) => {
    await expect(price(page)).toContainText("£85–£95");
    await expect(page.getByRole("button", { name: "Add your event date" })).toBeVisible();
    await pickDate(page, 21);
    await expect(status(page)).toContainText("Standard printing.");
    const link = page.getByRole("link", { name: /Email us for a quote/ });
    await expect(link).toHaveAttribute("href", /^mailto:booking@selfy\.photo\?subject=Backdrop%20quote/);
  });

  test("charges for express printing", async ({ page }) => {
    await pickDate(page, 10); // Tue and Wed to print
    await expect(status(page)).toContainText("Express printing.");
    await expect(price(page)).toContainText("£115–£130");
  });

  test("charges for next day printing and names the cutoff", async ({ page }) => {
    await pickDate(page, 9); // Tue only
    await expect(status(page)).toContainText("Next day printing.");
    await expect(status(page)).toContainText("Order before 2pm UK time.");
    await expect(price(page)).toContainText("£150–£165");
  });

  test("blocks a date that is too soon", async ({ page }) => {
    await pickDate(page, 8);
    // Next.js adds its own empty route announcer with role="alert", so match ours by text.
    const alert = page.getByRole("alert").filter({ hasText: "Too late" });
    await expect(alert).toContainText("Too late for a printed backdrop");
    await expect(alert).toContainText("Wed 9 Dec");
    await expect(alert.getByRole("link", { name: /020 3488 2312/ })).toHaveAttribute("href", "tel:+442034882312");
    await expect(page.getByText("Not available for this date")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Vinyl banner" })).toHaveCount(0);

    await pickDate(page, 21);
    await expect(alert).toHaveCount(0);
    await expect(page.getByRole("radio", { name: "Vinyl banner" })).toBeVisible();
  });

  test("downloads a template for the chosen size", async ({ page }) => {
    await page.getByRole("button", { name: "4.9 × 6.6 ft", exact: true }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: /Download/ }).click();
    expect((await download).suggestedFilename()).toBe("selfy-roller-banner-1500x2000mm-template.pdf");
  });
});

test.describe("vinyl banner", () => {
  test("prices by size and explains the stand legs", async ({ page }) => {
    await page.getByRole("radio", { name: "Vinyl banner" }).click();
    await page.getByRole("button", { name: "8 × 4 ft", exact: true }).click();
    await pickDate(page, 21);
    await expect(price(page)).toContainText("£140–£150");
    await expect(price(page)).toContainText("Printing, hems, eyelets and delivery");
    await expect(page.getByText(/legs adjust/)).toBeVisible();
  });

  test("allows a custom size", async ({ page }) => {
    await page.getByRole("radio", { name: "Vinyl banner" }).click();
    await page.getByRole("button", { name: "Custom", exact: true }).click();
    await page.getByRole("button", { name: "More width" }).click();
    await expect(page.getByRole("img", { name: /Backdrop/ })).toBeVisible();
  });
});

test("has no serious accessibility problems, with the calendar open", async ({ page }) => {
  await dateField(page).click();
  const violations = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .exclude("footer")
    .analyze()
    .then((r) => r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.length}`));
  expect(violations).toEqual([]);
});
