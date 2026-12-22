import { TILE_HALF_WIDTH } from '../config';
import { shadeColour } from '../drawing/colour';
import { drawEarth, type EarthColours, type EarthSide } from '../drawing/earth';
import { drawFacade } from '../drawing/facade';
import { drawMasonry } from '../drawing/masonry';
import { fillPolygon, projectPoint } from '../drawing/pixels';
import type { Context2D, Point, TileFloor, Vector } from '../types';

// Draws where the floor of a room or a place outside gets lower: steps, and the sides of what is higher.

/** How high one step is at most, in pixels. */
const STEP_HEIGHT = 4;

/** From which height a side has a line halfway, in pixels, so that it looks like layers. */
const LAYERED_HEIGHT = 16;

const FLAT: TileFloor = { height: 0, slopeX: 0, slopeY: 0 };

/** From which height a tower has windows in its side, in pixels. */
const FACADE_HEIGHT = 40;

/** How much light there is on a side that faces +x or +y. */
const SIDE_SHADES = { x: -0.32, y: -0.12 };

export interface Land {
  floor: TileFloor;
  /** Whether a slope has steps. Grass and sand slope without them. */
  hasSteps: boolean;
  /** The colour of its sides. */
  edge: string;
  /** What its sides look like if they are made of earth. Only a low bank next to water still has one colour. */
  earth?: Omit<EarthColours, 'foot'>;
  /** Whether it is the roof of a tower, with windows in a side that goes down far enough. */
  isTower?: boolean;
  /** Whether it is a quay, with a side of bricks that stands in water. */
  isQuay?: boolean;
  /** How much lower than its floor it looks, in pixels. Only for water. */
  bank: number;
}

/** Finds what is on a tile. Null if there is nothing. */
export type FindLand = (x: number, y: number) => Land | null;

export function isSloping({ slopeX, slopeY }: TileFloor): boolean {
  return slopeX !== 0 || slopeY !== 0;
}

/** Where tile 0,0 would be on the screen if it was this much higher, in pixels. */
export function raiseOrigin([x, y]: Vector, height: number): Vector {
  return [x, y - height];
}

function countSteps({ slopeX, slopeY }: TileFloor): number {
  return Math.ceil(Math.abs(slopeX + slopeY) / STEP_HEIGHT);
}

/** Draws the steps of a tile, which go down from its back edge. The origin is the back corner of the tile. */
export function drawSteps(context: Context2D, origin: Vector, floor: TileFloor, colour: string): void {
  const count = countSteps(floor);
  const isAlongX = floor.slopeX !== 0;
  const drop = (floor.slopeX + floor.slopeY) / count;
  const riserColour = shadeColour(colour, SIDE_SHADES[isAlongX ? 'x' : 'y'] - 0.1);

  const getPoint = (along: number, across: number, z: number) =>
    isAlongX ? projectPoint(origin, along, across, z) : projectPoint(origin, across, along, z);

  for (let i = 0; i < count; i++) {
    const start = i / count;
    const end = (i + 1) / count;
    const top = drop * i;
    const bottom = top + drop;
    const tread = [
      getPoint(start, 0, bottom),
      getPoint(end, 0, bottom),
      getPoint(end, 1, bottom),
      getPoint(start, 1, bottom),
    ];
    const riser = [
      getPoint(start, 0, top),
      getPoint(start, 1, top),
      getPoint(start, 1, bottom),
      getPoint(start, 0, bottom),
    ];
    fillPolygon(context, tread, colour);
    fillPolygon(context, riser, riserColour);
  }
}

/** The height of a tile at both ends of a part of its edge. Every step is flat, and as high as where it ends. */
function getEdgeHeights({ floor, hasSteps }: Land, from: Point, to: Point): Vector {
  const getHeight = ({ x, y }: Point) => floor.height + x * floor.slopeX + y * floor.slopeY;
  const end = getHeight(to);

  return [hasSteps ? end : getHeight(from), end];
}

/** Where one tile is higher than the next. Both ends of the edge between them are points in the room. */
interface Side {
  faces: 'x' | 'y';
  from: Point;
  to: Point;
  high: Land;
  highTile: Point;
  low: Land;
  lowTile: Point;
}

/** Draws the side of a tile, for as far as it is higher than the one next to it. */
function drawSide(context: Context2D, origin: Vector, side: Side): void {
  const { faces, from, to, high, highTile, low, lowTile } = side;
  const getSlopeAlong = ({ slopeX, slopeY }: TileFloor) => (faces === 'x' ? slopeY : slopeX);
  const steps = [high, low].filter(({ floor, hasSteps }) => hasSteps && getSlopeAlong(floor) !== 0);
  const partCount = Math.max(1, ...steps.map(({ floor }) => countSteps(floor)));
  const getPoint = (share: number) => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });
  const getPlaceOn = (tile: Point, { x, y }: Point) => ({ x: x - tile.x, y: y - tile.y });
  const project = ({ x, y }: Point, z: number) => projectPoint(origin, x, y, z);
  const colour = shadeColour(high.edge, SIDE_SHADES[faces]);

  for (let i = 0; i < partCount; i++) {
    const start = getPoint(i / partCount);
    const end = getPoint((i + 1) / partCount);
    const tops = getEdgeHeights(high, getPlaceOn(highTile, start), getPlaceOn(highTile, end));
    const floors = getEdgeHeights(low, getPlaceOn(lowTile, start), getPlaceOn(lowTile, end));
    const bottoms = floors.map((height) => height - low.bank + high.bank);
    const heights = tops.map((top, j) => top - bottoms[j]);

    if (Math.min(...heights) < 0 || Math.max(...heights) === 0) {
      continue;
    }

    const corners = [
      project(start, tops[0]),
      project(end, tops[1]),
      project(end, bottoms[1]),
      project(start, bottoms[0]),
    ];
    fillPolygon(context, corners, colour);

    if (high.earth && (low.bank === 0 || Math.max(...heights) > low.bank)) {
      const isFacingX = faces === 'x';
      const earthSide: EarthSide = {
        faces,
        plane: isFacingX ? from.x : from.y,
        along: Math.round((isFacingX ? start.y : start.x) * TILE_HALF_WIDTH),
        from: project(start, 0),
        to: project(end, 0),
        tops,
        bottoms: [bottoms[0], bottoms[1]],
      };
      drawEarth(context, earthSide, { ...high.earth, foot: low.earth?.overhang });
    } else if (high.isQuay && heights[0] === heights[1]) {
      drawMasonry(context, project(start, tops[0]), project(end, tops[1]), heights[0], colour, highTile);
    } else if (high.isTower && heights[0] >= FACADE_HEIGHT) {
      drawFacade(context, project(start, tops[0]), project(end, tops[1]), heights[0], colour, highTile);
    } else if (heights[0] === heights[1] && heights[0] >= LAYERED_HEIGHT) {
      const middle = Math.round((tops[0] + bottoms[0]) / 2);
      const line = [project(start, middle), project(end, middle), project(end, middle - 1), project(start, middle - 1)];
      fillPolygon(context, line, shadeColour(colour, -0.16));
    }
  }
}

/** Draws the sides of everything higher that is right behind a tile. */
export function drawLedges(context: Context2D, origin: Vector, tile: Point, findLand: FindLand): void {
  const { x, y } = tile;
  const low = findLand(x, y);
  const left = findLand(x - 1, y);
  const right = findLand(x, y - 1);

  if (!low) {
    return;
  }

  const shared = { from: tile, low, lowTile: tile };

  if (left) {
    drawSide(context, origin, { ...shared, faces: 'x', to: { x, y: y + 1 }, high: left, highTile: { x: x - 1, y } });
  }

  if (right) {
    drawSide(context, origin, { ...shared, faces: 'y', to: { x: x + 1, y }, high: right, highTile: { x, y: y - 1 } });
  }
}

/** Draws the sides of a tile where the floor ends at the front. They go on to a bit below the lowest floor. */
export function drawFrontSides(
  context: Context2D,
  origin: Vector,
  tile: Point,
  findLand: FindLand,
  thickness: number,
): void {
  const { x, y } = tile;
  const high = findLand(x, y);

  if (!high) {
    return;
  }

  const low: Land = { floor: { ...FLAT, height: -thickness }, hasSteps: false, edge: high.edge, bank: high.bank };
  const shared = { to: { x: x + 1, y: y + 1 }, high, highTile: tile, low, lowTile: tile };

  if (!findLand(x, y + 1)) {
    drawSide(context, origin, { ...shared, faces: 'y', from: { x, y: y + 1 } });
  }

  if (!findLand(x + 1, y)) {
    drawSide(context, origin, { ...shared, faces: 'x', from: { x: x + 1, y } });
  }
}
