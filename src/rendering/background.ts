import { DOOR_HEIGHT, TILE_HALF_HEIGHT, TILE_HALF_WIDTH, WALL_HEIGHT } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { shadeColour } from '../drawing/colour';
import { createFloorSurface } from '../drawing/floors';
import { type FloorStyle, FLOORS, WALLS, type WallStyle } from '../drawing/palette';
import { drawLine, fillPolygon, projectPoint } from '../drawing/pixels';
import { getGroundStyles } from '../drawing/snowyGround';
import { createWallSurface, shadeWall, type WallSurface } from '../drawing/walls';
import { getTileNumber } from '../random';
import type { Context2D, Room, RoomShape, Vector, WallSpan } from '../types';
import { getOutskirts } from '../world/outskirts';
import { getGround, hasTile, isWater } from '../world/roomShapes';
import { room } from '../world/state';
import { backgroundCanvas, backgroundContext, foregroundCanvas, foregroundContext } from './canvases';
import { drawEdging, drawOutskirtsGround, getOutskirtsBounds, getOutskirtsEdge, listScenerySteps } from './outskirts';
import { type Step, splitIntoSteps } from './steps';
import { isSnowy } from './surroundings';
import { view } from './view';

const PANELLING_HEIGHT = 22;

/** The size of a stone in a wall. The width and the gap next to it are in tiles. */
const STONE_HEIGHT = 9;
const STONE_WIDTH = 0.75;
const STONE_GAP = 0.06;

const FLOOR_THICKNESS = 6;

/** How far water is below the land next to it, in pixels. */
const BANK_HEIGHT = 3;

const IMAGE_MARGIN = 4;

/** In how many steps the ground of a place outside is painted, and that of the land around it. */
const LAND_STEP_COUNT = 12;

/** The part of a room that stays empty: its walls and floor. */
type RoomLook = Pick<Room, 'shape' | 'floor' | 'wall'>;

export interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Draws rows of stones, where each row starts halfway a stone of the one below. */
function drawStones({ side, start, end, fill }: WallSurface, style: WallStyle): void {
  const length = end - start;
  const colour = shadeWall(side, style.colour);
  fill(0, length, 0, WALL_HEIGHT, shadeColour(colour, -0.28));

  for (let row = 0; row * STONE_HEIGHT < WALL_HEIGHT; row++) {
    const bottom = row * STONE_HEIGHT;
    const top = Math.min(WALL_HEIGHT, bottom + STONE_HEIGHT) - 1;

    for (let i = -1; i < length / STONE_WIDTH; i++) {
      const left = (i + (row % 2) / 2) * STONE_WIDTH;
      const shade = getTileNumber(i + start * 7, row, side === 'left' ? 5 : 6) * 0.2 - 0.12;
      const right = Math.min(length, left + STONE_WIDTH - STONE_GAP);

      if (right > 0) {
        fill(Math.max(0, left), right, bottom, top, shadeColour(colour, shade));
      }
    }
  }

  fill(0, length, WALL_HEIGHT - 3, WALL_HEIGHT, shadeWall(side, style.trim));
}

function drawWall(context: Context2D, origin: Vector, wall: WallSpan, style: WallStyle): void {
  const { side, start, end } = wall;
  const surface = createWallSurface(context, origin, wall);
  const length = end - start;

  if (style.isStone) {
    drawStones(surface, style);

    return;
  }

  const colour = shadeWall(side, style.colour);
  const panellingGap = shadeColour(style.panelling, side === 'left' ? -0.22 : -0.1);
  const skirtingBoard = shadeColour(style.panelling, side === 'left' ? -0.4 : -0.3);
  const trim = shadeWall(side, style.trim);

  surface.fill(0, length, 0, WALL_HEIGHT, colour);

  // Wallpaper stripes
  for (let i = 0; i < length * 2; i++) {
    surface.fill(i / 2 + 0.125, i / 2 + 0.375, 24, WALL_HEIGHT - 3, shadeColour(colour, -0.07));
  }

  // Panelling
  surface.fill(0, length, 0, PANELLING_HEIGHT, shadeWall(side, style.panelling));

  for (let i = 0; i < length; i++) {
    surface.fill(i + 0.47, i + 0.53, 4, PANELLING_HEIGHT, panellingGap);
  }

  surface.fill(0, length, PANELLING_HEIGHT, PANELLING_HEIGHT + 2, trim);
  surface.fill(0, length, 0, 4, skirtingBoard);
  surface.fill(0, length, WALL_HEIGHT - 3, WALL_HEIGHT, trim);
}

function offsetPoint([x, y]: Vector, offsetX: number, offsetY: number): Vector {
  return [x + offsetX, y + offsetY];
}

/** Draws the thickness of a wall along its top. */
function drawWallTop(context: Context2D, origin: Vector, wall: WallSpan, colour: string): void {
  const surface = createWallSurface(context, origin, wall);
  const leftEnd = surface.toScreen(0, WALL_HEIGHT);
  const rightEnd = surface.toScreen(wall.end - wall.start, WALL_HEIGHT);
  const offsetX = wall.side === 'left' ? -4 : 4;

  fillPolygon(
    context,
    [leftEnd, rightEnd, offsetPoint(rightEnd, offsetX, -2), offsetPoint(leftEnd, offsetX, -2)],
    colour,
  );

  // On the screen, a left wall always has a right wall after it, which meets it in a corner at the back.
  if (wall.side === 'left') {
    fillPolygon(
      context,
      [rightEnd, offsetPoint(rightEnd, -4, -2), offsetPoint(rightEnd, 0, -4), offsetPoint(rightEnd, 4, -2)],
      colour,
    );
  }
}

/** Draws the thickness of the walls: along the top, and at both ends. */
function drawWallEdges(context: Context2D, origin: Vector, { walls }: RoomShape, style: WallStyle): void {
  for (const wall of walls) {
    drawWallTop(context, origin, wall, shadeColour(style.colour, 0.3));
  }

  const firstWall = walls[0];
  const lastWall = walls[walls.length - 1];
  const firstSurface = createWallSurface(context, origin, firstWall);
  const lastSurface = createWallSurface(context, origin, lastWall);
  const leftBottom = firstSurface.toScreen(0, 0);
  const leftTop = firstSurface.toScreen(0, WALL_HEIGHT);
  const rightBottom = lastSurface.toScreen(lastWall.end - lastWall.start, 0);
  const rightTop = lastSurface.toScreen(lastWall.end - lastWall.start, WALL_HEIGHT);

  fillPolygon(
    context,
    [leftBottom, leftTop, offsetPoint(leftTop, -4, -2), offsetPoint(leftBottom, -4, -2)],
    shadeColour(shadeWall('left', style.colour), -0.3),
  );
  fillPolygon(
    context,
    [rightBottom, rightTop, offsetPoint(rightTop, 4, -2), offsetPoint(rightBottom, 4, -2)],
    shadeColour(style.colour, -0.35),
  );
}

/** Draws a small sign above the door with an arrow, which shows that the door can be used. */
function drawExitSign({ fill }: WallSurface): void {
  fill(0.2, 0.8, DOOR_HEIGHT + 7, DOOR_HEIGHT + 17, '#2fa59a');
  fill(0.44, 0.56, DOOR_HEIGHT + 11, DOOR_HEIGHT + 15, '#fffdf6');
  fill(0.32, 0.68, DOOR_HEIGHT + 10, DOOR_HEIGHT + 12, '#fffdf6');
  fill(0.44, 0.56, DOOR_HEIGHT + 9, DOOR_HEIGHT + 10, '#fffdf6');
}

function drawDoor(context: Context2D, origin: Vector, { door }: RoomShape, style: WallStyle): void {
  const span: WallSpan = { side: 'left', position: door.x, start: door.y, end: door.y + 1 };
  const surface = createWallSurface(context, origin, span);
  surface.fill(-0.08, 1.08, 0, DOOR_HEIGHT + 4, shadeColour(style.trim, -0.1));
  surface.fill(0.05, 0.95, 0, DOOR_HEIGHT, '#15122b');
  surface.fill(0.05, 0.95, 0, 3, '#3a3566');
  drawExitSign(surface);
}

export function drawFloorTile(
  context: Context2D,
  origin: Vector,
  tileX: number,
  tileY: number,
  style: FloorStyle,
): void {
  const top = projectPoint(origin, tileX, tileY);
  const outline = [top, offsetPoint(top, 16, 8), offsetPoint(top, 0, 16), offsetPoint(top, -16, 8)];
  const surface = [offsetPoint(top, 0, 1), offsetPoint(top, 14, 8), offsetPoint(top, 0, 15), offsetPoint(top, -14, 8)];

  fillPolygon(context, outline, style.line);
  fillPolygon(context, surface, (tileX + tileY) % 2 ? style.oddTile : style.evenTile);

  if (style.seam) {
    drawLine(context, offsetPoint(top, -7, 5), offsetPoint(top, 6, 11), style.seam);
  }
}

/** Draws the thickness of the floor, where it ends at the front of a tile. */
function drawFloorEdges(
  context: Context2D,
  origin: Vector,
  shape: RoomShape,
  x: number,
  y: number,
  line: string,
): void {
  const leftCorner = projectPoint(origin, x, y + 1);
  const frontCorner = projectPoint(origin, x + 1, y + 1);
  const rightCorner = projectPoint(origin, x + 1, y);
  const lower = (point: Vector) => offsetPoint(point, 0, FLOOR_THICKNESS);

  if (!hasTile(shape, x, y + 1)) {
    const corners = [leftCorner, frontCorner, lower(frontCorner), lower(leftCorner)];
    fillPolygon(context, corners, shadeColour(line, -0.2));
  }

  if (!hasTile(shape, x + 1, y)) {
    const corners = [rightCorner, frontCorner, lower(frontCorner), lower(rightCorner)];
    fillPolygon(context, corners, shadeColour(line, -0.42));
  }
}

function listTiles(shape: RoomShape): Vector[] {
  return shape.tiles.flatMap((row, y) =>
    [...row].flatMap((_letter, x): Vector[] => (hasTile(shape, x, y) ? [[x, y]] : [])),
  );
}

function drawFloor(context: Context2D, origin: Vector, shape: RoomShape, style: FloorStyle): void {
  const tiles = listTiles(shape);

  for (const [x, y] of tiles) {
    drawFloorTile(context, origin, x, y, style);
  }

  for (const [x, y] of tiles) {
    drawFloorEdges(context, origin, shape, x, y, style.line);
  }
}

/** The colour of the side of the land on a tile, or null if there is no land. */
type FindEdge = (x: number, y: number) => string | null;

/** Draws the sides of the land at the back of a tile with water. */
function drawBanks(context: Context2D, origin: Vector, x: number, y: number, findEdge: FindEdge): void {
  const backCorner = projectPoint(origin, x, y);

  const drawBank = (edge: string | null, corner: Vector, shade: number) => {
    if (edge) {
      const lower = (point: Vector) => offsetPoint(point, 0, BANK_HEIGHT);
      const corners = [backCorner, corner, lower(corner), lower(backCorner)];
      fillPolygon(context, corners, shadeColour(edge, shade));
    }
  };

  drawBank(findEdge(x - 1, y), projectPoint(origin, x, y + 1), -0.2);
  drawBank(findEdge(x, y - 1), projectPoint(origin, x + 1, y), 0);
}

/** Draws the ground of a place outside. It has sides where it ends, unless there is land around it. */
function drawGround(
  context: Context2D,
  origin: Vector,
  shape: RoomShape,
  hasOutskirts: boolean,
  tiles = listTiles(shape),
): void {
  const hasSnow = isSnowy(shape);
  const styles = getGroundStyles(hasSnow);

  const findEdge: FindEdge = (x, y) => {
    const ground = getGround(shape, x, y);

    if (ground) {
      return isWater(ground) ? null : styles[ground].edge;
    }

    return hasOutskirts ? getOutskirtsEdge(shape, x, y, hasSnow) : null;
  };

  for (const [x, y] of tiles) {
    const ground = getGround(shape, x, y) ?? 'grass';
    const surface = createFloorSurface(context, projectPoint(origin, x, y), { width: 1, depth: 1 }, { x, y });
    styles[ground].draw(surface);

    if (!hasOutskirts) {
      drawFloorEdges(context, origin, shape, x, y, styles[ground].edge);
    }

    if (isWater(ground)) {
      drawBanks(context, origin, x, y, findEdge);
    }
  }
}

function drawEmptyRoom(context: Context2D, origin: Vector, { shape, floor, wall }: RoomLook): void {
  if (shape.isOutdoors) {
    drawGround(context, origin, shape, false);

    return;
  }

  const wallStyle = WALLS[wall];

  for (const span of shape.walls) {
    drawWall(context, origin, span, wallStyle);
  }

  drawWallEdges(context, origin, shape, wallStyle);
  drawDoor(context, origin, shape, wallStyle);
  drawFloor(context, origin, shape, FLOORS[floor]);
}

/** How far a room reaches on the screen from its tile 0,0, which doesn't have to be part of the room. */
export function getRoomBounds(shape: RoomShape): Bounds {
  const tiles = listTiles(shape);
  const columns = tiles.map(([x, y]) => x - y);
  const rows = tiles.map(([x, y]) => x + y);

  return {
    left: (Math.min(...columns) - 1) * TILE_HALF_WIDTH,
    right: (Math.max(...columns) + 1) * TILE_HALF_WIDTH,
    top: Math.min(...rows) * TILE_HALF_HEIGHT - WALL_HEIGHT,
    bottom: (Math.max(...rows) + 2) * TILE_HALF_HEIGHT + FLOOR_THICKNESS,
  };
}

/** A picture of a room, to draw on. */
interface RoomImage {
  canvas: HTMLCanvasElement;
  context: Context2D;
  /** Where the back corner of tile 0,0 is inside the image. */
  origin: Vector;
}

/** Draws a picture of the walls and floor of a room. */
export function createEmptyRoomImage(look: RoomLook): RoomImage {
  const { left, right, top, bottom } = getRoomBounds(look.shape);
  const { canvas, context } = createSpriteCanvas(right - left + IMAGE_MARGIN * 2, bottom - top + IMAGE_MARGIN * 2);
  const origin: Vector = [IMAGE_MARGIN - left, IMAGE_MARGIN - top];
  drawEmptyRoom(context, origin, look);

  return { canvas, context, origin };
}

/** Where the repainted background starts, in low-resolution pixels from tile 0,0. */
let backgroundStart: Vector = [0, 0];

/** The place outside that is on the background, which is kept because its land takes long to paint. */
let paintedLandscape: RoomShape | null = null;

function resizeCanvases({ left, right, top, bottom }: Bounds): Vector {
  backgroundStart = [left - IMAGE_MARGIN, top - IMAGE_MARGIN];

  for (const canvas of [backgroundCanvas, foregroundCanvas]) {
    canvas.width = right - left + IMAGE_MARGIN * 2;
    canvas.height = bottom - top + IMAGE_MARGIN * 2;
  }

  return [-backgroundStart[0], -backgroundStart[1]];
}

/** Everything to paint for a place outside and the land around it. Some of what stands there is in front of the place. */
function listLandscapeSteps(shape: RoomShape): Step[] {
  if (paintedLandscape === shape) {
    return [];
  }

  const hasSnow = isSnowy(shape);
  let origin: Vector = [0, 0];

  return [
    () => {
      paintedLandscape = null;
      origin = resizeCanvases(getOutskirtsBounds(shape));
    },
    ...splitIntoSteps(
      LAND_STEP_COUNT,
      () => getOutskirts(shape),
      (tiles) => drawOutskirtsGround(backgroundContext, origin, tiles, hasSnow),
    ),
    ...splitIntoSteps(
      LAND_STEP_COUNT,
      () => listTiles(shape),
      (tiles) => drawGround(backgroundContext, origin, shape, true, tiles),
    ),
    () => drawEdging(backgroundContext, origin, shape, hasSnow),
    ...listScenerySteps(backgroundContext, foregroundContext, () => origin, shape, hasSnow),
    () => {
      paintedLandscape = shape;
    },
  ];
}

/** Everything to paint for the walls and floor of the current room. Do all of it, and in this order. */
export function listBackgroundSteps(): Step[] {
  if (room.shape.isOutdoors) {
    return listLandscapeSteps(room.shape);
  }

  return [
    () => {
      paintedLandscape = null;
      drawEmptyRoom(backgroundContext, resizeCanvases(getRoomBounds(room.shape)), room);
    },
  ];
}

/** Repaints the walls and floor at once. Only needed when the room or its style changes. */
export function paintBackground(): void {
  listBackgroundSteps().forEach((step) => step());
}

/** Draws the painted walls and floor where they are in the view. */
export function drawBackground(context: Context2D): void {
  context.drawImage(backgroundCanvas, view.originX + backgroundStart[0], view.originY + backgroundStart[1]);
}

/** Draws what is in front of the room, over everything in it. */
export function drawForeground(context: Context2D): void {
  context.drawImage(foregroundCanvas, view.originX + backgroundStart[0], view.originY + backgroundStart[1]);
}
