import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH, TILE_LENGTH } from '../config';
import type { Point3D, Sprite, Vector } from '../types';
import { createSpriteCanvas } from './canvas';
import { shadeColour } from './colour';
import { projectPoint } from './pixels';
import { Raster } from './raster';
import type { Curve, Glass, Hull, Mark, Model, Part, Solid } from './solids';

/** How a model fits on its sprites. The scene is the model after it has been turned. */
export interface Frame {
  width: number;
  height: number;
  /** Where point 0,0 of the scene is inside the sprites, at floor height. */
  origin: Vector;
  toScene: (point: Vector) => Vector;
  toModel: (point: Vector) => Vector;
  spriteCount: number;
  /** Which sprite a pixel belongs to, given the layer of its part and where it is in the scene. */
  getSpriteIndex: (layer: number, x: number, y: number) => number;
}

type Colour = [red: number, green: number, blue: number];

interface Surface {
  part: Part;
  isTop: boolean;
  /** Which way it faces in the scene. */
  normal: Point3D;
  isRound?: boolean;
  curve?: Curve;
}

/** The pixels of a model while it is drawn. */
interface Picture {
  raster: Raster<Surface>;
  glassRaster: Raster<Surface>;
  /** Three numbers for every pixel: red, green and blue. */
  colours: Float32Array;
  /** From 0 to 1. Only between those where there is nothing behind glass. */
  opacities: Float32Array;
}

/** How far a mark may be behind the surface that it is painted on, in tiles. */
const MARK_DEPTH = 0.15;

const INK: Colour = [27, 22, 50];
const WHITE: Colour = [255, 255, 255];

/** How much ink is in the outline. The rest is the colour that it goes around. */
const OUTLINE_INK = 0.72;

/** How much ink there is on a shape where another shape is in front of it, and where two shapes only touch. */
const OVERLAP_INK = 0.42;
const CREASE_INK = 0.2;

/** How far apart two shapes are before one is in front of the other, in tiles. */
const OVERLAP_DISTANCE = 0.09;

/** How much lighter the edges of a top are. */
const EDGE_LIGHT = 0.22;
const GLASS_EDGE_LIGHT = 0.45;

/** Round surfaces get bands of one tone instead of a smooth gradient. This is the difference between two bands. */
const BAND_SHADE = 0.08;

const UP: Point3D = { x: 0, y: 0, z: 1 };

/** A surface that faces this way has exactly the colour of its part. */
const UNSHADED: Point3D = { x: 0, y: 1, z: 0 };

const NEIGHBOURS: Vector[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function parseColour(colour: string): Colour {
  const value = parseInt(colour.slice(1), 16);

  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(from: Colour, to: Colour, amount: number): Colour {
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ];
}

function getColour(colours: Float32Array, index: number): Colour {
  return [colours[index * 3], colours[index * 3 + 1], colours[index * 3 + 2]];
}

function getDepth([x, y]: Vector): number {
  return x + y;
}

/** Turns a direction along with the model. */
function turnDirection({ toScene }: Frame, { x, y, z }: Point3D): Point3D {
  const [startX, startY] = toScene([0, 0]);
  const [endX, endY] = toScene([x, y]);

  return { x: endX - startX, y: endY - startY, z };
}

function drawSides(raster: Raster<Surface>, solid: Solid, bottom: Vector[], top: Vector[], origin: Vector): void {
  const { minZ, maxZ, isRound, isHollow = false, curve } = solid;
  const height = maxZ - minZ;

  bottom.forEach((start, i) => {
    const next = (i + 1) % bottom.length;
    const end = bottom[next];
    const alongX = end[0] - start[0];
    const alongY = end[1] - start[1];
    const upX = top[i][0] - start[0];
    const upY = top[i][1] - start[1];

    // Which way the side faces, in tiles for x and y and in pixels for z.
    const outward: Point3D = { x: alongY * height, y: -alongX * height, z: alongX * upY - alongY * upX };

    // Going one tile along x and y, and two half tiles up, is a step straight towards the camera.
    const facesCamera = outward.x + outward.y + outward.z * TILE_HALF_HEIGHT * 2 > 1e-9;

    // Of something hollow, the sides at the back are seen from the inside.
    if (facesCamera === isHollow) {
      return;
    }

    const direction = isHollow ? -1 : 1;
    const corners = [top[i], top[next], end, start];
    const points = corners.map(([x, y], corner) => projectPoint(origin, x, y, corner < 2 ? maxZ : minZ));
    raster.fill(points, corners.map(getDepth), {
      part: solid,
      isTop: false,
      normal: { x: outward.x * direction, y: outward.y * direction, z: outward.z * direction * TILE_LENGTH },
      isRound,
      curve,
    });
  });
}

function drawSolid(raster: Raster<Surface>, solid: Solid, { origin, toScene }: Frame): void {
  const bottom = solid.bottom.map(toScene);
  const top = solid.top.map(toScene);
  drawSides(raster, solid, bottom, top, origin);

  const corners = solid.isHollow ? bottom : top;
  const z = solid.isHollow ? solid.minZ : solid.maxZ;
  const points = corners.map(([x, y]) => projectPoint(origin, x, y, z));
  raster.fill(points, corners.map(getDepth), {
    part: solid,
    isTop: true,
    normal: UP,
    curve: solid.curve,
  });
}

function drawHull(raster: Raster<Surface>, hull: Hull, frame: Frame): void {
  for (const panel of hull.panels) {
    const corners = panel.corners.map(({ x, y }) => frame.toScene([x, y]));
    const points = corners.map(([x, y], i) => projectPoint(frame.origin, x, y, panel.corners[i].z));
    const normal = turnDirection(frame, panel.normal);
    const { isTop = false } = panel;
    raster.fill(points, corners.map(getDepth), { part: hull, isTop, normal, isRound: hull.isRound });
  }
}

/** Paints a mark over the pixels of its shape, unless something is in front of it. */
function drawMark(raster: Raster<Surface>, mark: Mark, { origin, toScene }: Frame): void {
  const { point, width, height, colour, offset, group } = mark;
  const [x, y] = toScene([point.x, point.y]);
  const [screenX, screenY] = projectPoint(origin, x, y, point.z);
  const nearestDepth = getDepth([x, y]) + MARK_DEPTH;
  const pointIndex = raster.getIndex(Math.floor(screenX), Math.floor(screenY));

  if (pointIndex < 0 || raster.depths[pointIndex] > nearestDepth) {
    return;
  }

  const left = Math.round(screenX) + offset[0];
  const top = Math.round(screenY) + offset[1];

  for (let i = 0; i < width * height; i++) {
    const index = raster.getIndex(left + (i % width), top + Math.floor(i / width));
    const surface = raster.surfaces[index];

    if (surface?.part.group === group && raster.depths[index] <= nearestDepth) {
      const part: Part = { colour, group, layer: surface.part.layer };
      raster.surfaces[index] = { part, isTop: false, normal: UNSHADED };
    }
  }
}

/** Where the surface under a pixel is in the scene. */
function getScenePoint({ origin }: Frame, x: number, y: number, depth: number): Point3D {
  const across = (x + 0.5 - origin[0]) / TILE_HALF_WIDTH;

  return {
    x: (depth + across) / 2,
    y: (depth - across) / 2,
    z: origin[1] + depth * TILE_HALF_HEIGHT - (y + 0.5),
  };
}

/** Which way the smooth surface of a ball faces at a point, in the scene. */
function getCurveNormal({ centre, radii, form }: Curve, point: Point3D, frame: Frame): Point3D {
  const [modelX, modelY] = frame.toModel([point.x, point.y]);

  const getSlope = (distance: number, radius: number) =>
    (Math.sign(distance) * Math.abs(distance / radius) ** (form.squareness - 1)) / radius;

  return turnDirection(frame, {
    x: getSlope(modelX - centre.x, radii.x),
    y: getSlope(modelY - centre.y, radii.y),
    z: getSlope(point.z - centre.z, radii.z) * TILE_LENGTH,
  });
}

/** Light comes from above, and the side that faces +x is in the shadow. Nothing on a glowing part is. */
function getShade({ x, y, z }: Point3D, isGlowing = false): number {
  const size = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  const light = (0.16 * Math.max(0, z)) / size;
  const shadow = (0.22 * Math.max(0, x) + 0.3 * Math.max(0, -z)) / size;

  return isGlowing ? light * 2 : light - shadow;
}

function getSurfaceColour(surface: Surface, frame: Frame, x: number, y: number, depth: number): Colour {
  const { part, curve, isRound } = surface;
  const normal = curve ? getCurveNormal(curve, getScenePoint(frame, x, y, depth), frame) : surface.normal;
  const shade = getShade(normal, part.isGlowing);
  const hasBands = curve !== undefined || isRound;

  return parseColour(shadeColour(part.colour, hasBands ? Math.round(shade / BAND_SHADE) * BAND_SHADE : shade));
}

function shadePixels({ raster, colours, opacities }: Picture, frame: Frame): void {
  raster.forEachPixel((i, x, y) => {
    const surface = raster.surfaces[i];

    if (surface) {
      colours.set(getSurfaceColour(surface, frame, x, y, raster.depths[i]), i * 3);
      opacities[i] = 1;
    }
  });
}

/** How much ink goes on a pixel. A negative amount makes it lighter, for an edge that catches the light. */
function getInk(raster: Raster<Surface>, surface: Surface, i: number, x: number, y: number): number {
  let ink = 0;
  let isEdge = false;

  for (const [stepX, stepY] of NEIGHBOURS) {
    const j = raster.getIndex(x + stepX, y + stepY);
    const other = raster.surfaces[j];

    if (!other) {
      continue;
    }

    const distance = raster.depths[j] - raster.depths[i];

    if (other.part.group !== surface.part.group && distance > 0) {
      ink = Math.max(ink, distance > OVERLAP_DISTANCE ? OVERLAP_INK : CREASE_INK);
    }

    isEdge ||= surface.isTop && !other.isTop && other.part === surface.part && !surface.curve;
  }

  return !ink && isEdge ? -EDGE_LIGHT : ink;
}

/** Draws darker lines between shapes, and lighter ones on the edges that catch the light. */
function inkPixels({ raster, colours }: Picture): void {
  raster.forEachPixel((i, x, y) => {
    const surface = raster.surfaces[i];
    const ink = surface ? getInk(raster, surface, i, x, y) : 0;

    if (ink) {
      colours.set(mix(getColour(colours, i), ink > 0 ? INK : WHITE, Math.abs(ink)), i * 3);
    }
  });
}

/** Tints everything behind glass. Of glass behind other glass, only the one in front is visible. */
function drawGlasses({ raster, glassRaster, colours, opacities }: Picture, glasses: Glass[], frame: Frame): void {
  for (const glass of glasses) {
    drawSolid(glassRaster, glass, frame);
  }

  const opacityOfPart = new Map<Part, number>(glasses.map((glass) => [glass, glass.opacity]));

  glassRaster.forEachPixel((i, x, y) => {
    const surface = glassRaster.surfaces[i];
    const depth = glassRaster.depths[i];

    if (!surface || depth < raster.depths[i]) {
      return;
    }

    const below = glassRaster.surfaces[glassRaster.getIndex(x, y + 1)];
    const edgeLight = surface.isTop && below && !below.isTop ? GLASS_EDGE_LIGHT : 0;
    const colour = mix(getSurfaceColour(surface, frame, x, y, depth), WHITE, edgeLight);
    const opacity = Math.min(1, (opacityOfPart.get(surface.part) ?? 0) + edgeLight);

    if (opacities[i]) {
      colours.set(mix(getColour(colours, i), colour, opacity), i * 3);
    } else {
      colours.set(colour, i * 3);
      opacities[i] = opacity;
    }
  });
}

/** Divides the pixels over the sprites, and draws a single outline around all of them. */
function splitIntoSprites({ raster, glassRaster, colours, opacities }: Picture, frame: Frame): Sprite[] {
  const { width, height } = frame;
  const spriteIndexes = new Int16Array(width * height).fill(-1);

  const sprites = Array.from({ length: frame.spriteCount }, () => {
    const { canvas, context } = createSpriteCanvas(width, height);

    return { canvas, context, image: context.createImageData(width, height), mask: new Uint8Array(width * height) };
  });

  const getPixelDepth = (i: number) => (raster.surfaces[i] ? raster.depths[i] : glassRaster.depths[i]);

  raster.forEachPixel((i, x, y) => {
    const surface = raster.surfaces[i] ?? glassRaster.surfaces[i];

    if (surface) {
      const point = getScenePoint(frame, x, y, getPixelDepth(i));
      spriteIndexes[i] = frame.getSpriteIndex(surface.part.layer, point.x, point.y);
      const { image, mask } = sprites[spriteIndexes[i]];
      image.data.set([...getColour(colours, i), opacities[i] * 255], i * 4);
      mask[i] = 1;
    }
  });

  raster.forEachPixel((i, x, y) => {
    if (spriteIndexes[i] >= 0) {
      return;
    }

    // The outline belongs to the sprite in front, and takes its colour from the pixel that is closest to the camera.
    let spriteIndex = -1;
    let closest = -1;

    for (const [stepX, stepY] of NEIGHBOURS) {
      const j = raster.getIndex(x + stepX, y + stepY);

      if (j >= 0 && spriteIndexes[j] >= 0) {
        spriteIndex = Math.max(spriteIndex, spriteIndexes[j]);
        closest = closest < 0 || getPixelDepth(j) > getPixelDepth(closest) ? j : closest;
      }
    }

    if (spriteIndex >= 0) {
      const { image, mask } = sprites[spriteIndex];
      image.data.set([...mix(getColour(colours, closest), INK, OUTLINE_INK), 255], i * 4);
      mask[i] = 2;
    }
  });

  return sprites.map(({ canvas, context, image, mask }) => {
    context.putImageData(image, 0, 0);

    return { canvas, mask, width, height };
  });
}

/** Draws a model on one or more sprites. In their masks, 1 is a pixel of the model and 2 is one of its outline. */
export function createModelSprites({ solids, hulls, marks, glasses }: Model, frame: Frame): Sprite[] {
  const { width, height } = frame;
  const picture: Picture = {
    raster: new Raster(width, height),
    glassRaster: new Raster(width, height),
    colours: new Float32Array(width * height * 3),
    opacities: new Float32Array(width * height),
  };

  solids.forEach((solid) => drawSolid(picture.raster, solid, frame));
  hulls.forEach((hull) => drawHull(picture.raster, hull, frame));
  marks.forEach((mark) => drawMark(picture.raster, mark, frame));
  shadePixels(picture, frame);
  inkPixels(picture);

  if (glasses.length) {
    drawGlasses(picture, glasses, frame);
  }

  return splitIntoSprites(picture, frame);
}
