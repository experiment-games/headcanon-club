import type { Point, Vector } from '../types';

interface Size {
  width: number;
  depth: number;
}

/** Rotates a point inside an area of the given size, in steps of 90 degrees. */
export function rotatePoint(x: number, y: number, rotation: number, { width, depth }: Size): Vector {
  switch (rotation) {
    case 0:
      return [x, y];
    case 1:
      return [depth - y, x];
    case 2:
      return [width - x, depth - y];
    default:
      return [y, width - x];
  }
}

/** The size of an item after rotation. */
export function getFootprint({ width, depth }: Size, rotation: number): Size {
  return rotation % 2 ? { width: depth, depth: width } : { width, depth };
}

export function listTiles({ width, depth }: Size): Vector[] {
  const tiles: Vector[] = [];

  for (let x = 0; x < width; x++) {
    for (let y = 0; y < depth; y++) {
      tiles.push([x, y]);
    }
  }

  return tiles;
}

/** The room tiles that an item stands on, where nobody can walk. It can hang over the others that it covers. */
export function getBlockedTiles(
  item: Size & { blockedTiles?: Vector[] },
  x: number,
  y: number,
  rotation: number,
): Point[] {
  return getCoveredTiles(item, x, y, rotation, item.blockedTiles);
}

/** The room tile in front of the middle of an item. */
export function getFrontTile(size: Size, x: number, y: number, rotation: number): Point {
  return getCoveredTiles(size, x, y, rotation, [[size.width, Math.floor(size.depth / 2)]])[0];
}

/** The room tiles that an item covers. Pass some of the item's own tiles, such as its seats, to only get those. */
export function getCoveredTiles(
  size: Size,
  x: number,
  y: number,
  rotation: number,
  ownTiles: Vector[] = listTiles(size),
): Point[] {
  return ownTiles.map(([ownX, ownY]) => {
    const [rotatedX, rotatedY] = rotatePoint(ownX + 0.5, ownY + 0.5, rotation, size);

    return { x: x + Math.floor(rotatedX), y: y + Math.floor(rotatedY) };
  });
}
