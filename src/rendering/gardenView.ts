import { TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas, getContext } from '../drawing/canvas';
import { mixColours, shadeColour, withAlpha } from '../drawing/colour';
import { createFloorSurface } from '../drawing/floors';
import { listPanes, type Pane, PIXEL } from '../drawing/glassWall';
import { GLASSHOUSE, WALLS } from '../drawing/palette';
import { fillEllipse, projectPoint } from '../drawing/pixels';
import { SNOW } from '../drawing/snow';
import { createWallSurface, projectWallPoint, type WallSurface } from '../drawing/walls';
import { getWildGroundStyles } from '../drawing/wildGround';
import { CATALOGUE } from '../furniture/catalogue';
import { type FurnitureSprite, getFurnitureSprites } from '../furniture/furnitureSprites';
import { createRandom, getTileNumber } from '../random';
import type { Context2D, Point, Room, RoomShape, Vector, Wall } from '../types';
import { getWallHeight } from '../world/roomShapes';
import { season } from '../world/season';
import { clock, getHourHere, room } from '../world/state';
import { raiseOrigin } from './ledges';
import { getDarkness, getSky, MOON_DISTANCE, type Sky, SUN_DISTANCE } from './sky';
import type { Step } from './steps';
import { view } from './view';

// What can be seen through walls of glass: a meadow with trees right behind them, the woods further away, and the sky.

/** How many rows of tiles of the meadow are behind a wall. */
const MEADOW_DEPTH = 3;

/** How high the edge of the woods is on a wall, in pixels. The meadow ends there. */
const WOODS_HEIGHT = 35;

/** The rows of far trees, from back to front. They get the colour of the sky with the distance. */
const FAR_TREES = [
  { bottom: WOODS_HEIGHT + 5, tallest: 20, distance: 0.6, spacing: 8 },
  { bottom: WOODS_HEIGHT, tallest: 15, distance: 0.34, spacing: 9 },
];

/** What grows right behind the glass, in turn, and how many tiles apart. The low ones leave the moon and the sun free. */
const NEAR_PLANTS = ['pine', 'bush', 'tree', 'birch', 'bush'];
const PLANT_DISTANCE = 2;

/** The share of the colour of the sky that everything outside gets, so that it stands out less than what is inside. */
const HAZE = 0.2;

/** The colour of the night, and how much of it goes over the land. */
const NIGHT = '#0e0c34';
const NIGHT_SHARE = 0.66;

const NOON = 12;
const SKY_BAND_HEIGHT = 5;

/** From how dark it is there are stars and a moon instead of a sun. */
const NIGHT_DARKNESS = 0.5;

const STARS_PER_TILE = 3;
const TWINKLE_STEPS = 5;

/** How long a cloud stays where it is before it moves on, in seconds, and how far it goes then, in pixels along the wall. */
const DRIFT_SECONDS = 0.6;
const DRIFT_STEP = 2;

/** How far apart clouds are, in pixels. */
const CLOUD_DISTANCE = 120;

/** The puffs of a cloud: where they are from its middle, and their radius across and down, in pixels. */
const PUFFS = [
  [0, 0, 8, 3],
  [-7, 1, 6, 2],
  [8, 1, 7, 2],
  [-2, -3, 4, 2],
  [4, -2, 4, 2],
];

/** How wide the cut corners of an arched pane are, from the top down, in pixels. */
const ARCH_CORNER = [4, 2, 1, 1];

/** How often the sky changes its colour, in times per hour. */
const SKY_STEPS_PER_HOUR = 12;

interface Conditions {
  hour: number;
  hasSnow: boolean;
}

/** A wall with everything that is needed to draw on it. */
interface GlassWall {
  wall: Wall;
  /** In tiles. */
  length: number;
  /** In pixels. */
  height: number;
  surface: WallSurface;
  panes: Pane[];
  /** The screen position of tile 0,0 at the height where this wall starts. */
  origin: Vector;
  /** How far the door is from the left edge, in tiles. Null if it is in another wall. */
  doorAcross: number | null;
}

type DrawWall = (context: Context2D, glassWall: GlassWall) => void;

/** The parts of the view that hardly ever change. All are only there where the glass is. */
interface GardenPicture {
  /** Where the pictures start, in pixels from tile 0,0. */
  start: Vector;
  mask: HTMLCanvasElement;
  sky: HTMLCanvasElement;
  land: HTMLCanvasElement;
  /** All of it together with what moves. */
  canvas: HTMLCanvasElement;
  context: Context2D;
}

export function hasGlassWalls({ shape, wall }: Pick<Room, 'shape' | 'wall'>): boolean {
  return !shape.isOutdoors && WALLS[wall].material === 'glass';
}

function getDoorAcross({ door }: RoomShape, { side, position, start, end }: Wall): number | null {
  const isInWall = side === 'left' && position === door.x && door.y >= start && door.y < end;

  return isInWall ? end - door.y - 1 : null;
}

function createGlassWall(context: Context2D, shapeOrigin: Vector, shape: RoomShape, wall: Wall): GlassWall {
  const length = wall.end - wall.start;
  const height = getWallHeight(shape, wall);
  const origin = raiseOrigin(shapeOrigin, wall.base);
  const doorAcross = getDoorAcross(shape, wall);

  return {
    wall,
    length,
    height,
    surface: createWallSurface(context, origin, wall),
    panes: listPanes(length, height, doorAcross),
    origin,
    doorAcross,
  };
}

/** The smallest area around all walls, in pixels from tile 0,0. */
function getArea(shape: RoomShape): { start: Vector; width: number; height: number } {
  const corners = shape.walls.flatMap((wall) =>
    [wall.start, wall.end].flatMap((distance) => [
      projectWallPoint([0, 0], wall, distance, wall.base),
      projectWallPoint([0, 0], wall, distance, wall.base + getWallHeight(shape, wall)),
    ]),
  );
  const columns = corners.map(([x]) => x);
  const rows = corners.map(([, y]) => y);
  const start: Vector = [Math.min(...columns), Math.min(...rows)];

  return { start, width: Math.max(...columns) - start[0], height: Math.max(...rows) - start[1] };
}

/** Fills the panes, and rounds off the upper corners of those that are arched. */
function drawMask(context: Context2D, { surface, panes }: GlassWall): void {
  for (const { left, right, bottom, top } of panes) {
    surface.fill(left, right, bottom, top, '#ffffff');
  }

  context.globalCompositeOperation = 'destination-out';

  for (const { left, right, top } of panes.filter(({ isArched }) => isArched)) {
    ARCH_CORNER.forEach((width, row) => {
      surface.fill(left, left + width * PIXEL, top - row - 1, top - row, '#ffffff');
      surface.fill(right - width * PIXEL, right, top - row - 1, top - row, '#ffffff');
    });
  }

  context.globalCompositeOperation = 'source-over';
}

function drawMoonOrSun(context: Context2D, { wall, surface, height }: GlassWall, sky: Sky, isNight: boolean): void {
  // In the middle of a pane, so that no bar is in front of it.
  const across = (isNight ? MOON_DISTANCE : SUN_DISTANCE) + 0.5 - wall.start;
  const [x, y] = surface.toScreen(across, height - 14);
  const colour = isNight ? '#f3f0d8' : '#fff1a8';
  const radius = isNight ? 4 : 5;
  fillEllipse(context, x, y, radius + 2, radius + 2, mixColours(sky.top, colour, 0.25));
  fillEllipse(context, x, y, radius, radius, colour);

  if (isNight) {
    fillEllipse(context, x - 1, y - 1, 1, 1, '#d8d3bd');
  }
}

function drawSky({ surface, length, height }: GlassWall, hour: number): void {
  const sky = getSky(hour);
  const bandCount = Math.ceil((height - WOODS_HEIGHT) / SKY_BAND_HEIGHT);
  surface.fill(0, length, 0, WOODS_HEIGHT, sky.bottom);

  for (let i = 0; i < bandCount; i++) {
    const bottom = WOODS_HEIGHT + i * SKY_BAND_HEIGHT;
    surface.fill(0, length, bottom, bottom + SKY_BAND_HEIGHT, mixColours(sky.bottom, sky.top, i / (bandCount - 1)));
  }
}

/** Half the width of a far tree at a row of pixels from its top. Pines have layers, and the others are round. */
function getTreeHalfWidth(row: number, height: number, isPine: boolean): number {
  return isPine
    ? 1 + Math.floor(row / 5) + Math.floor((row % 5) / 2)
    : Math.round(4 * Math.sqrt(Math.max(0.1, 1 - ((row * 2) / height - 0.9) ** 2)));
}

/** Draws a tree of a few pixels that stands on a point, with its light on the left. */
function drawFarTree(
  context: Context2D,
  [x, y]: Vector,
  { height, isPine, leaves, top }: { height: number; isPine: boolean; leaves: string; top: string },
): void {
  const middle = Math.round(x);

  for (let row = 0; row < height; row++) {
    const halfWidth = getTreeHalfWidth(row, height, isPine);
    const pixelY = Math.round(y) - height + row;
    const litWidth = isPine ? 1 + (row % 5 < 2 ? 1 : 0) : Math.round(halfWidth * (1.6 - (row / height) * 2.4));
    context.fillStyle = leaves;
    context.fillRect(middle - halfWidth, pixelY, halfWidth * 2, 1);
    context.fillStyle = shadeColour(leaves, -0.14);
    context.fillRect(middle + halfWidth - Math.ceil(halfWidth / 2), pixelY, Math.ceil(halfWidth / 2), 1);

    if (litWidth > 0) {
      context.fillStyle = top;
      context.fillRect(middle - halfWidth, pixelY, Math.min(litWidth, halfWidth * 2), 1);
    }
  }
}

function drawFarWoods(context: Context2D, { wall, surface, length }: GlassWall, sky: Sky, hasSnow: boolean): void {
  const woods = hasSnow ? '#4f7d6c' : '#3f8050';
  const sideSeed = wall.side === 'left' ? 400 : 0;

  for (const { bottom, tallest, distance, spacing } of FAR_TREES) {
    const random = createRandom(wall.start * 31 + wall.position * 17 + spacing + sideSeed);
    const colour = mixColours(woods, sky.bottom, distance);
    const top = mixColours(hasSnow ? SNOW : shadeColour(woods, 0.25), sky.bottom, distance * 0.7);
    surface.fill(0, length, bottom - 4, bottom + 4, shadeColour(colour, -0.08));

    for (let across = 0; across < length; across += spacing * PIXEL) {
      const place = surface.toScreen(across + random() * 3 * PIXEL, bottom - 2);
      const height = Math.round(tallest * (0.6 + random() * 0.5));
      const leaves = shadeColour(colour, random() * 0.16 - 0.12);
      drawFarTree(context, place, { height, leaves, top, isPine: random() < 0.65 });
    }
  }
}

/** The tile behind a wall, at a distance along it and this many rows away. */
function getTileBehind({ side, position }: Wall, distance: number, row: number): Point {
  return side === 'left' ? { x: position - row, y: distance } : { x: distance, y: position - row };
}

/** Draws the ground behind a wall, up to the woods. The path to the door goes on as a lane. */
function drawMeadow(context: Context2D, glassWall: GlassWall, shape: RoomShape, hasSnow: boolean): void {
  const { wall, origin, surface, length, height, doorAcross } = glassWall;
  const styles = getWildGroundStyles(hasSnow);

  for (let row = MEADOW_DEPTH; row >= 1; row--) {
    for (let distance = wall.start - MEADOW_DEPTH; distance < wall.end; distance++) {
      const tile = getTileBehind(wall, distance, row);
      const isLane = doorAcross !== null && distance === shape.door.y;
      const corner = projectPoint(origin, tile.x, tile.y);
      styles[isLane ? 'lane' : 'meadow'].draw(createFloorSurface(context, corner, { width: 1, depth: 1 }, tile));
    }
  }

  context.globalCompositeOperation = 'destination-out';
  surface.fill(0, length, WOODS_HEIGHT, height, '#ffffff');
  context.globalCompositeOperation = 'source-over';
}

function getPlantSprites(type: string, hasSnow: boolean): FurnitureSprite[] {
  const definition = CATALOGUE[type];

  if (definition.isFlat || definition.isOnWall) {
    throw new Error(`${type} doesn't stand on the ground`);
  }

  return getFurnitureSprites(definition, 0, 0, 0, hasSnow);
}

/** Draws what grows right behind a wall, but nothing in front of the door or across a corner. */
function drawNearPlants(
  context: Context2D,
  { wall, origin, doorAcross }: GlassWall,
  door: Point,
  hasSnow: boolean,
): void {
  // Each wall starts with another plant, so that two of them don't look the same.
  const firstPlant = wall.side === 'left' ? 2 : 0;

  for (let i = 0; wall.start + i * PLANT_DISTANCE < wall.end; i++) {
    const type = NEAR_PLANTS[(i + firstPlant) % NEAR_PLANTS.length];
    const { width } = CATALOGUE[type];

    // The middle of a plant is half its width behind the wall. Straight up the screen, that is as much less along it.
    const middle = wall.start + i * PLANT_DISTANCE + 1;
    const distance = middle - width;
    const isBeforeDoor = doorAcross !== null && Math.abs(middle - door.y - 0.5) < (width + 1) / 2;
    const isInWall = middle - width / 2 >= wall.start && middle + width / 2 <= wall.end;

    if (isInWall && !isBeforeDoor) {
      const tile = getTileBehind(wall, distance, width);
      const [x, y] = projectPoint(origin, tile.x, tile.y);

      for (const { canvas, originX, originY } of getPlantSprites(type, hasSnow)) {
        context.drawImage(canvas, x - originX, y - originY);
      }
    }
  }
}

/** Snow that has piled up against the outside of the glass, the highest in the corners. */
function drawSnowOnBars({ wall, surface, panes }: GlassWall): void {
  for (const { left, right, bottom } of panes) {
    const columnCount = Math.round((right - left) / PIXEL);

    for (let i = 0; i < columnCount; i++) {
      const fromCorner = Math.min(i, columnCount - 1 - i);
      const variation = getTileNumber(Math.round((left + wall.start) / PIXEL) + i, bottom, wall.position);
      const height = Math.round(Math.max(1, 3.4 - fromCorner) + variation * 0.8);
      const start = left + i * PIXEL;
      surface.fill(start, start + PIXEL, bottom, bottom + height, SNOW);
    }
  }
}

/** Draws stripes of light over some of the panes. */
function drawReflections({ wall, surface, panes }: GlassWall, darkness: number): void {
  const colour = withAlpha('#ffffff', 0.26 - darkness * 0.18);

  panes.forEach(({ left, right, bottom, top }, i) => {
    const chance = getTileNumber(i, wall.start, wall.side === 'left' ? 21 : 22);
    const offset = Math.floor(chance * 8) - 6;

    const stripes = [
      { offset, width: 3 },
      { offset: offset + 5, width: 1 },
    ];

    for (const stripe of chance < 0.6 ? stripes : []) {
      for (let height = bottom; height < top; height++) {
        const start = left + (stripe.offset + Math.floor((height - bottom) / 2)) * PIXEL;
        const end = Math.min(right, start + stripe.width * PIXEL);

        if (end > Math.max(left, start)) {
          surface.fill(Math.max(left, start), end, height, height + 1, colour);
        }
      }
    }
  });
}

/** Mixes a colour into everything that is drawn already. */
function tintAll(context: Context2D, colour: string, share: number): void {
  context.globalCompositeOperation = 'source-atop';
  context.fillStyle = withAlpha(colour, share);
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  context.globalCompositeOperation = 'source-over';
}

function drawLand(context: Context2D, glassWall: GlassWall, shape: RoomShape, { hour, hasSnow }: Conditions): void {
  const sky = getSky(hour);
  const darkness = getDarkness(hour);

  // Everything has the colours of the day here, and the night goes over all of it at once.
  const daySky: Sky = { ...sky, bottom: mixColours(sky.bottom, getSky(NOON).bottom, darkness) };
  drawMeadow(context, glassWall, shape, hasSnow);
  drawFarWoods(context, glassWall, daySky, hasSnow);
  drawNearPlants(context, glassWall, shape.door, hasSnow);
  tintAll(context, mixColours(GLASSHOUSE.glass, daySky.bottom, 0.5), HAZE);

  if (hasSnow) {
    drawSnowOnBars(glassWall);
  }

  tintAll(context, NIGHT, darkness * NIGHT_SHARE);
  drawReflections(glassWall, darkness);
}

/** The steps that draw something for every wall, without whatever sticks out of the panes of that wall. */
function listLayerSteps(layer: Context2D, start: Vector, shape: RoomShape, draw: DrawWall): Step[] {
  const { width, height } = layer.canvas;
  const origin: Vector = [-start[0], -start[1]];

  const drawPart = (wall: Wall, drawWall: DrawWall) => {
    const part = createSpriteCanvas(width, height);
    drawWall(part.context, createGlassWall(part.context, origin, shape, wall));

    return part;
  };

  return shape.walls.map((wall) => () => {
    const { canvas, context } = drawPart(wall, draw);
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(drawPart(wall, drawMask).canvas, 0, 0);
    layer.drawImage(canvas, 0, 0);
  });
}

/** Creates a picture that is still empty, and the steps that fill it. */
function createGardenPicture(shape: RoomShape, conditions: Conditions): { picture: GardenPicture; steps: Step[] } {
  const { start, width, height } = getArea(shape);
  const [mask, sky, land] = Array.from({ length: 3 }, () => createSpriteCanvas(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  return {
    picture: { start, canvas, context: getContext(canvas), mask: mask.canvas, sky: sky.canvas, land: land.canvas },
    steps: [
      ...listLayerSteps(mask.context, start, shape, drawMask),
      ...listLayerSteps(sky.context, start, shape, (_context, glassWall) => drawSky(glassWall, conditions.hour)),
      ...listLayerSteps(land.context, start, shape, (context, glassWall) =>
        drawLand(context, glassWall, shape, conditions),
      ),
    ],
  };
}

function drawStars(context: Context2D, glassWall: GlassWall, darkness: number, step: number): void {
  const { wall, surface, length, height } = glassWall;
  const random = createRandom(wall.start * 53 + wall.position * 7 + (wall.side === 'left' ? 900 : 0));
  const brightness = (darkness - NIGHT_DARKNESS) / (1 - NIGHT_DARKNESS);

  for (let i = 0; i < length * STARS_PER_TILE; i++) {
    const [x, y] = surface.toScreen(random() * length, WOODS_HEIGHT + 12 + random() * (height - WOODS_HEIGHT - 16));
    const isTwinkling = (step + i) % (TWINKLE_STEPS + (i % 7)) === 0;
    context.fillStyle = withAlpha('#fff8d6', brightness * (isTwinkling ? 0.35 : 0.95));
    context.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
}

function drawCloud(context: Context2D, [x, y]: Vector, colour: string): void {
  const layers = [
    { offset: 1, shade: shadeColour(colour, -0.1) },
    { offset: 0, shade: colour },
  ];

  for (const { offset, shade } of layers) {
    for (const [puffX, puffY, radiusX, radiusY] of PUFFS) {
      fillEllipse(context, x + puffX, y + puffY + offset, radiusX, radiusY, shade);
    }
  }
}

/** Draws clouds that go from left to right. They go up along a left wall, and down along a right one. */
function drawClouds(context: Context2D, glassWall: GlassWall, sky: Sky, darkness: number, step: number): void {
  const { wall, surface, length, height } = glassWall;
  const width = length * TILE_HALF_WIDTH;
  const wallLeft = (wall.side === 'left' ? wall.position - wall.end : wall.start - wall.position) * TILE_HALF_WIDTH;
  const drift = step * DRIFT_STEP;
  const colour = mixColours(mixColours('#ffffff', sky.bottom, 0.25), sky.top, darkness * 0.75);
  const firstCloud = Math.floor((wallLeft - drift) / CLOUD_DISTANCE) - 1;
  const lastCloud = Math.ceil((wallLeft + width - drift) / CLOUD_DISTANCE);

  for (let cloud = firstCloud; cloud <= lastCloud; cloud++) {
    // An even number of pixels, so that the cloud is always on a whole one while it goes up or down.
    const wander = Math.round(getTileNumber(cloud, 0, 31) * 24) * 2;
    const across = cloud * CLOUD_DISTANCE + wander + drift - wallLeft;
    const cloudHeight = height - 12 - Math.round(getTileNumber(cloud, 1, 31) * 10);
    drawCloud(context, surface.toScreen(across / TILE_HALF_WIDTH, cloudHeight), colour);
  }
}

/** Puts the sky, everything that moves in it, and the land on top of each other. */
function composePicture(picture: GardenPicture, shape: RoomShape, hour: number, step: number): void {
  const { context, canvas, start } = picture;
  const darkness = getDarkness(hour);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture.sky, 0, 0);

  // Only where there is glass already.
  context.globalCompositeOperation = 'source-atop';

  for (const wall of shape.walls) {
    const glassWall = createGlassWall(context, [-start[0], -start[1]], shape, wall);
    const [left] = glassWall.surface.toScreen(0, 0);

    // A cloud that comes to a corner goes on at the next wall.
    context.save();
    context.beginPath();
    context.rect(left, 0, glassWall.length * TILE_HALF_WIDTH, canvas.height);
    context.clip();

    if (darkness > NIGHT_DARKNESS) {
      drawStars(context, glassWall, darkness, step);
    }

    drawClouds(context, glassWall, getSky(hour), darkness, step);

    if (wall.side === 'right') {
      drawMoonOrSun(context, glassWall, getSky(hour), darkness > NIGHT_DARKNESS);
    }

    context.restore();
  }

  context.globalCompositeOperation = 'source-over';
  context.drawImage(picture.land, 0, 0);
}

let shownPicture: { picture: GardenPicture; shape: RoomShape; key: string; step: number } | null = null;

function getConditions(): Conditions {
  return {
    hour: Math.round(getHourHere() * SKY_STEPS_PER_HOUR) / SKY_STEPS_PER_HOUR,
    hasSnow: season.isWinter,
  };
}

function getKey({ hour, hasSnow }: Conditions): string {
  return [hour, hasSnow].join('|');
}

/** Makes the picture behind the glass of the current room, which is only shown once all steps are done. */
function listPictureSteps(): Step[] {
  const { shape } = room;
  const conditions = getConditions();
  const { picture, steps } = createGardenPicture(shape, conditions);

  return [
    ...steps,
    () => {
      shownPicture = { picture, shape, key: getKey(conditions), step: -1 };
    },
  ];
}

/** The picture behind the glass of the current room. It is only made again when it looks different. */
function getShownPicture(): GardenPicture {
  const { shape } = room;
  const conditions = getConditions();

  if (shownPicture?.shape !== shape || shownPicture.key !== getKey(conditions)) {
    listPictureSteps().forEach((step) => step());
  }

  const shown = shownPicture!;
  const step = Math.floor(clock.now / DRIFT_SECONDS);

  if (shown.step !== step) {
    composePicture(shown.picture, shape, conditions.hour, step);
    shown.step = step;
  }

  return shown.picture;
}

/** Draws what is behind the glass walls of the current room, if it has those. */
export function drawGardenView(context: Context2D): void {
  if (hasGlassWalls(room)) {
    const { canvas, start } = getShownPicture();
    context.drawImage(canvas, view.originX + start[0], view.originY + start[1]);
  }
}

/** Fills everything that is glass in the walls of the current room, which have to be made of it. */
export function drawGardenMask(context: Context2D): void {
  const { mask, start } = getShownPicture();
  context.drawImage(mask, view.originX + start[0], view.originY + start[1]);
}

/** Draws what is behind the glass walls of any room for a picture of it, on a day in summer. */
export function drawPicturedGardenView(context: Context2D, origin: Vector, shape: RoomShape): void {
  const { picture, steps } = createGardenPicture(shape, { hour: NOON, hasSnow: false });
  steps.forEach((step) => step());
  composePicture(picture, shape, NOON, 0);
  context.drawImage(picture.canvas, origin[0] + picture.start[0], origin[1] + picture.start[1]);
}

/** Everything to get ready for the view behind the glass walls of the current room, if it has those. */
export function listGardenSteps(): Step[] {
  if (!hasGlassWalls(room)) {
    return [];
  }

  return [
    ...[...new Set(NEAR_PLANTS)].map((type) => () => void getPlantSprites(type, season.isWinter)),
    ...listPictureSteps(),
  ];
}
