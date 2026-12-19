import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles, getFrontTile } from '../furniture/geometry';
import type { Furniture, Point } from '../types';
import { getEntranceTile } from '../world/doors';
import { findPath, isPassable, STRAIGHT_DIRECTIONS } from '../world/pathfinding';
import type { PlaceData } from '../world/places';
import { canPlace } from '../world/room';
import { getWallColumns, isEvenFloor, isInsideShape, isStepLevel } from '../world/roomShapes';
import { room, tileMaps } from '../world/state';

// Finds what is wrong with the current room, for a developer who edits it. Everything can be saved anyway, because it's
// easier to change things one by one. The tests of the public rooms find the same.

export interface Problem {
  text: string;
  tile: Point;
}

function getKey({ x, y }: Point): string {
  return `${x},${y}`;
}

/** Everywhere that someone can walk from a tile in a room without furniture. */
function listConnectedTiles(start: Point): Set<string> {
  const keys = new Set([getKey(start)]);
  const queue = [start];

  for (const tile of queue) {
    for (const [stepX, stepY] of STRAIGHT_DIRECTIONS) {
      const next = { x: tile.x + stepX, y: tile.y + stepY };
      const isNew = !keys.has(getKey(next)) && isInsideShape(room.shape, next.x, next.y);

      if (isNew && isStepLevel(room.shape, tile, next)) {
        keys.add(getKey(next));
        queue.push(next);
      }
    }
  }

  return keys;
}

function canReach({ x, y }: Point): boolean {
  const { door } = room.shape;
  const end = findPath(door, { x, y })?.at(-1) ?? door;

  return end.x === x && end.y === y;
}

/** One problem for every part of the floor that has no way to it, such as a hill without steps. */
function listCutOffParts(): Problem[] {
  const { width, depth, door } = room.shape;
  const reached = listConnectedTiles(door);
  const problems: Problem[] = [];

  for (let y = 0; y < depth; y++) {
    for (let x = 0; x < width; x++) {
      if (isInsideShape(room.shape, x, y) && !reached.has(getKey({ x, y }))) {
        listConnectedTiles({ x, y }).forEach((key) => reached.add(key));
        problems.push({ text: 'There is no way to this part', tile: { x, y } });
      }
    }
  }

  return problems;
}

function listDoorProblems(): Problem[] {
  const { door, walls, isOutdoors } = room.shape;
  const problems: string[] = [];

  if (!isInsideShape(room.shape, door.x, door.y)) {
    return [{ text: 'The door has no floor', tile: door }];
  }

  if (!isEvenFloor(room.shape, [door])) {
    problems.push('The door is on steps');
  }

  if (tileMaps.solid[door.y][door.x]) {
    problems.push('Something stands in front of the door');
  }

  const hasWall = walls.some(
    ({ side, position, start, end }) => side === 'left' && position === door.x && door.y >= start && door.y < end,
  );

  if (!isOutdoors && !hasWall) {
    problems.push('The door needs a left wall behind it');
  }

  return problems.map((text) => ({ text, tile: door }));
}

/** Walls that stand in front of floor. There can only be one behind every column of the screen. */
function listWallProblems(): Problem[] {
  const columns = room.shape.walls.map((wall) => ({ wall, ...getWallColumns(wall) }));

  return columns.slice(1).flatMap(({ wall, left }, i) => {
    const { side, position, start } = wall;
    const tile = side === 'left' ? { x: position, y: start } : { x: start, y: position };

    return left === columns[i].right ? [] : [{ text: 'A wall hides the floor behind it', tile }];
  });
}

/** Where people stand to use a piece, or where they come out of it. Null if any side is fine. */
function getUseTile({ type, x, y, rotation }: Furniture): Point | null {
  const definition = CATALOGUE[type];

  if (definition.useTile) {
    return getCoveredTiles(definition, x, y, rotation, [definition.useTile])[0];
  }

  return definition.isTeleporter ? getFrontTile(definition, x, y, rotation) : null;
}

function listFurnitureProblems(): Problem[] {
  return room.furniture.flatMap((piece) => {
    const { type, x, y, rotation } = piece;
    const definition = CATALOGUE[type];
    const entrance = getEntranceTile(piece);
    const useTile = getUseTile(piece);
    const tile = { x: Math.floor(x), y: Math.floor(y) };
    const problems: Problem[] = [];

    if (!canPlace(definition, x, y, rotation, piece)) {
      problems.push({ text: `${definition.name} doesn't fit here`, tile });
    }

    if (entrance && !(isPassable(entrance.x, entrance.y, false) && canReach(entrance))) {
      problems.push({ text: `Nobody can get to the door of ${definition.name}`, tile: entrance });
    }

    if (useTile && !(isPassable(useTile.x, useTile.y, false) && canReach(useTile))) {
      problems.push({
        text: `${definition.name} can only be used from here, but nobody can stand here`,
        tile: useTile,
      });
    }

    return problems;
  });
}

function listGuestProblems({ guests }: PlaceData): Problem[] {
  return guests.flatMap(([name, x, y]) => {
    const isFlying = room.characters.some((guest) => guest.name === name && guest.isFlying);
    const isTogether = guests.some(([other, otherX, otherY]) => other !== name && otherX === x && otherY === y);

    if (!isPassable(x, y, isFlying)) {
      return [{ text: `${name} can't stand here`, tile: { x, y } }];
    }

    if (isTogether) {
      return [{ text: `${name} stands in someone else`, tile: { x, y } }];
    }

    return isFlying || canReach({ x, y }) ? [] : [{ text: `${name} has no way out`, tile: { x, y } }];
  });
}

/** Lists everything that is wrong with the current room, which has to look like this data. */
export function listProblems(data: PlaceData): Problem[] {
  const doorProblems = listDoorProblems();
  const { door } = room.shape;

  // Nothing can be reached from a door without floor, and that would be a long list.
  return isInsideShape(room.shape, door.x, door.y)
    ? [
        ...doorProblems,
        ...listWallProblems(),
        ...listCutOffParts(),
        ...listFurnitureProblems(),
        ...listGuestProblems(data),
      ]
    : doorProblems;
}
