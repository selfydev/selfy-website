import { expect, test } from "./fixtures";

const ROUTES = [
  "/", "/about/", "/blog/", "/careers/", "/contact/", "/cookies-policy/", "/faq/", "/how-it-works/",
  "/login/", "/partners/", "/press/", "/pricing/", "/privacy-policy/", "/refund-policy/",
  "/services/brand-activations/", "/services/corporate-events/", "/services/exhibitions/",
  "/services/private-parties/", "/services/weddings/", "/signup/", "/support/", "/templates/", "/backdrop-prototype/", "/terms/", "/work/",
];

test.describe("every page", () => {
  for (const route of ROUTES) {
    test(`${route} loads without script errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
      await page.waitForLoadState("load");
      expect(errors).toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(1);
    });
  }

  test("unknown routes show the 404 page", async ({ page }) => {
    const res = await page.goto("/no-such-page/");
    expect(res?.status()).toBe(404);
  });
});
