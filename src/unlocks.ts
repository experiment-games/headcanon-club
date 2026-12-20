import { type Garment, isGarment, WARDROBE } from './clothing/wardrobe';
import { CATALOGUE, isScenery } from './furniture/catalogue';
import type { FurnitureDefinition } from './furniture/definition';
import { isItemInClub, isThingInClub } from './themeChoices';
import { THING_IDS, type ThingId } from './things';

export interface WalletSave {
  coins: number;
  /** Keys in the furniture catalogue and the wardrobe, and the things that were picked up. */
  unlocked: string[];
}

/** What players can have: furniture to place, or clothing to wear. */
export type Item = FurnitureDefinition | Garment;

// Read the rules on coins in CONVENTIONS.md before adding a way to earn or spend them.
const wallet = { coins: 0, unlocked: new Set<string>() };

function listPriced(): Item[] {
  return [...Object.values(CATALOGUE), ...Object.values(WARDROBE)].filter(
    ({ unlockPrice }) => unlockPrice !== undefined,
  );
}

/** Everything in the club that can be unlocked, cheapest first. */
export function listUnlockables(): Item[] {
  return listPriced()
    .filter(isItemInClub)
    .sort((first, second) => getUnlockPrice(first) - getUnlockPrice(second));
}

export function getUnlockPrice({ unlockPrice = 0 }: Item): number {
  return unlockPrice;
}

export function getCoins(): number {
  return wallet.coins;
}

export function earnCoin(): void {
  wallet.coins++;
}

function hasToBeFound({ foundAt }: Item): boolean {
  return foundAt !== undefined;
}

function listFindable(): Item[] {
  return [...Object.values(CATALOGUE), ...Object.values(WARDROBE)].filter(hasToBeFound);
}

/** Everything on the treasure maps in the order in which it is found, with the clothing spread between the furniture. */
export function listTreasures(): Item[] {
  const treasures = listFindable().filter(({ foundAt }) => foundAt === 'treasure');
  const kinds = [treasures.filter((item) => !isGarment(item)), treasures.filter(isGarment)];

  return kinds
    .flatMap((items) => items.map((item, i) => ({ item, place: (i + 0.5) / items.length })))
    .sort((first, second) => first.place - second.place)
    .map(({ item }) => item);
}

/**
 * What the next treasure map leads to. Everyone finds the same things in the same order, so nobody can be lucky or
 * unlucky. Null if the player has all of them.
 */
export function findNextTreasure(): Item | null {
  return listTreasures().find((item) => !isUnlocked(item)) ?? null;
}

/** Whether the player can place or wear this item, as often as they like. */
export function isUnlocked(item: Item): boolean {
  const isForPlayers = isGarment(item) || !isScenery(item);
  const isFree = item.unlockPrice === undefined && isForPlayers && !hasToBeFound(item);

  return isItemInClub(item) && (isFree || wallet.unlocked.has(item.id));
}

export function canUnlock(item: Item): boolean {
  const hasPrice = item.unlockPrice !== undefined;

  return hasPrice && !isUnlocked(item) && wallet.coins >= getUnlockPrice(item);
}

/** Pays for an item, which then stays unlocked forever. Returns false if it can't be unlocked. */
export function unlock(item: Item): boolean {
  if (!canUnlock(item)) {
    return false;
  }

  wallet.coins -= getUnlockPrice(item);
  wallet.unlocked.add(item.id);

  return true;
}

/** Lets the player use something from now on that they found somewhere in the club, to wear or to place. */
export function pickUp(item: Item): void {
  if (hasToBeFound(item)) {
    wallet.unlocked.add(item.id);
  }
}

export function hasThing(thing: ThingId): boolean {
  return isThingInClub(thing) && wallet.unlocked.has(thing);
}

/** Lets the player use a thing from now on. All of them are free, and everyone can take one at any time. */
export function pickUpThing(thing: ThingId): void {
  wallet.unlocked.add(thing);
}

export function createWalletSave(): WalletSave {
  return { coins: wallet.coins, unlocked: [...wallet.unlocked] };
}

export function isUsableWallet(saved: WalletSave | undefined): saved is WalletSave {
  return Number.isSafeInteger(saved?.coins) && saved!.coins >= 0 && Array.isArray(saved!.unlocked);
}

/** Restores the coins and unlocked items, also those that aren't in the club now, or starts without any. */
export function restoreWallet(saved?: WalletSave): void {
  const items = [...listPriced(), ...listFindable()];
  const knownIds: string[] = [...items.map(({ id }) => id), ...THING_IDS];
  wallet.coins = saved?.coins ?? 0;
  wallet.unlocked = new Set(saved?.unlocked.filter((id) => knownIds.includes(id)));
}
