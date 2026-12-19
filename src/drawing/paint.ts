import type { Context2D, Point } from '../types';
import { createSpriteCanvas } from './canvas';
import { mixColours } from './colour';

// Drawing with whole pixels, for the pictures of close-ups.

export interface Area {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Which pixels of a square of 4 by 4 turn into the next colour first, to mix two colours without a hard edge. */
const DITHER_ORDER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const DITHER_SIZE = DITHER_ORDER.length;

export function fill(
  context: Context2D,
  left: number,
  top: number,
  width: number,
  height: number,
  colour: string,
): void {
  context.fillStyle = colour;
  context.fillRect(Math.round(left), Math.round(top), width, height);
}

/** What remains after a division. Unlike with %, it is never negative. */
export function wrap(value: number, length: number): number {
  return ((value % length) + length) % length;
}

/** Whether a pixel gets the second of two colours, if that has to cover a part of the surface from 0 to 1. */
export function isDithered(x: number, y: number, amount: number): boolean {
  const order = DITHER_ORDER[wrap(y, DITHER_SIZE)][wrap(x, DITHER_SIZE)];

  return amount > (order + 0.5) / DITHER_SIZE ** 2;
}

/** Mixes a list of colours into more steps. */
export function createShades(colours: string[], count: number): string[] {
  return Array.from({ length: count }, (_value, i) => {
    const position = (i / (count - 1)) * (colours.length - 1);
    const index = Math.min(colours.length - 2, Math.floor(position));

    return mixColours(colours[index], colours[index + 1], position - index);
  });
}

/** Fills an area from top to bottom with colours that run into each other. */
export function fillGradient(context: Context2D, { left, top, width, height }: Area, colours: string[]): void {
  const strip = createSpriteCanvas(DITHER_SIZE, height);

  for (let y = 0; y < height; y++) {
    const position = (y / Math.max(1, height - 1)) * (colours.length - 1);
    const index = Math.floor(position);

    for (let x = 0; x < DITHER_SIZE; x++) {
      const colour = colours[Math.min(colours.length - 1, index + (isDithered(x, y, position - index) ? 1 : 0))];
      fill(strip.context, x, y, 1, 1, colour);
    }
  }

  for (let x = 0; x < width; x += DITHER_SIZE) {
    context.drawImage(strip.canvas, left + x, top);
  }
}

/** Draws text as pixels, with the colour of every letter. Letters without one are left out. It can be mirrored. */
export function drawRows(
  context: Context2D,
  rows: string[],
  colours: Record<string, string>,
  { x, y }: Point,
  direction: 1 | -1 = 1,
): void {
  rows.forEach((row, i) => {
    [...row].forEach((letter, j) => {
      if (colours[letter]) {
        fill(context, direction === 1 ? x + j : x + row.length - 1 - j, y + i, 1, 1, colours[letter]);
      }
    });
  });
}

/**
 * Creates a function that draws something which hardly ever changes. It is only drawn again when its key or its area
 * does, and otherwise copied.
 */
export function createLayer<Look>(
  getArea: (look: Look) => Area,
  getKey: (look: Look) => string,
  draw: (context: Context2D, look: Look) => void,
): (context: Context2D, look: Look) => void {
  let layer: { canvas: HTMLCanvasElement; key: string } | null = null;

  return (context, look) => {
    const { left, top, width, height } = getArea(look);
    const key = [getKey(look), left, top, width, height].join('|');

    if (layer?.key !== key) {
      const sprite = createSpriteCanvas(width, height);
      sprite.context.translate(-left, -top);
      draw(sprite.context, look);
      layer = { canvas: sprite.canvas, key };
    }

    context.drawImage(layer.canvas, left, top);
  };
}
