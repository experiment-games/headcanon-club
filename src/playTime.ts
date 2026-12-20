// How long the child plays each day and with what, and how long they may. It is only for their parents, and never leaves the
// device. What the child says is not a part of it.

const STORAGE_KEY = 'headcanon-club.playTime.v1';

/** What the child does outside of activities, next to the ids of those. */
export const BUILDING = 'building';
export const LOOKING_AROUND = 'around';

/** In minutes a day, or null for no limit. */
export type Limit = number | null;

export const LIMIT_OPTIONS: Limit[] = [null, 15, 30, 45, 60, 90, 120, 180];

export interface Limits {
  schoolDay: Limit;
  /** Saturday and Sunday. */
  weekend: Limit;
}

interface Day {
  /** Such as 2026-12-20, on the calendar of the device. */
  date: string;
  /** What a parent gave on top of the limit, only for this day. */
  extraMinutes: number;
  /** In seconds, by what the child did. */
  played: Record<string, number>;
}

interface PlayTimeSave {
  version: 1;
  limits: Limits;
  days: Day[];
}

/** Older days are forgotten. */
const KEPT_DAYS = 14;

const WEEK = 7;
const SECONDS_BETWEEN_SAVES = 10;

/** The child hears how long they still have when this many minutes are left. */
const WARNINGS = [10, 2];

let limits: Limits = { schoolDay: null, weekend: null };
let days: Day[] = [];
let unsavedSeconds = 0;

function getDateKey(date: Date): string {
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()];

  return parts.map((part) => String(part).padStart(2, '0')).join('-');
}

function findDay(date: Date): Day | undefined {
  const key = getDateKey(date);

  return days.find((day) => day.date === key);
}

function startDay(date: Date): Day {
  const day: Day = { date: getDateKey(date), extraMinutes: 0, played: {} };
  days = [...days, day].slice(-KEPT_DAYS);

  return day;
}

export function savePlayTime(): void {
  const save: PlayTimeSave = { version: 1, limits, days };
  unsavedSeconds = 0;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Storage can be full or blocked. The time then only counts until the page closes.
  }
}

function isAmount(value: unknown): value is number {
  return Number.isFinite(value) && Number(value) >= 0;
}

function isDay(day: Day | null): day is Day {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(String(day?.date)) &&
    isAmount(day?.extraMinutes) &&
    Object.values(day.played ?? { none: null }).every(isAmount)
  );
}

function restoreLimit(limit: Limit | undefined): Limit {
  return LIMIT_OPTIONS.find((option) => option === limit) ?? null;
}

/** Reads what was saved, or starts without any limits. */
export function restorePlayTime(): void {
  let save: PlayTimeSave | null = null;

  try {
    save = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as PlayTimeSave | null;
  } catch {
    // What was saved is damaged, or storage is blocked.
  }

  const usableSave = save?.version === 1 ? save : null;
  limits = {
    schoolDay: restoreLimit(usableSave?.limits?.schoolDay),
    weekend: restoreLimit(usableSave?.limits?.weekend),
  };
  days = Array.isArray(usableSave?.days) ? usableSave.days.filter(isDay).slice(-KEPT_DAYS) : [];
  unsavedSeconds = 0;
}

export function getLimits(): Limits {
  return limits;
}

export function setLimits(newLimits: Limits): void {
  limits = newLimits;
  savePlayTime();
}

/** Adds to the time of today. It is saved now and then. */
export function countPlayTime(seconds: number, doing: string, now = new Date()): void {
  const { played } = findDay(now) ?? startDay(now);
  played[doing] = (played[doing] ?? 0) + seconds;
  unsavedSeconds += seconds;

  if (unsavedSeconds >= SECONDS_BETWEEN_SAVES) {
    savePlayTime();
  }
}

/** How long the child played on a day, in seconds. */
export function getPlayedSeconds(date = new Date()): number {
  return Object.values(findDay(date)?.played ?? {}).reduce((sum, seconds) => sum + seconds, 0);
}

/** How long the child can still play today. Below 0 for someone who finishes something, and null without a limit. */
export function getSecondsLeft(now = new Date()): number | null {
  const isWeekend = [0, 6].includes(now.getDay());
  const limit = isWeekend ? limits.weekend : limits.schoolDay;

  return limit === null ? null : (limit + (findDay(now)?.extraMinutes ?? 0)) * 60 - getPlayedSeconds(now);
}

/** Lets the child play longer today. They always get all of it, also if they were far over their time. */
export function giveExtraTime(minutes: number, now = new Date()): void {
  const secondsOver = Math.max(0, -(getSecondsLeft(now) ?? 0));
  const day = findDay(now) ?? startDay(now);
  day.extraMinutes += minutes + Math.ceil(secondsOver / 60);
  savePlayTime();
}

/**
 * The warning that the child should have had by now, as the number of minutes that it is about. Null if there is still
 * enough time.
 */
export function findWarning(secondsLeft: number | null): number | null {
  return secondsLeft === null ? null : (WARNINGS.filter((minutes) => secondsLeft <= minutes * 60).at(-1) ?? null);
}

function listWeekDates(now: Date): Date[] {
  return Array.from(
    { length: WEEK },
    (_date, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (WEEK - 1 - i)),
  );
}

/** The last seven days, with today at the end. */
export function listWeek(now = new Date()): { date: Date; seconds: number }[] {
  return listWeekDates(now).map((date) => ({ date, seconds: getPlayedSeconds(date) }));
}

/** What the child did in those days, with what took longest first. */
export function listDoings(now = new Date()): { doing: string; seconds: number }[] {
  const totals = new Map<string, number>();

  for (const [doing, seconds] of listWeekDates(now).flatMap((date) => Object.entries(findDay(date)?.played ?? {}))) {
    totals.set(doing, (totals.get(doing) ?? 0) + seconds);
  }

  return [...totals]
    .map(([doing, seconds]) => ({ doing, seconds }))
    .sort((first, second) => second.seconds - first.seconds);
}
