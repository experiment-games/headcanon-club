import { DOOR, ROOM_DEPTH, ROOM_WIDTH } from '../config';
import { CATALOGUE, type FurnitureDefinition } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import type { Furniture, Point } from '../types';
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

/** Whether an item fits here. When moving a piece, pass it as the ignored furniture so it can't block itself. */
export function canPlace(
  definition: FurnitureDefinition,
  x: number,
  y: number,
  rotation: number,
  ignoredFurniture: Furniture | null = null,
): boolean {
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

/** Replaces all furniture with the default layout. */
export function furnishDefaultRoom(): void {
  room.furniture = [];
  rebuildTileMaps();

  for (const placement of DEFAULT_FURNITURE) {
    addFurniture(...placement);
  }
}
