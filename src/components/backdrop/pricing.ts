/**
 * PROTOTYPE pricing. Every number here is a placeholder from public UK trade prices
 * (Dec 2026, ex VAT) and must be checked against the supplier before launch.
 */

export type BackdropType = "roller" | "fabric" | "vinyl";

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
const ft = (mm: number) => Math.round((mm / MM_PER_FT) * 10) / 10;

/** Roller banner cassettes come in fixed widths, all 2000 mm tall. Price ex VAT. */
const ROLLER: ReadonlyArray<readonly [number, number]> = [
  [850, 45],
  [1000, 60],
  [1200, 110],
  [1500, 170],
  [2000, 260],
];

export const TYPES: Readonly<Record<BackdropType, TypeInfo>> = {
  roller: {
    name: "Roller banner",
    blurb: "Pulls up from a base in a minute. Our most popular.",
    presets: ROLLER.map(([mm]) => ({ w: ft(mm), h: ft(2000) })),
    custom: null,
  },
  fabric: {
    name: "Fabric wall",
    blurb: "Stretch fabric on a frame. No creases, no glare on camera.",
    presets: [
      { w: 5, h: 7 },
      { w: 6, h: 7 },
      { w: 8, h: 7.5 },
      { w: 8, h: 8 },
      { w: 10, h: 8 },
    ],
    custom: { min: { w: 3, h: 5 }, max: { w: 12, h: 9 } },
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
    custom: { min: { w: 2, h: 2 }, max: { w: 20, h: 10 } },
  },
};

const SQM_PER_SQFT = 0.092903;
const FABRIC = { perSqm: 30, frame: 80, minimum: 120 };
const VINYL = { perSqm: 14, stand: 45, minimum: 35 };

/** Print and hardware cost, ex VAT. */
export function printCost(type: BackdropType, size: Size): number {
  if (type === "roller") {
    const nearest = ROLLER.reduce((best, row) => (Math.abs(ft(row[0]) - size.w) < Math.abs(ft(best[0]) - size.w) ? row : best));
    return nearest[1];
  }
  const sqm = size.w * size.h * SQM_PER_SQFT;
  const rate = type === "fabric" ? FABRIC : VINYL;
  const extra = type === "fabric" ? FABRIC.frame : VINYL.stand;
  return Math.max(rate.minimum, sqm * rate.perSqm + extra);
}

export interface Delivery {
  readonly kind: "standard" | "rush48" | "rush24" | "tooSoon" | "noDate";
  readonly label: string;
  readonly note: string;
  /** Ex VAT. */
  readonly cost: number;
}

/** Days from today to the event, by calendar date. */
export function daysUntil(isoDate: string, today = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  const event = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((event - now) / 86_400_000);
}

export function deliveryFor(days: number | null): Delivery {
  if (days === null) return { kind: "noDate", label: "Add your event date", note: "Delivery depends on how soon your event is.", cost: 15 };
  if (days >= 5) return { kind: "standard", label: "Standard delivery", note: `Your event is in ${days} days. Plenty of time.`, cost: 15 };
  if (days >= 3) return { kind: "standard", label: "Standard delivery", note: `Your event is in ${days} days. Tight, but fine if you order today.`, cost: 15 };
  if (days === 2) return { kind: "rush48", label: "48 hour rush", note: "Your event is in 2 days, so it needs rush printing and delivery.", cost: 115 };
  if (days === 1) return { kind: "rush24", label: "24 hour rush", note: "Your event is tomorrow, so it needs same-day printing and next-day delivery.", cost: 165 };
  return { kind: "tooSoon", label: "Too soon to print", note: "Call us and we'll see what we can do.", cost: 0 };
}

/** Selfy is not VAT registered, so supplier VAT is a cost. */
const VAT = 0.2;
/** PLACEHOLDER: Selfy's margin on backdrops. */
const MARKUP = 0.35;
const SPREAD = { low: 0.9, high: 1.15 };

const roundTo5 = (n: number) => Math.round(n / 5) * 5;

export interface Estimate {
  readonly low: number;
  readonly high: number;
}

export function estimate(type: BackdropType, size: Size, delivery: Delivery): Estimate | null {
  if (delivery.kind === "tooSoon") return null;
  const cost = (printCost(type, size) + delivery.cost) * (1 + VAT) * (1 + MARKUP);
  return { low: roundTo5(cost * SPREAD.low), high: roundTo5(cost * SPREAD.high) };
}

export const formatFt = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} ft`;
export const formatCm = (n: number) => `${Math.round((n * MM_PER_FT) / 10)} cm`;
