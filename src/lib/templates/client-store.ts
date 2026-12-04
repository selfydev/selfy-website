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
  clearClient(): void;
  getChoice(): string | null;
  setChoice(code: string): void;
  wasSent(email: string, code: string): boolean;
  markSent(email: string, code: string): void;
}

const KEYS = {
  client: "selfy.templates.client",
  choice: "selfy.templates.choice",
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
const asStringList = (v: unknown): readonly string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

const sentKey = (email: string, code: string) => `${email.trim().toLowerCase()}|${code}`;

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

  const sent = () => asStringList(read(KEYS.sent));

  return {
    getClient: () => asClient(read(KEYS.client)),
    setClient: (c) => write(KEYS.client, c),
    clearClient: () => remove(KEYS.client),
    getChoice: () => asString(read(KEYS.choice)),
    setChoice: (code) => write(KEYS.choice, code),
    wasSent: (email, code) => sent().includes(sentKey(email, code)),
    markSent: (email, code) => {
      const key = sentKey(email, code);
      const current = sent();
      if (!current.includes(key)) write(KEYS.sent, [...current, key]);
    },
  };
}
