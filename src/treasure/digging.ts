import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import type { Character, GroundKind, Point } from '../types';
import { isStandingStill } from '../world/characters';
import { isInsideRoom } from '../world/room';
import { getGround, isEvenFloor } from '../world/roomShapes';
import { clock, room, tileMaps } from '../world/state';

// Digging works in every place outside, wherever the ground is soft. A hole closes by itself, because nobody can change
// a public place.

export const DIG_SECONDS = 1.4;

/** How long a hole is there, and the last part of that in which it closes. */
export const HOLE_SECONDS = 6;
export const CLOSE_SECONDS = 1.2;

const SOFT_GROUND: (GroundKind | null)[] = ['grass', 'sand'];

/** Looks at the camera, and so does the hole in front of the feet. */
const DIG_FACING = 1;

/** How far in front of the feet a hole is, in tiles. */
export const HOLE_DISTANCE = 0.45;

export interface Hole extends Point {
  ground: GroundKind | null;
  dugAt: number;
}

export const holes: Hole[] = [];

/** Who is digging now, where, and since when. */
export const digging = { current: null as (Point & { character: Character; startedAt: number }) | null };

function isOnFlatPiece({ x, y }: Point): boolean {
  return room.furniture.some((piece) => {
    const definition = CATALOGUE[piece.type];

    return (
      definition.isFlat === true &&
      getCoveredTiles(definition, piece.x, piece.y, piece.rotation).some((tile) => tile.x === x && tile.y === y)
    );
  });
}

export function canDigAt(tile: Point): boolean {
  const { x, y } = tile;

  return (
    isInsideRoom(x, y) &&
    !tileMaps.solid[y][x] &&
    SOFT_GROUND.includes(getGround(room.shape, x, y)) &&
    isEvenFloor(room.shape, [tile]) &&
    !isOnFlatPiece(tile)
  );
}

/** Starts to dig right here. Returns false if that isn't possible. */
export function startDigging(character: Character): boolean {
  const { x, y, seat, isFlying } = character;

  if (digging.current || seat || isFlying || !isStandingStill(character) || !canDigAt({ x, y })) {
    return false;
  }

  digging.current = { character, x, y, startedAt: clock.now };
  Object.assign(character, {
    facing: DIG_FACING,
    gesture: 'dig',
    gestureUntil: clock.now + DIG_SECONDS,
    animationTime: 0,
  });

  return true;
}

/** Closes old holes, and returns where someone just finished a new one. Walking away ends it without a hole. */
export function updateDigging(): Point | null {
  while (holes.length && clock.now - holes[0].dugAt > HOLE_SECONDS) {
    holes.shift();
  }

  const { current } = digging;

  if (!current) {
    return null;
  }

  const { character, x, y, startedAt } = current;
  const isStillThere = isStandingStill(character) && character.x === x && character.y === y;

  if (isStillThere && clock.now - startedAt < DIG_SECONDS) {
    return null;
  }

  digging.current = null;

  if (!isStillThere) {
    return null;
  }

  holes.push({ x, y, ground: getGround(room.shape, x, y), dugAt: clock.now });

  return { x, y };
}

export function removeHoles(): void {
  holes.length = 0;
  digging.current = null;
}
