import { DOOR, ROOM_DEPTH, ROOM_WIDTH } from '../config';
import { CATALOGUE, type FurnitureDefinition, type WallDefinition } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import { getWallSpan } from '../furniture/wallSpots';
import type { Furniture, Point, Spot, WallPoint, WallSpan } from '../types';
import { characters, room, tileMaps } from './state';

type Placement = [type: string, x: number, y: number, rotation: number];

const DEFAULT_FURNITURE: Placement[] = [
  // Lounge
  ['shelf', 0, 1, 0],
  ['shelf', 0, 2, 0],
  ['plant', 0, 0, 0],
  ['lamp', 2, 1, 0],
  ['sofa', 2, 2, 0],
  ['rug', 3, 2, 0],
  ['coffee', 4, 2, 0],
  ['armchair', 6, 2, 2],
  ['armchair', 4, 4, 3],

  // Back wall and bar
  ['tank', 2, 0, 1],
  ['plant', 4, 0, 0],
  ['jukebox', 5, 0, 1],
  ['arcade', 6, 0, 1],
  ['cakeDisplay', 8, 1, 1],
  ['coffeeMachine', 9, 1, 1],
  ['counter', 10, 1, 1],
  ['stool', 8, 2, 3],
  ['stool', 9, 2, 3],
  ['stool', 10, 2, 3],

  // Café corner
  ['table', 2, 7, 0],
  ['chair', 1, 7, 0],
  ['chair', 3, 7, 2],
  ['chair', 2, 8, 3],

  // Other corners
  ['lamp', 0, 9, 0],
  ['plant', 10, 9, 0],
  ['lamp', 10, 4, 0],

  // Dance floor
  ['dance', 6, 5, 0],
  ['dance', 7, 5, 0],
  ['dance', 8, 5, 0],
  ['dance', 6, 6, 0],
  ['dance', 7, 6, 0],
  ['dance', 8, 6, 0],
  ['dance', 6, 7, 0],
  ['dance', 7, 7, 0],
  ['dance', 8, 7, 0],
];

const DEFAULT_WALL_ITEMS: Placement[] = [
  ['painting', 0, 1, 0],
  ['window', 0, 7, 0],
  ['window', 1, 0, 1],
  ['neonSign', 4, 0, 1],
  ['window', 7.5, 0, 1],
];

const DOOR_SPAN: WallSpan = { side: 'left', start: DOOR.y, end: DOOR.y + 1 };

let nextFurnitureId = 1;

export function isInsideRoom(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < ROOM_WIDTH && y < ROOM_DEPTH;
}

export function getSeatTiles(furniture: Furniture): Point[] {
  const definition = CATALOGUE[furniture.type];

  return getCoveredTiles(definition, furniture.x, furniture.y, furniture.rotation, definition.seats ?? []);
}

function createTileMap(): (Furniture | null)[][] {
  return Array.from({ length: ROOM_DEPTH }, () => new Array<Furniture | null>(ROOM_WIDTH).fill(null));
}

export function rebuildTileMaps(): void {
  tileMaps.solid = createTileMap();
  tileMaps.flat = createTileMap();

  for (const furniture of room.furniture) {
    const definition = CATALOGUE[furniture.type];
    const tileMap = definition.isFlat ? tileMaps.flat : tileMaps.solid;

    for (const tile of getCoveredTiles(definition, furniture.x, furniture.y, furniture.rotation)) {
      tileMap[tile.y][tile.x] = furniture;
    }
  }
}

export function addFurniture(type: string, x: number, y: number, rotation = 0, state = 1): Furniture {
  const furniture: Furniture = { id: nextFurnitureId++, type, x, y, rotation, state, occupants: [] };
  room.furniture.push(furniture);
  rebuildTileMaps();

  return furniture;
}

export function removeFurniture(furniture: Furniture): void {
  room.furniture.splice(room.furniture.indexOf(furniture), 1);
  rebuildTileMaps();
}

function isCharacterOn(tile: Point, ignoredFurniture: Furniture | null): boolean {
  return characters.some((character) => {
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

function isOverlapping(first: WallSpan, second: WallSpan): boolean {
  return first.side === second.side && first.start < second.end && second.start < first.end;
}

function canHang(definition: WallDefinition, spot: Spot, ignoredFurniture: Furniture | null): boolean {
  const span = getWallSpan(definition, spot);

  if (!span || isOverlapping(span, DOOR_SPAN)) {
    return false;
  }

  return room.furniture.every((furniture) => {
    const otherSpan = getCoveredSpan(furniture);

    return furniture === ignoredFurniture || !otherSpan || !isOverlapping(span, otherSpan);
  });
}

/** Finds what hangs at a point on the walls. */
export function findOnWall({ side, distance, height }: WallPoint): Furniture | null {
  const found = room.furniture.find((furniture) => {
    const definition = CATALOGUE[furniture.type];
    const span = getCoveredSpan(furniture);

    if (!definition.isOnWall || span?.side !== side) {
      return false;
    }

    const isInSpan = distance >= span.start && distance < span.end;

    return isInSpan && height >= definition.bottom && height < definition.top;
  });

  return found ?? null;
}

/** Whether an item fits here. When moving a piece, pass it as the ignored furniture so it can't block itself. */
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

  return getCoveredTiles(definition, x, y, rotation).every((tile) => {
    if (!isInsideRoom(tile.x, tile.y)) {
      return false;
    }

    const obstacle = tileMap[tile.y][tile.x];

    if (obstacle && obstacle !== ignoredFurniture) {
      return false;
    }

    if (definition.isFlat) {
      return true;
    }

    const isDoor = tile.x === DOOR.x && tile.y === DOOR.y;

    return !isDoor && !isCharacterOn(tile, ignoredFurniture);
  });
}

export function hangDefaultWallItems(): void {
  for (const placement of DEFAULT_WALL_ITEMS) {
    addFurniture(...placement);
  }
}

/** Replaces all furniture with the default layout. */
export function furnishDefaultRoom(): void {
  room.furniture = [];
  rebuildTileMaps();

  for (const placement of DEFAULT_FURNITURE) {
    addFurniture(...placement);
  }

  hangDefaultWallItems();
}
