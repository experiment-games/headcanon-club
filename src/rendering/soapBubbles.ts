import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import { getModelHeight } from '../furniture/model';
import { getTileNumber } from '../random';
import type { Context2D, Furniture } from '../types';
import { clock, room } from '../world/state';
import { toScreen } from './view';

const BUBBLE_COUNT = 14;

/** How long new bubbles come out, and how long each lasts. */
const PUFF_SECONDS = 1.4;
const SHORTEST_LIFE = 1.6;
const EXTRA_LIFE = 1.6;

/** In pixels. */
const RISE = 44;
const DRIFT = 22;
const SWAY = 3;
const LARGEST_RADIUS = 3;

const EDGE_COLOURS = ['#c9f2ff', '#e6d3ff', '#ffd9ec'];

/** How much of its life a bubble grows, and when it starts to pop. */
const GROWTH = 0.12;
const POP = 0.93;

interface Puff {
  furniture: Furniture;
  startedAt: number;
}

let puffs: Puff[] = [];

/** Has bubbles come out of the top of a piece. */
export function blowBubbles(furniture: Furniture): void {
  puffs = puffs.filter(({ startedAt }) => clock.now - startedAt < PUFF_SECONDS + SHORTEST_LIFE + EXTRA_LIFE);
  puffs.push({ furniture, startedAt: clock.now });
}

/** Draws a ring of whole pixels with a light spot, or only a few drops once the bubble pops. */
function drawBubble(context: Context2D, left: number, top: number, radius: number, colour: string): void {
  context.fillStyle = colour;

  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      if (Math.round(Math.hypot(x, y)) === radius) {
        context.fillRect(left + x, top + y, 1, 1);
      }
    }
  }

  context.fillStyle = '#ffffff';
  context.fillRect(left - Math.floor(radius / 2), top - Math.ceil(radius / 2), 1, 1);
}

function drawDrops(context: Context2D, left: number, top: number, radius: number, colour: string): void {
  context.fillStyle = colour;

  for (const [x, y] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    context.fillRect(left + x * (radius + 1), top + y * (radius + 1), 1, 1);
  }
}

function drawPuff(context: Context2D, { furniture, startedAt }: Puff): void {
  const { type, x, y, rotation } = furniture;
  const { width, depth } = getFootprint(CATALOGUE[type], rotation);
  const [startX, startY] = toScreen(x + width / 2, y + depth / 2, getModelHeight(CATALOGUE[type]));
  const age = clock.now - startedAt;

  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const getNumber = (seed: number) => getTileNumber(i, seed, Math.floor(startedAt * 10));
    const progress = (age - getNumber(1) * PUFF_SECONDS) / (SHORTEST_LIFE + getNumber(2) * EXTRA_LIFE);

    if (progress <= 0 || progress >= 1) {
      continue;
    }

    const drift = (getNumber(3) - 0.5) * 2 * DRIFT * progress + Math.sin(age * 2 + i) * SWAY * progress;
    const left = Math.round(startX + drift);
    const top = Math.round(startY - RISE * progress * (0.6 + getNumber(4) * 0.6));
    const radius = Math.max(1, Math.round((1 + getNumber(5) * (LARGEST_RADIUS - 1)) * Math.min(1, progress / GROWTH)));
    const draw = progress > POP ? drawDrops : drawBubble;
    draw(context, left, top, radius, EDGE_COLOURS[i % EDGE_COLOURS.length]);
  }
}

export function drawSoapBubbles(context: Context2D): void {
  for (const puff of puffs) {
    if (room.furniture.includes(puff.furniture)) {
      drawPuff(context, puff);
    }
  }
}
