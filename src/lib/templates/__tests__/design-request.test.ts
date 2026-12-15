import { describe, expect, it, vi } from "vitest";
import { sendDesignRequest } from "../design-request";
import type { DesignBrief, SendResult } from "../notify";
import type { PlatformChoice, PostResult } from "../platform";

const brief: DesignBrief = { email: "jo@example.com", eventDate: "2027-06-12", code: "you-choose", overlay: false, wording: "Jo & Sam", colours: "Sage", notes: "x".repeat(1200) };
const ok = () => Promise.resolve<SendResult>({ ok: true });
const down = () => Promise.resolve<SendResult>({ ok: false, mailto: "mailto:booking@selfy.photo" });

describe("sendDesignRequest", () => {
  it("posts the brief to the platform within its limits, and sends the email", async () => {
    const post = vi.fn<(t: string, c: PlatformChoice) => Promise<PostResult>>(() => Promise.resolve({ status: "saved" }));
    const send = vi.fn(ok);
    expect(await sendDesignRequest({ brief, payload: { a: "b" }, send, platform: { token: "tok", post } })).toEqual({ kind: "sent" });
    expect(send).toHaveBeenCalledWith({ a: "b" });
    const [, choice] = post.mock.calls[0];
    expect(choice).toMatchObject({ kind: "design", code: "you-choose", overlay: false, wording: "Jo & Sam", colours: "Sage" });
    expect(choice.kind === "design" && choice.notes.length).toBe(1000);
  });

  it("platform down: the email still goes and the client sees success", async () => {
    const post = () => Promise.resolve<PostResult>({ status: "failed" });
    expect(await sendDesignRequest({ brief, payload: {}, send: ok, platform: { token: "tok", post } })).toEqual({ kind: "sent" });
  });

  it("email down but saved on the platform: success; both down: the mailto fallback", async () => {
    const saved = () => Promise.resolve<PostResult>({ status: "saved" });
    expect(await sendDesignRequest({ brief, payload: {}, send: down, platform: { token: "tok", post: saved } })).toEqual({ kind: "sent" });
    expect(await sendDesignRequest({ brief, payload: {}, send: down, platform: null })).toEqual({ kind: "failed", mailto: "mailto:booking@selfy.photo" });
  });

  it("a closed booking shows the platform's message", async () => {
    const post = () => Promise.resolve<PostResult>({ status: "closed", message: "Deadline passed." });
    expect(await sendDesignRequest({ brief, payload: {}, send: ok, platform: { token: "tok", post } })).toEqual({ kind: "closed", message: "Deadline passed." });
  });

  it("a link already past its deadline shows the message without emailing or posting", async () => {
    const post = vi.fn(() => Promise.resolve<PostResult>({ status: "saved" }));
    const send = vi.fn(ok);
    expect(await sendDesignRequest({ brief, payload: {}, send, platform: { token: "tok", post, closed: "Deadline passed." } })).toEqual({ kind: "closed", message: "Deadline passed." });
    expect(send).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
  });
});
