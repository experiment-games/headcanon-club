import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { mixColours, shadeColour, withAlpha } from '../drawing/colour';
import { createFloorSurface, type FloorSurface } from '../drawing/floors';
import { GROUNDS } from '../drawing/ground';
import { projectPoint } from '../drawing/pixels';
import { SNOW } from '../drawing/snow';
import { getGroundStyles } from '../drawing/snowyGround';
import { getWildGroundStyles } from '../drawing/wildGround';
import { CATALOGUE } from '../furniture/catalogue';
import type { SolidDefinition } from '../furniture/definition';
import { getFurnitureSprites } from '../furniture/furnitureSprites';
import { getCoveredTiles, getFootprint } from '../furniture/geometry';
import { getVariant } from '../furniture/states';
import { getTileNumber } from '../random';
import type { Context2D, RoomShape, TileFloor, Vector } from '../types';
import { findOuterTile, getOutskirts, isHighUp, type OuterTile, OUTSKIRTS_REACH } from '../world/outskirts';
import { getGround, getHeightOn, isInsideShape, isWater } from '../world/roomShapes';
import { drawLedges, type FindLand, isSloping, type Land } from './ledges';
import { isInFrontOfBridge } from './roads';
import type { Bounds } from './roomBounds';
import { type Step, splitIntoSteps } from './steps';
import { isSnowy, PICTURE_SURROUNDINGS } from './surroundings';

// Draws the land around a place outside. It gets darker with the distance, until nothing is left of it.

/** The colour of the page behind the room. */
const DARK = '#141230';

/** From how far away the land starts to get darker, in tiles. */
const FADE_START = 5;

/** Over how many tiles the land disappears, after it has become dark. */
const VANISHING_WIDTH = 3;

/**
 * The water of the storm drains is only lit close to the quays: from where it gets darker, where it is dark, and where
 * nothing is left of it, in tiles.
 */
const CANAL_FADE = { start: 1, dark: 8, end: 12 };

const TINT_STEPS = 10;

/** How much of its colour the city has lost, because it is far below. */
const CITY_TINT = 0.18;

/** In how many steps to make the pictures of everything that stands around a place. */
const PICTURE_STEP_COUNT = 40;

/** Space for the tallest tower at the back, in pixels. */
const SCENERY_HEIGHT = 170;

/** The height of an item that has none of its own, in pixels. */
const LOW_HEIGHT = 30;

/** How much of something tall may be in front of the place, in pixels. */
const ALLOWED_COVER = 12;

/** How many tiles behind something tall a lane is hidden, going straight up the screen. */
const LANE_COVER = [1, 2, 3, 4];

/** What grows on a kind of ground, and on which share of its tiles. */
const SCENERY: Record<OuterTile['ground'], [type: string, share: number][]> = {
  meadow: [
    ['bush', 0.09],
    ['boulder', 0.03],
    ['birch', 0.05],
  ],
  woods: [
    ['pine', 0.3],
    ['tree', 0.16],
    ['birch', 0.1],
    ['bush', 0.08],
    ['boulder', 0.02],
  ],
  lane: [],
  sand: [
    ['boulder', 0.05],
    ['reeds', 0.05],
  ],
  water: [],
  sea: [],
  canal: [
    ['gloopLump', 0.05],
    ['floatingDuck', 0.006],
  ],
  city: [
    ['cityTower', 0.1],
    ['cityBlock', 0.42],
    ['cityShed', 0.34],
  ],
};

/** The share of the tiles with water next to a shore that have reeds. */
const REEDS_SHARE = 0.3;

interface Scenery {
  definition: SolidDefinition & { id: string };
  tile: OuterTile;
  rotation: number;
}

/** How much of its colour a tile has lost, and how much of it is left at all. Both go from 0 to 1. */
interface Fade {
  tint: number;
  alpha: number;
}

export function getFade({ x, y, ground, distance }: OuterTile): Fade {
  const isCanal = ground === 'canal';
  const start = isCanal ? CANAL_FADE.start : FADE_START;
  const end = isCanal ? CANAL_FADE.end : OUTSKIRTS_REACH;
  const darkDistance = isCanal ? CANAL_FADE.dark : OUTSKIRTS_REACH - VANISHING_WIDTH;

  // Tiles differ a little, so that the dark has no sharp edge.
  const shownDistance = distance + getTileNumber(x, y, 2) - 0.5;
  const farShare = Math.max(0, Math.min(1, (shownDistance - start) / (darkDistance - start)));
  const share = ground === 'city' ? CITY_TINT + (1 - CITY_TINT) * farShare : farShare;
  const left = Math.max(0, Math.min(1, (end - shownDistance) / (end - darkDistance)));

  return { tint: Math.round(share * TINT_STEPS) / TINT_STEPS, alpha: left };
}

function getKey(x: number, y: number): string {
  return `${x},${y}`;
}

function getSolidDefinition(type: string): SolidDefinition & { id: string } {
  const definition = CATALOGUE[type];

  if (definition.isFlat || definition.isOnWall) {
    throw new Error(`${type} doesn't stand on the ground`);
  }

  return definition;
}

/** How far apart the pillars of the storm drains are, in tiles. They stand in rows, because they hold up the street. */
const PILLAR_STEP = 6;

function isPillarSpot({ x, y }: OuterTile): boolean {
  const isOnRow = (place: number) => ((place % PILLAR_STEP) + PILLAR_STEP) % PILLAR_STEP === 2;

  return isOnRow(x) && isOnRow(y);
}

function chooseType(tile: OuterTile, isAtShore: boolean): string | null {
  let chance = getTileNumber(tile.x, tile.y, 3);

  if (tile.ground === 'canal' && isPillarSpot(tile)) {
    return 'drainPillar';
  }

  if (tile.ground === 'water' && isAtShore) {
    return chance < REEDS_SHARE ? 'reeds' : null;
  }

  for (const [type, share] of SCENERY[tile.ground]) {
    if (chance < share) {
      return type;
    }

    chance -= share;
  }

  return null;
}

/** Decides what stands on the land around a place. It is the same every time. */
function listScenery(shape: RoomShape): Scenery[] {
  const tiles = getOutskirts(shape);
  const tilesByKey = new Map(tiles.map((tile) => [getKey(tile.x, tile.y), tile]));
  const takenKeys = new Set<string>();
  /** Whether something large can stand on a tile: on land, or in the water of the storm drains. */
  const isLand = (x: number, y: number) =>
    ['meadow', 'woods', 'city', 'canal'].includes(tilesByKey.get(getKey(x, y))?.ground ?? '');
  const isUneven = (first: OuterTile, x: number, y: number) =>
    first.floor.height !== tilesByKey.get(getKey(x, y))?.floor.height;
  const isWaterAt = (x: number, y: number) => isWater(tilesByKey.get(getKey(x, y))?.ground ?? 'water');
  const isLane = (x: number, y: number) => tilesByKey.get(getKey(x, y))?.ground === 'lane';
  const scenery: Scenery[] = [];

  for (const [type, x, y, rotation] of shape.landmarks) {
    const tile = tilesByKey.get(getKey(x, y));
    const definition = getSolidDefinition(type);

    if (tile) {
      scenery.push({ definition, tile, rotation });
    }

    // Trees keep some distance, because they would stick through it or hide it.
    const { width, depth } = getFootprint(definition, rotation);

    for (let i = -2; i < width + 3; i++) {
      for (let j = -2; j < depth + 3; j++) {
        takenKeys.add(getKey(x + i, y + j));
      }
    }
  }

  for (const tile of tiles.filter(({ x, y, bridgeFrom }) => !takenKeys.has(getKey(x, y)) && !bridgeFrom)) {
    const { x, y, clearance } = tile;
    const isAtShore = !isWaterAt(x - 1, y) || !isWaterAt(x + 1, y) || !isWaterAt(x, y - 1) || !isWaterAt(x, y + 1);
    const type = chooseType(tile, isAtShore);

    if (!type) {
      continue;
    }

    const definition = getSolidDefinition(type);
    const { width, depth, height = LOW_HEIGHT } = definition;
    const isSmall = width === 1 && depth === 1;
    const isEvenLand = (otherX: number, otherY: number) => isLand(otherX, otherY) && !isUneven(tile, otherX, otherY);
    const fitsOnLand = isSmall || (isEvenLand(x + 1, y) && isEvenLand(x, y + 1) && isEvenLand(x + 1, y + 1));

    const hidesLane =
      height > LOW_HEIGHT &&
      LANE_COVER.some(
        (step) => isLane(x - step, y - step) || isLane(x - step + 1, y - step) || isLane(x - step, y - step + 1),
      );

    if (fitsOnLand && !hidesLane && height - ALLOWED_COVER <= clearance) {
      scenery.push({ definition, tile, rotation: Math.floor(getTileNumber(x, y, 4) * 4) });
    }
  }

  return scenery;
}

/** How far the land around a place reaches on the screen from its tile 0,0. */
export function getOutskirtsBounds(shape: RoomShape): Bounds {
  const tiles = getOutskirts(shape);
  const columns = tiles.map(({ x, y }) => x - y);
  const rows = tiles.map(({ x, y }) => x + y);

  return {
    left: (Math.min(...columns) - 1) * TILE_HALF_WIDTH,
    right: (Math.max(...columns) + 1) * TILE_HALF_WIDTH,
    top: Math.min(...rows) * TILE_HALF_HEIGHT - shape.highestFloor - SCENERY_HEIGHT,
    bottom: Math.max(...tiles.map(({ x, y, floor }) => (x + y + 2) * TILE_HALF_HEIGHT - Math.min(0, floor.height))),
  };
}

/** How much darker a slope is than flat ground, for one that goes down along x or y. */
const SLOPE_SHADES = { x: 0.09, y: 0.04 };
const SLOPE_SHADE_COLOUR = '#1b1650';

/** What is under every kind of soft ground. */
const EARTH = { earth: GROUNDS.grass.edge, haze: DARK, hazeShare: 0 };

/** How far water is below the land next to it, in pixels. */
const BANK_HEIGHT = 3;

/** Makes a slope a bit darker, or it would only look like a longer piece of flat ground. */
export function shadeSlope(surface: FloorSurface, floor: TileFloor): void {
  if (isSloping(floor)) {
    surface.fill(0, withAlpha(SLOPE_SHADE_COLOUR, floor.slopeX ? SLOPE_SHADES.x : SLOPE_SHADES.y));
  }
}

/** What a tile of a place outside is made of. */
export function findInnerLand(shape: RoomShape, x: number, y: number): Land | null {
  const ground = getGround(shape, x, y);

  if (!ground) {
    return null;
  }

  const { colour, edge, steps } = getGroundStyles(isSnowy(shape))[ground];
  const hasSteps = steps !== undefined;

  return {
    floor: shape.floors[y][x],
    hasSteps,
    edge,
    earth:
      ground === 'plaza' || ground === 'jetty' || ground === 'quay' || isHighUp(ground) || isWater(ground)
        ? undefined
        : { ...EARTH, overhang: hasSteps ? undefined : colour },
    isTower: isHighUp(ground),
    isQuay: ground === 'quay',
    bank: isWater(ground) ? BANK_HEIGHT : 0,
  };
}

/** What a tile around a place is made of. */
export function findOuterLand(shape: RoomShape, x: number, y: number): Land | null {
  const tile = findOuterTile(shape, x, y);

  if (!tile) {
    return null;
  }

  const { colour, edge } = getWildGroundStyles(isSnowy(shape))[tile.ground];

  const isUnderWater = isWater(tile.ground);

  return {
    floor: tile.floor,
    hasSteps: false,
    edge,
    earth: isUnderWater ? undefined : { ...EARTH, overhang: colour },
    bank: isUnderWater ? BANK_HEIGHT : 0,
  };
}

/**
 * Draws the sides of a place high up again, over the towers behind it. Those start so far below that they would stick out
 * under it.
 */
export function drawFoundation(context: Context2D, origin: Vector, shape: RoomShape): void {
  const findLand: FindLand = (x, y) => findInnerLand(shape, x, y) ?? findOuterLand(shape, x, y);

  for (const { x, y } of getOutskirts(shape)) {
    if (findInnerLand(shape, x - 1, y) || findInnerLand(shape, x, y - 1)) {
      drawLedges(context, origin, { x, y }, findLand);
    }
  }
}

/** Draws tiles of the ground around a place. */
export function drawOutskirtsGround(context: Context2D, origin: Vector, shape: RoomShape, tiles: OuterTile[]): void {
  const styles = getWildGroundStyles(isSnowy(shape));

  for (const tile of tiles) {
    const { x, y, floor, ground } = tile;
    const { tint, alpha } = getFade(tile);
    const corner = projectPoint(origin, x, y, floor.height);
    const surface = createFloorSurface(context, corner, { width: 1, depth: 1 }, tile, floor);

    const findLand: FindLand = (landX, landY) => {
      const land = findInnerLand(shape, landX, landY) ?? findOuterLand(shape, landX, landY);

      return (
        land && {
          ...land,
          edge: mixColours(land.edge, DARK, tint),
          earth: land.earth && { ...land.earth, hazeShare: tint },
        }
      );
    };

    context.globalAlpha = alpha;

    // What has lost all its colour still has to be there, because the night makes everything that is drawn darker.
    if (tint < 1) {
      styles[ground].draw(surface);
      shadeSlope(surface, floor);
    }

    surface.fill(0, withAlpha(DARK, tint));
    drawLedges(context, origin, tile, findLand);
  }

  context.globalAlpha = 1;
}

const EDGING_STONE = '#d9d6e2';

/** Where the stones are along one side of a tile, from 0 to 1. */
const EDGING_PLACES = [0.14, 0.38, 0.62, 0.86];

/** The sides of a tile: the neighbour behind each, and the corners that it lies between. */
const TILE_SIDES: { step: Vector; from: Vector; to: Vector }[] = [
  { step: [0, -1], from: [0, 0], to: [1, 0] },
  { step: [-1, 0], from: [0, 0], to: [0, 1] },
  { step: [1, 0], from: [1, 0], to: [1, 1] },
  { step: [0, 1], from: [0, 1], to: [1, 1] },
];

function drawEdgingStone(context: Context2D, [x, y]: Vector, colour: string): void {
  context.fillStyle = shadeColour(colour, -0.42);
  context.fillRect(x - 1, y, 3, 2);
  context.fillStyle = colour;
  context.fillRect(x - 1, y - 1, 3, 2);
  context.fillStyle = shadeColour(colour, 0.5);
  context.fillRect(x - 1, y - 1, 2, 1);
}

/** Lays a row of stones where the place ends and the land around it begins, to show how far anyone can walk. */
export function drawEdging(context: Context2D, origin: Vector, shape: RoomShape, hasSnow: boolean): void {
  const outerGrounds = new Map(getOutskirts(shape).map(({ x, y, ground }) => [getKey(x, y), ground]));
  const colour = hasSnow ? SNOW : EDGING_STONE;

  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      if (!isInsideShape(shape, x, y)) {
        continue;
      }

      for (const { step, from, to } of TILE_SIDES) {
        const neighbour = outerGrounds.get(getKey(x + step[0], y + step[1]));

        // High up there is a railing instead.
        if (!neighbour || isWater(neighbour) || neighbour === 'city') {
          continue;
        }

        for (const place of EDGING_PLACES) {
          const stoneX = x + from[0] + (to[0] - from[0]) * place;
          const stoneY = y + from[1] + (to[1] - from[1]) * place;
          const variation = getTileNumber(Math.round(stoneX * 8), Math.round(stoneY * 8), 5) * 0.16 - 0.08;
          drawEdgingStone(
            context,
            projectPoint(origin, stoneX, stoneY, getHeightOn(shape, { x, y }, stoneX, stoneY)).map(
              Math.round,
            ) as Vector,
            shadeColour(colour, variation),
          );
        }
      }
    }
  }
}

const RAILING = { height: 13, post: '#57527d', bar: '#8d87b5', light: '#5ef2ff' };

const BOLLARD_LIGHT = '#ffc94d';

/** How many pixels a side of a tile goes to the side on the screen. */
const SIDE_LENGTH = 16;

/** Draws a railing along one side of a tile, with a tube of light along the top. */
function drawRailing(context: Context2D, start: Vector, end: Vector): void {
  const [left, right] = start[0] < end[0] ? [start, end] : [end, start];
  const slope = (right[1] - left[1]) / SIDE_LENGTH;

  for (let i = 0; i < SIDE_LENGTH; i++) {
    const x = Math.round(left[0]) + i;
    const floorY = Math.round(left[1] + i * slope);

    if (i % 8 < 2) {
      context.fillStyle = RAILING.post;
      context.fillRect(x, floorY - RAILING.height, 1, RAILING.height);
    }

    context.fillStyle = RAILING.bar;
    context.fillRect(x, floorY - RAILING.height + 6, 1, 1);
    context.fillRect(x, floorY - RAILING.height, 1, 2);
    context.fillStyle = RAILING.light;
    context.fillRect(x, floorY - RAILING.height + 2, 1, 1);
  }
}

/** Draws two low posts with a light, where a road goes on that nobody can walk on. */
function drawBollards(context: Context2D, start: Vector, end: Vector): void {
  for (const share of [0.25, 0.75]) {
    const x = Math.round(start[0] + (end[0] - start[0]) * share);
    const y = Math.round(start[1] + (end[1] - start[1]) * share);
    context.fillStyle = DARK;
    context.fillRect(x - 2, y - 8, 4, 9);
    context.fillStyle = RAILING.post;
    context.fillRect(x - 1, y - 7, 2, 7);
    context.fillStyle = BOLLARD_LIGHT;
    context.fillRect(x - 1, y - 7, 2, 2);
  }
}

/** Every tile around a place with a landmark on it. */
function listLandmarkKeys(shape: RoomShape): Set<string> {
  return new Set(
    shape.landmarks.flatMap(([type, x, y, rotation]) =>
      getCoveredTiles(getSolidDefinition(type), x, y, rotation).map((tile) => getKey(tile.x, tile.y)),
    ),
  );
}

/** Puts a railing around a place high up: at the back on the first canvas, and at the front on the second. */
export function drawRailings(backContext: Context2D, frontContext: Context2D, origin: Vector, shape: RoomShape): void {
  const landmarkKeys = listLandmarkKeys(shape);
  const outerTiles = new Map(getOutskirts(shape).map((tile) => [getKey(tile.x, tile.y), tile]));

  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      for (const { step, from, to } of isInsideShape(shape, x, y) ? TILE_SIDES : []) {
        const key = getKey(x + step[0], y + step[1]);
        const neighbour = outerTiles.get(key);

        // Something that goes on over the city, such as a rail, needs a gap.
        if (neighbour?.ground !== 'city' || landmarkKeys.has(key)) {
          continue;
        }

        const { height } = shape.floors[y][x];
        const isInFront = step[0] + step[1] > 0;
        const draw = neighbour.bridgeFrom ? drawBollards : drawRailing;
        draw(
          isInFront ? frontContext : backContext,
          projectPoint(origin, x + from[0], y + from[1], height),
          projectPoint(origin, x + to[0], y + to[1], height),
        );
      }
    }
  }
}

/** Sprites in the colour that is left of them at a distance. */
const tintedSprites = new Map<HTMLCanvasElement, Map<number, HTMLCanvasElement>>();

function getTintedSprite(sprite: HTMLCanvasElement, tint: number): HTMLCanvasElement {
  if (tint === 0) {
    return sprite;
  }

  const tints = tintedSprites.get(sprite) ?? new Map<number, HTMLCanvasElement>();
  tintedSprites.set(sprite, tints);
  let tinted = tints.get(tint);

  if (!tinted) {
    const { canvas, context } = createSpriteCanvas(sprite.width, sprite.height);
    context.drawImage(sprite, 0, 0);
    context.globalCompositeOperation = 'source-atop';
    context.fillStyle = withAlpha(DARK, tint);
    context.fillRect(0, 0, sprite.width, sprite.height);
    tinted = canvas;
    tints.set(tint, tinted);
  }

  return tinted;
}

/** Whether something is behind a place or next to it, in front of it, or even in front of the bridges that it has. */
export type SceneryLayer = 'behind' | 'inFront' | 'beforeBridge';

interface SceneryImage {
  depth: number;
  canvas: HTMLCanvasElement;
  position: Vector;
  alpha: number;
  layer: SceneryLayer;
  /** How much of the canvas is as high as the place, in pixels from the top. Null if nothing of it is lower. */
  levelHeight: number | null;
}

function getLayer(shape: RoomShape, tile: OuterTile): SceneryLayer {
  if (isInFrontOfBridge(shape, tile)) {
    return 'beforeBridge';
  }

  // The side of a tower goes so far down that it also hides what is next to the place, but nothing that is before it.
  const isInFront = tile.ground === 'city' ? tile.x >= 0 && tile.y >= 0 : tile.clearance < Infinity;

  return isInFront ? 'inFront' : 'behind';
}

function createImages(
  { definition, tile, rotation }: Scenery,
  origin: Vector,
  shape: RoomShape,
  hasSnow: boolean,
): SceneryImage[] {
  const { height, slopeX, slopeY } = tile.floor;
  const middleHeight = Math.round(height + (slopeX + slopeY) / 2) + (definition.depthBelow ?? 0);
  const [screenX, screenY] = projectPoint(origin, tile.x, tile.y, middleHeight);
  const { tint, alpha } = getFade(tile);
  const layer = getLayer(shape, tile);

  // It is always evening in the city.
  const variant = getVariant(definition, 0, { ...PICTURE_SURROUNDINGS, isDark: tile.ground === 'city' });

  const { width, depth } = getFootprint(definition, rotation);
  const floorHeight = (width + depth) * TILE_HALF_HEIGHT + 2;

  return getFurnitureSprites(definition, rotation, variant, 0, hasSnow).map((sprite) => ({
    depth: tile.x + tile.y + sprite.tileDepth,
    canvas: getTintedSprite(sprite.canvas, tint),
    position: [screenX - sprite.originX, screenY - sprite.originY],
    alpha,
    layer,
    levelHeight: definition.depthBelow ? Math.min(sprite.height, sprite.originY + floorHeight) : null,
  }));
}

/** What stands around a place, once it is made. */
export interface SceneryPictures {
  steps: Step[];
  draw: (context: Context2D, layer: SceneryLayer) => void;
  /** Draws again what is as high as the place, such as a rail, because the edge of the floor covers where it starts. */
  drawLevelParts: (context: Context2D) => void;
}

/** Makes the pictures of everything that stands around a place. The origin is only asked for once the first step runs. */
export function createSceneryPictures(getOrigin: () => Vector, shape: RoomShape, hasSnow: boolean): SceneryPictures {
  const images: SceneryImage[] = [];

  return {
    steps: [
      ...splitIntoSteps(
        PICTURE_STEP_COUNT,
        () => listScenery(shape),
        (scenery) => images.push(...scenery.flatMap((piece) => createImages(piece, getOrigin(), shape, hasSnow))),
      ),
      () => {
        images.sort((first, second) => first.depth - second.depth);
      },
    ],

    draw(context, layer) {
      for (const { canvas, position, alpha } of images.filter((image) => image.layer === layer)) {
        context.globalAlpha = alpha;
        context.drawImage(canvas, ...position);
      }

      context.globalAlpha = 1;
    },

    drawLevelParts(context) {
      for (const { canvas, position, alpha, levelHeight } of images) {
        if (levelHeight !== null && levelHeight > 0) {
          context.globalAlpha = alpha;
          context.drawImage(canvas, 0, 0, canvas.width, levelHeight, ...position, canvas.width, levelHeight);
        }
      }

      context.globalAlpha = 1;
    },
  };
}
