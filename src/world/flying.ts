import { removeCharm } from '../magic/charms';
import type { Character, Point } from '../types';
import { placeAt, stopMoving, walkTo } from './characters';
import { findPath, isPassable } from './pathfinding';
import { room } from './state';

// Flying on a broom. It works in every place outside, over water and over everything that is low.

/** Whether someone can come down here, and walk on from there. */
function isLandingSpot({ x, y }: Point): boolean {
  const { door } = room.shape;

  if (!isPassable(x, y, false)) {
    return false;
  }

  const end = findPath(door, { x, y })?.at(-1) ?? door;

  return end.x === x && end.y === y;
}

function findLandingSpot(from: Point): Point {
  const { width, depth, door } = room.shape;
  const tiles = Array.from({ length: width * depth }, (_value, i) => ({ x: i % width, y: Math.floor(i / width) }));
  const getDistance = ({ x, y }: Point) => Math.hypot(x - from.x, y - from.y);

  return tiles.sort((first, second) => getDistance(first) - getDistance(second)).find(isLandingSpot) ?? door;
}

export function takeOff(character: Character): void {
  if (character.seat || character.goal) {
    stopMoving(character);
  }

  removeCharm(character);
  character.gesture = null;
  character.isFlying = room.shape.isOutdoors;
}

/** Flies to the nearest place to stand, and comes down there. */
export function land(character: Character): void {
  const { x, y } = findLandingSpot(character.nextTile ?? character);

  walkTo(character, x, y, {
    onArrive() {
      character.isFlying = false;
    },
  });
}

/** Comes down right away, because the player starts something that needs both feet on the ground. */
export function landNow(character: Character): void {
  if (!character.isFlying) {
    return;
  }

  const spot = findLandingSpot(character);
  character.isFlying = false;

  if (spot.x !== character.x || spot.y !== character.y) {
    placeAt(character, spot, character.facing);
  }
}
