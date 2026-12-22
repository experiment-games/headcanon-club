import { createSpriteCanvas, getContext } from '../drawing/canvas';
import { drawLine, fillPolygon, projectPoint } from '../drawing/pixels';
import { getTileNumber } from '../random';
import type { TreasureMap } from '../treasure/treasureMap';
import type { Context2D, GroundKind, Point, RoomShape, Vector } from '../types';
import { getFloorHeight, getGround, getHeightOn, isWater } from '../world/roomShapes';
import { drawPicturedSolidFurniture } from './drawList';
import { drawLedges, type FindLand } from './ledges';
import { isSnowy, PICTURE_SURROUNDINGS } from './surroundings';

// Draws a map of what is really there, in ink on old paper. The ground is only outlined, so that the things on it stand
// out. Those are the same pictures as in the place itself, because that is how the player recognises them.

const PAPER = '#ecd8a8';
const INK = '#5b3a20';
const CROSS = '#cf3a2c';

/** What each kind of ground looks like on paper. */
const GROUND_COLOURS: Record<GroundKind, string> = {
  grass: PAPER,
  path: '#dcc28a',
  plaza: '#d6bb84',
  sand: '#f3e5bf',
  water: '#b9c4ad',
  sea: '#b9c4ad',
  jetty: '#c39a62',
  road: '#cdb27a',
  pavement: '#d6bb84',
  plates: '#cfb27c',
  quay: '#c9b98c',
};

const WAVE = '#93a68f';
const SHORE = '#a98557';

/** The side of higher ground. */
const LEDGE = '#d2b27a';

/** The tones of everything that stands on the ground, from dark to light, and how light a pixel is for each. */
const TONES: [upTo: number, colour: Vector3][] = [
  [0.2, [91, 58, 32]],
  [0.42, [139, 98, 58]],
  [0.62, [181, 141, 92]],
  [0.82, [214, 182, 130]],
  [1, [247, 235, 204]],
];

type Vector3 = [red: number, green: number, blue: number];

/** How far the edge of the paper is torn away at most, in pixels. */
const TORN_EDGE = 3;

const CROSS_SIZE = 6;

/** How far outside the picture something can stand and still stick into it, in pixels. */
const FURNITURE_MARGIN = 130;

function isDifferent(shape: RoomShape, x: number, y: number, ground: GroundKind): boolean {
  return getGround(shape, x, y) !== ground;
}

function drawPaperGround(context: Context2D, origin: Vector, shape: RoomShape): void {
  const projectCorner = (tile: Point, stepX: number, stepY: number) => {
    const x = tile.x + stepX;
    const y = tile.y + stepY;

    return projectPoint(origin, x, y, getHeightOn(shape, tile, x, y));
  };

  const findLand: FindLand = (x, y) =>
    getGround(shape, x, y) ? { floor: shape.floors[y][x], hasSteps: false, edge: LEDGE, bank: 0 } : null;

  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      const ground = getGround(shape, x, y);

      if (!ground) {
        continue;
      }

      const tile = { x, y };
      const back = projectCorner(tile, 0, 0);
      const right = projectCorner(tile, 1, 0);
      const front = projectCorner(tile, 1, 1);
      const left = projectCorner(tile, 0, 1);
      fillPolygon(context, [back, right, front, left], GROUND_COLOURS[ground]);
      drawLedges(context, origin, tile, findLand);

      if (isWater(ground) && getTileNumber(x, y, 41) < 0.4) {
        context.fillStyle = WAVE;
        context.fillRect(back[0] - 4, back[1] + 8, 7, 1);
      }
    }
  }

  // The edges go on top of all tiles, because those would cover them.
  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      const ground = getGround(shape, x, y);

      if (ground && x > 0 && isDifferent(shape, x - 1, y, ground)) {
        drawLine(context, projectCorner({ x, y }, 0, 0), projectCorner({ x, y }, 0, 1), SHORE);
      }

      if (ground && y > 0 && isDifferent(shape, x, y - 1, ground)) {
        drawLine(context, projectCorner({ x, y }, 0, 0), projectCorner({ x, y }, 1, 0), SHORE);
      }
    }
  }
}

/** Turns a colourful picture into a drawing in a few tones of ink. */
function toInk(canvas: HTMLCanvasElement): void {
  const context = getContext(canvas);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]) {
      const lightness = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
      const [, tone] = TONES.find(([upTo]) => lightness <= upTo) ?? TONES[TONES.length - 1];
      data.set([...tone, 255], i);
    }
  }

  context.putImageData(image, 0, 0);
}

function drawCross(context: Context2D, [x, y]: Vector): void {
  for (const [colour, width] of [
    [PAPER, 2],
    [CROSS, 1],
  ] as const) {
    for (let offset = -width; offset <= width; offset++) {
      drawLine(context, [x - CROSS_SIZE + offset, y - 4], [x + CROSS_SIZE + offset, y + 4], colour);
      drawLine(context, [x + CROSS_SIZE + offset, y - 4], [x - CROSS_SIZE + offset, y + 4], colour);
    }
  }
}

/** Takes small bites out of the edges, with a darker line along them. */
function tearEdges(context: Context2D, [width, height]: Vector, seed: number): void {
  const getDepth = (i: number, side: number) => Math.floor(getTileNumber(Math.floor(i / 3), side, seed) * TORN_EDGE);

  const tear = (x: number, y: number, depthX: number, depthY: number, tornWidth: number, tornHeight: number) => {
    context.clearRect(x, y, tornWidth, tornHeight);
    context.fillStyle = INK;
    context.fillRect(x + depthX, y + depthY, 1, 1);
  };

  for (let x = 0; x < width; x++) {
    const top = getDepth(x, 1);
    const bottom = getDepth(x, 2);
    tear(x, 0, 0, top, 1, top);
    tear(x, height - bottom, 0, -1, 1, bottom);
  }

  for (let y = 0; y < height; y++) {
    const left = getDepth(y, 3);
    const right = getDepth(y, 4);
    tear(0, y, left, 0, left, 1);
    tear(width - right, y, -1, 0, right, 1);
  }
}

export function createTreasureMapPicture({ room, spot, size, middle }: TreasureMap): HTMLCanvasElement {
  const [width, height] = size;
  const origin: Vector = [Math.round(width / 2 - middle[0]), Math.round(height / 2 - middle[1])];
  const { canvas, context } = createSpriteCanvas(width, height);
  context.fillStyle = PAPER;
  context.fillRect(0, 0, width, height);
  drawPaperGround(context, origin, room.shape);

  // Copies of the pieces, because a spell only changes the ones that are really there.
  const pieces = room.furniture
    .filter(({ x, y }) => {
      const [left, top] = projectPoint(origin, x, y);

      return (
        Math.abs(left - width / 2) < width / 2 + FURNITURE_MARGIN &&
        top > -FURNITURE_MARGIN &&
        top < height + FURNITURE_MARGIN
      );
    })
    .map((piece) => ({ ...piece }));
  const drawing = createSpriteCanvas(width, height);
  drawPicturedSolidFurniture(drawing.context, origin, room.shape, pieces, {
    ...PICTURE_SURROUNDINGS,
    hasSnow: isSnowy(room.shape),
  });
  toInk(drawing.canvas);
  context.drawImage(drawing.canvas, 0, 0);

  const spotHeight = getFloorHeight(room.shape, spot.x + 0.5, spot.y + 0.5);
  drawCross(context, projectPoint(origin, spot.x + 0.5, spot.y + 0.5, spotHeight));
  tearEdges(context, size, spot.x * 64 + spot.y);

  return canvas;
}
