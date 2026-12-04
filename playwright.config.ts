import { defineConfig, devices } from "@playwright/test";

const PORT = 4319;
/** Serves out-platform/: the site built with NEXT_PUBLIC_PLATFORM_ENQUIRY_URL set. */
const PLATFORM_PORT = 4320;

/** Whether a project's build sends enquiries to the platform too. Read by e2e/forms.spec.ts. */
export interface ProjectMetadata {
  platform: boolean;
}

const formspreeOnly: ProjectMetadata = { platform: false };
const withPlatform: ProjectMetadata = { platform: true };

/**
 * Runs against two static exports. Run `npm run build:e2e` first: it builds out-platform/
 * (with the platform URL) and out/ (without, as production is today).
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", metadata: formspreeOnly, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    { name: "mobile", metadata: formspreeOnly, use: { ...devices["Pixel 7"] } },
    {
      // The contact and partner forms as they behave once the platform URL is set.
      name: "platform",
      metadata: withPlatform,
      testMatch: /forms\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, baseURL: `http://localhost:${PLATFORM_PORT}` },
    },
  ],
  webServer: [
    {
      command: `npx serve out -l ${PORT} --no-request-logging`,
      url: `http://localhost:${PORT}/`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      // Fails fast, rather than serving nothing, when the platform build is missing.
      command: `test -d out-platform || { echo "out-platform/ is missing: run npm run build:e2e" >&2; exit 1; }; npx serve out-platform -l ${PLATFORM_PORT} --no-request-logging`,
      url: `http://localhost:${PLATFORM_PORT}/`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
