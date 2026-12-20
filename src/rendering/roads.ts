import { mixColours, shadeColour, withAlpha } from '../drawing/colour';
import { createFloorSurface } from '../drawing/floors';
import { GROUNDS } from '../drawing/ground';
import { fillPolygon, projectPoint } from '../drawing/pixels';
import type { Context2D, Point, RoomShape, Vector } from '../types';
import { getOutskirts, type OuterTile } from '../world/outskirts';
import { getGround, hasTile } from '../world/roomShapes';

// Roads on top of a tower: the line along their middle, and the bridges on which they go on over the city.

const LINE = 'rgba(226, 226, 244, 0.62)';
const LINE_WIDTH = 0.08;

/** A road is never wider than this, in tiles. More road than that to both sides is a place where two of them meet. */
const WIDEST_ROAD = 5;

/** How thick a bridge is, how high its railing, and how far its pillars go down, in pixels. */
const THICKNESS = 10;
const RAILING_HEIGHT = 11;
const PILLAR_DEPTH = 150;

/** How many tiles there are from one pillar to the next. */
const PILLAR_STEP = 5;

const NEON = '#5ef2ff';
const METAL = '#8d87b5';
const DARK = '#141230';

/** Which way a road goes, and where its middle is across. */
interface RoadLine {
  isAlongX: boolean;
  middle: number;
}

/** The road tiles next to each other in a line through a tile, as its first place and the place after its last one. */
function getRun(shape: RoomShape, { x, y }: Point, isAlongX: boolean): Vector {
  const isRoad = (distance: number) =>
    getGround(shape, isAlongX ? x + distance : x, isAlongX ? y : y + distance) === 'road';
  let start = 0;
  let end = 0;

  while (isRoad(start - 1)) {
    start--;
  }

  while (isRoad(end + 1)) {
    end++;
  }

  const place = isAlongX ? x : y;

  return [place + start, place + end + 1];
}

/** Finds which way a road goes at a tile. Null where two roads meet. */
function findRoadLine(shape: RoomShape, tile: Point): RoadLine | null {
  const [left, right] = getRun(shape, tile, true);
  const [back, front] = getRun(shape, tile, false);
  const isAlongX = front - back <= WIDEST_ROAD;
  const isAlongY = right - left <= WIDEST_ROAD;

  if (isAlongX === isAlongY) {
    return null;
  }

  return { isAlongX, middle: isAlongX ? (back + front) / 2 : (left + right) / 2 };
}

/** Draws a dash on every other tile, along the middle of the road. The origin is that of tile 0,0 at this height. */
function drawDash(context: Context2D, origin: Vector, { x, y }: Point, { isAlongX, middle }: RoadLine): void {
  const along = isAlongX ? x : y;
  const across = isAlongX ? y : x;

  if (across !== Math.floor(middle) || along % 2) {
    return;
  }

  const getCorner = (distance: number, side: number) =>
    isAlongX
      ? projectPoint(origin, along + distance, middle + side * LINE_WIDTH)
      : projectPoint(origin, middle + side * LINE_WIDTH, along + distance);
  fillPolygon(context, [getCorner(0.1, -1), getCorner(0.95, -1), getCorner(0.95, 1), getCorner(0.1, 1)], LINE);
}

/** Draws the lines on all roads of a place. */
export function drawRoadLines(context: Context2D, [originX, originY]: Vector, shape: RoomShape): void {
  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      const line = getGround(shape, x, y) === 'road' ? findRoadLine(shape, { x, y }) : null;

      if (line) {
        drawDash(context, [originX, originY - shape.floors[y][x].height], { x, y }, line);
      }
    }
  }
}

type BridgeTile = OuterTile & { bridgeFrom: Point };

function isBridge(tile: OuterTile): tile is BridgeTile {
  return tile.bridgeFrom !== undefined;
}

const bridgeTiles = new WeakMap<RoomShape, BridgeTile[]>();

/** The tiles of all bridges of a place, from back to front. */
function getBridgeTiles(shape: RoomShape): BridgeTile[] {
  let tiles = bridgeTiles.get(shape);

  if (!tiles) {
    tiles = getOutskirts(shape)
      .filter(isBridge)
      .sort((first, second) => first.x + first.y - second.x - second.y);
    bridgeTiles.set(shape, tiles);
  }

  return tiles;
}

/** Whether something stands in front of a bridge, and not behind it. */
export function isInFrontOfBridge(shape: RoomShape, { x, y }: Point): boolean {
  return getBridgeTiles(shape).some(({ x: bridgeX, y: bridgeY, bridgeFrom }) =>
    bridgeFrom.y === bridgeY ? x === bridgeX && y > bridgeY : y === bridgeY && x > bridgeX,
  );
}

/** Draws something along one side of a tile, column by column: from a height above the bridge to one below it. */
function fillSide(context: Context2D, from: Vector, to: Vector, top: number, bottom: number, colour: string): void {
  const [left, right] = from[0] < to[0] ? [from, to] : [to, from];
  fillPolygon(
    context,
    [
      [left[0], left[1] - top],
      [right[0], right[1] - top],
      [right[0], right[1] - bottom],
      [left[0], left[1] - bottom],
    ],
    colour,
  );
}

/** Draws a railing that gets darker with the distance, like the road. */
function drawBridgeRailing(context: Context2D, from: Vector, to: Vector, tint: number): void {
  const metal = mixColours(METAL, DARK, tint);
  fillSide(context, from, to, RAILING_HEIGHT, RAILING_HEIGHT - 2, metal);
  fillSide(context, from, to, RAILING_HEIGHT - 2, RAILING_HEIGHT - 3, mixColours(NEON, DARK, tint));

  for (const share of [0, 0.5]) {
    context.fillStyle = metal;
    context.fillRect(
      Math.round(from[0] + (to[0] - from[0]) * share),
      Math.round(from[1] + (to[1] - from[1]) * share) - RAILING_HEIGHT,
      1,
      RAILING_HEIGHT,
    );
  }
}

/** Draws a pillar that gets darker towards the city. */
function drawPillar(context: Context2D, [x, y]: Vector): void {
  for (let depth = 0; depth < PILLAR_DEPTH; depth += 6) {
    const share = depth / PILLAR_DEPTH;
    const colour = shadeColour('#57527d', -0.75 * share);
    context.fillStyle = colour;
    context.fillRect(Math.round(x) - 6, Math.round(y) + depth, 12, 6);
    context.fillStyle = shadeColour(colour, 0.22);
    context.fillRect(Math.round(x) - 6, Math.round(y) + depth, 5, 6);
  }
}

/** Draws the bridges of a place, which disappear in the dark. The fade of a tile is how much of it is gone. */
export function drawBridges(
  context: Context2D,
  [originX, originY]: Vector,
  shape: RoomShape,
  getFade: (tile: OuterTile) => { tint: number; alpha: number },
): void {
  const tiles = getBridgeTiles(shape);
  const keys = new Set(tiles.map(({ x, y }) => `${x},${y}`));
  const isRoadAt = (x: number, y: number) => keys.has(`${x},${y}`) || hasTile(shape, x, y);

  const getOrigin = ({ bridgeFrom }: BridgeTile): Vector => [
    originX,
    originY - shape.floors[bridgeFrom.y][bridgeFrom.x].height,
  ];

  for (const tile of tiles) {
    const line = findRoadLine(shape, tile.bridgeFrom);

    if (line && tile.distance % PILLAR_STEP === 2) {
      const across = line.isAlongX ? tile.y : tile.x;

      if (across === Math.floor(line.middle)) {
        context.globalAlpha = getFade(tile).alpha;
        drawPillar(context, projectPoint(getOrigin(tile), tile.x + 0.5, tile.y + 0.5));
      }
    }
  }

  for (const tile of tiles) {
    const { x, y } = tile;
    const { tint, alpha } = getFade(tile);
    const origin = getOrigin(tile);
    const line = findRoadLine(shape, tile.bridgeFrom);
    const corner = (stepX: number, stepY: number) => projectPoint(origin, x + stepX, y + stepY);
    const surface = createFloorSurface(context, corner(0, 0), { width: 1, depth: 1 }, tile);
    context.globalAlpha = alpha;
    GROUNDS.road.draw(surface);

    if (line) {
      drawDash(context, origin, tile, line);
    }

    surface.fill(0, withAlpha(DARK, tint));

    // The railing at the back stands behind the road, and that at the front before it.
    const sides = [
      { isOpen: isRoadAt(x - 1, y), from: corner(0, 0), to: corner(0, 1), isInFront: false, shade: 0 },
      { isOpen: isRoadAt(x, y - 1), from: corner(0, 0), to: corner(1, 0), isInFront: false, shade: 0 },
      { isOpen: isRoadAt(x + 1, y), from: corner(1, 0), to: corner(1, 1), isInFront: true, shade: -0.42 },
      { isOpen: isRoadAt(x, y + 1), from: corner(0, 1), to: corner(1, 1), isInFront: true, shade: -0.24 },
    ];

    for (const { isOpen, from, to, isInFront, shade } of sides) {
      if (isOpen) {
        continue;
      }

      if (isInFront) {
        fillSide(context, from, to, 0, -THICKNESS, mixColours(shadeColour('#57527d', shade), DARK, tint));
        fillSide(context, from, to, -THICKNESS + 2, -THICKNESS + 1, mixColours(NEON, DARK, tint));
      }

      drawBridgeRailing(context, from, to, tint);
    }
  }

  context.globalAlpha = 1;
}
