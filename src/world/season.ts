/** December, January and February, numbered from 0 like those of a date. */
const WINTER_MONTHS = [11, 0, 1];

/** Whether it is winter in the northern hemisphere. It is the same for everyone, wherever they are. */
export function isWinter(date: Date): boolean {
  return WINTER_MONTHS.includes(date.getUTCMonth());
}

/** Decided once, so that the snow doesn't come or go in front of the player. Only developers can change it. */
export const season = { isWinter: isWinter(new Date()) };
