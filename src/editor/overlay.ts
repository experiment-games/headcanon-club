import { createSpriteCanvas } from '../drawing/canvas';
import { withAlpha } from '../drawing/colour';
import { drawLine, fillPolygon, projectPoint } from '../drawing/pixels';
import { getRoomBounds } from '../rendering/roomBounds';
import { getPointAt, view } from '../rendering/view';
import type { Context2D, Point, RoomShape, TileFloor, Vector } from '../types';
import { findOuterTile } from '../world/outskirts';
import { hasTile } from '../world/roomShapes';
import { room } from '../world/state';
import { LEVEL_HEIGHT } from '../config';

// Draws on top of the room what a developer is about to change, and how high everything is.

const FLAT: TileFloor = { height: 0, slopeX: 0, slopeY: 0 };
const GRID_COLOUR = withAlpha('#1b1650', 0.16);

/** From low to high. */
const LEVEL_COLOURS = [
  '#3f7fe0',
  '#4fd1b8',
  '#6cc873',
  '#ffc94d',
  '#ee8a3c',
  '#ee5a5a',
  '#e2559a',
  '#7b6cf6',
  '#f6efe2',
  '#2a2740',
];
const LEVEL_ALPHA = 0.34;

export interface MarkedTile {
  tile: Point;
  floor: TileFloor;
  colour: string;
}

export const overlay = {
  tiles: [] as MarkedTile[],
  areLevelsShown: false,
  isGridShown: false,
};

/** The floor of a tile in the room, or of the land around it. */
export function getFloorAt({ x, y }: Point): TileFloor {
  if (hasTile(room.shape, x, y)) {
    return room.shape.floors[y][x];
  }

  return (room.shape.isOutdoors && findOuterTile(room.shape, x, y)?.floor) || FLAT;
}

/** The tile at a screen position, also in the land around the room. */
export function pickTile(screenX: number, screenY: number): Point {
  for (let height = room.shape.highestFloor; height >= 0; height--) {
    const { x, y } = getPointAt(screenX, screenY, height);
    const tile = { x: Math.floor(x), y: Math.floor(y) };
    const floor = getFloorAt(tile);

    if (height === 0 || floor.height + (x - tile.x) * floor.slopeX + (y - tile.y) * floor.slopeY >= height) {
      return tile;
    }
  }

  return { x: 0, y: 0 };
}

function listCorners(origin: Vector, { x, y }: Point, { height, slopeX, slopeY }: TileFloor): Vector[] {
  return [
    projectPoint(origin, x, y, height),
    projectPoint(origin, x + 1, y, height + slopeX),
    projectPoint(origin, x + 1, y + 1, height + slopeX + slopeY),
    projectPoint(origin, x, y + 1, height + slopeY),
  ];
}

interface Grid {
  shape: RoomShape;
  hasLevels: boolean;
  canvas: HTMLCanvasElement;
  left: number;
  top: number;
}

let grid: Grid | null = null;

/** The lines between all tiles, and a colour for every level. It only changes along with the shape. */
function createGrid(shape: RoomShape, hasLevels: boolean): Grid {
  const { left, right, top, bottom } = getRoomBounds(shape);
  const { canvas, context } = createSpriteCanvas(right - left, bottom - top);
  const origin: Vector = [-left, -top];

  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      if (!hasTile(shape, x, y)) {
        continue;
      }

      const floor = shape.floors[y][x];
      const [back, right_, front, left_] = listCorners(origin, { x, y }, floor);

      if (hasLevels) {
        const level = Math.round(floor.height / LEVEL_HEIGHT);
        fillPolygon(context, [back, right_, front, left_], withAlpha(LEVEL_COLOURS[level], LEVEL_ALPHA));
      }

      drawLine(context, back, right_, GRID_COLOUR);
      drawLine(context, back, left_, GRID_COLOUR);
    }
  }

  return { shape, hasLevels, canvas, left, top };
}

export function drawOverlay(context: Context2D): void {
  const { tiles, areLevelsShown, isGridShown } = overlay;

  if (isGridShown || areLevelsShown) {
    if (grid?.shape !== room.shape || grid.hasLevels !== areLevelsShown) {
      grid = createGrid(room.shape, areLevelsShown);
    }

    context.drawImage(grid.canvas, view.originX + grid.left, view.originY + grid.top);
  }

  for (const { tile, floor, colour } of tiles) {
    const corners = listCorners([view.originX, view.originY], tile, floor);
    fillPolygon(context, corners, withAlpha(colour, 0.55));
    corners.forEach((corner, i) => drawLine(context, corner, corners[(i + 1) % corners.length], colour));
  }
}
