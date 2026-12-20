import { DOOR_HEIGHT, TILE_HALF_HEIGHT, TILE_HALF_WIDTH, WALL_HEIGHT } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { shadeColour } from '../drawing/colour';
import { createFloorSurface } from '../drawing/floors';
import { drawGlassDoor, drawGlassFrame } from '../drawing/glassWall';
import { type FloorStyle, FLOORS, GLASSHOUSE, WALLS, type WallStyle } from '../drawing/palette';
import { drawLine, fillPolygon, projectPoint } from '../drawing/pixels';
import { getGroundStyles } from '../drawing/snowyGround';
import { createWallSurface, shadeWall, type WallSurface } from '../drawing/walls';
import { getTileNumber } from '../random';
import type { Context2D, Room, RoomShape, Vector, Wall, WallSpan } from '../types';
import { getOutskirts, isAboveCity } from '../world/outskirts';
import { getGround, getWallHeight, hasTile } from '../world/roomShapes';
import { room } from '../world/state';
import { backgroundCanvas, backgroundContext, foregroundCanvas, foregroundContext } from './canvases';
import { drawPicturedGardenView, hasGlassWalls, listGardenSteps } from './gardenView';
import { drawFrontSides, drawLedges, drawSteps, type FindLand, isSloping, raiseOrigin } from './ledges';
import {
  createSceneryPictures,
  drawEdging,
  drawFoundation,
  drawOutskirtsGround,
  drawRailings,
  findInnerLand,
  findOuterLand,
  getFade,
  getOutskirtsBounds,
  shadeSlope,
} from './outskirts';
import { drawBridges, drawRoadLines } from './roads';
import { type Step, splitIntoSteps } from './steps';
import { isSnowy } from './surroundings';
import { view } from './view';
import { getWallOrigin } from './walls';

const PANELLING_HEIGHT = 22;

/** The size of a stone in a wall. The width and the gap next to it are in tiles. */
const STONE_HEIGHT = 9;
const STONE_WIDTH = 0.75;
const STONE_GAP = 0.06;

const FLOOR_THICKNESS = 6;

/** Space around a room for the thickness of its walls, and for what stands on top of them. */
const IMAGE_MARGIN = 14;

/** How wide the ball on a wall of glass is at every row, in pixels. */
const FINIAL_BALL = [2, 4, 6, 6, 6, 4];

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

/** Draws rows of stones, where each row starts halfway a stone of the one below. They go on along the whole wall. */
function drawStones(
  { side, start, end, fill }: WallSurface,
  style: WallStyle,
  { base, height }: { base: number; height: number },
): void {
  const length = end - start;
  const colour = shadeWall(side, style.colour);
  fill(0, length, -base, height, shadeColour(colour, -0.28));

  for (let row = 0; row * STONE_HEIGHT < base + height; row++) {
    const bottom = row * STONE_HEIGHT - base;
    const top = Math.min(height, bottom + STONE_HEIGHT) - 1;

    for (let i = -1; i < length / STONE_WIDTH; i++) {
      const left = (i + (row % 2) / 2) * STONE_WIDTH;
      const shade = getTileNumber(i + start * 7, row, side === 'left' ? 5 : 6) * 0.2 - 0.12;
      const right = Math.min(length, left + STONE_WIDTH - STONE_GAP);

      if (right > 0) {
        fill(Math.max(0, left), right, bottom, top, shadeColour(colour, shade));
      }
    }
  }

  fill(0, length, height - 3, height, shadeWall(side, style.trim));
}

function drawWall(context: Context2D, origin: Vector, shape: RoomShape, wall: Wall, style: WallStyle): void {
  const { side, start, end, base } = wall;
  const surface = createWallSurface(context, raiseOrigin(origin, base), wall);
  const height = getWallHeight(shape, wall);
  const length = end - start;

  if (style.material === 'stone') {
    drawStones(surface, style, { base, height });

    return;
  }

  if (style.material === 'glass') {
    drawGlassFrame(surface, { base, height });

    return;
  }

  const colour = shadeWall(side, style.colour);
  const panellingGap = shadeColour(style.panelling, side === 'left' ? -0.22 : -0.1);
  const skirtingBoard = shadeColour(style.panelling, side === 'left' ? -0.4 : -0.3);
  const trim = shadeWall(side, style.trim);

  surface.fill(0, length, 0, height, colour);

  // Steps go down along the wall. Everywhere else, the floor covers this.
  surface.fill(0, length, -base, 0, skirtingBoard);

  // Wallpaper stripes
  for (let i = 0; i < length * 2; i++) {
    surface.fill(i / 2 + 0.125, i / 2 + 0.375, 24, height - 3, shadeColour(colour, -0.07));
  }

  // Panelling
  surface.fill(0, length, 0, PANELLING_HEIGHT, shadeWall(side, style.panelling));

  for (let i = 0; i < length; i++) {
    surface.fill(i + 0.47, i + 0.53, 4, PANELLING_HEIGHT, panellingGap);
  }

  surface.fill(0, length, PANELLING_HEIGHT, PANELLING_HEIGHT + 2, trim);
  surface.fill(0, length, 0, 4, skirtingBoard);
  surface.fill(0, length, height - 3, height, trim);
}

function offsetPoint([x, y]: Vector, offsetX: number, offsetY: number): Vector {
  return [x + offsetX, y + offsetY];
}

/** Draws the thickness of a wall along its top, which is where the heights of the origin start. */
function drawWallTop(context: Context2D, origin: Vector, wall: Wall, nextWall: Wall | undefined, colour: string): void {
  const surface = createWallSurface(context, origin, wall);
  const leftEnd = surface.toScreen(0, 0);
  const rightEnd = surface.toScreen(wall.end - wall.start, 0);
  const offsetX = wall.side === 'left' ? -4 : 4;

  fillPolygon(
    context,
    [leftEnd, rightEnd, offsetPoint(rightEnd, offsetX, -2), offsetPoint(leftEnd, offsetX, -2)],
    colour,
  );

  // A left wall meets the right wall after it in a corner at the back.
  if (wall.side === 'left' && nextWall?.side === 'right') {
    fillPolygon(
      context,
      [rightEnd, offsetPoint(rightEnd, -4, -2), offsetPoint(rightEnd, 0, -4), offsetPoint(rightEnd, 4, -2)],
      colour,
    );
  }
}

/** Draws a post with a ball on it, at a point along the top of a wall. */
function drawFinial(context: Context2D, [x, y]: Vector): void {
  const middle = Math.round(x);
  const bottom = Math.round(y);
  const { frame, door } = GLASSHOUSE;
  context.fillStyle = shadeColour(frame, -0.2);
  context.fillRect(middle - 2, bottom - 4, 4, 4);
  context.fillStyle = frame;
  context.fillRect(middle - 2, bottom - 4, 3, 4);

  FINIAL_BALL.forEach((width, row) => {
    const top = bottom - 4 - FINIAL_BALL.length + row;
    context.fillStyle = shadeColour(door, -0.35);
    context.fillRect(middle - width / 2, top, width, 1);
    context.fillStyle = door;
    context.fillRect(middle - width / 2, top, width - 2, 1);
  });

  context.fillStyle = shadeColour(door, 0.6);
  context.fillRect(middle - 2, bottom - 9, 2, 1);
}

/** Puts a finial on both ends of walls of glass, and on every corner at the back. */
function drawFinials(context: Context2D, origin: Vector, { walls, highestFloor }: RoomShape): void {
  const topOrigin = raiseOrigin(origin, highestFloor + WALL_HEIGHT);

  walls.forEach((wall, i) => {
    const { toScreen } = createWallSurface(context, topOrigin, wall);

    if (i === 0) {
      drawFinial(context, offsetPoint(toScreen(0, 0), -2, -1));
    } else if (wall.side === 'right' && walls[i - 1].side === 'left') {
      drawFinial(context, offsetPoint(toScreen(0, 0), 0, -1));
    }

    if (i === walls.length - 1) {
      drawFinial(context, offsetPoint(toScreen(wall.end - wall.start, 0), 2, -1));
    }
  });
}

/** Draws the thickness of the walls: along the top, and at both ends. */
function drawWallEdges(context: Context2D, origin: Vector, shape: RoomShape, style: WallStyle): void {
  const { walls, highestFloor } = shape;
  const topOrigin = raiseOrigin(origin, highestFloor + WALL_HEIGHT);
  const colour = style.material === 'glass' ? style.trim : style.colour;

  walls.forEach((wall, i) => {
    drawWallTop(context, topOrigin, wall, walls[i + 1], shadeColour(colour, 0.3));
  });

  const firstWall = walls[0];
  const lastWall = walls[walls.length - 1];
  const firstSurface = createWallSurface(context, raiseOrigin(origin, firstWall.base), firstWall);
  const lastSurface = createWallSurface(context, raiseOrigin(origin, lastWall.base), lastWall);
  const leftBottom = firstSurface.toScreen(0, 0);
  const leftTop = firstSurface.toScreen(0, getWallHeight(shape, firstWall));
  const rightBottom = lastSurface.toScreen(lastWall.end - lastWall.start, 0);
  const rightTop = lastSurface.toScreen(lastWall.end - lastWall.start, getWallHeight(shape, lastWall));

  fillPolygon(
    context,
    [leftBottom, leftTop, offsetPoint(leftTop, -4, -2), offsetPoint(leftBottom, -4, -2)],
    shadeColour(shadeWall('left', colour), -0.3),
  );
  fillPolygon(
    context,
    [rightBottom, rightTop, offsetPoint(rightTop, 4, -2), offsetPoint(rightBottom, 4, -2)],
    shadeColour(colour, -0.35),
  );

  if (style.material === 'glass') {
    drawFinials(context, origin, shape);
  }
}

/** Draws a small sign above the door with an arrow, which shows that the door can be used. */
function drawExitSign({ fill }: WallSurface): void {
  fill(0.2, 0.8, DOOR_HEIGHT + 7, DOOR_HEIGHT + 17, '#2fa59a');
  fill(0.44, 0.56, DOOR_HEIGHT + 11, DOOR_HEIGHT + 15, '#fffdf6');
  fill(0.32, 0.68, DOOR_HEIGHT + 10, DOOR_HEIGHT + 12, '#fffdf6');
  fill(0.44, 0.56, DOOR_HEIGHT + 9, DOOR_HEIGHT + 10, '#fffdf6');
}

function drawDoor(context: Context2D, origin: Vector, shape: RoomShape, style: WallStyle): void {
  const { door } = shape;
  const span: WallSpan = { side: 'left', position: door.x, start: door.y, end: door.y + 1 };
  const surface = createWallSurface(context, getWallOrigin(origin, shape, span), span);

  if (style.material === 'glass') {
    drawGlassDoor(surface);
    drawExitSign(surface);

    return;
  }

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

function listTiles(shape: RoomShape): Vector[] {
  return shape.tiles.flatMap((row, y) =>
    [...row].flatMap((_letter, x): Vector[] => (hasTile(shape, x, y) ? [[x, y]] : [])),
  );
}

function drawFloor(context: Context2D, origin: Vector, shape: RoomShape, style: FloorStyle): void {
  const findLand: FindLand = (x, y) =>
    hasTile(shape, x, y) ? { floor: shape.floors[y][x], hasSteps: true, edge: style.line, bank: 0 } : null;

  for (const [x, y] of listTiles(shape)) {
    const floor = shape.floors[y][x];

    if (isSloping(floor)) {
      const corner = projectPoint(origin, x, y, floor.height);
      drawSteps(context, corner, floor, (x + y) % 2 ? style.oddTile : style.evenTile);
    } else {
      drawFloorTile(context, raiseOrigin(origin, floor.height), x, y, style);
    }

    drawLedges(context, origin, { x, y }, findLand);
    drawFrontSides(context, origin, { x, y }, findLand, FLOOR_THICKNESS);
  }
}

/** Draws the ground of a place outside. It has sides where it ends, unless there is land around it. */
function drawGround(
  context: Context2D,
  origin: Vector,
  shape: RoomShape,
  hasOutskirts: boolean,
  tiles = listTiles(shape),
): void {
  const styles = getGroundStyles(isSnowy(shape));
  const findLand: FindLand = (x, y) => findInnerLand(shape, x, y) ?? (hasOutskirts ? findOuterLand(shape, x, y) : null);

  for (const [x, y] of tiles) {
    const { draw, steps } = styles[getGround(shape, x, y) ?? 'grass'];
    const floor = shape.floors[y][x];
    const corner = projectPoint(origin, x, y, floor.height);

    if (isSloping(floor) && steps) {
      drawSteps(context, corner, floor, steps);
    } else {
      const surface = createFloorSurface(context, corner, { width: 1, depth: 1 }, { x, y }, floor);
      draw(surface);
      shadeSlope(surface, floor);
    }

    drawLedges(context, origin, { x, y }, findLand);

    if (!hasOutskirts) {
      drawFrontSides(context, origin, { x, y }, findLand, FLOOR_THICKNESS);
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
    drawWall(context, origin, shape, span, wallStyle);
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
    top: Math.min(...rows) * TILE_HALF_HEIGHT - shape.highestFloor - WALL_HEIGHT,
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

  if (hasGlassWalls(look)) {
    drawPicturedGardenView(context, origin, look.shape);
  }

  return { canvas, context, origin };
}

/** Where the repainted background starts, in low-resolution pixels from tile 0,0. */
let backgroundStart: Vector = [0, 0];

/** The place outside that is on the background, which is kept because its land takes long to paint. */
let paintedLandscape: RoomShape | null = null;

/** Whether that one was painted with snow. */
let hasPaintedSnow = false;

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
  const hasSnow = isSnowy(shape);

  if (paintedLandscape === shape && hasPaintedSnow === hasSnow) {
    return [];
  }

  let origin: Vector = [0, 0];
  const scenery = createSceneryPictures(() => origin, shape, hasSnow);

  /** The city is so far below that all of it can be drawn before the place, apart from what hides a bridge. */
  const drawCity = () => {
    scenery.draw(backgroundContext, 'behind');
    drawFoundation(backgroundContext, origin, shape);
    scenery.draw(backgroundContext, 'inFront');
    drawBridges(backgroundContext, origin, shape, getFade);
    scenery.draw(backgroundContext, 'beforeBridge');
  };

  return [
    () => {
      paintedLandscape = null;
      origin = resizeCanvases(getOutskirtsBounds(shape));
    },
    ...splitIntoSteps(
      LAND_STEP_COUNT,
      () => getOutskirts(shape),
      (tiles) => drawOutskirtsGround(backgroundContext, origin, shape, tiles),
    ),
    ...scenery.steps,
    () => {
      if (isAboveCity(shape)) {
        drawCity();
      }
    },
    ...splitIntoSteps(
      LAND_STEP_COUNT,
      () => listTiles(shape),
      (tiles) => drawGround(backgroundContext, origin, shape, true, tiles),
    ),
    () => drawEdging(backgroundContext, origin, shape, hasSnow),
    () => {
      if (isAboveCity(shape)) {
        drawRoadLines(backgroundContext, origin, shape);
        scenery.drawLevelParts(backgroundContext);
        drawRailings(backgroundContext, foregroundContext, origin, shape);
      } else {
        scenery.draw(backgroundContext, 'behind');
        scenery.draw(foregroundContext, 'inFront');
      }

      paintedLandscape = shape;
      hasPaintedSnow = hasSnow;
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
    ...listGardenSteps(),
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
