import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FISHING } from '../play/fishing/fishing';
import { startActivity, stopActivity } from '../play/runActivity';
import type { Character, Point } from '../types';
import { getLift } from '../world/animation';
import { changeSettings } from '../settings';
import { addCharacter, placeAt, player, removeCharacter } from '../world/characters';
import { takeOff } from '../world/flying';
import { furnishPublicRooms } from '../world/publicRooms';
import { findPlace, isReachable } from '../world/findPlace';
import { goToRoom } from '../world/rooms';
import { castle, castleHall, clock, grounds, room } from '../world/state';
import {
  addIngredient,
  brew,
  canStir,
  DROP_SECONDS,
  isCauldron,
  listCircleTiles,
  listInCircle,
  setCauldron,
  stir,
  updateBrew,
} from './brew';
import {
  CHARM_SECONDS,
  endCharm,
  getCharm,
  getCharmColour,
  getCharmLift,
  isFrog,
  isGlowing,
  isJingling,
  removeCharm,
} from './charms';
import { INGREDIENT_IDS, type IngredientId, MOST_INGREDIENTS } from './ingredients';

const SHELF = { x: 4, y: 4 };

let guest: Character;

function getCauldron() {
  return room.furniture.find(isCauldron)!;
}

function add(...ingredients: IngredientId[]): boolean[] {
  return ingredients.map((ingredient) => addIngredient(ingredient, SHELF));
}

function waitFor(seconds: number): void {
  clock.now += seconds;
  updateBrew();
}

/** Makes a mix, and casts it. */
function cast(...ingredients: IngredientId[]): Character[] {
  setCauldron(getCauldron());
  add(...ingredients);
  waitFor(DROP_SECONDS + 0.01);

  return stir();
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  goToRoom(grounds);
  stopActivity();
  furnishPublicRooms();
  goToRoom(castleHall);
  removeCharm(player);
  setCauldron(null);
  const [, inside] = listCircleTiles(getCauldron());
  placeAt(player, inside);
  const isInCircle = ({ x, y }: Point) => listCircleTiles(getCauldron()).some((tile) => tile.x === x && tile.y === y);
  guest = addCharacter({ name: 'Guest', ...findPlace((tile) => !isInCircle(tile) && isReachable(tile)) });

  return () => removeCharacter(guest);
});

afterEach(() => {
  changeSettings({ isCalm: false });
  vi.unstubAllGlobals();
});

describe('the cauldron', () => {
  it('stands in the middle of a circle, with space around it', () => {
    const tiles = listCircleTiles(getCauldron());

    expect(tiles.length).toBeGreaterThan(8);
    expect(tiles).toContainEqual({ x: getCauldron().x, y: getCauldron().y });
  });

  it('takes a few different ingredients, which have to land first', () => {
    setCauldron(getCauldron());
    expect(canStir()).toBe(false);
    expect(add('feather', 'feather', 'bell', 'lily', 'spring')).toEqual([true, false, true, true, false]);
    expect(brew.ingredients).toHaveLength(MOST_INGREDIENTS);
    expect(canStir()).toBe(false);

    waitFor(DROP_SECONDS + 0.01);
    expect(canStir()).toBe(true);
  });

  it('is empty again after the spell, or when the player leaves', () => {
    cast('bell', 'lily');
    expect(brew.ingredients).toEqual([]);
    expect(getCauldron().state).toBe(0);

    add('feather');
    waitFor(DROP_SECONDS + 0.01);
    expect(getCauldron().state).toBeGreaterThan(0);
    setCauldron(null);
    expect([getCauldron().state, brew.ingredients.length]).toEqual([0, 0]);
  });

  it('only casts its spell on who is in the circle', () => {
    expect(listInCircle(getCauldron())).toContain(player);
    const charmed = cast('starDust');

    expect(charmed).toContain(player);
    expect(charmed).not.toContain(guest);
    expect([isGlowing(player), isGlowing(guest)]).toEqual([true, false]);
  });

  it('can make every mix of one to three ingredients, and each does something else', () => {
    const results = new Set<string>();
    let mixCount = 0;

    const tryMix = (mix: IngredientId[], first: number) => {
      if (mix.length) {
        mixCount++;
        cast(...mix);
        clock.now += 1.3;
        const lift = Math.round(getCharmLift(player));
        results.add(
          [isFrog(player), isGlowing(player), isJingling(player), getCharmColour(player) !== null, lift].join(),
        );
      }

      for (let i = first; i < INGREDIENT_IDS.length && mix.length < MOST_INGREDIENTS; i++) {
        tryMix([...mix, INGREDIENT_IDS[i]], i + 1);
      }
    };

    tryMix([], 0);

    expect(mixCount).toBe(41);
    expect(results.size).toBe(mixCount);
  });
});

describe('a charm', () => {
  it('wears off by itself', () => {
    cast('lily', 'feather');
    expect(isFrog(player)).toBe(true);
    clock.now += CHARM_SECONDS / 2;
    expect(getLift(player)).toBeGreaterThan(5);

    clock.now += CHARM_SECONDS;
    expect(getCharm(player)).toBeNull();
    expect(getLift(player)).toBe(0);
  });

  it('keeps one colour when it is calm', () => {
    cast('rainbow');
    changeSettings({ isCalm: true });
    const calmColour = getCharmColour(player);
    clock.now += 3;
    expect(getCharmColour(player)).toBe(calmColour);

    changeSettings({ isCalm: false });
    expect(getCharmColour(player)).not.toBe(calmColour);
  });

  it('can be ended at any time', () => {
    cast('lily');
    clock.now += 2;
    endCharm(player);
    clock.now += 1;

    expect(isFrog(player)).toBe(false);
  });

  it('is replaced by the next one', () => {
    cast('lily');
    cast('bell');

    expect([isFrog(player), isJingling(player)]).toEqual([false, true]);
  });

  it('is gone as soon as the player flies or plays something', () => {
    cast('lily');
    goToRoom(castle);
    expect(isFrog(player)).toBe(true);
    takeOff(player);
    expect(isFrog(player)).toBe(false);

    goToRoom(castleHall);
    placeAt(player, listCircleTiles(getCauldron())[1]);
    cast('lily');
    goToRoom(FISHING.home);
    startActivity(FISHING);
    expect(isFrog(player)).toBe(false);
  });
});
