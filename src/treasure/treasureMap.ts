import { projectPoint } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import { getMiddle } from '../furniture/middle';
import { getModelHeight } from '../furniture/model';
import { getCoveredTiles } from '../furniture/geometry';
import type { Level } from '../play/level';
import type { Furniture, GroundKind, Point, Room, Vector } from '../types';
import { findPath } from '../world/pathfinding';
import { listOpenRooms } from '../world/publicRooms';
import { switchRoom } from '../world/room';
import { getFloorHeight, getGround } from '../world/roomShapes';
import { room, tileMaps } from '../world/state';
import { canDigAt } from './digging';

// Treasure maps are made up by the game: a spot where anyone can dig, and a picture of what really stands around it. So
// there is a new one every time, and nobody has to draw them. They can be of any place outside in the club, and the
// player has to find out which one it is.

interface GroundTile extends Point {
  ground: GroundKind | null;
}

export interface TreasureMap {
  room: Room;
  /** Where to dig. */
  spot: Point;
  /** What the picture shows, in low-resolution pixels. Its middle is in those from the back corner of tile 0,0. */
  size: Vector;
  middle: Vector;
}

/** How much of the place the picture shows. All of them are as large on the screen, so a small one looks closer. */
const SIZES: Record<Level, Vector> = { easy: [156, 102], medium: [104, 68], hard: [78, 51], veryHard: [66, 43] };

/** How far the X can be from the middle of the picture, as a part of its size. */
const OFF_CENTRE: Record<Level, number> = { easy: 0.1, medium: 0.22, hard: 0.28, veryHard: 0.32 };

/**
 * How much has to be in the picture, or nobody could find the place: things that stand there, and other kinds of ground
 * than the first, such as a shore.
 */
const FEWEST_CLUES: Record<Level, number> = { easy: 3, medium: 2, hard: 2, veryHard: 2 };

/** Whether something has to be in the picture that is in no other place, so that it tells which place it is. */
const HAS_SIGN: Record<Level, boolean> = { easy: true, medium: true, hard: false, veryHard: false };

/** How many pictures of a spot are tried, each with its cross somewhere else, before it is given up. */
const PICTURES_PER_SPOT = 6;

/** How far away the next spot is at least in the same place, in tiles, so that there is something to look for. */
const SHORTEST_WALK = 8;

/** Space between a landmark and the edge of the picture, in pixels. Less than that is hard to recognise. */
const EDGE = 6;

/** How many tiles in front of a spot something can be that hides it. */
const HIDING_REACH = 9;

/** What stands a bit to the side only hides someone if this much of them is behind it, in pixels. */
const HIDDEN_HEIGHT = 12;

/** How much lower on the screen every tile to the front is. */
const PIXELS_PER_TILE = 16;

function listPlaces(): Room[] {
  return listOpenRooms()
    .map((publicRoom) => publicRoom.room)
    .filter(({ shape }) => shape.isOutdoors);
}

/** Looks around in another place, while the player stays where they are. */
function lookAround<Result>(place: Room, look: () => Result): Result {
  const currentRoom = room;

  if (place === currentRoom) {
    return look();
  }

  switchRoom(place);

  try {
    return look();
  } finally {
    switchRoom(currentRoom);
  }
}

/** How far something reaches above the bottom of its tile, in pixels. */
function getHeightAt(x: number, y: number): number {
  const piece = tileMaps.overhead[y]?.[x];

  return piece ? getModelHeight(CATALOGUE[piece.type]) : 0;
}

/** Whether something stands in front of a spot, such as a bush. A cross on the map would then be on that instead. */
export function isHidden({ x, y }: Point): boolean {
  for (let i = 1; i <= HIDING_REACH; i++) {
    const isBehind = getHeightAt(x + i, y + i) > i * PIXELS_PER_TILE - PIXELS_PER_TILE / 2;
    const isBeside = [getHeightAt(x + i, y + i - 1), getHeightAt(x + i - 1, y + i)].some(
      (height) => height > (i - 0.5) * PIXELS_PER_TILE + HIDDEN_HEIGHT,
    );

    if (isBehind || isBeside) {
      return true;
    }
  }

  return false;
}

function getPosition({ x, y }: Point): Vector {
  return projectPoint([0, 0], x + 0.5, y + 0.5, getFloorHeight(room.shape, x + 0.5, y + 0.5));
}

/** What stands in the picture of a map. Things that lie on the floor are too easy to miss. */
export function listLandmarks({ middle, size }: Pick<TreasureMap, 'middle' | 'size'>): Furniture[] {
  return room.furniture.filter((piece) => {
    const { isFlat, isOnWall } = CATALOGUE[piece.type];
    const [x, y] = getPosition(getMiddle(piece));

    return (
      !isFlat &&
      !isOnWall &&
      Math.abs(x - middle[0]) < size[0] / 2 - EDGE &&
      Math.abs(y - middle[1]) < size[1] / 2 - EDGE
    );
  });
}

/** The ground that is in the picture of a map, for every tile. */
export function listGround({ middle, size }: Pick<TreasureMap, 'middle' | 'size'>): GroundTile[] {
  const { width, depth } = room.shape;
  const tiles: GroundTile[] = [];

  for (let y = 0; y < depth; y++) {
    for (let x = 0; x < width; x++) {
      const [screenX, screenY] = getPosition({ x, y });

      if (Math.abs(screenX - middle[0]) < size[0] / 2 && Math.abs(screenY - middle[1]) < size[1] / 2) {
        tiles.push({ x, y, ground: getGround(room.shape, x, y) });
      }
    }
  }

  return tiles;
}

/** Whether it looks the same somewhere else in this place or in another one, so that a map would fit there too. There
 * has to be a landmark. */
export function isRepeated(landmarks: Furniture[], tiles: GroundTile[]): boolean {
  const [first, ...others] = landmarks;
  const isSame = (piece: Furniture, { type, rotation }: Furniture) =>
    piece.type === type && piece.rotation === rotation;

  return listPlaces().some(({ furniture, shape }) =>
    furniture.some((candidate) => {
      const shiftX = candidate.x - first.x;
      const shiftY = candidate.y - first.y;

      return (
        candidate !== first &&
        isSame(candidate, first) &&
        others.every((other) =>
          furniture.some(
            (piece) => isSame(piece, other) && piece.x === other.x + shiftX && piece.y === other.y + shiftY,
          ),
        ) &&
        tiles.every(({ x, y, ground }) => getGround(shape, x + shiftX, y + shiftY) === ground)
      );
    }),
  );
}

/** Whether something in the picture is in no other place, such as the towers of the castle. */
export function hasSign(landmarks: Furniture[]): boolean {
  const otherPlaces = listPlaces().filter((place) => place !== room);

  return landmarks.some(({ type }) =>
    otherPlaces.every(({ furniture }) => !furniture.some((piece) => piece.type === type)),
  );
}

/** Whether the player can find the spot with this picture, and only that one. */
function isClear(map: TreasureMap, level: Level): boolean {
  const landmarks = listLandmarks(map);
  const tiles = listGround(map);
  const groundCount = new Set(tiles.map(({ ground }) => ground)).size;

  return (
    landmarks.length > 0 &&
    landmarks.length + groundCount - 1 >= FEWEST_CLUES[level] &&
    (!HAS_SIGN[level] || hasSign(landmarks)) &&
    !isRepeated(landmarks, tiles)
  );
}

function canReach(spot: Point): boolean {
  const end = findPath(room.shape.door, spot)?.at(-1);

  return end?.x === spot.x && end.y === spot.y;
}

/** The tiles that nothing lies or stands on, and where someone who digs can be seen. */
export function listSpots(): Point[] {
  const { width, depth } = room.shape;
  const spots: Point[] = [];

  for (let y = 0; y < depth; y++) {
    for (let x = 0; x < width; x++) {
      if (canDigAt({ x, y }) && !isHidden({ x, y })) {
        spots.push({ x, y });
      }
    }
  }

  return spots;
}

function shuffle<Item>(items: readonly Item[]): Item[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[other]] = [shuffled[other], shuffled[i]];
  }

  return shuffled;
}

function createPicture(spot: Point, level: Level): TreasureMap {
  const size = SIZES[level];
  const [x, y] = getPosition(spot);
  const getOffset = (length: number) => Math.round((Math.random() * 2 - 1) * OFF_CENTRE[level] * length);

  return { room, spot, size, middle: [x + getOffset(size[0]), y + getOffset(size[1])] };
}

/** Makes up a map of the current place. Null if there is none, because nothing stands there or the ground is too hard. */
export function createMapHere(level: Level, start: Point | null, lastMaps: TreasureMap[] = []): TreasureMap | null {
  const isNew = ({ x, y }: Point) =>
    !lastMaps.some((last) => last.room === room && last.spot.x === x && last.spot.y === y);
  const isFarAway = ({ x, y }: Point) => !start || Math.hypot(x - start.x, y - start.y) >= SHORTEST_WALK;

  for (const spot of shuffle(listSpots().filter((tile) => isFarAway(tile) && isNew(tile)))) {
    const pictures = Array.from({ length: PICTURES_PER_SPOT }, () => createPicture(spot, level));
    const map = pictures.find((picture) => isClear(picture, level));

    if (map && canReach(spot)) {
      return map;
    }
  }

  return null;
}

/**
 * Makes up a map of any place outside, with a spot that is not too close to where the player is, and not one of the
 * last few.
 */
export function createTreasureMap(level: Level, start: Point, lastMaps: TreasureMap[] = []): TreasureMap | null {
  const playerRoom = room;

  for (const place of shuffle(listPlaces())) {
    const map = lookAround(place, () => createMapHere(level, place === playerRoom ? start : null, lastMaps));

    if (map) {
      return map;
    }
  }

  return null;
}

/** All tiles around a spot that light up for someone who asked for help. */
export function listTilesAround({ x, y }: Point, reach: number): Point[] {
  const size = Math.ceil(reach) * 2 + 1;

  return getCoveredTiles({ width: size, depth: size }, x - Math.ceil(reach), y - Math.ceil(reach), 0).filter(
    (tile) => Math.hypot(tile.x - x, tile.y - y) <= reach && canDigAt(tile),
  );
}
