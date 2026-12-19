import { beforeEach, describe, expect, it } from 'vitest';
import { player, sitOn, updateCharacter } from '../world/characters';
import { createAnimation, getLift } from '../world/animation';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import type { Furniture } from '../types';
import { addFurniture, removeFurniture, switchRoom } from '../world/room';
import { ROOM_SHAPES } from '../world/roomShapes';
import { clock, createRoom, room } from '../world/state';
import { listLooks } from './change';
import {
  canEnchant,
  castSpell,
  getFurnitureLift,
  getGlow,
  getShownRotation,
  getWakefulness,
  listActiveSpells,
  listShownPieces,
  removeAllEnchantments,
  SPELL_SECONDS,
} from './enchantments';

const FRAME_SECONDS = 1 / 60;

/** Runs the game for a while, and returns what was measured in every frame. */
function measureFor<Value>(seconds: number, measure: () => Value): Value[] {
  return Array.from({ length: Math.ceil(seconds / FRAME_SECONDS) }, () => {
    clock.now += FRAME_SECONDS;
    room.characters.forEach((character) => updateCharacter(character, FRAME_SECONDS));

    return measure();
  });
}

function getLargestStep(values: number[]): number {
  return Math.max(...values.slice(1).map((value, i) => Math.abs(value - values[i])));
}

beforeEach(() => {
  removeAllEnchantments();
  switchRoom(createRoom(ROOM_SHAPES.big));
});

describe('Float', () => {
  it('lifts a piece smoothly, and puts it back when it wears off', () => {
    const sofa = addFurniture('sofa', 3, 3);
    expect(castSpell('float', sofa)).toBe(true);
    const lifts = measureFor(SPELL_SECONDS + 1, () => getFurnitureLift(sofa));

    expect(Math.max(...lifts)).toBeGreaterThan(10);
    expect(getLargestStep([0, ...lifts])).toBeLessThanOrEqual(1);
    expect(lifts.at(-1)).toBe(0);
    expect(listActiveSpells(sofa)).toEqual([]);
  });

  it.each([0.3, 3])('ends early when it is cast again after %s seconds', (seconds) => {
    const sofa = addFurniture('sofa', 3, 3);
    castSpell('float', sofa);
    const lifts = measureFor(seconds, () => getFurnitureLift(sofa));
    expect(castSpell('float', sofa)).toBe(false);
    lifts.push(...measureFor(1, () => getFurnitureLift(sofa)));

    expect(getLargestStep(lifts)).toBeLessThanOrEqual(1);
    expect(lifts.at(-1)).toBe(0);
  });

  it('can be cast again while a piece comes down', () => {
    const sofa = addFurniture('sofa', 3, 3);
    castSpell('float', sofa);
    measureFor(3, () => null);
    castSpell('float', sofa);
    const lifts = measureFor(0.3, () => getFurnitureLift(sofa));
    expect(castSpell('float', sofa)).toBe(true);
    lifts.push(...measureFor(2, () => getFurnitureLift(sofa)));

    expect(getLargestStep(lifts)).toBeLessThanOrEqual(1);
    expect(lifts.at(-1)).toBeGreaterThan(10);
  });

  it('takes along whoever sits on it', () => {
    const chair = addFurniture('chair', 3, 3);
    room.characters = [player];
    Object.assign(player, { x: 3, y: 4, nextTile: null, path: [], seat: null, animation: createAnimation(0) });
    sitOn(player, chair);
    measureFor(3, () => null);
    const seatedLift = getLift(player);
    castSpell('float', chair);
    const differences = measureFor(SPELL_SECONDS + 1, () => getLift(player) - getFurnitureLift(chair));

    expect(player.seat?.furniture).toBe(chair);
    expect(new Set(differences.map(Math.round))).toEqual(new Set([seatedLift]));
  });
});

describe('Wake', () => {
  it('lets a piece hop and look around, until it is back as it was', () => {
    const chair = addFurniture('chair', 3, 3, 1);
    castSpell('wake', chair);
    const frames = measureFor(SPELL_SECONDS + 1, () => ({
      lift: getFurnitureLift(chair),
      rotation: getShownRotation(chair),
      wakefulness: getWakefulness(chair),
    }));

    expect(Math.max(...frames.map(({ lift }) => lift))).toBeGreaterThan(3);
    expect(new Set(frames.map(({ rotation }) => rotation))).toEqual(new Set([0, 1, 2]));
    expect(Math.max(...frames.map(({ wakefulness }) => wakefulness))).toBe(1);
    expect(frames.at(-1)).toEqual({ lift: 0, rotation: 1, wakefulness: 0 });
    expect(chair.rotation).toBe(1);
  });

  it.each([
    ['a piece that needs more space to turn', 'sofa', false],
    ['a piece with someone on it', 'chair', true],
  ])('never turns %s', (_name, type, isOccupied) => {
    const furniture = addFurniture(type, 3, 3);
    furniture.occupants = isOccupied ? [player] : [];
    castSpell('wake', furniture);

    expect(new Set(measureFor(10, () => getShownRotation(furniture)))).toEqual(new Set([0]));
  });
});

describe('Glow', () => {
  it('comes up and goes out smoothly', () => {
    const teddy = addFurniture('plant', 3, 3);
    castSpell('glow', teddy);
    const glows = measureFor(SPELL_SECONDS + 1, () => getGlow(teddy));

    expect(Math.max(...glows)).toBe(1);
    expect(getLargestStep([0, ...glows])).toBeLessThan(0.05);
    expect(glows.at(-1)).toBe(0);
  });
});

describe('Change', () => {
  const listTypes = (furniture: Furniture) => listShownPieces(furniture).map(({ type }) => type);

  it('makes a piece look like something else for a while, and leaves the piece itself alone', () => {
    const plant = addFurniture('plant', 3, 3, 1);
    const before = { ...plant };
    castSpell('change', plant);
    const looks = new Set(measureFor(SPELL_SECONDS + 1, () => listTypes(plant).join()));

    expect(looks.size).toBe(2);
    expect(plant).toEqual(before);
    expect(listShownPieces(plant)).toEqual([plant]);
  });

  it('covers the same spots, whatever it becomes', () => {
    for (const rotation of [0, 1, 2, 3]) {
      const sofa = addFurniture('sofa', 3, 3, rotation);
      const listSpots = (pieces: Furniture[]) =>
        pieces
          .flatMap(({ type, x, y }) => getCoveredTiles(CATALOGUE[type], x, y, rotation))
          .map((tile) => [tile.x, tile.y].join())
          .sort();

      for (let i = 0; i < 12; i++) {
        castSpell('change', sofa);
        measureFor(1, () => null);
        expect(listTypes(sofa)).not.toContain('sofa');
        expect(listSpots(listShownPieces(sofa))).toEqual(listSpots([sofa]));
        removeAllEnchantments();
      }

      removeFurniture(sofa);
    }
  });

  const enchantable = Object.values(CATALOGUE).filter(({ id }) =>
    canEnchant({ ...addFurniture('chair', 0, 0), type: id }),
  );

  it.each(enchantable)('has many looks for $id, and none that costs coins or that others use to work', ({ id }) => {
    const looks = listLooks({ ...addFurniture('chair', 0, 0), type: id, occupants: [] });

    expect(looks.length).toBeGreaterThan(8);
    expect(looks.filter((look) => look.unlockPrice || look.category === 'work' || look.entrance)).toEqual([]);
  });

  it.each(enchantable.filter(({ seats }) => seats))('keeps $id a seat for who sits on it', ({ id }) => {
    const looks = listLooks({ ...addFurniture('chair', 0, 0), type: id, occupants: [player] });

    expect(looks.length).toBeGreaterThan(1);
    expect(looks.every(({ seats }) => seats)).toBe(true);
  });

  it('ends for as long as someone sits on something that is no seat any more', () => {
    const chair = addFurniture('chair', 3, 3);

    do {
      removeAllEnchantments();
      castSpell('change', chair);
      measureFor(1, () => null);
    } while (CATALOGUE[listTypes(chair)[0]].seats);

    chair.occupants = [player];
    expect(listTypes(chair)).toEqual(['chair']);
  });
});

describe('spells', () => {
  it('can be combined', () => {
    const chair = addFurniture('chair', 3, 3);
    castSpell('float', chair);
    castSpell('wake', chair);

    expect(listActiveSpells(chair).map(({ spell }) => spell)).toEqual(['float', 'wake']);
  });

  it.each([
    ['chair', true],
    ['rug', false],
    ['window', false],
    ['clubhouse', false],
    ['sportsGate', false],
    ['castleTower', false],
    ['lowCastleWall', false],
    ['broomShed', false],
    ['teleporter', false],
    ['phoneBooth', false],
    ['bigDragon', false],
    ['tree', true],
  ])('tell whether they work on: %s', (type, expected) => {
    expect(canEnchant({ ...addFurniture('chair', 3, 3), type })).toBe(expected);
  });
});
