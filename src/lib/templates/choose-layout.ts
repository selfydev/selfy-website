import type { ClientInfo, ClientStore } from "./client-store";
import { buildChoicePayload, type SendResult } from "./notify";
import type { PlatformLink, PostResult } from "./platform";
import type { TemplateSpec } from "./types";

export type ChooseResult = { status: "noted" } | { status: "failed"; mailto: string } | { status: "closed"; message: string };

export interface ChooseLayoutInput {
  store: ClientStore;
  client: ClientInfo;
  spec: TemplateSpec;
  send(payload: Record<string, string>): Promise<SendResult>;
  /** The booking link, when the page was opened from one: the choice is saved to the booking too. */
  platform?: PlatformLink;
}

/**
 * Records the client's layout and tells Selfy. Only an exact repeat of the
 * last layout sent for this email is held back. A failed send keeps nothing,
 * so the next click tries again. The overlay is left alone:
 * every event has one, so there is nothing to choose.
 *
 * With a booking link the choice also goes to the platform, alongside the
 * email (which always goes, so booking@ keeps a record). Either one landing
 * is a success; a booking past its deadline shows the platform's message,
 * and a link already past it sends nothing at all.
 */
export async function chooseLayout({ store, client, spec, send, platform = null }: ChooseLayoutInput): Promise<ChooseResult> {
  if (spec.kind === "digital") return { status: "noted" };
  if (platform?.closed) return { status: "closed", message: platform.closed };
  if (!platform && store.wasSent(client.email, spec.code)) {
    store.setChoice(spec.code);
    return { status: "noted" };
  }
  const current = store.getChoice();
  const previous = current && current !== spec.code ? current : null;
  const saved: Promise<PostResult | null> = platform ? platform.post(platform.token, { kind: "layout", code: spec.code }) : Promise.resolve(null);
  const [result, posted] = await Promise.all([send(buildChoicePayload(client, spec, previous)), saved]);
  if (posted?.status === "closed") return { status: "closed", message: posted.message };
  if (!result.ok && posted?.status !== "saved") return { status: "failed", mailto: result.mailto };
  store.setChoice(spec.code);
  store.markSent(client.email, spec.code);
  return { status: "noted" };
}
