/**
 * PROTOTYPE pricing.
 * Roller banners: Solopress Pull Up Roller Banners, 300gsm Grey Block Polymer, quantity 1,
 * read 4 Dec 2026. Ex VAT, mainland UK delivery included.
 * Vinyl: no set supplier. A general rate from UK trade printers (Banner World, Print In The Bag,
 * Dec 2026): about £35 for 6 x 3 ft and £47 to £61 for 8 x 4 ft, ex VAT. Check before launch.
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
  /** The printer's order cutoff, UK time (24 hour clock). Orders after it start the next working day. */
  readonly cutoffHour: number;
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
    // Solopress mainland UK next day cutoff.
    cutoffHour: 14,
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
    // Trade printers vary from 10am to 2pm. Midday is a safe middle until we pick one.
    cutoffHour: 12,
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
/** General vinyl banner rate, ex VAT: set-up, print with hems and eyelets, and mainland UK delivery. */
const VINYL_RATE = { base: 20, perSqm: 13, delivery: 10 } as const;
/** General speed uplifts across trade printers: 3 day about +25%, next day about +50%. */
const SPEED = [
  { days: 5, factor: 1 },
  { days: 3, factor: 1.25 },
  { days: 1, factor: 1.5 },
] as const;

export function tiersFor(type: BackdropType, size: Size): readonly Tier[] {
  if (type === "roller") return nearestRoller(size).tiers;
  const { base, perSqm, delivery } = VINYL_RATE;
  const price = base + size.w * size.h * SQM_PER_SQFT * perSqm + delivery;
  return SPEED.map((s) => ({ days: s.days, price: price * s.factor }));
}

/** England and Wales bank holidays, from gov.uk/bank-holidays.json (read 4 Dec 2026). Extend each year. */
const BANK_HOLIDAYS: ReadonlySet<string> = new Set([
  "2026-12-25", "2026-12-28",
  "2027-01-01", "2027-03-26", "2027-03-29", "2027-05-03", "2027-05-31", "2027-08-30", "2027-12-27", "2027-12-28",
  "2028-01-03", "2028-04-14", "2028-04-17", "2028-05-01", "2028-05-29", "2028-08-28", "2028-12-25", "2028-12-26",
  "2029-01-01", "2029-03-30", "2029-04-02", "2029-05-07", "2029-05-28", "2029-08-27", "2029-12-25", "2029-12-26",
]);

const DAY_MS = 86_400_000;
/** A UTC midnight timestamp as YYYY-MM-DD. */
const isoOf = (day: number) => new Date(day).toISOString().slice(0, 10);

function isWorkingDay(day: number): boolean {
  const weekday = new Date(day).getUTCDay();
  return weekday !== 0 && weekday !== 6 && !BANK_HOLIDAYS.has(isoOf(day));
}

const UK_CLOCK = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Today's UK date (as UTC midnight) and the UK hour, whatever the visitor's time zone. */
function ukNow(now: Date): { day: number; hour: number } {
  const p = Object.fromEntries(UK_CLOCK.formatToParts(now).map((x) => [x.type, x.value]));
  return { day: Date.UTC(+p.year, +p.month - 1, +p.day), hour: +p.hour + +p.minute / 60 };
}

/**
 * Working days the printer has to deliver by the working day before the event.
 * Weekends and bank holidays don't count. If today is not a working day, or the order misses the
 * printer's cutoff, the order starts the next working day and one day is lost.
 * Returns -1 for today or a past date, null for an invalid date.
 */
export function workingDaysUntil(isoDate: string, now = new Date(), cutoffHour = 24): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  const event = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const { day: today, hour } = ukNow(now);
  if (event <= today) return -1;
  let count = 0;
  for (let day = today + DAY_MS; day < event; day += DAY_MS) {
    if (isWorkingDay(day)) count += 1;
  }
  const ordersToday = isWorkingDay(today) && hour < cutoffHour;
  return ordersToday ? count : Math.max(0, count - 1);
}

/** The first event date the fastest service can still make, as YYYY-MM-DD. */
export function earliestEventDate(tiers: readonly Tier[], now = new Date(), cutoffHour = 24): string {
  const fastest = Math.min(...tiers.map((t) => t.days));
  const { day: today } = ukNow(now);
  for (let i = 1; i < 60; i += 1) {
    const iso = isoOf(today + i * DAY_MS);
    if ((workingDaysUntil(iso, now, cutoffHour) ?? -1) >= fastest) return iso;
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
    return { kind: "express", label: "Express printing", note: "Your event is close, so it needs faster printing.", tier };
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
