import { mixColours, shadeColour } from '../../drawing/colour';
import type { FloorSurface } from '../../drawing/floors';
import { GROUNDS } from '../../drawing/ground';
import { drawLine, fillEllipse, fillPolygon } from '../../drawing/pixels';
import { SNOW } from '../../drawing/snow';
import { getGroundStyles } from '../../drawing/snowyGround';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const MIDDLE = 1.5;

/** How far the broken edge of the ice is from the middle of the hole, in tiles, going around it. */
const EDGE = [1.12, 0.94, 1.06, 0.9, 1.1, 0.97, 1.14, 0.92, 1.04, 0.9, 1.08, 0.95];

/** The directions of the cracks in the ice around the hole, in degrees. */
const CRACKS = [20, 95, 160, 235, 310];

/** The middle of every loose piece of ice in tiles, and its size in pixels. */
const ICE_PIECES = [
  { x: 0.85, y: 1.75, radius: 4 },
  { x: 2.1, y: 1.1, radius: 3 },
  { x: 2.35, y: 2.35, radius: 4 },
  { x: 0.55, y: 0.8, radius: 4 },
];

const OPEN_WATER = shadeColour(GROUNDS.water.colour, -0.3);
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

/** The outline of the hole, at a part of its size and a number of pixels lower. */
function getHole(surface: FloorSurface, size: number, drop = 0): Vector[] {
  return EDGE.map((distance, i) => {
    const [x, y] = getPoint(surface, (i / EDGE.length) * Math.PI * 2, distance * size);

    return [x, y + drop];
  });
}

/** A hole that was broken in the ice, with cracks around it and loose pieces on and in it. */
function drawHole(surface: FloorSurface): void {
  const { context, toScreen } = surface;
  const ice = getGroundStyles(true).water.colour;
  const crack = shadeColour(ice, -0.28);

  for (const degrees of CRACKS) {
    const angle = (degrees / 180) * Math.PI;
    const bend = getPoint(surface, angle, 1.28);
    drawLine(context, getPoint(surface, angle, 0.9), bend, crack);
    drawLine(context, bend, getPoint(surface, angle + 0.14, 1.46), crack);
  }

  // The water is lower than the ice, so the side of the ice shows at the back.
  fillPolygon(context, getHole(surface, 1.1), mixColours(SNOW, ice, 0.2));
  fillPolygon(context, getHole(surface, 1), shadeColour(ice, -0.22));
  fillPolygon(context, getHole(surface, 0.9, 2), OPEN_WATER);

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
  name: 'Fishing spot',
  category: 'scenery',
  width: 3,
  depth: 3,
  isFlat: true,
  isOnWater: true,
  draw(surface, { hasSnow, now }) {
    if (hasSnow) {
      drawHole(surface);
    }

    drawFishShadows(surface, now);
    drawRipple(surface, now);
  },
} satisfies FlatDefinition;
