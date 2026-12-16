import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAT_BASE_URL } from "./ChatLauncher";

// The chat button loads the Chatwoot SDK from the chat server only after a click. The site's
// Content-Security-Policy (vercel.json) must let that SDK run, show its widget frame and keep
// its live connection, and must allow nothing wider than the chat server for it.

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

describe("Content Security Policy for the chat button", () => {
  const chat = new URL(CHAT_BASE_URL);

  it("lets the Chatwoot SDK script load from the chat server", () => {
    expect(csp().get("script-src")).toContain(chat.origin);
  });

  it("lets the widget frame and its images load from the chat server", () => {
    expect(csp().get("frame-src")).toContain(chat.origin);
    expect(csp().get("img-src")).toContain(chat.origin);
  });

  it("lets the widget talk to the chat server, including its live WebSocket", () => {
    expect(csp().get("connect-src")).toEqual(expect.arrayContaining([chat.origin, `wss://${chat.host}`]));
  });

  it("keeps the platform and Formspree in connect-src, and allows no wildcard", () => {
    expect(csp().get("connect-src")).toEqual(expect.arrayContaining(["https://formspree.io", "https://app.selfy.photo"]));
    for (const sources of csp().values()) expect(sources.some((s) => s === "*" || s.startsWith("https://*"))).toBe(false);
  });
});
