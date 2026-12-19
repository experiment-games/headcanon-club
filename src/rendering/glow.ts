import { withAlpha } from '../drawing/colour';
import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import { getFurnitureLift, getGlow } from '../magic/enchantments';
import type { Context2D, Furniture } from '../types';
import { clock } from '../world/state';
import { toScreen } from './view';

// The shine around a piece that glows. Lighting only does something in the dark, and this has to be seen at noon too.

const COLOUR = '#ffc46b';
const HEIGHT = 16;
const SMALLEST_RADIUS = 34;
const RADIUS_PER_TILE = 12;

/** The rings from large to small, as a part of the radius. */
const RINGS = [1, 0.74, 0.5];
const RING_ALPHA = 0.07;

const PULSE_SPEED = 2.4;
const PULSE = 0.06;

/** Where the shine of a piece is on the screen, and how far it goes. */
export function getGlowCircle(furniture: Furniture): { x: number; y: number; radius: number } {
  const { type, rotation } = furniture;
  const { width, depth } = getFootprint(CATALOGUE[type], rotation);
  const [x, y] = toScreen(furniture.x + width / 2, furniture.y + depth / 2, HEIGHT + getFurnitureLift(furniture));

  return { x, y, radius: SMALLEST_RADIUS + (width + depth - 2) * RADIUS_PER_TILE };
}

export function drawGlowAround(context: Context2D, furniture: Furniture): void {
  const glow = getGlow(furniture);

  if (!glow) {
    return;
  }

  const { x, y, radius } = getGlowCircle(furniture);
  const size = radius * glow * (1 + Math.sin(clock.now * PULSE_SPEED) * PULSE);
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = withAlpha(COLOUR, RING_ALPHA);

  for (const ring of RINGS) {
    context.beginPath();
    context.ellipse(x, y, size * ring, size * ring * 0.8, 0, 0, Math.PI * 2);
    context.fill();
  }

  context.globalCompositeOperation = 'source-over';
}
