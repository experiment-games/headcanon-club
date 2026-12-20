import { findRegion, type Region } from './timeZones';

/** The months of winter, numbered from 0 like those of a date. Around the equator, there is none. */
const WINTER_MONTHS: Record<Region, number[]> = {
  north: [11, 0, 1],
  tropics: [],
  south: [5, 6, 7],
};

/** Whether it is winter on a day in a time zone, such as Europe/Amsterdam. */
export function isWinter(date: Date, timeZone: string): boolean {
  return WINTER_MONTHS[findRegion(timeZone)].includes(date.getMonth());
}

function getOwnTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
}

/** Decided once, so that the snow doesn't come or go by itself in front of the player. */
const isWinterOutside = isWinter(new Date(), getOwnTimeZone());

/** Whether there is snow in the game. Developers can change it too, to see both. */
export const season = { isWinter: isWinterOutside };

/** Has snow or not, or null to follow the season where the player is. */
export type SnowChoice = boolean | null;

/** What to remember of a choice. One that is the same as the season follows it from then on. */
export function simplifySnowChoice(hasSnow: SnowChoice): SnowChoice {
  return hasSnow === isWinterOutside ? null : hasSnow;
}

export function chooseSnow(hasSnow: SnowChoice): void {
  season.isWinter = hasSnow ?? isWinterOutside;
}
