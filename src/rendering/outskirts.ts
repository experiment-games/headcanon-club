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
import { getTileNumber } from '../random';
import type { Context2D, RoomShape, TileFloor, Vector } from '../types';
import { findOuterTile, getOutskirts, type OuterTile, OUTSKIRTS_REACH } from '../world/outskirts';
import { getGround, getHeightOn, isInsideShape, isWater } from '../world/roomShapes';
import type { Bounds } from './background';
import { drawLedges, type FindLand, isSloping, type Land } from './ledges';
import { type Step, splitIntoSteps } from './steps';
import { isSnowy } from './surroundings';

// Draws the land around a place outside. It gets darker with the distance, until nothing is left of it.

/** The colour of the page behind the room. */
const DARK = '#141230';

/** From how far away the land starts to get darker, in tiles. */
const FADE_START = 5;

/** Over how many tiles the land disappears, after it has become dark. */
const VANISHING_WIDTH = 3;

const TINT_STEPS = 10;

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
};

/** The share of the tiles with water next to a shore that have reeds. */
const REEDS_SHARE = 0.3;

/** What can be seen in the distance from a place, by the id of its shape. The road to the castle leads to its towers. */
const LANDMARKS: Record<string, [type: string, x: number, y: number, rotation: number][]> = {
  grounds: [
    ['castleWall', 48, -2, 0],
    ['castleTower', 47, 1, 0],
    ['castleTower', 53, 1, 0],
  ],
};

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

function getFade({ x, y, distance }: OuterTile): Fade {
  const darkDistance = OUTSKIRTS_REACH - VANISHING_WIDTH;

  // Tiles differ a little, so that the dark has no sharp edge.
  const shownDistance = distance + getTileNumber(x, y, 2) - 0.5;
  const share = Math.max(0, Math.min(1, (shownDistance - FADE_START) / (darkDistance - FADE_START)));
  const left = Math.max(0, Math.min(1, (OUTSKIRTS_REACH - shownDistance) / VANISHING_WIDTH));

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

function chooseType(tile: OuterTile, isAtShore: boolean): string | null {
  let chance = getTileNumber(tile.x, tile.y, 3);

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
  const isLand = (x: number, y: number) => ['meadow', 'woods'].includes(tilesByKey.get(getKey(x, y))?.ground ?? '');
  const isUneven = (first: OuterTile, x: number, y: number) =>
    first.floor.height !== tilesByKey.get(getKey(x, y))?.floor.height;
  const isWaterAt = (x: number, y: number) => isWater(tilesByKey.get(getKey(x, y))?.ground ?? 'water');
  const isLane = (x: number, y: number) => tilesByKey.get(getKey(x, y))?.ground === 'lane';
  const scenery: Scenery[] = [];

  for (const [type, x, y, rotation] of LANDMARKS[shape.id] ?? []) {
    const tile = tilesByKey.get(getKey(x, y));
    const definition = getSolidDefinition(type);

    if (tile) {
      scenery.push({ definition, tile, rotation });
    }

    // Trees keep some distance, because they would stick through it or hide it.
    for (let i = -2; i < definition.width + 3; i++) {
      for (let j = -2; j < definition.depth + 3; j++) {
        takenKeys.add(getKey(x + i, y + j));
      }
    }
  }

  for (const tile of tiles.filter(({ x, y }) => !takenKeys.has(getKey(x, y)))) {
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
    bottom: (Math.max(...rows) + 2) * TILE_HALF_HEIGHT,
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
      ground === 'plaza' || ground === 'jetty' || isWater(ground)
        ? undefined
        : { ...EARTH, overhang: hasSteps ? undefined : colour },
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

        if (!neighbour || isWater(neighbour)) {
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

interface SceneryImage {
  depth: number;
  canvas: HTMLCanvasElement;
  position: Vector;
  alpha: number;
  isInFront: boolean;
}

function createImages({ definition, tile, rotation }: Scenery, origin: Vector, hasSnow: boolean): SceneryImage[] {
  const { height, slopeX, slopeY } = tile.floor;
  const middleHeight = Math.round(height + (slopeX + slopeY) / 2);
  const [screenX, screenY] = projectPoint(origin, tile.x, tile.y, middleHeight);
  const { tint, alpha } = getFade(tile);

  return getFurnitureSprites(definition, rotation, 0, 0, hasSnow).map((sprite) => ({
    depth: tile.x + tile.y + sprite.tileDepth,
    canvas: getTintedSprite(sprite.canvas, tint),
    position: [screenX - sprite.originX, screenY - sprite.originY],
    alpha,
    isInFront: tile.clearance < Infinity,
  }));
}

/**
 * The steps that draw what stands around a place: on the first canvas what is behind the place, and on the second what is in front
 * of it. The origin is only asked for once the first step runs.
 */
export function listScenerySteps(
  backContext: Context2D,
  frontContext: Context2D,
  getOrigin: () => Vector,
  shape: RoomShape,
  hasSnow: boolean,
): Step[] {
  const images: SceneryImage[] = [];

  return [
    ...splitIntoSteps(
      PICTURE_STEP_COUNT,
      () => listScenery(shape),
      (scenery) => images.push(...scenery.flatMap((piece) => createImages(piece, getOrigin(), hasSnow))),
    ),
    () => drawImages(backContext, frontContext, images),
  ];
}

function drawImages(backContext: Context2D, frontContext: Context2D, images: SceneryImage[]): void {
  images.sort((first, second) => first.depth - second.depth);

  for (const { canvas, position, alpha, isInFront } of images) {
    const context = isInFront ? frontContext : backContext;
    context.globalAlpha = alpha;
    context.drawImage(canvas, ...position);
  }

  backContext.globalAlpha = 1;
  frontContext.globalAlpha = 1;
}
