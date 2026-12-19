import { beforeEach, describe, expect, it } from 'vitest';
import { WARDROBE } from './clothing/wardrobe';
import { CATALOGUE, isScenery } from './furniture/catalogue';
import { JOB_DEFINITIONS } from './play/jobs/jobList';
import { getStationTypes } from './play/jobs/stations';
import {
  canUnlock,
  createWalletSave,
  earnCoin,
  getCoins,
  getUnlockPrice,
  hasThing,
  isUnlocked,
  isUsableWallet,
  listUnlockables,
  pickUp,
  pickUpThing,
  restoreWallet,
  unlock,
} from './unlocks';
import { THING_IDS } from './things';
import { furnishPublicRooms, PUBLIC_ROOMS } from './world/publicRooms';

const unlockables = listUnlockables();
const [cheapest, nextCheapest] = unlockables;

function earnCoins(amount: number): void {
  for (let i = 0; i < amount; i++) {
    earnCoin();
  }
}

beforeEach(() => restoreWallet());

describe('what can be unlocked', () => {
  it('starts with something that takes only a few tasks', () => {
    expect(getUnlockPrice(cheapest)).toBeLessThanOrEqual(5);
  });

  it('never includes a workstation, because every job is open to everyone', () => {
    for (const stationType of JOB_DEFINITIONS.flatMap(getStationTypes)) {
      expect(isUnlocked(CATALOGUE[stationType])).toBe(true);
    }
  });

  it('never includes what gives a thing, because all things are free', () => {
    expect(unlockables.filter((item) => 'givesThing' in item)).toEqual([]);
  });

  it('is never scenery, which is only for public rooms', () => {
    const scenery = Object.values(CATALOGUE).filter(isScenery);

    expect(scenery.length).toBeGreaterThan(0);
    expect(scenery.some(isUnlocked)).toBe(false);
    expect(scenery.some(canUnlock)).toBe(false);
    expect(unlockables.some((item) => scenery.some(({ id }) => id === item.id))).toBe(false);
  });

  it('leaves all other furniture and clothing free', () => {
    const furniture = Object.values(CATALOGUE).filter((definition) => !isScenery(definition));
    const garments = Object.values(WARDROBE);
    const lockedFurniture = furniture.filter((definition) => !definition.foundAt && !isUnlocked(definition));
    const lockedGarments = garments.filter((garment) => !garment.foundAt && !isUnlocked(garment));

    expect(lockedFurniture.length + lockedGarments.length).toBe(unlockables.length);
    expect(furniture.length).toBeGreaterThan(lockedFurniture.length * 2);
    expect(garments.length).toBeGreaterThan(lockedGarments.length * 2);
  });

  it('never has the same id for furniture and clothing, because they are saved in one list', () => {
    expect(Object.keys(WARDROBE).filter((id) => id in CATALOGUE)).toEqual([]);
  });
});

describe('unlock', () => {
  it('needs enough coins', () => {
    earnCoins(getUnlockPrice(cheapest) - 1);

    expect(canUnlock(cheapest)).toBe(false);
    expect(unlock(cheapest)).toBe(false);
    expect(isUnlocked(cheapest)).toBe(false);
    expect(getCoins()).toBe(getUnlockPrice(cheapest) - 1);
  });

  it('takes the price once, and lasts', () => {
    earnCoins(getUnlockPrice(cheapest) + 1);

    expect(unlock(cheapest)).toBe(true);
    expect(isUnlocked(cheapest)).toBe(true);
    expect(getCoins()).toBe(1);
    expect(unlock(cheapest)).toBe(false);
    expect(getCoins()).toBe(1);
    expect(isUnlocked(nextCheapest)).toBe(false);
  });
});

describe('what hangs in the club', () => {
  const { robe } = WARDROBE;

  it('is free once it is picked up, and lasts', () => {
    expect(isUnlocked(robe)).toBe(false);
    expect(unlockables).not.toContain(robe);

    pickUp(robe);
    expect(isUnlocked(robe)).toBe(true);
    expect(getCoins()).toBe(0);

    restoreWallet(createWalletSave());
    expect(isUnlocked(robe)).toBe(true);
  });

  it.each(THING_IDS)('includes a %s, which is also free and lasts', (thing) => {
    expect(hasThing(thing)).toBe(false);
    pickUpThing(thing);
    restoreWallet(createWalletSave());

    expect(THING_IDS.filter(hasThing)).toEqual([thing]);
    expect(getCoins()).toBe(0);
    expect(thing in CATALOGUE || thing in WARDROBE).toBe(false);
  });

  it.each(THING_IDS)('has a %s in a place where everyone can go', (thing) => {
    const isSource = ({ type }: { type: string }) => CATALOGUE[type].givesThing === thing;
    furnishPublicRooms();

    expect(PUBLIC_ROOMS.some(({ room }) => room.furniture.some(isSource))).toBe(true);
  });

  it('is no way around the price of something else', () => {
    pickUp(WARDROBE.wizardHat);

    expect(isUnlocked(WARDROBE.wizardHat)).toBe(false);
  });
});

describe('saving', () => {
  it('keeps coins and unlocked items', () => {
    earnCoins(getUnlockPrice(cheapest) + 3);
    unlock(cheapest);
    const saved = JSON.parse(JSON.stringify(createWalletSave()));
    restoreWallet();
    expect(getCoins()).toBe(0);

    restoreWallet(saved);
    expect(getCoins()).toBe(3);
    expect(isUnlocked(cheapest)).toBe(true);
  });

  it('ignores items that cannot be unlocked', () => {
    restoreWallet({ coins: 0, unlocked: ['throne', 'chair'] });

    expect(createWalletSave().unlocked).toEqual([]);
  });

  it.each([undefined, { coins: -1, unlocked: [] }, { coins: 1.5, unlocked: [] }, { coins: 1 }, { unlocked: [] }])(
    'does not use %j',
    (saved) => {
      expect(isUsableWallet(saved as never)).toBe(false);
    },
  );
});
