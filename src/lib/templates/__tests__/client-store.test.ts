import { describe, expect, it } from "vitest";
import { browserStorage, createClientStore, isValidEmail, type Storage } from "../client-store";

function memoryStorage(): Storage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

describe("createClientStore", () => {
  it("round-trips the client and the choice", () => {
    const storage = memoryStorage();
    const store = createClientStore(storage);
    store.setClient({ email: "jane@example.com", eventDate: "2027-06-12" });
    store.setChoice("4x6-C");
    const again = createClientStore(storage);
    expect(again.getClient()).toEqual({ email: "jane@example.com", eventDate: "2027-06-12" });
    expect(again.getChoice()).toBe("4x6-C");
  });

  it("clears the client", () => {
    const store = createClientStore(memoryStorage());
    store.setClient({ email: "jane@example.com" });
    store.clearClient();
    expect(store.getClient()).toBeNull();
  });

  it("remembers sends per email and layout", () => {
    const store = createClientStore(memoryStorage());
    store.markSent("a@x.com", "4x6-C");
    expect(store.wasSent("a@x.com", "4x6-C")).toBe(true);
    expect(store.wasSent("A@X.com ", "4x6-C")).toBe(true);
    expect(store.wasSent("b@x.com", "4x6-C")).toBe(false);
    expect(store.wasSent("a@x.com", "4x6-E")).toBe(false);
  });

  it("forgets the previous person's layout when the client is cleared", () => {
    const store = createClientStore(memoryStorage());
    store.setClient({ email: "typo@example.com" });
    store.setChoice("4x6-C");
    store.setOwnOverlay();
    store.clearClient();
    expect(store.getChoice()).toBeNull();
    expect(store.hasOwnOverlay()).toBe(false);
  });

  it("counts only the last layout sent for an email as already sent", () => {
    const store = createClientStore(memoryStorage());
    store.markSent("a@x.com", "4x6-C");
    store.markSent("a@x.com", "4x6-E");
    expect(store.wasSent("a@x.com", "4x6-E")).toBe(true);
    expect(store.wasSent("a@x.com", "4x6-C")).toBe(false);
  });

  it("records the own-overlay choice apart from the print choice", () => {
    const storage = memoryStorage();
    const store = createClientStore(storage);
    store.setChoice("4x6-C");
    store.setOwnOverlay();
    const again = createClientStore(storage);
    expect(again.getChoice()).toBe("4x6-C");
    expect(again.hasOwnOverlay()).toBe(true);
  });

  it("works for the session without storage", () => {
    const store = createClientStore(null);
    store.setClient({ email: "jane@example.com" });
    store.setChoice("6x4-A");
    store.markSent("jane@example.com", "6x4-A");
    expect(store.getClient()?.email).toBe("jane@example.com");
    expect(store.getChoice()).toBe("6x4-A");
    expect(store.wasSent("jane@example.com", "6x4-A")).toBe(true);
  });

  it("keeps working when storage is full or blocked", () => {
    const quota = new Error("full");
    quota.name = "QuotaExceededError";
    const broken: Storage = {
      getItem: () => { throw quota; },
      setItem: () => { throw quota; },
      removeItem: () => { throw quota; },
    };
    const store = createClientStore(broken);
    expect(() => store.setClient({ email: "jane@example.com" })).not.toThrow();
    expect(store.getClient()?.email).toBe("jane@example.com");
    expect(() => store.clearClient()).not.toThrow();
    expect(store.getClient()).toBeNull();
  });

  it("reads corrupt JSON as nothing", () => {
    const storage = memoryStorage();
    storage.data.set("selfy.templates.client", "{not json");
    storage.data.set("selfy.templates.choice", "[1,");
    storage.data.set("selfy.templates.sent", "oops");
    const store = createClientStore(storage);
    expect(store.getClient()).toBeNull();
    expect(store.getChoice()).toBeNull();
    expect(store.wasSent("a@x.com", "4x6-C")).toBe(false);
  });

  it("ignores stored data of the wrong shape", () => {
    const storage = memoryStorage();
    storage.data.set("selfy.templates.client", JSON.stringify({ email: 42 }));
    storage.data.set("selfy.templates.choice", JSON.stringify({ code: "x" }));
    const store = createClientStore(storage);
    expect(store.getClient()).toBeNull();
    expect(store.getChoice()).toBeNull();
  });
});

describe("browserStorage", () => {
  it("returns null outside a browser", () => {
    expect(browserStorage()).toBeNull();
  });
});

describe("isValidEmail", () => {
  it("accepts a normal address", () => {
    expect(isValidEmail("jane@example.co.uk")).toBe(true);
  });

  it.each(["jane@", "@x.com", "", "jane@example", "ja ne@example.com"])("rejects %j", (s) => {
    expect(isValidEmail(s)).toBe(false);
  });
});
