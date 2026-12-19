import { getTileNumber } from '../random';
import type { Context2D, Vector } from '../types';
import { mixColours, shadeColour } from './colour';

// Draws what the side of a hill is made of: what grows on top hangs over it, and below that are dark soil with roots and
// layers of earth with stones. All of that has a fixed place in the hill, so that it goes on from tile to tile and along
// slopes. Places are in pixels: how far along the side, and how high.

const STONE = '#a9a3b5';
const ROOT = '#c39a6b';

/** How much light there is on a side that faces +x or +y. */
const SHADES = { x: -0.26, y: -0.04 };

/** How much earth there is between two dark lines, and how far those go up and down. */
const LAYER_HEIGHT = 8;
const LAYER_WANDER = 3;

/** The part of the side that can hold one stone each, and how many do. */
const STONE_CELL = { width: 12, height: 8 };
const STONE_SHARE = 0.5;

const ROOT_SHARE = 0.07;

/** The part of the side that is drawn. Its top and bottom can both slope. */
export interface EarthSide {
  faces: 'x' | 'y';
  /** The x or y of the plane that the side is in, in tiles. */
  plane: number;
  /** How far along its plane the side starts, in pixels. */
  along: number;
  /** The screen positions of both ends, at height 0. */
  from: Vector;
  to: Vector;
  /** The heights at both ends. */
  tops: Vector;
  bottoms: Vector;
}

export interface EarthColours {
  earth: string;
  /** What hangs over the edge, such as grass. Nothing does where there is a path on top. */
  overhang?: string;
  /** What grows at the foot of the side, if something does. */
  foot?: string;
  /** The colour of what is far away, and how much of it there is already. */
  haze: string;
  hazeShare: number;
}

/** One column of pixels: where it is on the screen, and how much hangs over its top. */
interface Column {
  x: number;
  /** The screen y of height 0. */
  ground: number;
  top: number;
  bottom: number;
  fringe: number;
}

function mix(start: number, end: number, share: number): number {
  return start + (end - start) * share;
}

/** A number from 0 to 1 that changes slowly along a side. */
function getWave(place: number, length: number, seed: number): number {
  const index = Math.floor(place / length);

  return mix(getTileNumber(index, seed, 80), getTileNumber(index + 1, seed, 80), place / length - index);
}

function listColumns({ along, plane, from, to, tops, bottoms }: EarthSide, hasOverhang: boolean): Column[] {
  const width = Math.round(Math.abs(to[0] - from[0]));
  const isToRight = to[0] > from[0];

  return Array.from({ length: width }, (_value, i) => {
    const share = (i + 0.5) / width;
    const ground = mix(from[1], to[1], share);
    const blade = getTileNumber(along + i, plane, 81) < 0.3 ? 2 : 0;

    return {
      x: Math.round(from[0]) + (isToRight ? i : -1 - i),
      ground,
      top: Math.ceil(ground - mix(tops[0], tops[1], share) - 0.5),
      bottom: Math.ceil(ground - mix(bottoms[0], bottoms[1], share) - 0.5),
      fringe: hasOverhang ? 2 + Math.round(getWave(along + i, 5, plane) * 2) + blade : 0,
    };
  });
}

/** Draws stones that stick out, with light on top and a shadow below. */
function drawStones(
  context: Context2D,
  { along, plane, tops, bottoms }: EarthSide,
  columns: Column[],
  paint: (colour: string, shade: number) => string,
): void {
  const { width, height } = STONE_CELL;
  const firstColumn = Math.floor(along / width) - 1;
  const lastColumn = Math.floor((along + columns.length) / width) + 1;
  const firstRow = Math.floor(Math.min(...bottoms) / height) - 1;
  const lastRow = Math.floor(Math.max(...tops) / height) + 1;

  const fill = (place: number, z: number, colour: string) => {
    const column = columns[place - along];

    if (column) {
      const y = Math.round(column.ground - z);

      if (y > column.top + column.fringe + 1 && y < column.bottom - 1) {
        context.fillStyle = colour;
        context.fillRect(column.x, y, 1, 1);
      }
    }
  };

  for (let row = firstRow; row <= lastRow; row++) {
    for (let cell = firstColumn; cell <= lastColumn; cell++) {
      const getNumber = (seed: number) => getTileNumber(cell, row * 64 + plane, seed);

      if (getNumber(82) > STONE_SHARE) {
        continue;
      }

      const middle = Math.round((cell + 0.2 + getNumber(83) * 0.6) * width);
      const z = Math.round((row + 0.25 + getNumber(84) * 0.5) * height);
      const radiusX = 1.5 + getNumber(85) * 2.6;
      const radiusZ = 1 + (radiusX - 1.5) * 0.55;
      const colour = mixColours(STONE, ROOT, getNumber(86) * 0.35);

      for (let stepX = -4; stepX <= 4; stepX++) {
        const reach = 1 - (stepX / radiusX) ** 2;

        if (reach <= 0) {
          continue;
        }

        const half = Math.round(radiusZ * Math.sqrt(reach));

        for (let stepZ = -half; stepZ <= half; stepZ++) {
          const shade = stepZ === half ? 0.28 : stepZ === -half ? -0.28 : 0;
          fill(middle + stepX, z + stepZ, paint(colour, shade));
        }

        fill(middle + stepX, z - half - 1, paint(colour, -0.68));
      }
    }
  }
}

/** Draws a part of the side of a hill. */
export function drawEarth(context: Context2D, side: EarthSide, colours: EarthColours): void {
  const { faces, along, plane } = side;
  const { earth, overhang, foot, haze, hazeShare } = colours;
  const columns = listColumns(side, overhang !== undefined);

  const paint = (colour: string, shade: number) =>
    mixColours(shadeColour(shadeColour(colour, shade), SHADES[faces]), haze, hazeShare);

  const soil = paint(earth, -0.42);
  const layers = [paint(earth, 0.04), paint(earth, -0.12), paint(earth, 0.13)];
  const line = paint(earth, -0.32);
  const speck = paint(earth, 0.26);
  const shadow = paint(earth, -0.6);
  const root = paint(ROOT, -0.12);
  const fringe = overhang && [paint(overhang, 0.12), paint(overhang, -0.04), paint(overhang, -0.26)];
  const footColours = foot && [paint(foot, -0.04), paint(foot, -0.22)];

  columns.forEach(({ x, ground, top, bottom, fringe: fringeHeight }, i) => {
    const place = along + i;
    const soilEnd = top + fringeHeight + 3 + Math.round(getWave(place, 7, plane + 100) * 3);
    const wander = getWave(place, 11, plane + 200) * LAYER_WANDER + getWave(place, 4, plane + 300);

    for (let y = top; y < bottom; y++) {
      const z = Math.floor(ground - y);
      const height = z + Math.round(wander);
      const layer = Math.floor(height / LAYER_HEIGHT);
      const grain = getTileNumber(place, z * 64 + plane, 87);
      const isLine = height - layer * LAYER_HEIGHT === 0 && getTileNumber(Math.floor(place / 3), layer, 88) < 0.75;
      let colour = layers[((layer % layers.length) + layers.length) % layers.length];

      if (y < soilEnd) {
        colour = soil;
      } else if (isLine || grain < 0.05) {
        colour = line;
      } else if (grain > 0.95) {
        colour = speck;
      }

      // What is above and below throws a shadow.
      if (y === top + fringeHeight || y === bottom - 1) {
        colour = shadow;
      }

      context.fillStyle = colour;
      context.fillRect(x, y, 1, 1);
    }
  });

  drawStones(context, side, columns, paint);

  columns.forEach(({ x, top, bottom, fringe: fringeHeight }, i) => {
    const place = along + i;
    const fill = (y: number, colour: string) => {
      if (y >= top && y < bottom) {
        context.fillStyle = colour;
        context.fillRect(x, y, 1, 1);
      }
    };

    if (getTileNumber(place, plane, 89) < ROOT_SHARE) {
      const length = 4 + Math.floor(getTileNumber(place, plane, 90) * 6);

      for (let j = 1; j <= length; j++) {
        fill(top + fringeHeight + j, root);
      }
    }

    if (footColours && getTileNumber(place, plane, 91) < 0.4) {
      fill(bottom - 1, footColours[0]);
      fill(bottom - 2, footColours[getTileNumber(place, plane, 92) < 0.5 ? 0 : 1]);
    }

    if (fringe) {
      for (let j = 0; j < fringeHeight; j++) {
        fill(top + j, fringe[j === 0 ? 0 : j === fringeHeight - 1 ? 2 : 1]);
      }
    }
  });
}
