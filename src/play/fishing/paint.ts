import { mixColours } from '../../drawing/colour';
import { createLayer, createShades } from '../../drawing/paint';
import type { Sky } from '../../rendering/sky';
import type { Context2D, Look } from '../../types';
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

/** Draws something that stands still. It is only drawn again after a season or a quarter of an hour in the game. */
export function createLakeLayer(
  draw: (context: Context2D, setting: Setting) => void,
): (context: Context2D, setting: Setting) => void {
  const area = { left: 0, top: -AIR_HEIGHT, width: WATER.width, height: AIR_HEIGHT + WATER.depth };

  return createLayer(area, ({ hasSnow, hour }) => `${hasSnow}|${Math.round(hour * 4)}`, draw);
}
