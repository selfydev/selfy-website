/**
 * PROTOTYPE pricing.
 * Roller banners: Solopress Pull Up Roller Banners, 300gsm Grey Block Polymer, quantity 1,
 * read 4 Dec 2026. Ex VAT, mainland UK delivery included.
 * Vinyl: placeholder supplier prices from public UK trade rates. Check before launch.
 */

export type BackdropType = "roller" | "vinyl";

export interface Size {
  /** Feet. */
  readonly w: number;
  readonly h: number;
}

export interface TypeInfo {
  readonly name: string;
  readonly blurb: string;
  readonly presets: readonly Size[];
  /** Null when the type only comes in fixed sizes. */
  readonly custom: { readonly min: Size; readonly max: Size } | null;
}

export const MM_PER_FT = 304.8;
/** Exact feet, so cm labels round-trip to the supplier size. Display rounds. */
const ft = (mm: number) => mm / MM_PER_FT;

/** A supplier service level: working days from order to delivery, and its price ex VAT. */
export interface Tier {
  readonly days: number;
  readonly price: number;
}

interface RollerRow {
  readonly mm: { readonly w: number; readonly h: number };
  /** Slowest and cheapest first. */
  readonly tiers: readonly Tier[];
}

const ROLLER: readonly RollerRow[] = [
  { mm: { w: 800, h: 2000 }, tiers: [{ days: 4, price: 29.99 }, { days: 2, price: 31.49 }, { days: 1, price: 33.06 }] },
  { mm: { w: 850, h: 2000 }, tiers: [{ days: 4, price: 33.06 }, { days: 2, price: 34.71 }, { days: 1, price: 36.45 }] },
  { mm: { w: 1000, h: 2000 }, tiers: [{ days: 4, price: 52.38 }, { days: 2, price: 54.11 }, { days: 1, price: 58.34 }] },
  { mm: { w: 1200, h: 2000 }, tiers: [{ days: 4, price: 75.83 }, { days: 2, price: 81.12 }, { days: 1, price: 84.34 }] },
  { mm: { w: 1500, h: 2000 }, tiers: [{ days: 8, price: 97.32 }, { days: 2, price: 102.7 }, { days: 1, price: 107.28 }] },
  { mm: { w: 2000, h: 2000 }, tiers: [{ days: 4, price: 292.05 }, { days: 2, price: 307.0 }, { days: 1, price: 321.93 }] },
  { mm: { w: 2000, h: 3000 }, tiers: [{ days: 4, price: 307.87 }, { days: 2, price: 323.23 }, { days: 1, price: 339.76 }] },
];

export const TYPES: Readonly<Record<BackdropType, TypeInfo>> = {
  roller: {
    name: "Roller banner",
    blurb: "Pulls up from a base in a minute. Our most popular.",
    presets: ROLLER.map((r) => ({ w: ft(r.mm.w), h: ft(r.mm.h) })),
    custom: null,
  },
  vinyl: {
    name: "Vinyl banner",
    blurb: "Hangs from a stand or a wall by its eyelets. Any size.",
    presets: [
      { w: 6, h: 3 },
      { w: 8, h: 4 },
      { w: 8, h: 8 },
      { w: 10, h: 8 },
    ],
    // 16 ft keeps the template inside the PDF page limit (5080 mm).
    custom: { min: { w: 2, h: 2 }, max: { w: 16, h: 10 } },
  },
};

const nearestRoller = (size: Size): RollerRow =>
  ROLLER.reduce((best, row) => {
    const d = (r: RollerRow) => Math.abs(ft(r.mm.w) - size.w) + Math.abs(ft(r.mm.h) - size.h);
    return d(row) < d(best) ? row : best;
  });

/** Exact print size in mm: the supplier's size for roller banners, feet converted for the rest. */
export function sizeMm(type: BackdropType, size: Size): { w: number; h: number } {
  if (type === "roller") return { ...nearestRoller(size).mm };
  return { w: Math.round(size.w * MM_PER_FT), h: Math.round(size.h * MM_PER_FT) };
}

const SQM_PER_SQFT = 0.092903;
/** PLACEHOLDER vinyl rates, ex VAT, including standard delivery. */
const VINYL_RATE = { perSqm: 14, hardware: 45, minimum: 35 } as const;
/** PLACEHOLDER vinyl speed uplifts, modelled on the roller banner gaps. */
const SPEED = [
  { days: 5, factor: 1 },
  { days: 2, factor: 1.06 },
  { days: 1, factor: 1.12 },
] as const;

export function tiersFor(type: BackdropType, size: Size): readonly Tier[] {
  if (type === "roller") return nearestRoller(size).tiers;
  const rate = VINYL_RATE;
  const base = Math.max(rate.minimum, size.w * size.h * SQM_PER_SQFT * rate.perSqm + rate.hardware) + 15;
  return SPEED.map((s) => ({ days: s.days, price: base * s.factor }));
}

/** Weekdays strictly between today and the event: the days the printer has to deliver by the day before. */
export function workingDaysUntil(isoDate: string, today = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  const event = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  let day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  if (event <= day) return -1;
  let count = 0;
  for (day += 86_400_000; day < event; day += 86_400_000) {
    const weekday = new Date(day).getUTCDay();
    if (weekday !== 0 && weekday !== 6) count += 1;
  }
  return count;
}

/** The first event date the fastest service can still make, as YYYY-MM-DD. */
export function earliestEventDate(tiers: readonly Tier[], today = new Date()): string {
  const fastest = Math.min(...tiers.map((t) => t.days));
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  for (let i = 1; i < 60; i += 1) {
    day.setDate(day.getDate() + 1);
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    if ((workingDaysUntil(iso, today) ?? -1) >= fastest) return iso;
  }
  return "";
}

export type DeliveryKind = "standard" | "express" | "nextDay" | "tooSoon" | "noDate";

export interface Delivery {
  readonly kind: DeliveryKind;
  readonly label: string;
  readonly note: string;
  readonly tier: Tier | null;
}

/** The cheapest service level that still arrives the working day before the event. */
export function deliveryFor(tiers: readonly Tier[], workingDays: number | null): Delivery {
  if (workingDays === null) {
    return { kind: "noDate", label: "Add your event date", note: "The price depends on how soon your event is.", tier: tiers[0] };
  }
  const tier = tiers.find((t) => t.days <= workingDays) ?? null;
  if (!tier) {
    return { kind: "tooSoon", label: "Too soon to print online", note: "Call us and we'll see what we can do.", tier: null };
  }
  if (tier === tiers[0]) {
    return { kind: "standard", label: "Standard printing", note: "Plenty of time. Delivered free before your event.", tier };
  }
  if (tier.days >= 2) {
    return { kind: "express", label: "Express printing", note: "Your event is close, so it needs the 2 day service.", tier };
  }
  return { kind: "nextDay", label: "Next day printing", note: "Send your artwork today and it arrives the working day before your event.", tier };
}

/** Selfy is not VAT registered, so supplier VAT is a cost. */
const VAT = 0.2;
/**
 * Selfy's markup, agreed 4 Dec 2026: a flat handling fee (artwork checks, ordering, admin)
 * plus a percentage for risk. Applied to the supplier price including VAT.
 */
const MARKUP = { flat: 35, rate: 0.25 } as const;
/** Selfy's own rush fee, on top of the supplier's faster tier. */
const RUSH_FEE: Readonly<Partial<Record<DeliveryKind, number>>> = { express: 30, nextDay: 60 };
/** Upper end of the guide, for price changes and artwork checks. */
const SPREAD = 1.1;

const roundTo5 = (n: number) => Math.round(n / 5) * 5;

export interface Estimate {
  readonly low: number;
  readonly high: number;
}

export function estimate(delivery: Delivery): Estimate | null {
  if (!delivery.tier) return null;
  const cost = delivery.tier.price * (1 + VAT);
  const total = cost * (1 + MARKUP.rate) + MARKUP.flat + (RUSH_FEE[delivery.kind] ?? 0);
  return { low: roundTo5(total), high: roundTo5(total * SPREAD) };
}

export const formatFt = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} ft`;
export const formatCm = (n: number) => `${Math.round((n * MM_PER_FT) / 10)} cm`;
