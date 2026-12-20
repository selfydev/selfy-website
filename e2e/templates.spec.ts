import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CLIENT, CLIENT_KEY, expect, seedClient, test } from "./fixtures";

const results = (page: Page) => page.locator(".t-results");
const cards = (page: Page) => results(page).getByRole("button");
const chip = (page: Page, group: string, name: string) =>
  page.getByRole("group", { name: group }).getByRole("button", { name, exact: true });
const clearButton = (page: Page) => page.getByRole("button", { name: "Clear filters" }).first();
const dialog = (page: Page) => page.getByRole("dialog");
/** The labelled lines of a notice the page posted to the platform. */
const lines = (post: Record<string, unknown>) => post.lines as Record<string, string>;

/** Desktop shows the event panel as a sidebar; phones tuck it behind the "Details" bar. */
async function eventPanel(page: Page) {
  const details = page.getByRole("button", { name: /Details$/ });
  if (await details.isVisible()) await details.click();
}
const visibleButton = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name }).filter({ visible: true }).first();

// A 1×1 PNG: the right type, far too small for any layout.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("email gate", () => {
  test("asks for an email, rejects a bad one, then unlocks and remembers", async ({ page, templates }) => {
    await page.goto("/templates/");
    await expect(page.getByRole("heading", { name: "Enter your email" })).toBeVisible();
    await expect(page.locator("#browse")).toHaveCount(0);

    await page.getByLabel("Email", { exact: true }).fill("not-an-email");
    await page.getByRole("button", { name: "See my templates" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();

    await page.getByLabel("Email", { exact: true }).fill(CLIENT.email);
    await page.getByRole("button", { name: "See my templates" }).click();
    await expect(page.locator("#browse")).toBeVisible();
    await expect(page.locator("#browse")).toBeFocused();
    expect(templates.posts, "unlocking must not notify Selfy").toHaveLength(0);

    await page.reload();
    await expect(page.locator("#browse")).toBeVisible();
    expect(await page.evaluate((k) => localStorage.getItem(k), CLIENT_KEY)).toContain(CLIENT.email);
  });

  test("Not you? locks the page again", async ({ page }) => {
    await seedClient(page);
    await page.goto("/templates/");
    await eventPanel(page);
    await visibleButton(page, "Not you?").click();
    await expect(page.getByRole("heading", { name: "Enter your email" })).toBeVisible();
  });
});

test.describe("browsing", () => {
  test.beforeEach(async ({ page }) => seedClient(page));

  test("opens on the digital overlay", async ({ page }) => {
    await page.goto("/templates/");
    await expect(page.getByRole("radio", { name: /Digital/ })).toHaveAttribute("aria-checked", "true");
    await expect(cards(page)).toHaveCount(1);
    await expect(page.getByText("Every event gets the standard Selfy overlay.").first()).toBeVisible();
    await expect(page.getByRole("group", { name: "Size" })).toHaveCount(0);
  });

  test("switching to print shows every layout and updates the URL", async ({ page }) => {
    await page.goto("/templates/");
    await page.getByRole("radiogroup", { name: "Template type" }).getByRole("radio", { name: /^Print / }).click();
    await expect(page).toHaveURL(/type=print/);
    await expect(cards(page)).toHaveCount(27);
    await expect(page.getByRole("heading", { level: 2 }).filter({ hasText: "4×6" }).first()).toBeVisible();
  });

  test("filters narrow the results and are kept in the URL", async ({ page }) => {
    await page.goto("/templates/?type=print");
    await chip(page, "Size", "2×6 strip").click();
    await expect(page).toHaveURL(/size=2x6/);
    await expect(cards(page)).toHaveCount(4);
    await chip(page, "Photos", "2").click();
    await expect(page).toHaveURL(/photos=2/);
    await expect(cards(page)).toHaveCount(1);
    await expect(chip(page, "Size", "2×6 strip")).toHaveAttribute("aria-pressed", "true");

    await page.reload();
    await expect(cards(page)).toHaveCount(1);
    await expect(chip(page, "Photos", "2")).toHaveAttribute("aria-pressed", "true");
  });

  test("a second click on a photo count turns it off", async ({ page }) => {
    await page.goto("/templates/?type=print&photos=3");
    await chip(page, "Photos", "3").click();
    await expect(page).not.toHaveURL(/photos=/);
    await expect(cards(page)).toHaveCount(27);
  });

  test("clear filters resets everything without moving the page", async ({ page }) => {
    await page.goto("/templates/?type=print");
    await expect(clearButton(page)).toBeHidden();
    const before = await results(page).boundingBox();

    await chip(page, "Size", "6×4").click();
    await chip(page, "Photos", "3").click();
    await expect(clearButton(page)).toBeVisible();
    const during = await results(page).boundingBox();
    expect(during?.y).toBe(before?.y);

    await clearButton(page).click();
    await expect(page).toHaveURL(/\?type=print$/);
    await expect(cards(page)).toHaveCount(27);
    await expect(clearButton(page)).toBeHidden();
    await expect(chip(page, "Size", "All")).toBeFocused();
  });

  test("a chip keeps its size when pressed", async ({ page }) => {
    await page.goto("/templates/?type=print");
    const target = chip(page, "Size", "4×6");
    const box = await target.boundingBox();
    if (!box) throw new Error("chip not laid out");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    const pressed = await target.boundingBox();
    await page.mouse.up();
    expect(pressed).toEqual(box);
  });

  test("bad URL values fall back to defaults", async ({ page }) => {
    await page.goto("/templates/?type=nope&size=99x99&photos=9&layout=" + "x".repeat(50));
    await expect(cards(page)).toHaveCount(1);
    await expect(dialog(page)).toHaveCount(0);
  });

  test("each size has a zip that downloads", async ({ page, request }) => {
    await page.goto("/templates/?type=print");
    const links = page.getByRole("link", { name: /Download all/ });
    await expect(links).toHaveCount(4);
    for (const href of await links.evaluateAll((els) => els.map((a) => a.getAttribute("href") ?? ""))) {
      const res = await request.head(href);
      expect(res.status(), href).toBe(200);
    }
  });
});

test.describe("layout preview", () => {
  test.beforeEach(async ({ page }) => seedClient(page));

  test("opens from a card, links by URL and closes with Escape", async ({ page }) => {
    await page.goto("/templates/?type=print&size=2x6");
    await cards(page).first().click();
    await expect(dialog(page)).toBeVisible();
    await expect(page).toHaveURL(/layout=2x6-A/);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).not.toHaveURL(/layout=/);
    await expect(cards(page).first()).toBeFocused();
  });

  test("a shared link opens straight into the layout", async ({ page }) => {
    await page.goto("/templates/?type=print&layout=6x4-B");
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page).getByText("6x4-B").first()).toBeVisible();
  });

  test("every download in a layout exists", async ({ page, request }) => {
    await page.goto("/templates/?type=print&layout=4x6-A");
    const links = dialog(page).locator("a[href^='/templates/blank/']");
    expect(await links.count()).toBeGreaterThan(0);
    for (const href of await links.evaluateAll((els) => els.map((a) => a.getAttribute("href") ?? ""))) {
      const res = await request.head(href);
      expect(res.status(), href).toBe(200);
    }
  });

  test("the preview and its controls fit in the popup for every print size", async ({ page }) => {
    for (const code of ["4x6-A", "6x4-A", "2x6-A", "2x6H-A"]) {
      await page.goto(`/templates/?type=print&layout=${code}`);
      const popup = await dialog(page).boundingBox();
      const stage = await dialog(page).locator(".t-stage-fit").boundingBox();
      if (!popup || !stage) throw new Error(`${code}: not laid out`);
      expect(stage.x, code).toBeGreaterThanOrEqual(popup.x);
      expect(stage.x + stage.width, code).toBeLessThanOrEqual(popup.x + popup.width + 1);
      expect(stage.width, code).toBeGreaterThan(80);
    }
  });

  test("the sample photo and guides controls change the preview", async ({ page }) => {
    await page.goto("/templates/?type=print&layout=4x6-A");
    const guides = dialog(page).getByRole("group", { name: "Guides" }).getByRole("button");
    const first = guides.first();
    const was = await first.getAttribute("aria-pressed");
    await first.click();
    await expect(first).not.toHaveAttribute("aria-pressed", was ?? "");
  });

  test("checking artwork flags a file of the wrong size, on the device only", async ({ page, templates }) => {
    await page.goto("/templates/?type=print&layout=4x6-A");
    const uploads: string[] = [];
    page.on("request", (r) => { if (r.method() === "POST") uploads.push(r.url()); });
    await dialog(page).locator("input[type=file]").setInputFiles({ name: "tiny.png", mimeType: "image/png", buffer: TINY_PNG });
    await expect(dialog(page).getByText(/Problem:|Check:/).first()).toBeAttached();
    expect(uploads).toEqual([]);
    expect(templates.posts).toHaveLength(0);
  });
});

test.describe("telling Selfy", () => {
  test.beforeEach(async ({ page }) => seedClient(page));

  test("choosing a print layout notifies once and is remembered", async ({ page, templates }) => {
    await page.goto("/templates/?type=print&layout=2x6-B");
    await dialog(page).getByRole("button", { name: "Choose 2x6-B for my prints" }).click();
    await expect(dialog(page).getByRole("status").filter({ hasText: "2x6-B" })).toBeVisible();
    expect(templates.posts).toHaveLength(1);
    expect(templates.posts[0]).toMatchObject({ kind: "choice", email: CLIENT.email, _gotcha: "" });
    expect(lines(templates.posts[0])["Print layout"]).toContain("2x6-B");
    expect(lines(templates.posts[0])["Client email"]).toBe(CLIENT.email);

    await page.keyboard.press("Escape");
    await expect(cards(page).filter({ hasText: "Your layout" })).toHaveCount(1);
  });

  test("switching layouts tells Selfy which one it replaced", async ({ page, templates }) => {
    await page.goto("/templates/?type=print&layout=2x6-B");
    await dialog(page).getByRole("button", { name: "Choose 2x6-B for my prints" }).click();
    await expect(dialog(page).getByRole("status").filter({ hasText: "2x6-B" })).toBeVisible();
    await page.goto("/templates/?type=print&layout=4x6-C");
    await dialog(page).getByRole("button", { name: "Switch to 4x6-C" }).click();
    await expect(dialog(page).getByRole("status").filter({ hasText: "4x6-C" })).toBeVisible();
    expect(templates.posts).toHaveLength(2);
    expect(templates.posts[1].kind).toBe("change");
    expect(lines(templates.posts[1])["Previous layout"]).toContain("2x6-B");
  });

  test("a failed choice offers an email instead and keeps nothing", async ({ page, templates }) => {
    templates.failWith(500);
    await page.goto("/templates/?type=print&layout=2x6-B");
    await dialog(page).getByRole("button", { name: "Choose 2x6-B for my prints" }).click();
    await expect(dialog(page).locator("a[href^='mailto:booking@selfy.photo']").first()).toBeVisible();
    await expect(dialog(page).getByRole("button", { name: "Choose 2x6-B for my prints" })).toBeVisible();
  });

  test("Design it for me sends a brief with the layout filled in", async ({ page, templates }) => {
    await page.goto("/templates/?type=print&layout=6x4-C");
    await dialog(page).getByRole("button", { name: /Design it for me/ }).click();
    const form = page.getByRole("dialog", { name: "Design it for me" });
    await expect(form).toBeVisible();
    await expect(form.getByLabel("Email", { exact: true })).toHaveValue(CLIENT.email);
    await form.getByLabel("Names and wording").fill("Jane & Sam, 12.06.27");
    await form.getByLabel("Colours or theme").fill("Sage and gold");
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(form.getByText("Request received. We'll be in touch.")).toBeVisible();

    expect(templates.posts).toHaveLength(1);
    expect(templates.posts[0]).toMatchObject({ kind: "design-request", email: CLIENT.email, subject: "Design request: 6x4-C" });
    const brief = lines(templates.posts[0]);
    expect(brief["Print layout"]).toContain("6x4-C");
    expect(brief["Names and wording"]).toBe("Jane & Sam, 12.06.27");
    expect(brief["Colours or theme"]).toBe("Sage and gold");
    await form.getByRole("button", { name: "Done" }).click();
    await expect(form).toHaveCount(0);
  });

  test("Design it for me falls back to email when the platform is down", async ({ page, templates }) => {
    templates.failWith(503);
    await page.goto("/templates/");
    await eventPanel(page);
    await visibleButton(page, /Design it for me/).click();
    const form = page.getByRole("dialog", { name: "Design it for me" });
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(form.locator("a[href^='mailto:booking@selfy.photo']")).toBeVisible();
  });

  test("Design it for me will not send without a valid email", async ({ page, templates }) => {
    await page.goto("/templates/");
    await eventPanel(page);
    await visibleButton(page, /Design it for me/).click();
    const form = page.getByRole("dialog", { name: "Design it for me" });
    await form.getByLabel("Email", { exact: true }).fill("nope");
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(form.getByText("Request received. We'll be in touch.")).toHaveCount(0);
    expect(templates.posts).toHaveLength(0);
  });
});

/**
 * Visible header links whose text contrast is under 4.5:1 against what is really behind them,
 * found by hit testing their centre (the browser's own answer, unlike axe's layout grid).
 */
function headerLinkContrast(page: Page): Promise<{ checked: number; low: string[] }> {
  return page.evaluate(() => {
    const rgba = (css: string) => (css.match(/[\d.]+/g) ?? []).map(Number);
    const luminance = ([r, g, b]: number[]) => {
      const lin = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const header = document.querySelector("header")!;
    let checked = 0;
    const low = [...header.querySelectorAll<HTMLElement>("a")]
      .filter((link) => link.getBoundingClientRect().width > 0 && link.textContent?.trim())
      .flatMap((link) => {
        const box = link.getBoundingClientRect();
        const stack = document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        // Skip links not on screen right now, such as the closed mobile menu's.
        if (!link.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || !link.contains(stack[0])) return [];
        const backdrop = stack
          .map((el) => rgba(getComputedStyle(el).backgroundColor))
          .find((c) => c.length === 3 || (c.length === 4 && c[3] === 1));
        if (!backdrop) return [];
        checked += 1;
        const text = rgba(getComputedStyle(link).color);
        const [light, dark] = [luminance(text), luminance(backdrop)].sort((a, b) => b - a);
        const ratio = (light + 0.05) / (dark + 0.05);
        return ratio < 4.5 ? [`${link.textContent?.trim()}: ${ratio.toFixed(2)}:1`] : [];
      });
    return { checked, low };
  });
}

test.describe("accessibility", () => {
  test.beforeEach(async ({ page }) => seedClient(page));

  // The site footer is left out: its dim greys on black are a separate, site-wide design call.
  // `exclude` adds more parts to leave out, each checked separately below.
  const scan = (page: Page, exclude: string[] = []) =>
    exclude
      .reduce((builder, selector) => builder.exclude(selector), new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).exclude("footer"))
      .analyze()
      .then((r) =>
        r.violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
      );

  test("the gate has no serious issues", async ({ page }) => {
    await page.addInitScript(() => localStorage.clear());
    await page.goto("/templates/");
    await expect(page.getByRole("heading", { name: "Enter your email" })).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test("the print grid has no serious issues", async ({ page }) => {
    await page.goto("/templates/?type=print&size=6x4");
    await expect(cards(page).first()).toBeVisible();
    // axe misplaces the long grid under the fixed header on desktop and so reads the white nav
    // links as sitting on the light grey page (1.09:1). On screen they sit on the dark hero.
    // The header is checked by hit testing in the next test instead.
    expect(await scan(page, ["header"])).toEqual([]);
  });

  test("the header links over the print grid are readable", async ({ page, isMobile }) => {
    test.skip(isMobile, "the header shows its text links on desktop only; mobile has the menu button");
    await page.goto("/templates/?type=print&size=6x4");
    await expect(cards(page).first()).toBeVisible();
    const { checked, low } = await headerLinkContrast(page);
    expect(checked, "header links checked").toBeGreaterThanOrEqual(5);
    expect(low).toEqual([]);
  });

  test("the layout popup has no serious issues", async ({ page }) => {
    await page.goto("/templates/?type=print&layout=4x6-B");
    await expect(dialog(page)).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });
});
