import { DOOR_HEIGHT } from '../config';
import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition, WallDefinition } from '../furniture/definition';
import { getBlockedTiles, getCoveredTiles } from '../furniture/geometry';
import { getInitialState } from '../furniture/states';
import { getWallSpan, isSnapped } from '../furniture/wallSpots';
import type { Furniture, Placement, Point, Room, Spot, WallPlane, WallPoint, WallSpan } from '../types';
import { getGround, hasTile, isEvenFloor, isInsideShape, isWater } from './roomShapes';
import { room, setCurrentRoom, tileMaps } from './state';

let nextFurnitureId = 1;

export function isInsideRoom(x: number, y: number): boolean {
  return isInsideShape(room.shape, x, y);
}

export function getSeatTiles(furniture: Furniture): Point[] {
  const definition = CATALOGUE[furniture.type];

  return getCoveredTiles(definition, furniture.x, furniture.y, furniture.rotation, definition.seats ?? []);
}

function createTileMap(): (Furniture | null)[][] {
  const { width, depth } = room.shape;

  return Array.from({ length: depth }, () => new Array<Furniture | null>(width).fill(null));
}

export function rebuildTileMaps(): void {
  tileMaps.solid = createTileMap();
  tileMaps.flat = createTileMap();
  tileMaps.overhead = createTileMap();

  for (const furniture of room.furniture) {
    const definition = CATALOGUE[furniture.type];
    const tileMap = definition.isFlat ? tileMaps.flat : tileMaps.solid;
    const { x, y, rotation, state } = furniture;
    const isOpen = definition.openState === state;

    for (const tile of isOpen ? [] : getBlockedTiles(definition, x, y, rotation)) {
      tileMap[tile.y][tile.x] = furniture;
    }

    for (const tile of definition.isFlat ? [] : getCoveredTiles(definition, x, y, rotation)) {
      // Leaves can hang over the edge of the room.
      if (hasTile(room.shape, tile.x, tile.y)) {
        tileMaps.overhead[tile.y][tile.x] = furniture;
      }
    }
  }
}

/** Makes another room the current one. Doesn't move anyone. */
export function switchRoom(newRoom: Room): void {
  setCurrentRoom(newRoom);
  rebuildTileMaps();
}

/** Makes a piece that isn't in a room yet. */
export function createFurniture([
  type,
  x,
  y,
  rotation,
  state = getInitialState(CATALOGUE[type]),
]: Placement): Furniture {
  return { id: nextFurnitureId++, type, x, y, rotation, state, occupants: [] };
}

export function addFurniture(
  type: string,
  x: number,
  y: number,
  rotation = 0,
  state = getInitialState(CATALOGUE[type]),
): Furniture {
  const furniture = createFurniture([type, x, y, rotation, state]);
  room.furniture.push(furniture);
  rebuildTileMaps();

  return furniture;
}

export function removeFurniture(furniture: Furniture): void {
  room.furniture.splice(room.furniture.indexOf(furniture), 1);
  rebuildTileMaps();
}

function isCharacterOn(tile: Point, ignoredFurniture: Furniture | null): boolean {
  return room.characters.some((character) => {
    if (ignoredFurniture && character.seat?.furniture === ignoredFurniture) {
      return false;
    }

    const { nextTile } = character;

    return (character.x === tile.x && character.y === tile.y) || (nextTile?.x === tile.x && nextTile.y === tile.y);
  });
}

/** The part of a wall that a placed piece covers, or null if it stands on the floor. */
function getCoveredSpan(furniture: Furniture): WallSpan | null {
  const definition = CATALOGUE[furniture.type];

  return definition.isOnWall ? getWallSpan(definition, furniture) : null;
}

/** The part of the wall that the door takes up. Outside, there is no wall there. */
export function getDoorSpan(): WallSpan {
  const { x, y } = room.shape.door;

  return { side: 'left', position: x, start: y, end: y + 1 };
}

function isOnSamePlane(first: WallPlane, second: WallPlane): boolean {
  return first.side === second.side && first.position === second.position;
}

function isOverlapping(first: WallSpan, second: WallSpan): boolean {
  return isOnSamePlane(first, second) && first.start < second.end && second.start < first.end;
}

function isWithinWall(span: WallSpan): boolean {
  return room.shape.walls.some((wall) => isOnSamePlane(wall, span) && span.start >= wall.start && span.end <= wall.end);
}

function canHang(definition: WallDefinition, spot: Spot, ignoredFurniture: Furniture | null): boolean {
  const span = getWallSpan(definition, spot);

  if (!span || !isWithinWall(span) || !isSnapped(span) || isOverlapping(span, getDoorSpan())) {
    return false;
  }

  return room.furniture.every((furniture) => {
    const otherSpan = getCoveredSpan(furniture);

    return furniture === ignoredFurniture || !otherSpan || !isOverlapping(span, otherSpan);
  });
}

/** Whether a point on the walls is on the door of the room. */
export function isDoorAt({ wall, distance, height }: WallPoint): boolean {
  const door = getDoorSpan();

  return (
    isOnSamePlane(wall, door) && distance >= door.start && distance < door.end && height >= 0 && height < DOOR_HEIGHT
  );
}

/** Whether a piece that hangs somewhere covers a point on the walls. */
export function isHangingAt(definition: WallDefinition, spot: Spot, { wall, distance, height }: WallPoint): boolean {
  const span = getWallSpan(definition, spot);

  if (!span || !isOnSamePlane(span, wall)) {
    return false;
  }

  const isInSpan = distance >= span.start && distance < span.end;

  return isInSpan && height >= definition.bottom && height < definition.top;
}

/** Finds what hangs at a point on the walls. */
export function findOnWall(wallPoint: WallPoint): Furniture | null {
  const found = room.furniture.find((furniture) => {
    const definition = CATALOGUE[furniture.type];

    return definition.isOnWall && isHangingAt(definition, furniture, wallPoint);
  });

  return found ?? null;
}

/** Finds what lies on a tile, which can also be water. */
export function findOnFloor({ x, y }: Point): Furniture | null {
  return tileMaps.flat[y]?.[x] ?? null;
}

function isRightGround(definition: FurnitureDefinition, { x, y }: Point): boolean {
  const isOnWater = !definition.isOnWall && definition.isOnWater;

  return isOnWater ? isWater(getGround(room.shape, x, y)) : isInsideRoom(x, y);
}

/** Whether an item fits here. When moving a piece, pass it as the ignored furniture so it can't block itself. */
/** Something that stands on a tile and is open, so that people can walk there but nothing can be put on it. */
function findOpenPiece({ x, y }: Point): Furniture | null {
  const piece = tileMaps.overhead[y][x];

  return piece && CATALOGUE[piece.type].openState === piece.state ? piece : null;
}

export function canPlace(
  definition: FurnitureDefinition,
  x: number,
  y: number,
  rotation: number,
  ignoredFurniture: Furniture | null = null,
): boolean {
  if (definition.isOnWall) {
    return canHang(definition, { x, y, rotation }, ignoredFurniture);
  }

  const tileMap = definition.isFlat ? tileMaps.flat : tileMaps.solid;

  const tiles = getBlockedTiles(definition, x, y, rotation);

  if (!tiles.every((tile) => isRightGround(definition, tile)) || !isEvenFloor(room.shape, tiles)) {
    return false;
  }

  return tiles.every((tile) => {
    const obstacle = tileMap[tile.y][tile.x] ?? (definition.isFlat ? null : findOpenPiece(tile));

    if (obstacle && obstacle !== ignoredFurniture) {
      return false;
    }

    if (definition.isFlat) {
      return true;
    }

    const { door } = room.shape;
    const isDoor = tile.x === door.x && tile.y === door.y;

    return !isDoor && !isCharacterOn(tile, ignoredFurniture);
  });
}
