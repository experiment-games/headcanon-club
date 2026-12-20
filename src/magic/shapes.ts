import type { IconName } from '../drawing/icons';
import { texts } from '../languages/texts';
import type { Vector } from '../types';

// Recognises what a player draws with the wand. It has to work for a small child with one finger on a moving bus, so it
// only looks at which way the line goes on and which way it swings, and not at how neat it is.

/** Everything that the wand can draw. The icons show how. */
export const SHAPES = {
  across: { name: texts.shapes.across, icon: 'across' },
  down: { name: texts.shapes.down, icon: 'down' },
  circle: { name: texts.shapes.circle, icon: 'circle' },
  hill: { name: texts.shapes.hill, icon: 'hill' },
  valley: { name: texts.shapes.valley, icon: 'valley' },
  /** Goes on sideways while it swings up and down. */
  wave: { name: texts.shapes.wave, icon: 'wave' },
  /** Goes on downwards or upwards while it swings sideways. */
  bolt: { name: texts.shapes.bolt, icon: 'bolt' },
  /** Goes around more than once, further and further away from where it began or ended. */
  spiral: { name: texts.shapes.spiral, icon: 'spiral' },
} satisfies Record<string, { name: string; icon: IconName }>;

export type MagicShape = keyof typeof SHAPES;

/** The longest side of the smallest drawing that counts, in low-resolution pixels. */
const MINIMUM_SIZE = 14;

/** How far a line has to swing, compared to how far it goes on. Less than this is a straight line from a shaky hand. */
const MINIMUM_SWING = 0.13;

/** How often a line has to change direction. An arch or a corner does that once. */
const MINIMUM_TURNS = 2;

/** How far back a line has to go before that is a turn, as a part of its size in that direction. */
const SWING_TOLERANCE = 0.25;
const COURSE_TOLERANCE = 0.2;

/** How many times longer than wide a straight line is. */
const MINIMUM_LENGTH = 3;

/** How much of the way around its middle a circle goes, and how round it has to be. Hardly anyone ends where they began. */
const MINIMUM_ROUND = 0.78;
const MAXIMUM_ROUND = 1.6;
const MINIMUM_ROUNDNESS = 0.45;

/** How far apart the ends of a circle can be if it isn't closed, as a part of its size. A hill has them further apart. */
const MAXIMUM_GAP = 0.42;

/** How often a spiral goes around its inner end. A circle that is drawn twice goes back to where it began instead. */
const MINIMUM_SPIRAL_ROUNDS = 1.15;

/** Points closer to the inner end than this part of the size don't count, because they can be on any side of it. */
const SPIRAL_CORE = 0.12;
const SPIRAL_TOLERANCE = 0.3;

function getExtent(values: number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/** How often the values change between going up and going down, without counting anything smaller than the tolerance. */
function countTurns(values: number[], tolerance: number): number {
  let turns = 0;
  let direction = 0;
  let lowest = values[0];
  let highest = values[0];

  for (const value of values) {
    lowest = Math.min(lowest, value);
    highest = Math.max(highest, value);

    if (direction <= 0 && value - lowest > tolerance) {
      turns += direction < 0 ? 1 : 0;
      direction = 1;
      highest = value;
    } else if (direction >= 0 && highest - value > tolerance) {
      turns += direction > 0 ? 1 : 0;
      direction = -1;
      lowest = value;
    }
  }

  return turns;
}

/** Whether a line keeps going one way along its course, and goes back and forth across it. */
function isSwinging(course: number[], swing: number[]): boolean {
  const courseExtent = getExtent(course);
  const swingExtent = getExtent(swing);

  return (
    swingExtent >= courseExtent * MINIMUM_SWING &&
    countTurns(course, courseExtent * COURSE_TOLERANCE) === 0 &&
    countTurns(swing, swingExtent * SWING_TOLERANCE) >= MINIMUM_TURNS
  );
}

/** How often a line goes around the middle of what was drawn, in any direction. */
function countRounds(points: Vector[], [middleX, middleY]: Vector): number {
  const angles = points.map(([x, y]) => Math.atan2(y - middleY, x - middleX));

  const total = angles.slice(1).reduce((sum, angle, i) => {
    const turn = angle - angles[i];

    return sum + Math.atan2(Math.sin(turn), Math.cos(turn));
  }, 0);

  return Math.abs(total) / (Math.PI * 2);
}

function getMiddle(values: number[]): number {
  return (Math.max(...values) + Math.min(...values)) / 2;
}

function isCircle(points: Vector[], across: number[], down: number[]): boolean {
  const sizes = [getExtent(across), getExtent(down)];
  const size = Math.max(...sizes);
  const rounds = countRounds(points, [getMiddle(across), getMiddle(down)]);
  const gap = Math.hypot(across[across.length - 1] - across[0], down[down.length - 1] - down[0]);
  const isClosed = rounds >= 1 || gap <= size * MAXIMUM_GAP;

  return (
    isClosed && Math.min(...sizes) >= size * MINIMUM_ROUNDNESS && rounds >= MINIMUM_ROUND && rounds <= MAXIMUM_ROUND
  );
}

/** Whether a line winds outwards from its first point. Nobody gets the middle right, so it goes by that point itself. */
function isWindingOutwards(points: Vector[], size: number): boolean {
  const [middle] = points;
  const distances = points.map(([x, y]) => Math.hypot(x - middle[0], y - middle[1]));
  const outerPoints = points.filter((_point, i) => distances[i] > size * SPIRAL_CORE);

  return (
    countTurns(distances, getExtent(distances) * SPIRAL_TOLERANCE) === 0 &&
    countRounds(outerPoints, middle) >= MINIMUM_SPIRAL_ROUNDS
  );
}

/** Finds a straight line, or one that goes up and down again or the other way around. */
function findSimpleShape(across: number[], down: number[]): MagicShape | null {
  const width = getExtent(across);
  const height = getExtent(down);

  if (width >= height * MINIMUM_LENGTH) {
    return 'across';
  }

  if (height >= width * MINIMUM_LENGTH) {
    return 'down';
  }

  const isArch = countTurns(across, width * COURSE_TOLERANCE) === 0 && countTurns(down, height * SWING_TOLERANCE) === 1;

  if (!isArch) {
    return null;
  }

  return (down[0] + down[down.length - 1]) / 2 > getMiddle(down) ? 'hill' : 'valley';
}

/** Finds the shape of a drawn line, or null if it is something else. */
export function recogniseShape(points: Vector[]): MagicShape | null {
  if (points.length < 2) {
    return null;
  }

  const across = points.map(([x]) => x);
  const down = points.map(([, y]) => y);

  const size = Math.max(getExtent(across), getExtent(down));

  if (size < MINIMUM_SIZE) {
    return null;
  }

  if (isWindingOutwards(points, size) || isWindingOutwards(points.toReversed(), size)) {
    return 'spiral';
  }

  if (isSwinging(across, down)) {
    return 'wave';
  }

  if (isSwinging(down, across)) {
    return 'bolt';
  }

  return isCircle(points, across, down) ? 'circle' : findSimpleShape(across, down);
}
