"use client";

import BackdropBuilder from "@/components/backdrop/BackdropBuilder";
import { useClient } from "./TemplatesClient";
import { emitClientChange } from "./use-client-store";

/** The printed backdrop builder, sharing the event date with the client's details. */
export default function BackdropTab() {
  const { client, store } = useClient();
  return (
    <BackdropBuilder
      initialDate={client?.eventDate ?? ""}
      onDateChange={(eventDate) => {
        if (!client) return;
        store.setClient({ ...client, eventDate });
        emitClientChange();
      }}
    />
  );
}
