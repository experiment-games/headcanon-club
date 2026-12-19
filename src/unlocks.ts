import { CATALOGUE, isScenery } from './furniture/catalogue';
import type { FurnitureDefinition } from './furniture/definition';

export interface WalletSave {
  coins: number;
  /** Keys in the furniture catalogue. */
  unlocked: string[];
}

// Read the rules on coins in CONVENTIONS.md before adding a way to earn or spend them.
const wallet = { coins: 0, unlocked: new Set<string>() };

/** Everything that can be unlocked, cheapest first. */
export function listUnlockables(): FurnitureDefinition[] {
  return Object.values(CATALOGUE)
    .filter(({ unlockPrice }) => unlockPrice !== undefined)
    .sort((first, second) => getUnlockPrice(first) - getUnlockPrice(second));
}

export function getUnlockPrice({ unlockPrice = 0 }: FurnitureDefinition): number {
  return unlockPrice;
}

export function getCoins(): number {
  return wallet.coins;
}

export function earnCoin(): void {
  wallet.coins++;
}

/** Whether the player can place this item, as often as they like. */
export function isUnlocked(definition: FurnitureDefinition): boolean {
  const isFree = definition.unlockPrice === undefined && !isScenery(definition);

  return isFree || wallet.unlocked.has(definition.id);
}

export function canUnlock(definition: FurnitureDefinition): boolean {
  const hasPrice = definition.unlockPrice !== undefined;

  return hasPrice && !isUnlocked(definition) && wallet.coins >= getUnlockPrice(definition);
}

/** Pays for an item, which then stays unlocked forever. Returns false if it can't be unlocked. */
export function unlock(definition: FurnitureDefinition): boolean {
  if (!canUnlock(definition)) {
    return false;
  }

  wallet.coins -= getUnlockPrice(definition);
  wallet.unlocked.add(definition.id);

  return true;
}

export function createWalletSave(): WalletSave {
  return { coins: wallet.coins, unlocked: [...wallet.unlocked] };
}

export function isUsableWallet(saved: WalletSave | undefined): saved is WalletSave {
  return Number.isSafeInteger(saved?.coins) && saved!.coins >= 0 && Array.isArray(saved!.unlocked);
}

/** Restores the coins and unlocked items, or starts without any. */
export function restoreWallet(saved?: WalletSave): void {
  const unlockableIds = listUnlockables().map(({ id }) => id);
  wallet.coins = saved?.coins ?? 0;
  wallet.unlocked = new Set(saved?.unlocked.filter((id) => unlockableIds.includes(id)));
}
