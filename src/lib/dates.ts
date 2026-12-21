import { addDays, differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';
import type { ISODate } from '../domain/types';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Local calendar date of `d` as 'YYYY-MM-DD'.
 * Built from getFullYear/getMonth/getDate on purpose: `toISOString()` is UTC and
 * shifts the date between 00:00 and 05:00 in Pakistan (UTC+5).
 */
export function toLocalISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayLocalISO(now: Date = new Date()): ISODate {
  return toLocalISO(now);
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isISODate(value: string): boolean {
  // parseISO reads a date-only string as LOCAL midnight (unlike `new Date('YYYY-MM-DD')`, which is UTC).
  return ISO_DATE_RE.test(value) && isValid(parseISO(value)) && toLocalISO(parseISO(value)) === value;
}

export function addDaysISO(iso: ISODate, days: number): ISODate {
  return toLocalISO(addDays(parseISO(iso), days));
}

/** Whole calendar days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from));
}

/** Local calendar date on which a full ISO timestamp happened. */
export function localDateOf(timestamp: string): ISODate {
  return toLocalISO(new Date(timestamp));
}

/** '24 Dec' — the ledger-style short date used on stamps. */
export function formatShortDate(iso: ISODate): string {
  return format(parseISO(iso), 'd MMM');
}

/** A timestamp at a given local hour on a local date — used for seed data. */
export function atLocalHour(iso: ISODate, hour: number): string {
  const d = parseISO(iso);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}
