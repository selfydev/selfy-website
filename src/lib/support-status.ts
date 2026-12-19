/**
 * Whether the Selfy team is online for live chat.
 *
 * The platform owns the real answer (working hours and bank holidays), so the website and the
 * out-of-hours bot always agree. Until that endpoint exists, or whenever it cannot be reached
 * (offline, CORS, bad reply), the site works it out itself: Monday to Friday, 9am to 5pm UK time.
 */

export const SUPPORT_STATUS_URL = "https://app.selfy.photo/api/public/support-status";

export const SUPPORT_TIME_ZONE = "Europe/London";
const OPEN_HOUR = 9;
const CLOSE_HOUR = 17;
const FETCH_TIMEOUT_MS = 5000;

export interface SupportStatus {
  open: boolean;
  /** When the team is next online, or null while open or when unknown. */
  nextOpen: Date | null;
}

interface LondonParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 0 = Sunday ... 6 = Saturday. */
  weekday: number;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 24 * 60 * 60 * 1000;

const partsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: SUPPORT_TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  weekday: "short",
  hourCycle: "h23",
});

const londonParts = (date: Date): LondonParts => {
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    partsFormatter.formatToParts(date).find((p) => p.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    weekday: WEEKDAYS.indexOf(get("weekday")),
  };
};

/** A London calendar day as a whole-day number, so days can be compared and counted. */
const dayNumber = (p: Pick<LondonParts, "year" | "month" | "day">) => Date.UTC(p.year, p.month - 1, p.day) / DAY_MS;

/** The instant at which London's clock reads the given day and hour, found through Intl alone. */
const londonInstant = (day: number, hour: number): Date => {
  const target = day * DAY_MS + hour * 60 * 60 * 1000;
  let guess = target;
  for (let i = 0; i < 2; i += 1) {
    const p = londonParts(new Date(guess));
    const shown = dayNumber(p) * DAY_MS + (p.hour * 60 + p.minute) * 60 * 1000;
    guess += target - shown;
  }
  return new Date(guess);
};

const isWorkday = (weekday: number) => weekday >= 1 && weekday <= 5;

export const localSupportStatus = (now: Date): SupportStatus => {
  const p = londonParts(now);
  const minutes = p.hour * 60 + p.minute;
  const inHours = minutes >= OPEN_HOUR * 60 && minutes < CLOSE_HOUR * 60;
  if (isWorkday(p.weekday) && inHours) return { open: true, nextOpen: null };

  const today = dayNumber(p);
  const startOffset = isWorkday(p.weekday) && minutes < OPEN_HOUR * 60 ? 0 : 1;
  for (let offset = startOffset; offset <= 7; offset += 1) {
    if (isWorkday((p.weekday + offset) % 7)) {
      return { open: false, nextOpen: londonInstant(today + offset, OPEN_HOUR) };
    }
  }
  return { open: false, nextOpen: null };
};

const timeLabel = (p: LondonParts) => {
  const hour12 = p.hour % 12 === 0 ? 12 : p.hour % 12;
  const suffix = p.hour < 12 ? "am" : "pm";
  const mins = p.minute === 0 ? "" : `:${String(p.minute).padStart(2, "0")}`;
  return `${hour12}${mins}${suffix}`;
};

const weekdayName = new Intl.DateTimeFormat("en-GB", { timeZone: SUPPORT_TIME_ZONE, weekday: "long" });
const longDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: SUPPORT_TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** "today 9am", "tomorrow 9am", "Monday 9am" or, a week or more away, "Monday 4 January 9am". */
export const awayLabel = (nextOpen: Date, now: Date): string => {
  const next = londonParts(nextOpen);
  const days = dayNumber(next) - dayNumber(londonParts(now));
  const time = timeLabel(next);
  if (days <= 0) return `today ${time}`;
  if (days === 1) return `tomorrow ${time}`;
  if (days < 7) return `${weekdayName.format(nextOpen)} ${time}`;
  return `${longDate.format(nextOpen).replace(",", "")} ${time}`;
};

/** Checks the platform's reply; anything unexpected returns null so the caller falls back. */
export const parseSupportStatus = (body: unknown): SupportStatus | null => {
  if (typeof body !== "object" || body === null) return null;
  const { open, nextOpen } = body as { open?: unknown; nextOpen?: unknown };
  if (typeof open !== "boolean") return null;
  if (nextOpen === null || nextOpen === undefined) return { open, nextOpen: null };
  if (typeof nextOpen !== "string") return null;
  const date = new Date(nextOpen);
  if (Number.isNaN(date.getTime())) return null;
  return { open, nextOpen: date };
};

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

/** Asks the platform, and quietly uses the local hours if that fails for any reason. */
export const fetchSupportStatus = async (
  now: Date = new Date(),
  fetcher: Fetcher = (url, init) => fetch(url, init),
): Promise<SupportStatus> => {
  const controller = typeof AbortController === "undefined" ? null : new AbortController();
  const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
  try {
    const res = await fetcher(SUPPORT_STATUS_URL, {
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller?.signal,
    });
    if (!res.ok) return localSupportStatus(now);
    return parseSupportStatus(await res.json()) ?? localSupportStatus(now);
  } catch {
    // Not live yet, offline or blocked: the local hours are the agreed fallback.
    return localSupportStatus(now);
  } finally {
    if (timer) clearTimeout(timer);
  }
};
