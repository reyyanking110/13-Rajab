import {
  DEFAULT_CALENDAR_SETTINGS,
  type HijriCalendarSettings,
  type HijriConventionId,
} from '../types/platform';
import { hijriMonthName } from '../types/platform';

export { hijriMonthName };

export const INTL_CALENDAR_MAP: Record<HijriConventionId, string> = {
  umalqura: 'islamic-umalqura',
  islamic: 'islamic',
  'islamic-civil': 'islamic-civil',
  'islamic-tbla': 'islamic-tbla',
};

export interface HijriDate {
  year: number;
  month: number;
  day: number;
}

export function gregorianToJdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const y2 = y + 4800 - a;
  const m2 = m + 12 * a - 3;
  return (
    d +
    Math.floor((153 * m2 + 2) / 5) +
    365 * y2 +
    Math.floor(y2 / 4) -
    Math.floor(y2 / 100) +
    Math.floor(y2 / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): { y: number; m: number; d: number } {
  let l = jdn + 68569;
  const n = Math.floor((4 * l) / 146097);
  l -= Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l + 1)) / 1461001);
  l = l - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l) / 2447);
  const d = l - Math.floor((2447 * j) / 80);
  l = Math.floor(j / 11);
  const m = j + 2 - 12 * l;
  const y = 100 * (n - 49) + i + l;
  return { y, m, d };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function jdnToIso(jdn: number): string {
  const { y, m, d } = jdnToGregorian(jdn);
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d &&
    y >= 1900 &&
    y <= 2200
  );
}

export function isoToLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function getFormatter(convention: HijriConventionId): Intl.DateTimeFormat {
  const cal = INTL_CALENDAR_MAP[convention] ?? INTL_CALENDAR_MAP.umalqura;
  let fmt = fmtCache.get(cal);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(`en-US-u-ca-${cal}`, {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    fmtCache.set(cal, fmt);
  }
  return fmt;
}

function jdnToHijri(jdn: number, convention: HijriConventionId): HijriDate | null {
  const { y, m, d } = jdnToGregorian(jdn);
  const ms = Date.UTC(y, m - 1, d, 12, 0, 0);
  try {
    const parts = getFormatter(convention).formatToParts(new Date(ms));
    let year = 0;
    let month = 0;
    let day = 0;
    for (const p of parts) {
      if (p.type === 'year') year = parseInt(p.value.replace(/\D/g, ''), 10) || 0;
      else if (p.type === 'month') month = parseInt(p.value.replace(/\D/g, ''), 10) || 0;
      else if (p.type === 'day') day = parseInt(p.value.replace(/\D/g, ''), 10) || 0;
    }
    if (!year || !month) return null;
    return { year, month, day };
  } catch {
    return null;
  }
}

const jdnKeyCache = new Map<string, number | null>();

/** Exact Gregorian start (as JDN) of a given Hijri date in the chosen convention (before offsets). */
export function hijriToJdnExact(
  hy: number,
  hm: number,
  hd: number,
  convention: HijriConventionId,
): number | null {
  const key = `${convention}:${hy}:${hm}:${hd}`;
  if (jdnKeyCache.has(key)) return jdnKeyCache.get(key) ?? null;

  // Approximate Julian Day Number of Islamic epoch 1 Muharram 1 AH ~ 1948440
  const approx = Math.round(
    1948440 + (hy - 1) * 10631 / 30 + (hm - 1) * 29.53059 + (hd - 1),
  );
  let found: number | null = null;
  for (let jdn = approx - 75; jdn <= approx + 75; jdn++) {
    const h = jdnToHijri(jdn, convention);
    if (h && h.year === hy && h.month === hm && h.day === hd) {
      found = jdn;
      break;
    }
  }
  jdnKeyCache.set(key, found);
  return found;
}

export function getTodayHijri(
  convention: HijriConventionId,
  today: Date = new Date(),
): HijriDate | null {
  const ms = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    12,
    0,
    0,
  );
  const fmt = getFormatter(convention);
  try {
    const parts = fmt.formatToParts(new Date(ms));
    const out: Partial<HijriDate> = {};
    for (const p of parts) {
      const n = parseInt(p.value.replace(/\D/g, ''), 10);
      if (p.type === 'year') out.year = n;
      if (p.type === 'month') out.month = n;
      if (p.type === 'day') out.day = n;
    }
    if (out.year && out.month && out.day) {
      return { year: out.year, month: out.month, day: out.day };
    }
  } catch {
    /* fall through */
  }
  return null;
}

export function normalizeCalendarSettings(raw: unknown): HijriCalendarSettings {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const conv: HijriConventionId =
    obj.convention === 'umalqura' ||
    obj.convention === 'islamic' ||
    obj.convention === 'islamic-civil' ||
    obj.convention === 'islamic-tbla'
      ? obj.convention
      : DEFAULT_CALENDAR_SETTINGS.convention;

  const rawOff = Number(obj.dayOffset ?? 0);
  const dayOffset = Number.isInteger(rawOff)
    ? Math.max(-2, Math.min(2, rawOff))
    : 0;

  const monthAdjustments: Record<string, number> = {};
  const rawAdj = (obj.monthAdjustments && typeof obj.monthAdjustments === 'object'
    ? obj.monthAdjustments
    : {}) as Record<string, unknown>;
  for (let m = 1; m <= 12; m++) {
    const k = String(m);
    const v = Number(rawAdj[k] ?? 0);
    if (Number.isInteger(v) && v !== 0) {
      monthAdjustments[k] = Math.max(-2, Math.min(2, v));
    }
  }

  const manualDates: Record<string, string> = {};
  const rawManual = (obj.manualDates && typeof obj.manualDates === 'object'
    ? obj.manualDates
    : {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(rawManual)) {
    if (typeof v === 'string' && isValidIsoDate(v)) manualDates[k] = v;
  }

  return { convention: conv, dayOffset, monthAdjustments, manualDates };
}

export interface ComputedOccurrence {
  hijriYear: number;
  hijriMonth: number;
  hijriDay: number;
  monthLabel: string;
  iso: string;
  dateLabel: string;
  shortDateLabel: string;
  isManual: boolean;
  isApproximate: true;
  sightingNote: string;
}

export const MOON_SIGHTING_NOTE =
  'Expected date — subject to local moon sighting';

const dateLongFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const dateShortFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function computeEventOccurrence(
  hijriMonth: number,
  hijriDay: number,
  targetHijriYear: number,
  settingsRaw?: Partial<HijriCalendarSettings> | null,
): ComputedOccurrence | null {
  const settings = normalizeCalendarSettings(settingsRaw);
  const manualKey = `${targetHijriYear}:${hijriMonth}:${hijriDay}`;
  let iso = '';
  let isManual = false;

  const manual = settings.manualDates[manualKey];
  if (manual && isValidIsoDate(manual)) {
    iso = manual;
    isManual = true;
  } else {
    let baseJdn = hijriToJdnExact(targetHijriYear, hijriMonth, hijriDay, settings.convention);
    if (baseJdn === null && hijriDay === 30) {
      baseJdn = hijriToJdnExact(targetHijriYear, hijriMonth, 29, settings.convention);
    }
    if (baseJdn === null) return null;
    const mAdj = settings.monthAdjustments[String(hijriMonth)] ?? 0;
    const jdn = baseJdn + settings.dayOffset + mAdj;
    iso = jdnToIso(jdn);
  }

  const localMidday = (() => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  })();

  const monthLabel = hijriMonthName(hijriMonth);
  return {
    hijriYear: targetHijriYear,
    hijriMonth,
    hijriDay,
    monthLabel,
    iso,
    dateLabel: `${hijriDay} ${monthLabel} ${targetHijriYear} AH · ${dateLongFmt.format(localMidday)}`,
    shortDateLabel: `${dateShortFmt.format(localMidday)}`,
    isManual,
    isApproximate: true,
    sightingNote: isManual ? 'Manually adjusted date for this year' : MOON_SIGHTING_NOTE,
  };
}

export interface UpcomingEventEntry<T = { id: string; slug: string; hijri_month: number; hijri_day: number; is_enabled: boolean }> {
  item: T;
  occurrence: ComputedOccurrence;
  daysUntil: number;
  isToday: boolean;
}

export function getUpcomingEvents<
  T extends { id: string; slug: string; hijri_month: number; hijri_day: number; is_enabled: boolean },
>(
  events: T[],
  settingsRaw?: Partial<HijriCalendarSettings> | null,
  options?: { today?: Date; limit?: number },
): UpcomingEventEntry<T>[] {
  const settings = normalizeCalendarSettings(settingsRaw);
  const today = options?.today ?? new Date();
  const todayMidnight = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    0,
    0,
    0,
    0,
  );
  const todayIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
  const todayH = getTodayHijri(settings.convention, today);
  const baseHijriYear =
    todayH?.year ?? new Date(today.getTime()).getUTCFullYear() - 579;

  const byEvent = new Map<string, UpcomingEventEntry<T>>();
  for (const ev of events) {
    if (ev.is_enabled === false) continue;
    for (const hy of [baseHijriYear - 1, baseHijriYear, baseHijriYear + 1]) {
      const occ = computeEventOccurrence(
        ev.hijri_month,
        ev.hijri_day,
        hy,
        settings,
      );
      if (!occ) continue;
      const dt = isoToLocalDate(occ.iso);
      if (dt.getTime() < todayMidnight.getTime()) continue;
      const daysUntil = Math.round(
        (dt.getTime() - todayMidnight.getTime()) / 86400000,
      );
      const prev = byEvent.get(ev.id);
      if (!prev || dt.getTime() < isoToLocalDate(prev.occurrence.iso).getTime()) {
        byEvent.set(ev.id, {
          item: ev,
          occurrence: occ,
          daysUntil,
          isToday: occ.iso === todayIso,
        });
      }
      break;
    }
  }

  const sorted = Array.from(byEvent.values()).sort((a, b) =>
    a.occurrence.iso.localeCompare(b.occurrence.iso) ||
    a.item.hijri_month - b.item.hijri_month,
  );
  return typeof options?.limit === 'number'
    ? sorted.slice(0, options.limit)
    : sorted;
}

export function formatNextExpectedDate(
  hijriMonth: number,
  hijriDay: number,
  settingsRaw?: Partial<HijriCalendarSettings> | null,
  today: Date = new Date(),
): ComputedOccurrence | null {
  const settings = normalizeCalendarSettings(settingsRaw);
  const todayIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
  const todayMid = isoToLocalDate(todayIso);
  const todayH = getTodayHijri(settings.convention, today);
  const baseYear = todayH?.year ?? 1448;
  const occ1 = computeEventOccurrence(hijriMonth, hijriDay, baseYear, settings);
  if (occ1 && isoToLocalDate(occ1.iso).getTime() >= todayMid.getTime()) return occ1;
  return computeEventOccurrence(hijriMonth, hijriDay, baseYear + 1, settings);
}
