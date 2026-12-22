import { type DrawItem, listDrawnItems } from './rendering/drawList';
import type { Character, Point } from './types';
import { room, tileMaps } from './world/state';

// Tells what is in the way in a picture that a scene set up: what covers someone, and what stands between two people. It
// looks at what was drawn in the last frame.

/** From how much of someone covered a scene gets a warning. Feet behind a low plant are fine. */
const COVERED_WARNING = 0.2;

/** Who are this close, in tiles, are taken to be together, so nothing should stand between them. */
const TOGETHER_DISTANCE = 4;

/** How far apart the points are along a line between two tiles, in tiles. */
const LINE_STEP = 0.25;

export interface Cover {
  /** How much of them can't be seen, from 0 to 1. */
  share: number;
  /** What is in front of them: ids of furniture, and names of people. */
  by: string[];
}

export function getCharacterName(character: Character): string {
  return character.isPlayer ? 'player' : character.name;
}

function describe({ furniture, character }: DrawItem): string {
  return furniture?.type ?? (character ? getCharacterName(character) : 'something of the activity');
}

function isDrawnAt({ sprite, x, y }: DrawItem, screenX: number, screenY: number): boolean {
  const spriteX = screenX - x;
  const spriteY = screenY - y;
  const isInside = spriteX >= 0 && spriteX < sprite.width && spriteY >= 0 && spriteY < sprite.height;

  return isInside && sprite.mask[spriteY * sprite.width + spriteX] > 0;
}

/** Whether someone was drawn in the last frame, which is not the case outside the view. */
export function isOnScreen(character: Character): boolean {
  return listDrawnItems().some((item) => item.character === character);
}

/** How much of someone is behind something else. A seat that they are in doesn't count. */
export function findCover(character: Character): Cover {
  const items = listDrawnItems();
  const own = items.filter((item) => item.character === character);
  const covering = new Set<string>();
  let pixelCount = 0;
  let coveredCount = 0;

  for (const item of own) {
    for (let spriteY = 0; spriteY < item.sprite.height; spriteY++) {
      for (let spriteX = 0; spriteX < item.sprite.width; spriteX++) {
        const screenX = item.x + spriteX;
        const screenY = item.y + spriteY;

        if (!isDrawnAt(item, screenX, screenY)) {
          continue;
        }

        pixelCount++;
        const top = items.findLast((other) => isDrawnAt(other, screenX, screenY));
        const isOwnSeat = top?.furniture !== undefined && top.furniture === character.seat?.furniture;

        if (top && top.character !== character && !isOwnSeat) {
          coveredCount++;
          covering.add(describe(top));
        }
      }
    }
  }

  return { share: pixelCount ? coveredCount / pixelCount : 0, by: [...covering] };
}

/** The tiles that a straight line from one tile to another goes over, without those two. */
function listTilesBetween(from: Point, to: Point): Point[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const tiles = new Map<string, Point>();

  for (let along = LINE_STEP; along < length; along += LINE_STEP) {
    const share = along / length;
    const tile = { x: Math.round(from.x + (to.x - from.x) * share), y: Math.round(from.y + (to.y - from.y) * share) };
    const isEnd = [from, to].some(({ x, y }) => x === tile.x && y === tile.y);

    if (!isEnd) {
      tiles.set(`${tile.x},${tile.y}`, tile);
    }
  }

  return [...tiles.values()];
}

/** What stands on the floor between two people: ids of furniture, and names of others. */
export function listBetween(one: Character, other: Character): string[] {
  const found = new Set<string>();

  for (const { x, y } of listTilesBetween(one, other)) {
    const furniture = tileMaps.overhead[y]?.[x];
    const someone = room.characters.find((character) => character.x === x && character.y === y);

    if (furniture) {
      found.add(furniture.type);
    }

    if (someone) {
      found.add(getCharacterName(someone));
    }
  }

  return [...found];
}

function formatShare(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/**
 * What could be wrong in a picture of these people: who can't be seen, or is mostly behind something, and what stands
 * between those who are close together.
 */
export function listSightProblems(characters: Character[]): string[] {
  const problems: string[] = [];

  for (const character of characters) {
    const name = getCharacterName(character);
    const cover = findCover(character);

    if (!isOnScreen(character)) {
      problems.push(`${name} is not in the view.`);
    } else if (cover.share >= COVERED_WARNING) {
      problems.push(`${formatShare(cover.share)} of ${name} is behind ${cover.by.join(', ')}.`);
    }
  }

  characters.forEach((one, i) => {
    for (const other of characters.slice(i + 1)) {
      const isTogether = Math.hypot(one.x - other.x, one.y - other.y) <= TOGETHER_DISTANCE;
      const between = isTogether ? listBetween(one, other) : [];

      if (between.length) {
        problems.push(`${between.join(', ')} stands between ${getCharacterName(one)} and ${getCharacterName(other)}.`);
      }
    }
  });

  return problems;
}
