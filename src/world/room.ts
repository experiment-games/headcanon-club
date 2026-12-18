import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition, WallDefinition } from '../furniture/definition';
import { getCoveredTiles } from '../furniture/geometry';
import { getInitialState } from '../furniture/states';
import { getWallSpan, isSnapped } from '../furniture/wallSpots';
import type { Furniture, Point, Room, Spot, WallPlane, WallPoint, WallSpan } from '../types';
import { isInsideShape } from './roomShapes';
import { lobby, room, setCurrentRoom, tileMaps } from './state';

type Placement = [type: string, x: number, y: number, rotation: number];

// The lobby needs a workstation for every product of every job, because nothing is added to it.
const LOBBY_FURNITURE: Placement[] = [
  // Lounge
  ['shelf', 0, 1, 0],
  ['shelf', 0, 2, 0],
  ['comicRack', 0, 3, 0],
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

const LOBBY_WALL_ITEMS: Placement[] = [
  ['painting', 0, 1, 0],
  ['window', 0, 7, 0],
  ['window', 1, 0, 1],
  ['neonSign', 4, 0, 1],
  ['window', 7.5, 0, 1],
];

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

  for (const furniture of room.furniture) {
    const definition = CATALOGUE[furniture.type];
    const tileMap = definition.isFlat ? tileMaps.flat : tileMaps.solid;

    for (const tile of getCoveredTiles(definition, furniture.x, furniture.y, furniture.rotation)) {
      tileMap[tile.y][tile.x] = furniture;
    }
  }
}

/** Makes another room the current one. Doesn't move anyone. */
export function switchRoom(newRoom: Room): void {
  setCurrentRoom(newRoom);
  rebuildTileMaps();
}

export function addFurniture(
  type: string,
  x: number,
  y: number,
  rotation = 0,
  state = getInitialState(CATALOGUE[type]),
): Furniture {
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

function getDoorSpan(): WallSpan {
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

/** Finds what hangs at a point on the walls. */
export function findOnWall({ wall, distance, height }: WallPoint): Furniture | null {
  const found = room.furniture.find((furniture) => {
    const definition = CATALOGUE[furniture.type];
    const span = getCoveredSpan(furniture);

    if (!definition.isOnWall || !span || !isOnSamePlane(span, wall)) {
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

    const { door } = room.shape;
    const isDoor = tile.x === door.x && tile.y === door.y;

    return !isDoor && !isCharacterOn(tile, ignoredFurniture);
  });
}

/** Goes to the lobby and puts all of its furniture in place. */
export function furnishLobby(): void {
  lobby.furniture = [];
  switchRoom(lobby);

  for (const placement of [...LOBBY_FURNITURE, ...LOBBY_WALL_ITEMS]) {
    addFurniture(...placement);
  }
}
