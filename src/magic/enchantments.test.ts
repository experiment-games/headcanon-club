import { beforeEach, describe, expect, it } from 'vitest';
import { player, sitOn, updateCharacter } from '../world/characters';
import { createAnimation, getLift } from '../world/animation';
import { addFurniture, switchRoom } from '../world/room';
import { ROOM_SHAPES } from '../world/roomShapes';
import { clock, createRoom, room } from '../world/state';
import {
  canEnchant,
  castSpell,
  getFurnitureLift,
  getShownRotation,
  getWakefulness,
  listActiveSpells,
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
    ['bigDragon', false],
    ['tree', true],
  ])('tell whether they work on: %s', (type, expected) => {
    expect(canEnchant({ ...addFurniture('chair', 3, 3), type })).toBe(expected);
  });
});
