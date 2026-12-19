import { describe, expect, it, vi } from "vitest";
import {
  buildChoicePayload,
  buildDesignPayload,
  buildMailtoFallback,
  buildTemplatesRequest,
  formatEventDate,
  sendNotification,
  type DesignBrief,
} from "../notify";
import { getByCode } from "@/data/templates";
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

describe("formatEventDate", () => {
  it("writes an ISO date out in full", () => {
    expect(formatEventDate("2027-01-01")).toBe("Friday 1 January 2027");
    expect(formatEventDate("2027-06-12")).toBe("Saturday 12 June 2027");
  });

  it("says when no date is given or it cannot be read", () => {
    expect(formatEventDate("")).toBe("Not given yet");
    expect(formatEventDate(undefined)).toBe("Not given yet");
    expect(formatEventDate("next June")).toBe("next June");
  });
});

describe("buildChoicePayload", () => {
  it("subjects a first choice", () => {
    expect(buildChoicePayload(client, C, null)._subject).toBe("Template choice: 4x6-C");
  });

  it("subjects a change", () => {
    expect(buildChoicePayload(client, C, "4x6-E")._subject).toBe("Template changed: 4x6-E → 4x6-C");
  });

  it("reads as a short brief, in this order, with an empty honeypot", () => {
    const p = buildChoicePayload(client, C, null);
    expect(p).toEqual({
      "What happened": "jane@example.com chose print layout 4x6-C on the templates page.",
      "Client email": "jane@example.com",
      "Event date": "Saturday 12 June 2027",
      "Print layout": `4x6-C (${labelFor(C)})`,
      "Salsa template": "Portrait-4x6-2",
      "On-screen overlay": "Standard Selfy overlay, unless they email their own artwork.",
      "See the layout": "https://selfy.photo/templates/?type=print&layout=4x6-C",
      "What to do next":
        "Set the event up with Salsa template Portrait-4x6-2. Their artwork should arrive at booking@selfy.photo: check it against 4x6-C. Reply to this email to reach the client.",
      _kind: "choice",
      _subject: "Template choice: 4x6-C",
      _replyto: "jane@example.com",
      _eventDate: "2027-06-12",
      _gotcha: "",
    });
    expect(Object.keys(p).slice(0, 3)).toEqual(["What happened", "Client email", "Event date"]);
  });

  it("names the old layout and its Salsa template on a change", () => {
    const old = getByCode("4x6-E")!;
    const p = buildChoicePayload(client, C, "4x6-E");
    expect(p["What happened"]).toBe("jane@example.com changed their print layout from 4x6-E to 4x6-C.");
    expect(p["Previous layout"]).toBe(`4x6-E (${labelFor(old)})`);
    expect(p["What to do next"]).toMatch(/^Swap the event from Salsa template .+ to Portrait-4x6-2\./);
    expect(Object.keys(p).indexOf("Previous layout")).toBe(Object.keys(p).indexOf("Print layout") + 1);
    expect(p._kind).toBe("change");
  });

  it("says when no event date is given, and carries no hidden date", () => {
    const p = buildChoicePayload({ email: "jane@example.com" }, C, null);
    expect(p["Event date"]).toBe("Not given yet");
    expect(p).not.toHaveProperty("_eventDate");
  });
});

describe("buildDesignPayload", () => {
  it("reads as a design brief for a chosen layout", () => {
    const p = buildDesignPayload(brief, C);
    expect(p).toEqual({
      "What happened": "jane@example.com asked Selfy to design their print template and on-screen overlay (free).",
      "Client email": "jane@example.com",
      "Event date": "Saturday 12 June 2027",
      "Print layout": `4x6-C (${labelFor(C)})`,
      "Salsa template": "Portrait-4x6-2",
      "On-screen overlay": "Yes, design one too",
      "Names and wording": "Jane & Sam, 12.06.27",
      "Colours or theme": "sage and gold",
      "Inspired by example": "ex-botanical",
      "Anything else": "Logo attached by email",
      "See the layout": "https://selfy.photo/templates/?type=print&layout=4x6-C",
      "What to do next":
        "Design it and email the client a proof. Any logo will come to booking@selfy.photo. Reply to this email to reach the client.",
      _kind: "design-request",
      _subject: "Design request: 4x6-C",
      _replyto: "jane@example.com",
      _eventDate: "2027-06-12",
      _gotcha: "",
    });
  });

  it("asks Selfy to pick the layout and leaves out what the client skipped", () => {
    const p = buildDesignPayload(
      { ...brief, code: "you-choose", overlay: false, exampleId: undefined, colours: "", notes: "" },
      null,
    );
    expect(p._subject).toBe("Design request: layout to be chosen");
    expect(p["What happened"]).toBe("jane@example.com asked Selfy to design their print template (free).");
    expect(p["Print layout"]).toBe("Selfy to choose. Pick one that suits their wording and event.");
    expect(p["On-screen overlay"]).toBe("No, print only");
    expect(p["Colours or theme"]).toBe("Not given");
    expect(p).not.toHaveProperty("Salsa template");
    expect(p).not.toHaveProperty("See the layout");
    expect(p).not.toHaveProperty("Inspired by example");
    expect(p).not.toHaveProperty("Anything else");
    expect(p._kind).toBe("design-request");
  });

  it("keeps a date it cannot read as a line, but not as the hidden ISO date", () => {
    const p = buildDesignPayload({ ...brief, eventDate: "next June" }, C);
    expect(p["Event date"]).toBe("next June");
    expect(p).not.toHaveProperty("_eventDate");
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

describe("buildTemplatesRequest", () => {
  it("turns a choice into the platform's request, lines without the hidden keys", () => {
    const p = buildChoicePayload(client, C, null);
    const lines = Object.fromEntries(Object.entries(p).filter(([key]) => !key.startsWith("_")));
    expect(buildTemplatesRequest(p)).toEqual({
      kind: "choice",
      email: "jane@example.com",
      eventDate: "2027-06-12",
      subject: "Template choice: 4x6-C",
      lines,
      _gotcha: "",
    });
    expect(Object.keys(buildTemplatesRequest(p)!.lines)).toEqual(Object.keys(lines));
  });

  it("names a change and a design request by kind", () => {
    expect(buildTemplatesRequest(buildChoicePayload(client, C, "4x6-E"))?.kind).toBe("change");
    expect(buildTemplatesRequest(buildDesignPayload(brief, C))?.kind).toBe("design-request");
  });

  it("leaves eventDate out when the client gave none", () => {
    expect(buildTemplatesRequest(buildChoicePayload({ email: "jane@example.com" }, C, null))).not.toHaveProperty("eventDate");
  });

  it("passes the honeypot on as given", () => {
    expect(buildTemplatesRequest({ ...buildDesignPayload(brief, C), _gotcha: "spam" })?._gotcha).toBe("spam");
  });

  it("refuses a payload that does not say its kind", () => {
    expect(buildTemplatesRequest({ "Client email": "jane@example.com" })).toBeNull();
    expect(buildTemplatesRequest({ _kind: "other" })).toBeNull();
  });
});

describe("sendNotification", () => {
  const payload = buildChoicePayload(client, C, null);

  it("posts JSON to the platform's templates request endpoint", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await expect(sendNotification(payload, fetchImpl)).resolves.toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://app.selfy.photo/api/public/templates/request");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(init.body as string)).toEqual(buildTemplatesRequest(payload));
    expect(JSON.parse(init.body as string).lines["Print layout"]).toContain("4x6-C");
  });

  it.each([400, 429, 500])("falls back to email on HTTP %i", async (status) => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status }));
    const result = await sendNotification(payload, fetchImpl);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.mailto.startsWith("mailto:booking@selfy.photo?subject=")).toBe(true);
    expect(decodeURIComponent(result.mailto)).toContain("Print layout: 4x6-C");
    expect(decodeURIComponent(result.mailto)).not.toContain("_kind");
  });

  it("falls back to email when the network fails", async () => {
    const fetchImpl = vi.fn(async () => { throw new TypeError("offline"); });
    const result = await sendNotification(payload, fetchImpl);
    expect(result.ok).toBe(false);
  });

  it("falls back to email, without posting, when the payload has no kind", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    const result = await sendNotification({ _subject: "x", "Client email": "jane@example.com" }, fetchImpl);
    expect(result.ok).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
