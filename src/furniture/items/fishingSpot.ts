import { shadeColour } from '../../drawing/colour';
import type { FloorSurface } from '../../drawing/floors';
import { GROUNDS } from '../../drawing/ground';
import { drawIceHole } from '../../drawing/iceHole';
import { drawLine, fillEllipse } from '../../drawing/pixels';
import { getGroundStyles } from '../../drawing/snowyGround';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const MIDDLE = 1.5;

/** The middle of every loose piece of ice in tiles, and its size in pixels. */
const ICE_PIECES = [
  { x: 0.85, y: 1.75, radius: 4 },
  { x: 2.1, y: 1.1, radius: 3 },
  { x: 2.35, y: 2.35, radius: 4 },
  { x: 0.55, y: 0.8, radius: 4 },
];

const FISH_SHADOW = shadeColour(GROUNDS.water.colour, -0.5);
const RIPPLE = shadeColour(GROUNDS.water.colour, 0.45);

const FISH_COUNT = 3;
const FISH_DISTANCE = 0.52;
const RIPPLES_PER_SECOND = 0.35;
const RIPPLE_POINTS = 40;

/** A point at a distance in tiles from the middle. */
function getPoint({ toScreen }: FloorSurface, angle: number, distance: number): Vector {
  return toScreen(MIDDLE + Math.cos(angle) * distance, MIDDLE + Math.sin(angle) * distance);
}

/** A hole that was broken in the ice, with loose pieces on and in it. */
function drawHole(surface: FloorSurface): void {
  const { context, toScreen } = surface;
  const ice = getGroundStyles(true).water.colour;
  drawIceHole(surface, { middle: [MIDDLE, MIDDLE], radii: [1, 1] });

  for (const { x, y, radius } of ICE_PIECES) {
    const [screenX, screenY] = toScreen(x, y).map(Math.round);
    fillEllipse(context, screenX, screenY + 1, radius, 1, shadeColour(ice, -0.2));
    fillEllipse(context, screenX, screenY, radius, 1, shadeColour(ice, 0.5));
  }
}

/** The shadows of fish that swim around in a circle. */
function drawFishShadows(surface: FloorSurface, now: number): void {
  for (let i = 0; i < FISH_COUNT; i++) {
    const angle = now * 0.5 + (i / FISH_COUNT) * Math.PI * 2;
    const [x, y] = getPoint(surface, angle, FISH_DISTANCE).map(Math.round);
    const [tailX, tailY] = getPoint(surface, angle - 0.55, FISH_DISTANCE).map(Math.round);
    fillEllipse(surface.context, x, y + 2, 4, 1, FISH_SHADOW);
    drawLine(surface.context, [x, y + 2], [tailX, tailY + 2], FISH_SHADOW);
  }
}

/** A ring that grows, with more and more of it missing until it is gone. */
function drawRipple(surface: FloorSurface, now: number): void {
  const progress = (now * RIPPLES_PER_SECOND) % 1;
  const distance = 0.15 + progress * 0.6;
  surface.context.fillStyle = RIPPLE;

  for (let i = 0; i < RIPPLE_POINTS; i++) {
    const [x, y] = getPoint(surface, (i / RIPPLE_POINTS) * Math.PI * 2, distance).map(Math.round);

    if ((i * 7) % 10 >= progress * 10) {
      surface.context.fillRect(x, y + 1, 1, 1);
    }
  }
}

export default {
  category: 'scenery',
  width: 3,
  depth: 3,
  isFlat: true,
  isOnWater: true,
  draw(surface, { hasSnow }) {
    if (hasSnow) {
      drawHole(surface);
    }
  },
  drawMoving(surface, { now }) {
    drawFishShadows(surface, now);
    drawRipple(surface, now);
  },
} satisfies FlatDefinition;
