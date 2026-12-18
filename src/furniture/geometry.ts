import type { BoxBounds, Point, Vector } from '../types';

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

/**
 * Cuts off everything outside one tile of an item, or returns null if nothing is left.
 * Parts that stick out of the item itself stay whole.
 */
export function cutToTile<Box extends BoxBounds>(box: Box, [tileX, tileY]: Vector, { width, depth }: Size): Box | null {
  const minX = tileX === 0 ? box.minX : Math.max(box.minX, tileX);
  const minY = tileY === 0 ? box.minY : Math.max(box.minY, tileY);
  const maxX = tileX === width - 1 ? box.maxX : Math.min(box.maxX, tileX + 1);
  const maxY = tileY === depth - 1 ? box.maxY : Math.min(box.maxY, tileY + 1);

  return minX < maxX && minY < maxY ? { ...box, minX, minY, maxX, maxY } : null;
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
