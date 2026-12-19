import { beforeEach, describe, expect, it } from 'vitest';
import { startActivity, stopActivity } from '../play/runActivity';
import { ANIMAL_SHELTER } from '../play/animalShelter';
import { FISHING } from '../play/fishing/fishing';
import { runFor, runUntil } from '../play/simulate';
import type { Point } from '../types';
import { getLift } from './animation';
import { isStandingStill, placeAt, player, walkTo } from './characters';
import { land, landNow, takeOff } from './flying';
import { findPath, isPassable } from './pathfinding';
import { furnishPublicRooms, PUBLIC_ROOMS } from './publicRooms';
import { findPlace, isReachable, isSurroundedBy } from './findPlace';
import { goToRoom } from './rooms';
import { getGround } from './roomShapes';
import { castle, castleHall, grounds, room } from './state';

let water: Point;
let onPath: Point;

function isOverWater({ x, y }: Point): boolean {
  return getGround(room.shape, x, y) === 'water';
}

function flyTo({ x, y }: Point): void {
  walkTo(player, x, y);
  expect(runUntil(() => isStandingStill(player))).toBe(true);
}

beforeEach(() => {
  furnishPublicRooms();
  goToRoom(castleHall);
  stopActivity();
  goToRoom(grounds);
  player.isFlying = false;
  water = findPlace((tile) => isSurroundedBy('water', tile));
  onPath = findPlace((tile) => getGround(room.shape, tile.x, tile.y) === 'path' && isReachable(tile));
  placeAt(player, onPath);
});

describe('flying', () => {
  it('goes over water, where nobody can walk', () => {
    flyTo(water);
    expect(isOverWater(player)).toBe(false);

    takeOff(player);
    flyTo(water);
    runFor(1);
    expect(player).toMatchObject(water);
    expect(getLift(player)).toBeGreaterThan(25);
  });

  it('is faster than walking', () => {
    const measure = () => {
      placeAt(player, onPath);
      walkTo(player, grounds.shape.door.x, grounds.shape.door.y);
      let seconds = 0;

      while (!isStandingStill(player)) {
        runFor(0.05);
        seconds += 0.05;
      }

      return seconds;
    };

    const walkingSeconds = measure();
    takeOff(player);

    expect(measure()).toBeLessThan(walkingSeconds * 0.75);
  });

  it('goes over what is low, and around what is high', () => {
    goToRoom(castle);
    const { furniture } = room;
    const wall = furniture.find(({ type }) => type === 'lowCastleWall')!;
    const tower = furniture.find(({ type }) => type === 'castleTower')!;

    expect([isPassable(wall.x, wall.y, false), isPassable(wall.x, wall.y, true)]).toEqual([false, true]);
    expect([isPassable(tower.x, tower.y, false), isPassable(tower.x, tower.y, true)]).toEqual([false, false]);
  });

  it('is only possible outside', () => {
    takeOff(player);
    goToRoom(castle);
    expect(player.isFlying).toBe(true);

    goToRoom(castleHall);
    expect(player.isFlying).toBe(false);
    takeOff(player);
    expect(player.isFlying).toBe(false);
  });

  it('can be used to get up from a seat', () => {
    const bench = room.furniture.find(({ type }) => type === 'gardenBench')!;
    player.seat = { furniture: bench, index: 0 };
    bench.occupants = [player];
    takeOff(player);

    expect(player.seat).toBeNull();
    expect(bench.occupants.some(Boolean)).toBe(false);
  });
});

describe('landing', () => {
  it('is right here if that is possible', () => {
    takeOff(player);
    land(player);
    runFor(0.1);

    expect(player).toMatchObject({ ...onPath, isFlying: false });
    runFor(2);
    expect(getLift(player)).toBe(0);
  });

  it('is at the nearest shore for someone over water', () => {
    takeOff(player);
    flyTo(water);
    land(player);
    expect(runUntil(() => !player.isFlying)).toBe(true);

    expect(isOverWater(player)).toBe(false);
    expect(isPassable(player.x, player.y, false)).toBe(true);
  });

  it.each(PUBLIC_ROOMS.filter(({ room: place }) => place.shape.isOutdoors))(
    'never leaves someone where they cannot walk away: $name',
    ({ room: place }) => {
      goToRoom(place);
      const { width, depth, door } = place.shape;

      for (let x = 0; x < width; x += 5) {
        for (let y = 0; y < depth; y += 4) {
          if (isPassable(x, y, true)) {
            placeAt(player, { x, y });
            player.isFlying = true;
            landNow(player);

            expect(player.isFlying).toBe(false);
            expect(findPath({ x: player.x, y: player.y }, door)?.at(-1) ?? door, `${x},${y}`).toEqual(door);
          }
        }
      }
    },
  );

  it.each([FISHING, ANIMAL_SHELTER])('comes before starting $name', (activity) => {
    takeOff(player);
    flyTo(water);

    if (activity.home !== room) {
      goToRoom(activity.home);
    }

    startActivity(activity);
    expect(player.isFlying).toBe(false);
    expect(isOverWater(player)).toBe(false);
  });
});
