import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import type { Point, Room } from '../types';
import { getEntranceTile, GUESTHOUSE } from '../world/doors';
import { findPublicRoom } from '../world/publicRooms';

// Where everything is on the way to another place. Positions are in tiles from the spot in front of the door. The path
// comes from +y, so the player walks away from there.

/** How many tiles the player walks. */
export const PATH_LENGTH = 5;

/** What stands for the place that has no building of its own. */
export const GROUNDS_LANDMARK = 'fountain';

/** How far from the player the path appears and disappears, in tiles, and how far it moves up and down for that. */
const PATH_AHEAD = 1.6;
const PATH_BEHIND = 1.1;
const RISE_HEIGHT = 22;
const FALL_HEIGHT = 46;

const VIEW_MARGIN = 10;

interface Landmark {
  type: string;
  /** Where its back corner is. */
  corner: Point;
  rotation: number;
}

/** Turns a building so that its door, or otherwise its front, is where the path ends. */
function createLandmark(type: string): Landmark {
  for (let rotation = 0; rotation < 4; rotation++) {
    const entrance = getEntranceTile({ id: 0, type, x: 0, y: 0, rotation, state: 0, occupants: [] });

    if (entrance && entrance.y >= getFootprint(CATALOGUE[type], rotation).depth) {
      return { type, corner: { x: -entrance.x, y: -entrance.y }, rotation };
    }
  }

  const { width, depth } = getFootprint(CATALOGUE[type], 1);

  return { type, corner: { x: -Math.floor(width / 2), y: -depth }, rotation: 1 };
}

function getLandmarkType(destination: Room): string {
  const publicRoom = findPublicRoom(destination);

  return publicRoom ? (publicRoom.building ?? GROUNDS_LANDMARK) : GUESTHOUSE;
}

/** Finds the building to walk to on the way to a room. */
export function getLandmark(destination: Room): Landmark {
  return createLandmark(getLandmarkType(destination));
}

/** Slows down towards the end. */
export function ease(progress: number): number {
  return 1 - (1 - Math.max(0, Math.min(1, progress))) ** 3;
}

/** How a tile of the path moves as the player comes closer and walks on. */
export function getTileMotion(tile: number, walked: number): { offset: number; alpha: number } {
  const ahead = tile - walked;

  if (ahead > 0 && tile < PATH_LENGTH) {
    const risen = ease(PATH_AHEAD + 1 - ahead);

    return { offset: (1 - risen) * RISE_HEIGHT, alpha: risen };
  }

  const fallen = Math.max(0, Math.min(1, -ahead - PATH_BEHIND));

  return { offset: fallen ** 2 * FALL_HEIGHT, alpha: 1 - fallen };
}

/** Chooses where to put something along one axis: in the middle if it fits, or else as close to that as the focus allows. */
export function getPlacement(length: number, start: number, end: number, focus: number): number {
  if (end - start + VIEW_MARGIN * 2 <= length) {
    return Math.round((length - start - end) / 2);
  }

  const atFocus = length / 2 - focus;

  return Math.round(Math.max(length - VIEW_MARGIN - end, Math.min(VIEW_MARGIN - start, atFocus)));
}
