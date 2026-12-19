import { createRandom } from '../random';
import type { Point3D, Vector } from '../types';
import { Raster } from './raster';
import { type Frame, getDirectionSize, getNormalAt, getScenePoint, type Surface } from './scene';
import type { Model, Solid } from './solids';

export const SNOW = '#e4edf9';

/** How much of its direction has to be up before snow stays on a surface, from 0 (a wall) to 1 (a floor). */
const FLATNESS = 0.22;

/** How precisely the height of a model is measured, in points per tile. */
const POINTS_PER_TILE = 16;

/** How far a surface may be below the highest point that was measured there, in pixels. */
const HEIGHT_TOLERANCE = 4;

/** How far snow hangs over an edge, in pixels. */
const MAXIMUM_OVERHANG = 3;

/** How much of a side the snow may cover, so that low things such as the bar of a hurdle keep their colour. */
const OVERHANG_SHARE = 0.34;

/** How far apart a top and the side below it can be, in tiles. Anything further is something else. */
const EDGE_DISTANCE = 0.06;

/** The top of a solid, and its sides, which cover what is below them if they are slanted. */
function listOutlines({ bottom, top, minZ, maxZ }: Solid): Point3D[][] {
  const bottomCorners = bottom.map(([x, y]): Point3D => ({ x, y, z: minZ }));
  const topCorners = top.map(([x, y]): Point3D => ({ x, y, z: maxZ }));

  const sides = topCorners.map((corner, i) => {
    const next = (i + 1) % topCorners.length;

    return [corner, topCorners[next], bottomCorners[next], bottomCorners[i]];
  });

  return [topCorners, ...sides];
}

/** Creates a function that says whether there is nothing above a point in the scene. */
function createSkyFinder({ solids, hulls, glasses }: Model, { toScene }: Frame): (point: Point3D) => boolean {
  const outlines = [
    ...[...solids, ...glasses].flatMap(listOutlines),
    ...hulls.flatMap(({ panels }) => panels.map(({ corners }) => corners)),
  ];
  const places = outlines.map((corners) => corners.map(({ x, y }) => toScene([x, y])));
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];

  for (const [x, y] of places.flat()) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }

  const toMap = ([x, y]: Vector): Vector => [(x - minX) * POINTS_PER_TILE, (y - minY) * POINTS_PER_TILE];
  const [width, height] = toMap([maxX, maxY]).map(Math.ceil);

  // The model seen from above, where the highest surface is the closest one.
  const heights = new Raster<true>(width, height);
  outlines.forEach((corners, i) => {
    heights.fill(
      places[i].map(toMap),
      corners.map(({ z }) => z),
      true,
    );
  });

  return ({ x, y, z }) => {
    const [mapX, mapY] = toMap([x, y]).map(Math.floor);
    const index = heights.getIndex(mapX, mapY);

    return index < 0 || z >= heights.depths[index] - HEIGHT_TOLERANCE;
  };
}

/** How many pixels of a side there are straight below the edge of a top. */
function getSideHeight(snow: Uint8Array, { surfaces, depths, width }: Raster<Surface>, edge: number): number {
  let i = edge + width;

  while (
    surfaces[i] &&
    !snow[i] &&
    surfaces[i]?.part.group === surfaces[edge]?.part.group &&
    Math.abs(depths[i] - depths[edge]) < EDGE_DISTANCE
  ) {
    i += width;
  }

  return (i - edge) / width - 1;
}

/** Makes snow hang over the edges that it lies on, further in some columns than in others. */
function addOverhang(snow: Uint8Array, raster: Raster<Surface>): void {
  const { width, height } = raster;
  const random = createRandom(width);

  for (let x = 0; x < width; x++) {
    const longest = 1 + Math.floor(random() * MAXIMUM_OVERHANG);

    // From the bottom up, so that the snow that is added is never an edge itself.
    for (let y = height - 1; y >= 0; y--) {
      const edge = y * width + x;

      if (snow[edge]) {
        const overhang = Math.min(longest, Math.floor(getSideHeight(snow, raster, edge) * OVERHANG_SHARE));

        for (let i = 1; i <= overhang; i++) {
          snow[edge + i * width] = 1;
        }
      }
    }
  }
}

/** Finds the pixels where snow lies: 1 in the result. It melts on what gives off light. */
export function findSnow(raster: Raster<Surface>, model: Model, frame: Frame): Uint8Array {
  const snow = new Uint8Array(raster.width * raster.height);
  const isUnderSky = createSkyFinder(model, frame);

  raster.forEachPixel((i, x, y) => {
    const surface = raster.surfaces[i];

    if (surface && !surface.part.isGlowing && !surface.part.shakesOffSnow) {
      const point = getScenePoint(frame, x, y, raster.depths[i]);
      const normal = getNormalAt(surface, point, frame);
      const staysOn = surface.part.catchesSnow || normal.z / getDirectionSize(normal) > FLATNESS;
      snow[i] = staysOn && isUnderSky(point) ? 1 : 0;
    }
  });

  addOverhang(snow, raster);

  return snow;
}
