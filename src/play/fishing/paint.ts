import { createSpriteCanvas } from '../../drawing/canvas';
import { mixColours } from '../../drawing/colour';
import type { Context2D, Look, Point } from '../../types';
import type { Sky } from '../../rendering/sky';
import { WATER } from './lake';

// What all parts of the picture share. The surface of the water is at a height of 0, and what is above it is negative.

/** How much there is to see above the water, and where the shore on the other side is. */
export const AIR_HEIGHT = 66;
export const HORIZON = -14;

/** Everything that changes how the place looks. */
export interface Setting {
  angler: Look;
  sky: Sky;
  hour: number;
  /** From 0 (day) to 1 (night). */
  darkness: number;
  /** Whether there is ice on the lake, with a hole for the line. */
  hasSnow: boolean;
  /** Seconds since the start. */
  now: number;
}

const NIGHT = '#10103c';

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

/** Whether a pixel gets the second of two colours, if that has to cover a part of the surface from 0 to 1. */
export function isDithered(x: number, y: number, amount: number): boolean {
  const column = ((x % DITHER_SIZE) + DITHER_SIZE) % DITHER_SIZE;
  const row = ((y % DITHER_SIZE) + DITHER_SIZE) % DITHER_SIZE;

  return amount > (DITHER_ORDER[row][column] + 0.5) / DITHER_SIZE ** 2;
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
export function fillGradient(
  context: Context2D,
  { left, top, width, height }: { left: number; top: number; width: number; height: number },
  colours: string[],
): void {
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

/** Gives something the colour that it has at this time of day. */
export function dim(colour: string, { darkness }: Setting, strength = 0.6): string {
  return mixColours(colour, NIGHT, darkness * strength);
}

const WATER_COLOURS = ['#6fd3e4', '#3fa6d2', '#2b7cb6', '#215a94', '#1a4276'];
const COLD_WATER_COLOURS = ['#5aa3bf', '#387c9f', '#275d89', '#1c456f', '#15325a'];

/** The last shades of the water. They are asked for thousands of times before the time of day changes them. */
let waterShades: { hasSnow: boolean; darkness: number; shades: string[] } | null = null;

/** The colours of the water from the surface to the bottom. It is darker below ice. */
export function getWaterShades(setting: Setting): string[] {
  const { hasSnow, darkness } = setting;

  if (waterShades?.hasSnow !== hasSnow || waterShades.darkness !== darkness) {
    const colours = (hasSnow ? COLD_WATER_COLOURS : WATER_COLOURS).map((colour) => dim(colour, setting, 0.42));
    waterShades = { hasSnow, darkness, shades: createShades(colours, 12) };
  }

  return waterShades.shades;
}

export function getWaterColour(setting: Setting, depth: number): string {
  const shades = getWaterShades(setting);
  const index = Math.round((depth / WATER.depth) * (shades.length - 1));

  return shades[Math.max(0, Math.min(shades.length - 1, index))];
}

/**
 * Creates a function that draws something which hardly ever changes. It is only drawn again after a season or a
 * quarter of an hour in the game.
 */
export function createLayer(
  draw: (context: Context2D, setting: Setting) => void,
): (context: Context2D, setting: Setting) => void {
  let layer: ReturnType<typeof createSpriteCanvas> | null = null;
  let shownKey = '';

  return (context, setting) => {
    const key = `${setting.hasSnow}|${Math.round(setting.hour * 4)}`;

    if (!layer || key !== shownKey) {
      layer = createSpriteCanvas(WATER.width, AIR_HEIGHT + WATER.depth);
      layer.context.translate(0, AIR_HEIGHT);
      draw(layer.context, setting);
      shownKey = key;
    }

    context.drawImage(layer.canvas, 0, -AIR_HEIGHT);
  };
}
