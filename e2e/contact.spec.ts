import { expect, test } from "./fixtures";

// Selfy is taking bookings again: no "fully booked" pop-up, bar or note anywhere, and the
// contact page points people to an account before the form.

test("no fully booked notice on a first visit", async ({ page }) => {
  for (const route of ["/", "/contact/"]) {
    await page.goto(route, { waitUntil: "load" });
    // The old pop-up arrived about 1.2 seconds after load.
    await page.waitForTimeout(1600);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText(/fully booked/i)).toHaveCount(0);
  }
});

test("contact page offers an account, then the form", async ({ page }) => {
  await page.goto("/contact/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "Book or see your details" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "https://app.selfy.photo/sign-up");
  await expect(main.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "https://app.selfy.photo/sign-in");
  const account = await main.getByRole("heading", { name: "Book or see your details" }).boundingBox();
  const form = await main.getByRole("heading", { name: "Prefer to write?" }).boundingBox();
  expect(account!.y).toBeLessThan(form!.y);
});
