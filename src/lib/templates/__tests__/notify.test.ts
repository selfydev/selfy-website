import { describe, expect, it, vi } from "vitest";
import { TEMPLATES_FORMSPREE_ENDPOINT } from "@/lib/forms";
import {
  buildChoicePayload,
  buildDesignPayload,
  buildMailtoFallback,
  sendNotification,
  type DesignBrief,
} from "../notify";
import { labelFor } from "../spec";
import type { TemplateSpec } from "../types";

const C: TemplateSpec = {
  id: "4x6-C", code: "4x6-C", kind: "print", view: "blank", size: "4x6",
  widthPx: 1200, heightPx: 1800, dpi: 300, safePx: 38,
  windows: [{ x: 60, y: 100, w: 542, h: 723 }, { x: 600, y: 100, w: 542, h: 723 }],
  photoShape: "portrait", salsaName: "Portrait-4x6-2", preview: "/p.webp", downloads: [],
};
const client = { email: "jane@example.com", eventDate: "2027-06-12" };

const brief: DesignBrief = {
  email: "jane@example.com", eventDate: "2027-06-12", code: "4x6-C", overlay: true,
  wording: "Jane & Sam, 12.06.27", colours: "sage and gold", exampleId: "ex-botanical", notes: "Logo attached by email",
};

describe("buildChoicePayload", () => {
  it("subjects a first choice", () => {
    const p = buildChoicePayload(client, C, null);
    expect(p._subject).toBe("Template choice: 4x6-C");
    expect(p.previous_code).toBe("");
  });

  it("subjects a change", () => {
    const p = buildChoicePayload(client, C, "4x6-E");
    expect(p._subject).toBe("Template changed: 4x6-E → 4x6-C");
    expect(p.previous_code).toBe("4x6-E");
  });

  it("carries the layout details and an empty honeypot", () => {
    const p = buildChoicePayload(client, C, null);
    expect(p).toMatchObject({
      form: "template-choice", email: "jane@example.com", _replyto: "jane@example.com",
      event_date: "2027-06-12", code: "4x6-C", layout: labelFor(C), salsa_name: "Portrait-4x6-2", _gotcha: "",
    });
  });

  it("sends an empty event date when none is given", () => {
    expect(buildChoicePayload({ email: "jane@example.com" }, C, null).event_date).toBe("");
  });
});

describe("buildDesignPayload", () => {
  it("subjects a request for a chosen layout and keeps every field", () => {
    const p = buildDesignPayload(brief, C);
    expect(p._subject).toBe("Design request: 4x6-C");
    expect(p).toMatchObject({
      form: "template-design", email: "jane@example.com", _replyto: "jane@example.com",
      event_date: "2027-06-12", code: "4x6-C", layout: labelFor(C), overlay: "yes",
      wording: "Jane & Sam, 12.06.27", colours: "sage and gold", example_id: "ex-botanical",
      notes: "Logo attached by email", _gotcha: "",
    });
  });

  it("subjects a request where Selfy picks the layout", () => {
    const p = buildDesignPayload({ ...brief, code: "you-choose", overlay: false, exampleId: undefined }, null);
    expect(p._subject).toBe("Design request: layout to be chosen");
    expect(p.code).toBe("you-choose");
    expect(p.layout).toBe("Selfy to choose");
    expect(p.overlay).toBe("no");
    expect(p.example_id).toBe("");
  });
});

describe("buildMailtoFallback", () => {
  it("addresses booking@ with the subject and visible fields", () => {
    const url = buildMailtoFallback("Template choice: 4x6-C", { email: "jane@example.com", code: "4x6-C", _gotcha: "" });
    expect(url.startsWith("mailto:booking@selfy.photo?subject=")).toBe(true);
    const body = decodeURIComponent(url.split("&body=")[1]);
    expect(body).toContain("email: jane@example.com");
    expect(body).toContain("code: 4x6-C");
    expect(body).not.toContain("_gotcha");
  });
});

describe("sendNotification", () => {
  const payload = buildChoicePayload(client, C, null);

  it("posts form data to the templates form", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await expect(sendNotification(payload, fetchImpl)).resolves.toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(TEMPLATES_FORMSPREE_ENDPOINT);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ Accept: "application/json" });
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("code")).toBe("4x6-C");
  });

  it.each([429, 500])("falls back to email on HTTP %i", async (status) => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status }));
    const result = await sendNotification(payload, fetchImpl);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.mailto.startsWith("mailto:booking@selfy.photo?subject=")).toBe(true);
    expect(decodeURIComponent(result.mailto)).toContain("code: 4x6-C");
  });

  it("falls back to email when the network fails", async () => {
    const fetchImpl = vi.fn(async () => { throw new TypeError("offline"); });
    const result = await sendNotification(payload, fetchImpl);
    expect(result.ok).toBe(false);
  });

  it("uses its own form, not the contact form", () => {
    expect(TEMPLATES_FORMSPREE_ENDPOINT).not.toContain("xlgqjlaw");
    expect(TEMPLATES_FORMSPREE_ENDPOINT.startsWith("https://formspree.io/f/")).toBe(true);
  });
});
