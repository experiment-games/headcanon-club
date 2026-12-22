import { fillPolygon } from '../../drawing/pixels';
import type { Context2D, Point, Vector } from '../../types';

// Spots on the floor where a creature is about to land or zoom. A shape fills from its edge to its middle, and the
// creature lands when it is full, so the player can see how much time is left without anything that blinks. Stripes
// show the spots to players who can't tell the colours apart.

export const WARNING_COLOURS = {
  edge: '#e8502f',
  /** A light wash over the whole spot, which shows its shape before it fills. */
  wash: 'rgba(255, 138, 92, 0.3)',
  fill: 'rgba(255, 107, 74, 0.82)',
  /** Darker than the fill, so that the stripes stay visible on a spot that is full. */
  stripes: 'rgba(176, 44, 30, 0.42)',
};

const STRIPE_COUNT = 4;

/** How far in from the edge of the tile the spot starts, so that spots next to each other stay apart. */
const INSET = 0.04;

/** A spot of a warning, and how many rings it is from the middle of the shape. */
export interface WarningSpot {
  tile: Point;
  ring: number;
}

/** Every spot within a distance of a tile, which is the middle of the shape. A distance of 0 is that spot alone. */
export function listSpotsInCircle(middle: Point, radius: number): WarningSpot[] {
  const spots: WarningSpot[] = [];
  const reach = Math.ceil(radius);

  for (let y = -reach; y <= reach; y++) {
    for (let x = -reach; x <= reach; x++) {
      const distance = Math.hypot(x, y);

      if (distance <= radius + 0.25) {
        spots.push({ tile: { x: middle.x + x, y: middle.y + y }, ring: Math.round(distance) });
      }
    }
  }

  return spots;
}

/** The spots that a creature zooms over, from where it starts. The last one is the middle, because it stops there. */
export function listSpotsInLine(start: Point, step: Point, length: number): WarningSpot[] {
  return Array.from({ length }, (_value, i) => ({
    tile: { x: start.x + step.x * (i + 1), y: start.y + step.y * (i + 1) },
    ring: length - 1 - i,
  }));
}

/**
 * How full a spot is, from 0 to 1, when the whole shape is a share of the way to landing. The outer ring fills first,
 * and the middle is full when the progress is 1.
 */
export function getSpotFill(progress: number, ring: number, outerRing: number): number {
  const rings = outerRing + 1;

  return Math.min(1, Math.max(0, progress * rings - (outerRing - ring)));
}

/** Where a point of a tile is on the screen: 0 and 1 are its edges in both directions. */
export type TileCorner = (acrossX: number, acrossY: number) => Vector;

function fillArea(context: Context2D, corner: TileCorner, [startX, startY, endX, endY]: number[], colour: string) {
  fillPolygon(
    context,
    [corner(startX, startY), corner(endX, startY), corner(endX, endY), corner(startX, endY)],
    colour,
  );
}

/** Fills the band between the outside of a tile and a smaller square in its middle, as four convex pieces. */
function fillBand(context: Context2D, corner: TileCorner, outside: number, inside: number, colour: string): void {
  const far = 1 - outside;
  const near = 1 - inside;
  const pieces: Vector[][] = [
    [
      [outside, outside],
      [far, outside],
      [near, inside],
      [inside, inside],
    ],
    [
      [far, outside],
      [far, far],
      [near, near],
      [near, inside],
    ],
    [
      [far, far],
      [outside, far],
      [inside, near],
      [near, near],
    ],
    [
      [outside, far],
      [outside, outside],
      [inside, inside],
      [inside, near],
    ],
  ];

  for (const piece of pieces) {
    fillPolygon(
      context,
      piece.map(([x, y]) => corner(x, y)),
      colour,
    );
  }
}

/** Draws a spot that is filled for a share from its edge inwards. It lies on the floor, before what stands on it. */
export function drawWarningSpot(context: Context2D, corner: TileCorner, fill: number): void {
  const far = 1 - INSET;
  const width = (far - INSET) / (STRIPE_COUNT * 2);

  fillArea(context, corner, [INSET, INSET, far, far], WARNING_COLOURS.wash);

  if (fill > 0) {
    const reach = Math.min(0.5, INSET + (0.5 - INSET) * fill);
    fillBand(context, corner, INSET, reach, WARNING_COLOURS.fill);
  }

  for (let i = 0; i < STRIPE_COUNT; i++) {
    const start = INSET + width * (i * 2 + 0.5);
    fillArea(context, corner, [start, INSET, start + width, far], WARNING_COLOURS.stripes);
  }

  fillBand(context, corner, INSET, INSET + 0.05, WARNING_COLOURS.edge);
}
