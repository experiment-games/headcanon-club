import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import { getModelHeight } from '../furniture/model';
import { playBlip, playSlide } from '../sound';
import type { Character, Furniture, Point } from '../types';
import { TRICK_SECONDS } from './animation';
import { leapTo, walkTo } from './characters';
import { isPassable } from './pathfinding';
import { clock } from './state';

// Skating works in every place outside. It is only faster and more fun than walking: nothing can only be reached with it.

export function canDoTrick({ isSkating, gesture, seat, railHeight }: Character): boolean {
  return isSkating && gesture !== 'trick' && !seat && railHeight === null;
}

/** Jumps up and turns all the way around, also while going somewhere. */
export function doTrick(character: Character): void {
  if (canDoTrick(character)) {
    Object.assign(character, { gesture: 'trick', gestureUntil: clock.now + TRICK_SECONDS });
  }
}

/** The tiles in line with a rail, just before it and just after it. */
export function getRailEnds({ type, x, y, rotation }: Furniture): [Point, Point] {
  const { width, depth } = getFootprint(CATALOGUE[type], rotation);

  return width > depth
    ? [
        { x: x - 1, y },
        { x: x + width, y },
      ]
    : [
        { x, y: y - 1 },
        { x, y: y + depth },
      ];
}

function isSameTile(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y;
}

function getDistance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

/** Goes to the nearest end of a rail, and slides along it to the other one. Returns false if this can't be done. */
export function slideAlong(character: Character, rail: Furniture, onLand?: () => void): boolean {
  const definition = CATALOGUE[rail.type];
  const ends = getRailEnds(rail);

  if (!definition.isRail || !character.isSkating || !ends.every(({ x, y }) => isPassable(x, y, false))) {
    return false;
  }

  const [start, end] = ends.sort((first, second) => getDistance(character, first) - getDistance(character, second));

  return walkTo(character, start.x, start.y, {
    onArrive() {
      // Someone who stands on something else than the start couldn't get there.
      if (!isSameTile(character, start)) {
        return;
      }

      leapTo(character, end);
      character.railHeight = getModelHeight(definition);
      character.goal = { onArrive: onLand };

      if (character.isPlayer) {
        playBlip(240, 0.08);
        playSlide(620, 880, 0.5, 0.05);
      }
    },
  });
}
