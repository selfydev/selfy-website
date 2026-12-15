import type { DesignBrief, SendResult } from "./notify";
import type { PlatformChoice, PlatformLink, PostResult } from "./platform";

// "Design it for me" (Task TL): the email to booking@ always goes; with a booking link the brief is
// saved to the booking too, so it shows on the admin dashboard. Either landing is a success.

export type DesignResult = { kind: "sent" } | { kind: "failed"; mailto: string } | { kind: "closed"; message: string };

/** The platform's limits on each field (templateChoiceSchema). */
const LIMITS = { wording: 500, colours: 200, notes: 1000, exampleId: 64 } as const;

export function designChoice(brief: DesignBrief): PlatformChoice {
  return {
    kind: "design",
    code: brief.code,
    overlay: brief.overlay,
    wording: brief.wording.slice(0, LIMITS.wording),
    colours: brief.colours.slice(0, LIMITS.colours),
    notes: brief.notes.slice(0, LIMITS.notes),
    ...(brief.exampleId ? { exampleId: brief.exampleId.slice(0, LIMITS.exampleId) } : {}),
  };
}

export interface SendDesignInput {
  brief: DesignBrief;
  payload: Record<string, string>;
  send(payload: Record<string, string>): Promise<SendResult>;
  platform: PlatformLink;
}

export async function sendDesignRequest({ brief, payload, send, platform }: SendDesignInput): Promise<DesignResult> {
  if (platform?.closed) return { kind: "closed", message: platform.closed };
  const saved: Promise<PostResult | null> = platform ? platform.post(platform.token, designChoice(brief)) : Promise.resolve(null);
  const [result, posted] = await Promise.all([send(payload), saved]);
  if (posted?.status === "closed") return { kind: "closed", message: posted.message };
  if (result.ok || posted?.status === "saved") return { kind: "sent" };
  return { kind: "failed", mailto: result.mailto };
}
