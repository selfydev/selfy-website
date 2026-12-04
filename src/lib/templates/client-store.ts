/** What the client gave us, remembered on their device only. */
export interface ClientInfo {
  readonly email: string;
  /** "YYYY-MM-DD" */
  readonly eventDate?: string;
}

export interface Storage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export interface ClientStore {
  getClient(): ClientInfo | null;
  setClient(c: ClientInfo): void;
  /** Also forgets that person's layout and overlay choice. */
  clearClient(): void;
  getChoice(): string | null;
  setChoice(code: string): void;
  /** True when the client said they're designing their own overlay. */
  hasOwnOverlay(): boolean;
  setOwnOverlay(): void;
  /** True when `code` is the last layout sent to Selfy for this email. */
  wasSent(email: string, code: string): boolean;
  markSent(email: string, code: string): void;
}

const KEYS = {
  client: "selfy.templates.client",
  choice: "selfy.templates.choice",
  overlay: "selfy.templates.overlay",
  sent: "selfy.templates.sent",
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(s: string): boolean {
  return EMAIL_PATTERN.test(s.trim());
}

/** localStorage, or null when the browser blocks it (private mode, disabled cookies, server render). */
export function browserStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    const s = window.localStorage;
    const probe = "selfy.templates.probe";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

function parse(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function asClient(v: unknown): ClientInfo | null {
  if (typeof v !== "object" || v === null) return null;
  const { email, eventDate } = v as Record<string, unknown>;
  if (typeof email !== "string") return null;
  return typeof eventDate === "string" ? { email, eventDate } : { email };
}

const asString = (v: unknown): string | null => (typeof v === "string" ? v : null);
/** Last layout sent per email. Anything else stored there reads as empty. */
const asSentMap = (v: unknown): Readonly<Record<string, string>> =>
  typeof v === "object" && v !== null && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === "string"))
    : {};

const emailKey = (email: string) => email.trim().toLowerCase();

/**
 * Every write also lands in memory, so the page keeps working for the session
 * when storage is missing, full or blocked.
 */
export function createClientStore(storage: Storage | null): ClientStore {
  const memory = new Map<string, string>();

  const read = (key: string): unknown => {
    let raw: string | null = null;
    try {
      raw = storage?.getItem(key) ?? null;
    } catch {
      raw = null;
    }
    return parse(raw ?? memory.get(key) ?? null);
  };

  const write = (key: string, value: unknown) => {
    const raw = JSON.stringify(value);
    memory.set(key, raw);
    try {
      storage?.setItem(key, raw);
    } catch {
      // Storage full or blocked: memory keeps it for this session.
    }
  };

  const remove = (key: string) => {
    memory.delete(key);
    try {
      storage?.removeItem(key);
    } catch {
      // Nothing to keep; memory is already cleared.
    }
  };

  const sent = () => asSentMap(read(KEYS.sent));

  return {
    getClient: () => asClient(read(KEYS.client)),
    setClient: (c) => write(KEYS.client, c),
    clearClient: () => {
      remove(KEYS.client);
      remove(KEYS.choice);
      remove(KEYS.overlay);
    },
    getChoice: () => asString(read(KEYS.choice)),
    setChoice: (code) => write(KEYS.choice, code),
    hasOwnOverlay: () => read(KEYS.overlay) === true,
    setOwnOverlay: () => write(KEYS.overlay, true),
    wasSent: (email, code) => sent()[emailKey(email)] === code,
    markSent: (email, code) => write(KEYS.sent, { ...sent(), [emailKey(email)]: code }),
  };
}
