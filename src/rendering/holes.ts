import { shadeColour } from '../drawing/colour';
import { fillEllipse } from '../drawing/pixels';
import { getTileNumber } from '../random';
import { CLOSE_SECONDS, DIG_SECONDS, digging, HOLE_DISTANCE, HOLE_SECONDS, holes } from '../treasure/digging';
import type { Context2D, GroundKind, Point, Vector } from '../types';
import { getGround } from '../world/roomShapes';
import { clock, room } from '../world/state';
import { toScreen } from './view';

const EARTH = '#7a5234';
const SAND = '#cfae72';

const HOLE_WIDTH = 10;
const HOLE_HEIGHT = 5;

/** What flies up while someone digs, and how long each speck is in the air. */
const SPECK_COUNT = 16;
const SPECK_SECONDS = 0.5;
const SPECK_HEIGHT = 17;
const SPECK_REACH = 18;

function getColour(ground: GroundKind | null): string {
  return ground === 'sand' ? SAND : EARTH;
}

function getPosition({ x, y }: Point): Vector {
  return toScreen(x + 0.5 + HOLE_DISTANCE, y + 0.5 + HOLE_DISTANCE);
}

/** Draws a hole with a heap of earth next to it. The size goes from 0 to 1. */
function drawHole(context: Context2D, place: Point, size: number, colour: string): void {
  const [x, y] = getPosition(place);
  const width = Math.round(HOLE_WIDTH * size);
  const height = Math.round(HOLE_HEIGHT * size);

  if (width < 2 || height < 1) {
    return;
  }

  fillEllipse(
    context,
    x + width + 2,
    y - 1,
    Math.ceil(width * 0.6),
    Math.ceil(height * 0.8),
    shadeColour(colour, -0.15),
  );
  fillEllipse(
    context,
    x + width + 1,
    y - 2,
    Math.ceil(width * 0.45),
    Math.ceil(height * 0.6),
    shadeColour(colour, 0.1),
  );
  fillEllipse(context, x, y, width + 1, height + 1, shadeColour(colour, 0.12));
  fillEllipse(context, x, y, width, height, shadeColour(colour, -0.55));
  fillEllipse(context, x, y + 1, width - 1, Math.max(1, height - 1), shadeColour(colour, -0.4));
}

/** Draws all holes on the floor, also the one that someone is making. */
export function drawHoles(context: Context2D): void {
  for (const { x, y, ground, dugAt } of holes) {
    const secondsLeft = HOLE_SECONDS - (clock.now - dugAt);
    drawHole(context, { x, y }, Math.min(1, secondsLeft / CLOSE_SECONDS), getColour(ground));
  }

  if (digging.current) {
    const { x, y, startedAt } = digging.current;
    const size = Math.min(1, (clock.now - startedAt) / DIG_SECONDS);
    drawHole(context, { x, y }, size, getColour(getGround(room.shape, x, y)));
  }
}

/** Draws the earth that flies up while someone digs, in front of them. */
export function drawFlyingEarth(context: Context2D): void {
  const { current } = digging;

  if (!current) {
    return;
  }

  const age = clock.now - current.startedAt;
  const [x, y] = getPosition(current);
  const colour = getColour(getGround(room.shape, current.x, current.y));

  for (let i = 0; i < SPECK_COUNT; i++) {
    const progress = (age - getTileNumber(i, 1, 31) * (DIG_SECONDS - SPECK_SECONDS)) / SPECK_SECONDS;

    if (progress <= 0 || progress >= 1) {
      continue;
    }

    const side = getTileNumber(i, 2, 31) * 1.4 - 0.2;
    const height = Math.sin(progress * Math.PI) * SPECK_HEIGHT * (0.6 + getTileNumber(i, 3, 31) * 0.6);
    context.fillStyle = shadeColour(colour, getTileNumber(i, 4, 31) * 0.5 - 0.25);
    context.fillRect(Math.round(x + side * SPECK_REACH * progress), Math.round(y - height), 2, 2);
  }
}
