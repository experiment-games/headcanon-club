import { texts } from '../languages/texts';
import { pickRandom } from '../random';
import { tidyName } from '../text';

// Players write their own name. The names made here are for guests, and for players who want one that is made up.
// See "Names" in DESIGN.md for what can be in these lists.

/** Fits every name that is made here. */
export const MAXIMUM_NAME_LENGTH = 24;

export const FIRST_NAMES = texts.names.first.split(' ');
export const LAST_NAMES = texts.names.last.split(' ');

export function createRandomName(): string {
  return `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
}

/** What a player is called after writing this. Empty if there is nothing in it. */
export function tidyPlayerName(text: string): string {
  return tidyName(text, MAXIMUM_NAME_LENGTH);
}
