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
 * Records the client's layout and tells Selfy once per email and layout.
 * A failed send keeps nothing, so the next click tries again.
 */
export async function chooseLayout({ store, client, spec, send }: ChooseLayoutInput): Promise<ChooseResult> {
  if (store.wasSent(client.email, spec.code)) {
    store.setChoice(spec.code);
    return { status: "noted" };
  }
  const current = store.getChoice();
  const previous = current && current !== spec.code ? current : null;
  const result = await send(buildChoicePayload(client, spec, previous));
  if (!result.ok) return { status: "failed", mailto: result.mailto };
  store.setChoice(spec.code);
  store.markSent(client.email, spec.code);
  return { status: "noted" };
}
