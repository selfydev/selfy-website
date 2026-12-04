import type { ClientInfo, ClientStore } from "./client-store";
import { buildChoicePayload, type SendResult } from "./notify";
import type { TemplateSpec } from "./types";

export type ChooseResult = { status: "noted" } | { status: "failed"; mailto: string };

export interface ChooseLayoutInput {
  store: ClientStore;
  client: ClientInfo;
  spec: TemplateSpec;
  send(payload: Record<string, string>): Promise<SendResult>;
}

/**
 * Records the client's layout and tells Selfy. Only an exact repeat of the
 * last layout sent for this email is held back. A failed send keeps nothing,
 * so the next click tries again. The overlay is only recorded: there is one,
 * so Selfy needs no email about it.
 */
export async function chooseLayout({ store, client, spec, send }: ChooseLayoutInput): Promise<ChooseResult> {
  if (spec.kind === "digital") {
    store.setOwnOverlay();
    return { status: "noted" };
  }
  if (store.wasSent(client.email, spec.code)) {
    store.setChoice(spec.code);
    return { status: "noted" };
  }
  const current = store.getChoice();
  const previous = current && current !== spec.code ? current : null;
  const result = await send(buildChoicePayload(client, spec, previous, { ownOverlay: store.hasOwnOverlay() }));
  if (!result.ok) return { status: "failed", mailto: result.mailto };
  store.setChoice(spec.code);
  store.markSent(client.email, spec.code);
  return { status: "noted" };
}
