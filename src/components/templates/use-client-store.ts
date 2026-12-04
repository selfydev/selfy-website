"use client";

import { useMemo, useSyncExternalStore } from "react";
import { browserStorage, createClientStore, type ClientInfo, type ClientStore } from "@/lib/templates/client-store";

const CHANGE_EVENT = "selfy-templates-change";

let store: ClientStore | null = null;

/** One store per page load, created on first use in the browser. */
export function clientStore(): ClientStore {
  store ??= createClientStore(browserStorage());
  return store;
}

/** Tell every hook below that the store changed. Call after any write. */
export function emitClientChange(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const serverNull = () => null;

export function useChoice(): string | null {
  return useSyncExternalStore(subscribe, () => clientStore().getChoice(), serverNull);
}

export function useStoredClient(): ClientInfo | null {
  // Snapshot as a string so React sees a stable value between renders.
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      const c = clientStore().getClient();
      return c ? JSON.stringify(c) : null;
    },
    serverNull,
  );
  return useMemo(() => (raw ? (JSON.parse(raw) as ClientInfo) : null), [raw]);
}

export function useOwnOverlay(): boolean {
  return useSyncExternalStore(subscribe, () => clientStore().hasOwnOverlay(), () => false);
}
