import { mixColours } from '../../drawing/colour';
import { type Area, createLayer, createShades } from '../../drawing/paint';
import type { Sky } from '../../rendering/sky';
import type { Context2D, Look } from '../../types';
import { WATER } from './lake';

// What all parts of the picture share. The surface of the water is at a height of 0, and what is above it is negative.

/** How much the picture shows above the water, and where the shore on the other side is. */
const AIR_HEIGHT = 66;
export const HORIZON = -14;

/** The picture in a frame. A phone shows more on all sides of it. */
export const PICTURE: Area = { left: 0, top: -AIR_HEIGHT, width: WATER.width, height: AIR_HEIGHT + WATER.depth };

/** The player, the line and all water where fish can be seen in time. Some of the jetty and the bed can be left out. */
export const FOCUS: Area = { left: 40, top: -62, width: WATER.width - 40, height: 62 + WATER.depth - 4 };

/** Everything that changes how the place looks. */
export interface Setting {
  /** Everything that there is to see of it. */
  view: Area;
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

/** Whether something at this place can be seen, also if it is as wide as a bush or a rock. */
export function isInView(x: number, { view }: Setting): boolean {
  const margin = 24;

  return x > view.left - margin && x < view.left + view.width + margin;
}

/** Lists every x in the view. */
export function listColumns({ view }: Setting): number[] {
  return Array.from({ length: view.width }, (_value, i) => view.left + i);
}

/** How many of something fill the view, if the picture has this many. */
export function countInView(count: number, { view }: Setting): number {
  return Math.round((count * view.width) / PICTURE.width);
}

type DrawSetting = (context: Context2D, setting: Setting) => void;

/**
 * Draws something in or near the water that stands still. It is only drawn again when the light changes, because that
 * takes long enough to notice on a phone.
 */
export function createLakeLayer(draw: DrawSetting): DrawSetting {
  return createLayer(
    ({ view }) => view,
    ({ hasSnow, darkness }) => `${hasSnow}|${Math.round(darkness * 16)}`,
    draw,
  );
}

/** Draws something that has the colours of the sky. It is drawn again after every quarter of an hour in the game. */
export function createSkyLayer(draw: DrawSetting): DrawSetting {
  return createLayer(
    ({ view }) => view,
    ({ hasSnow, hour }) => `${hasSnow}|${Math.round(hour * 4)}`,
    draw,
  );
}
