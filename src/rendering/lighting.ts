import { getContext } from '../drawing/canvas';
import { withAlpha } from '../drawing/colour';
import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureLight } from '../furniture/definition';
import { rotatePoint } from '../furniture/geometry';
import { getWallSpan } from '../furniture/wallSpots';
import { isGlowing } from '../magic/charms';
import { getFurnitureLift, getGlow, listShownPieces } from '../magic/enchantments';
import { play } from '../play/playState';
import type { Context2D, Furniture, Vector } from '../types';
import { getLift } from '../world/animation';
import { getHourHere, room } from '../world/state';
import { glassCanvas, glassContext, lightCanvas, lightContext, roomCanvas } from './canvases';
import { drawStandingItemsAgain } from './drawList';
import { drawGardenMask, hasGlassWalls } from './gardenView';
import { getGlowCircle } from './glow';
import { getGoldenLight } from './sky';
import { getSurroundings } from './surroundings';
import { getCharacterPosition, toScreen, view } from './view';
import { drawWallFurniture, getGlassCorners } from './wallFurniture';
import { toWallScreen } from './walls';

interface Light {
  x: number;
  y: number;
  radius: number;
  colour: string;
  intensity: number;
  glowOnly?: boolean;
}

const LIT_TILE_RADIUS = 26;

/** The light of someone who glows, and how high above their feet it is. */
const GLOW_RADIUS = 46;
const GLOW_HEIGHT = 16;

const GLOW_COLOUR = '#ffd08a';

/** The light of a low sun, and how much of it there is. */
const GOLDEN_COLOUR = '#ff9a2e';
const GOLDEN_SHARE = 0.55;

/** How much further the light of a piece that glows goes than its shine. */
const PIECE_LIGHT_REACH = 1.7;

/** The screen position of a light: where the item has it, or else in the middle of its first tile. */
function getLightPosition(furniture: Furniture, { z: height, position }: FurnitureLight, lift: number): Vector {
  const definition = CATALOGUE[furniture.type];
  const z = height + lift;

  if (position) {
    const [x, y] = rotatePoint(...position, furniture.rotation, definition);

    return toScreen(furniture.x + x, furniture.y + y, z);
  }

  const span = definition.isOnWall ? getWallSpan(definition, furniture) : null;

  return span ? toWallScreen(span, (span.start + span.end) / 2, z) : toScreen(furniture.x + 0.5, furniture.y + 0.5, z);
}

function collectLights(): Light[] {
  const lights: Light[] = [];
  const surroundings = getSurroundings();

  for (const furniture of room.furniture) {
    const lift = getFurnitureLift(furniture);

    for (const piece of listShownPieces(furniture)) {
      const light = CATALOGUE[piece.type].getLight?.(piece, surroundings);

      if (light) {
        const [x, y] = getLightPosition(piece, light, lift);
        lights.push({ ...light, x, y });
      }
    }

    const glow = getGlow(furniture);

    if (glow) {
      const { x, y, radius } = getGlowCircle(furniture);
      lights.push({ x, y, radius: radius * PIECE_LIGHT_REACH, colour: GLOW_COLOUR, intensity: glow });
    }
  }

  for (const character of room.characters.filter(isGlowing)) {
    const [x, y] = getCharacterPosition(character);
    lights.push({ x, y: y - getLift(character) - GLOW_HEIGHT, radius: GLOW_RADIUS, colour: '#ffe9a6', intensity: 0.6 });
  }

  for (const { tile, colour } of play.activity?.listLitTiles?.() ?? []) {
    if (colour) {
      const [x, y] = toScreen(tile.x + 0.5, tile.y + 0.5);
      lights.push({ x, y, radius: LIT_TILE_RADIUS, colour, intensity: 1 });
    }
  }

  return lights;
}

/** Fills a flattened circle around a light, at a part of its full size. */
function fillLightCircle(context: Context2D, { x, y, radius }: Light, size: number): void {
  context.beginPath();
  context.ellipse(x, y + radius * 0.18, radius * size, radius * size * 0.68, 0, 0, 7);
  context.fill();
}

/** A picture as large as the view, which is only painted again when its key is another one than before. */
interface LightPicture {
  canvas: HTMLCanvasElement;
  update: (key: string, paint: (context: Context2D) => void) => void;
}

function createLightPicture(): LightPicture {
  const canvas = document.createElement('canvas');
  const pictureContext = getContext(canvas);
  let shownKey = '';

  return {
    canvas,
    update(key, paint) {
      if (key !== shownKey) {
        // This also empties the canvas.
        canvas.width = view.width;
        canvas.height = view.height;
        paint(pictureContext);
        shownKey = key;
      }
    },
  };
}

const darknessPicture = createLightPicture();
const glowPicture = createLightPicture();

/** What decides where every light is in a picture of the view. */
function getLightsKey(lights: Light[], darkness: number): string {
  const { width, height, originX, originY } = view;
  const places = lights.map(({ x, y, radius, intensity, colour }) => [x, y, radius, intensity, colour].join());

  return [darkness, width, height, originX, originY, ...places].join('|');
}

/** Removes everything from the light canvas where nothing is drawn in the view. Buildings stick out above the ground. */
function clipToDrawing(context: Context2D): void {
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(roomCanvas, 0, 0);
}

/** Keeps the dark of the room away from what is behind glass walls, which has a night of its own. */
function eraseGlass(context: Context2D): void {
  glassContext.globalCompositeOperation = 'source-over';
  glassContext.clearRect(0, 0, view.width, view.height);
  drawGardenMask(glassContext);
  glassContext.globalCompositeOperation = 'destination-out';
  drawWallFurniture(glassContext);
  drawStandingItemsAgain(glassContext);
  context.drawImage(glassCanvas, 0, 0);
}

function paintDarkness(context: Context2D, lights: Light[], glassCorners: Vector[][], darkness: number): void {
  context.fillStyle = `rgba(14,12,52,${darkness * 0.7})`;
  context.fillRect(0, 0, view.width, view.height);

  // Erase the dark around lights and windows.
  context.globalCompositeOperation = 'destination-out';

  for (const light of lights) {
    for (const size of [1, 0.8, 0.6, 0.42, 0.26]) {
      context.fillStyle = `rgba(0,0,0,${0.26 * light.intensity})`;
      fillLightCircle(context, light, size);
    }
  }

  context.fillStyle = 'rgba(0,0,0,.75)';

  for (const corners of glassCorners) {
    context.beginPath();
    corners.forEach(([x, y]) => context.lineTo(x, y));
    context.fill();
  }
}

/** Empties the light canvas, and puts a picture on it that only fits this frame after some changes. */
function copyToLightCanvas({ canvas }: LightPicture): void {
  lightContext.globalCompositeOperation = 'source-over';
  lightContext.clearRect(0, 0, view.width, view.height);
  lightContext.drawImage(canvas, 0, 0);
}

function drawDarkness(context: Context2D, allLights: Light[], darkness: number): void {
  const lights = allLights.filter(({ glowOnly }) => !glowOnly);
  const glassCorners = getGlassCorners(context);
  const key = [getLightsKey(lights, darkness), ...glassCorners].join('|');
  darknessPicture.update(key, (pictureContext) => paintDarkness(pictureContext, lights, glassCorners, darkness));
  copyToLightCanvas(darknessPicture);

  if (hasGlassWalls(room)) {
    lightContext.globalCompositeOperation = 'destination-out';
    eraseGlass(lightContext);
  }

  clipToDrawing(lightContext);
  context.drawImage(lightCanvas, 0, 0);
}

function paintGlow(context: Context2D, lights: Light[], darkness: number): void {
  for (const light of lights) {
    for (const size of [1, 0.62, 0.34]) {
      context.fillStyle = withAlpha(light.colour, 0.075 * darkness * light.intensity);
      fillLightCircle(context, light, size);
    }
  }
}

function drawGlow(context: Context2D, lights: Light[], darkness: number): void {
  if (!lights.length) {
    return;
  }

  glowPicture.update(getLightsKey(lights, darkness), (pictureContext) => paintGlow(pictureContext, lights, darkness));
  copyToLightCanvas(glowPicture);
  clipToDrawing(lightContext);
  context.globalCompositeOperation = 'lighter';
  context.drawImage(lightCanvas, 0, 0);
  context.globalCompositeOperation = 'source-over';
}

/** Gives everything outside the warm colour of a low sun. */
function drawGoldenLight(context: Context2D): void {
  const strength = room.shape.isOutdoors ? getGoldenLight(getHourHere()) : 0;

  if (!strength) {
    return;
  }

  lightContext.globalCompositeOperation = 'source-over';
  lightContext.clearRect(0, 0, view.width, view.height);
  lightContext.fillStyle = withAlpha(GOLDEN_COLOUR, GOLDEN_SHARE * strength);
  lightContext.fillRect(0, 0, view.width, view.height);
  clipToDrawing(lightContext);
  context.globalCompositeOperation = 'soft-light';
  context.drawImage(lightCanvas, 0, 0);
  context.globalCompositeOperation = 'source-over';
}

/** Darkens the room for the time of day, except around its lights. */
export function drawLighting(context: Context2D, darkness: number): void {
  drawGoldenLight(context);

  if (darkness <= 0.02) {
    return;
  }

  const lights = collectLights();
  drawDarkness(context, lights, darkness);
  drawGlow(context, lights, darkness);
}
