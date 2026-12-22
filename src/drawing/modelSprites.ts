import { TILE_HALF_HEIGHT, TILE_LENGTH } from '../config';
import type { Point3D, Sprite, Vector } from '../types';
import { createSpriteCanvas } from './canvas';
import { shadeColour } from './colour';
import { projectPoint } from './pixels';
import { Raster } from './raster';
import { type Frame, getDirectionSize, getNormalAt, getScenePoint, type Surface, turnDirection } from './scene';
import { findSnow, SNOW } from './snow';
import type { Glass, Hull, Mark, Model, Part, Solid } from './solids';

type Colour = [red: number, green: number, blue: number];

/** A sprite that can be smaller than its frame. */
export interface ModelSprite extends Sprite {
  /** Which of the sprites of the frame it is. */
  index: number;
  /** Where it starts inside the frame. */
  left: number;
  top: number;
}

/** A pixel that goes on a sprite after the surfaces of the model. */
interface ExtraPixel {
  index: number;
  spriteIndex: number;
  colour: Colour;
  opacity: number;
}

/** The pixels of a model while it is drawn. */
interface Picture {
  raster: Raster<Surface>;
  glassRaster: Raster<Surface>;
  /** Three numbers for every pixel: red, green and blue. */
  colours: Float32Array;
  /** From 0 to 1. Only between those where there is nothing behind glass. */
  opacities: Float32Array;
  /** Glass on another sprite than what is behind it, so that someone in between is behind the glass too. */
  separateGlass: ExtraPixel[];
  /** 1 for every pixel with snow on it. Null without any snow. */
  snow: Uint8Array | null;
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

/**
 * Directions for the light on jelly, in tiles: straight at the eye, up and to the left of that where the lamp of the
 * room shines on it, and down and to the right where that light comes out again.
 */
const TO_CAMERA = getUnit({ x: 1, y: 1, z: (2 * TILE_HALF_HEIGHT) / TILE_LENGTH });
const TO_SHINE = getUnit({ x: 0.22, y: 0.78, z: 1.02 });
const TO_GLOW = getUnit({ x: 1, y: -0.4, z: -0.3 });

/** How much the surface of jelly has to face the lamp for its shine, for its light side, and to not be dark. */
const JELLY_SHINE = 0.985;
const JELLY_LIGHT_SIDE = 0.8;
const JELLY_DARK_SIDE = 0.4;

/** How much white is in the light side of jelly, and how much ink in its dark side and in its rim on top of that. */
const JELLY_LIGHT = 0.4;
const JELLY_DARK = 0.14;

/** How much the surface of jelly faces the eye at its rim, and where it is as clear as it gets. */
const JELLY_RIM = 0.3;
const JELLY_MIDDLE = 0.55;

/** How much the rim of jelly hides, and its shine. */
const JELLY_RIM_OPACITY = 0.95;

/** How much the rim of jelly has to face the way that light comes out of it, how white it is there, and what it hides. */
const JELLY_GLOW = 0.6;
const JELLY_GLOW_LIGHT = 0.5;
const JELLY_GLOW_OPACITY = 0.85;

/** How much is left of what jelly hides in front of a thing. */
const JELLY_COVER = 0.6;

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

function getDot(one: Point3D, other: Point3D): number {
  return one.x * other.x + one.y * other.y + one.z * other.z;
}

function getUnit(direction: Point3D): Point3D {
  const size = Math.hypot(direction.x, direction.y, direction.z);

  return { x: direction.x / size, y: direction.y / size, z: direction.z / size };
}

function getColour(colours: Float32Array, index: number): Colour {
  return [colours[index * 3], colours[index * 3 + 1], colours[index * 3 + 2]];
}

function getDepth([x, y]: Vector): number {
  return x + y;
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

/** Paints a mark over the pixels of its shape, unless something is in front of it. Snow covers it. */
function drawMark(raster: Raster<Surface>, snow: Uint8Array | null, mark: Mark, { origin, toScene }: Frame): void {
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

    if (surface?.part.group === group && raster.depths[index] <= nearestDepth && !snow?.[index]) {
      const part: Part = { colour, group, layer: surface.part.layer };
      raster.surfaces[index] = { part, isTop: false, normal: UNSHADED };
    }
  }
}

/** Light comes from above, and the side that faces +x is in the shadow. Nothing on a glowing part is. */
function getShade(normal: Point3D, isGlowing = false): number {
  const { x, z } = normal;
  const size = getDirectionSize(normal);
  const light = (0.16 * Math.max(0, z)) / size;
  const shadow = (0.22 * Math.max(0, x) + 0.3 * Math.max(0, -z)) / size;

  return isGlowing ? light * 2 : light - shadow;
}

function getSurfaceColour(
  surface: Surface,
  frame: Frame,
  x: number,
  y: number,
  depth: number,
  colour = surface.part.colour,
): Colour {
  const { part, curve, isRound } = surface;
  const normal = curve ? getNormalAt(surface, getScenePoint(frame, x, y, depth), frame) : surface.normal;
  const shade = getShade(normal, part.isGlowing);
  const hasBands = curve !== undefined || isRound;

  return shadeAgain(colour, hasBands ? Math.round(shade / BAND_SHADE) * BAND_SHADE : shade);
}

let lastShaded = { colour: '', shade: 0, result: WHITE };

/** Shades a colour, and remembers the last one, because pixels next to each other are mostly the same. */
function shadeAgain(colour: string, shade: number): Colour {
  if (lastShaded.colour !== colour || lastShaded.shade !== shade) {
    lastShaded = { colour, shade, result: parseColour(shadeColour(colour, shade)) };
  }

  return lastShaded.result;
}

function shadePixels({ raster, colours, opacities, snow }: Picture, frame: Frame): void {
  raster.forEachSurface((surface, i, x, y) => {
    const colour = snow?.[i] ? SNOW : surface.part.colour;
    colours.set(getSurfaceColour(surface, frame, x, y, raster.depths[i], colour), i * 3);
    opacities[i] = 1;
  });
}

/** How much ink goes on a pixel. A negative amount makes it lighter, for an edge that catches the light. */
function getInk(raster: Raster<Surface>, surface: Surface, i: number, x: number, y: number): number {
  let ink = 0;
  let isEdge = false;

  for (const [stepX, stepY] of NEIGHBOURS) {
    const j = raster.getIndex(x + stepX, y + stepY);
    const other = raster.surfaces[j];

    // Most pixels are in the middle of a surface, where there is nothing to draw.
    if (!other || other === surface) {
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
  raster.forEachSurface((surface, i, x, y) => {
    const ink = getInk(raster, surface, i, x, y);

    if (ink) {
      colours.set(mix(getColour(colours, i), ink > 0 ? INK : WHITE, Math.abs(ink)), i * 3);
    }
  });
}

function findSpriteIndex(frame: Frame, { part }: Surface, pixelX: number, pixelY: number, depth: number): number {
  const { x, y } = getScenePoint(frame, pixelX, pixelY, depth);

  return frame.getSpriteIndex(part.layer, x, y);
}

/** A colour, and how much it hides of what is behind it. */
interface Paint {
  colour: Colour;
  opacity: number;
}

/** Whether a pixel is next to one of another shape that is in front of it. */
function isBehindOtherShape(raster: Raster<Surface>, surface: Surface, i: number, x: number, y: number): boolean {
  return NEIGHBOURS.some(([stepX, stepY]) => {
    const j = raster.getIndex(x + stepX, y + stepY);
    const other = raster.surfaces[j];

    return other && other.part.group !== surface.part.group && raster.depths[j] - raster.depths[i] > OVERLAP_DISTANCE;
  });
}

/** Glass is flat, so only the edge of its top catches the light. */
function getGlassPaint(glassRaster: Raster<Surface>, surface: Surface, colour: Colour, x: number, y: number): Paint {
  const below = glassRaster.surfaces[glassRaster.getIndex(x, y + 1)];
  const isEdge = surface.isTop && below && !below.isTop && !surface.part.isGlowing;
  const edgeLight = isEdge ? GLASS_EDGE_LIGHT : 0;

  return { colour: mix(colour, WHITE, edgeLight), opacity: Math.min(1, (surface.part as Glass).opacity + edgeLight) };
}

/**
 * Jelly hides more the further its surface turns away from the eye, in a few steps. It is lighter towards the lamp of
 * the room, which shines on it, and the light comes out again at the rim on the other side. Where another lump of it is
 * in front, it has a soft line.
 */
function getJellyPaint(surface: Surface, point: Point3D, frame: Frame, isCovering: boolean, isCreased: boolean): Paint {
  const normal = getNormalAt(surface, point, frame);
  const size = Math.hypot(normal.x, normal.y, normal.z) || 1;
  const facing = getDot(normal, TO_CAMERA) / size;
  const light = getDot(normal, TO_SHINE) / size;
  const { colour: partColour, opacity } = surface.part as Glass;
  const colour = parseColour(partColour);

  if (light > JELLY_SHINE) {
    return { colour: WHITE, opacity: JELLY_RIM_OPACITY };
  }

  const toned =
    light > JELLY_LIGHT_SIDE
      ? mix(colour, WHITE, JELLY_LIGHT)
      : light > JELLY_DARK_SIDE
        ? mix(colour, WHITE, JELLY_LIGHT / 4)
        : mix(colour, INK, JELLY_DARK);

  if (facing < JELLY_RIM) {
    return getDot(normal, TO_GLOW) / size > JELLY_GLOW
      ? { colour: mix(colour, WHITE, JELLY_GLOW_LIGHT), opacity: JELLY_GLOW_OPACITY }
      : { colour: mix(toned, INK, JELLY_DARK), opacity: JELLY_RIM_OPACITY };
  }

  // What is stuck in the jelly shows through more than what is behind it.
  const depthOpacity = facing < JELLY_MIDDLE || isCreased ? (opacity + JELLY_RIM_OPACITY) / 2 : opacity;

  return {
    colour: isCreased ? mix(toned, INK, CREASE_INK) : toned,
    opacity: isCovering ? depthOpacity * JELLY_COVER : depthOpacity,
  };
}

/**
 * Tints everything behind glass and jelly. Of glass behind other glass, only the one in front is visible. Marks on
 * jelly hide what is behind them.
 */
function drawGlasses(
  { raster, glassRaster, colours, opacities, separateGlass }: Picture,
  glasses: Glass[],
  marks: Mark[],
  frame: Frame,
): void {
  for (const glass of glasses) {
    drawSolid(glassRaster, glass, frame);
  }

  const glassParts = new Set<Part>(glasses);
  const jellyShapes = new Set(glasses.filter(({ curve }) => curve).map(({ group }) => group));

  for (const mark of marks) {
    if (jellyShapes.has(mark.group)) {
      drawMark(glassRaster, null, mark, frame);
    }
  }

  glassRaster.forEachSurface((surface, i, x, y) => {
    const depth = glassRaster.depths[i];

    if (depth < raster.depths[i]) {
      return;
    }

    const behind = raster.surfaces[i];
    const isCreased = isBehindOtherShape(glassRaster, surface, i, x, y);
    const { colour, opacity } = !glassParts.has(surface.part)
      ? { colour: getSurfaceColour(surface, frame, x, y, depth), opacity: 1 }
      : surface.curve
        ? getJellyPaint(surface, getScenePoint(frame, x, y, depth), frame, behind !== undefined, isCreased)
        : getGlassPaint(glassRaster, surface, getSurfaceColour(surface, frame, x, y, depth), x, y);
    const spriteIndex = findSpriteIndex(frame, surface, x, y, depth);

    if (behind && spriteIndex > findSpriteIndex(frame, behind, x, y, raster.depths[i])) {
      separateGlass.push({ index: i, spriteIndex, colour, opacity });
    } else if (behind) {
      colours.set(mix(getColour(colours, i), colour, opacity), i * 3);
    } else {
      colours.set(colour, i * 3);
      opacities[i] = opacity;
    }
  });
}

/** Finds which sprite every pixel of the model belongs to, or -1 for an empty one. */
function findOwners({ raster, glassRaster }: Picture, frame: Frame): Int16Array {
  const owners = new Int16Array(raster.width * raster.height).fill(-1);

  glassRaster.forEachSurface((surface, i, x, y) => {
    if (!raster.surfaces[i]) {
      owners[i] = findSpriteIndex(frame, surface, x, y, glassRaster.depths[i]);
    }
  });
  raster.forEachSurface((surface, i, x, y) => {
    owners[i] = findSpriteIndex(frame, surface, x, y, raster.depths[i]);
  });

  return owners;
}

/** Finds the pixels of a single outline around the whole model. */
function listOutline({ raster, glassRaster, colours }: Picture, owners: Int16Array): ExtraPixel[] {
  const outline: ExtraPixel[] = [];

  /** Whether there is only light in a pixel. Light has no outline. */
  const isLight = (i: number) => !raster.surfaces[i] && glassRaster.surfaces[i]?.part.isGlowing;
  const getPixelDepth = (i: number) => (raster.surfaces[i] ? raster.depths[i] : glassRaster.depths[i]);

  for (let index = 0; index < owners.length; index++) {
    if (owners[index] >= 0) {
      continue;
    }

    const x = index % raster.width;
    const y = Math.floor(index / raster.width);

    // The outline belongs to the sprite in front, and takes its colour from the pixel that is closest to the camera.
    let spriteIndex = -1;
    let closest = -1;

    for (const [stepX, stepY] of NEIGHBOURS) {
      const j = raster.getIndex(x + stepX, y + stepY);

      if (j >= 0 && owners[j] >= 0 && !isLight(j)) {
        spriteIndex = Math.max(spriteIndex, owners[j]);
        closest = closest < 0 || getPixelDepth(j) > getPixelDepth(closest) ? j : closest;
      }
    }

    if (spriteIndex >= 0) {
      outline.push({ index, spriteIndex, colour: mix(getColour(colours, closest), INK, OUTLINE_INK), opacity: 1 });
    }
  }

  return outline;
}

/** The pixels of a sprite while they are put together. */
interface SpriteImage extends Pick<ModelSprite, 'index' | 'left' | 'top' | 'mask'> {
  image: ImageData;
}

/** Creates an empty image for every sprite, with space for the pixels that it gets. */
function createImages(owners: Int16Array, extraPixels: ExtraPixel[], frame: Frame): Map<number, SpriteImage> {
  const { width, height, spriteCount, isTrimmed } = frame;

  const areas = Array.from({ length: spriteCount }, () =>
    isTrimmed ? { left: width, right: 0, top: height, bottom: 0 } : { left: 0, right: width, top: 0, bottom: height },
  );

  const makeSpace = (spriteIndex: number, i: number) => {
    const area = areas[spriteIndex];
    const x = i % width;
    const y = Math.floor(i / width);
    area.left = Math.min(area.left, x);
    area.right = Math.max(area.right, x + 1);
    area.top = Math.min(area.top, y);
    area.bottom = Math.max(area.bottom, y + 1);
  };

  if (isTrimmed) {
    owners.forEach((owner, i) => {
      if (owner >= 0) {
        makeSpace(owner, i);
      }
    });
    extraPixels.forEach(({ spriteIndex, index }) => makeSpace(spriteIndex, index));
  }

  const images = new Map<number, SpriteImage>();

  areas.forEach(({ left, right, top, bottom }, index) => {
    if (right > left) {
      const image = new ImageData(right - left, bottom - top);
      images.set(index, { index, left, top, image, mask: new Uint8Array(image.width * image.height) });
    }
  });

  return images;
}

/** Divides the pixels over the sprites, and draws a single outline around all of them. */
function splitIntoSprites(picture: Picture, frame: Frame): ModelSprite[] {
  const { colours, opacities, separateGlass } = picture;
  const owners = findOwners(picture, frame);
  const outline = listOutline(picture, owners);
  const images = createImages(owners, [...outline, ...separateGlass], frame);

  const setPixel = (spriteIndex: number, i: number, [red, green, blue]: Colour, opacity: number, maskValue: number) => {
    const { left, top, image, mask } = images.get(spriteIndex)!;
    const place = (Math.floor(i / frame.width) - top) * image.width + (i % frame.width) - left;
    image.data[place * 4] = red;
    image.data[place * 4 + 1] = green;
    image.data[place * 4 + 2] = blue;
    image.data[place * 4 + 3] = opacity * 255;
    mask[place] = maskValue;
  };

  owners.forEach((owner, i) => {
    if (owner >= 0) {
      setPixel(owner, i, getColour(colours, i), opacities[i], 1);
    }
  });
  outline.forEach(({ spriteIndex, index, colour, opacity }) => setPixel(spriteIndex, index, colour, opacity, 2));
  separateGlass.forEach(({ spriteIndex, index, colour, opacity }) => setPixel(spriteIndex, index, colour, opacity, 1));

  return [...images.values()].map(({ image, ...sprite }) => {
    const { width, height } = image;
    const { canvas, context } = createSpriteCanvas(width, height);
    context.putImageData(image, 0, 0);

    return { ...sprite, canvas, width, height };
  });
}

/** Draws a model on one or more sprites. In their masks, 1 is a pixel of the model and 2 is one of its outline. */
export function createModelSprites(model: Model, frame: Frame): ModelSprite[] {
  const { width, height } = frame;
  const { solids, hulls, marks, glasses } = model;
  const picture: Picture = {
    raster: new Raster(width, height),
    glassRaster: new Raster(width, height),
    colours: new Float32Array(width * height * 3),
    opacities: new Float32Array(width * height),
    separateGlass: [],
    snow: null,
  };

  solids.forEach((solid) => drawSolid(picture.raster, solid, frame));
  hulls.forEach((hull) => drawHull(picture.raster, hull, frame));

  if (frame.hasSnow) {
    picture.snow = findSnow(picture.raster, model, frame);
  }

  marks.forEach((mark) => drawMark(picture.raster, picture.snow, mark, frame));
  shadePixels(picture, frame);
  inkPixels(picture);

  if (glasses.length) {
    drawGlasses(picture, glasses, marks, frame);
  }

  return splitIntoSprites(picture, frame);
}
