import { ANIMAL_SIZE, getFrogSprite } from '../avatar/animalSprites';
import { ANIMAL_FRAME_COUNTS } from '../avatar/animals';
import { AVATAR_SIZE, getAvatarSprites } from '../avatar/avatarSprites';
import { BLEND_STEPS, POSE_FRAME_COUNTS } from '../avatar/posture';
import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { shadeColour } from '../drawing/colour';
import { createFloorSurface } from '../drawing/floors';
import { FLOORS } from '../drawing/palette';
import { fillPolygon, projectPoint } from '../drawing/pixels';
import { getGroundStyles } from '../drawing/snowyGround';
import { CATALOGUE } from '../furniture/catalogue';
import type { Surroundings } from '../furniture/definition';
import { type FurnitureSprite, getFurnitureSprites } from '../furniture/furnitureSprites';
import { getFootprint } from '../furniture/geometry';
import { getVariant } from '../furniture/states';
import { getCharmColour, isFrog } from '../magic/charms';
import type { Context2D, GroundKind, Look, Point, Room, Vector } from '../types';
import { player } from '../world/characters';
import { getExit } from '../world/doors';
import { getGround } from '../world/roomShapes';
import { drawFloorTile } from './background';
import { getColouredCanvas } from './colouredCanvas';
import { CHARM_SHARE } from './drawList';
import { ease, getLandmark, getPlacement, getTileMotion, PATH_LENGTH } from './journeyPath';
import { getStance } from './stance';
import type { Step } from './steps';
import { isSnowy } from './surroundings';

// What the player sees on the way to another place: a floating path to its building, and themselves walking there.

const TILE_THICKNESS = 9;

/** How long it takes before everything is there in the beginning. */
const ARRIVAL_SECONDS = 0.35;

/** How often the walk repeats for every tile. */
const STRIDES_PER_TILE = 0.55;

/** The player looks at the building. */
const WALK_FACING = 6;

/** The light that shines from the door: how large it is, in pixels, and how bright. */
const GLOW_SIZES = [86, 62, 40, 22];
const GLOW_COLOUR = 'rgba(255,201,77,.055)';

/** How high above the path the view looks if not everything fits, in pixels. */
const FOCUS_HEIGHT = 24;

/** Makes a picture of a loose tile with a thick edge. Its back corner is in the middle of the top. */
function createTilePicture(edge: string, draw: (context: Context2D, corner: Vector) => void): HTMLCanvasElement {
  const { canvas, context } = createSpriteCanvas(TILE_HALF_WIDTH * 2, TILE_HALF_HEIGHT * 2 + TILE_THICKNESS);
  const corner: Vector = [TILE_HALF_WIDTH, 0];
  const left = projectPoint(corner, 0, 1);
  const front = projectPoint(corner, 1, 1);
  const right = projectPoint(corner, 1, 0);
  const lower = ([x, y]: Vector): Vector => [x, y + TILE_THICKNESS];
  fillPolygon(context, [left, front, lower(front), lower(left)], shadeColour(edge, -0.25));
  fillPolygon(context, [right, front, lower(front), lower(right)], shadeColour(edge, -0.48));
  draw(context, corner);

  return canvas;
}

function createGroundPicture(ground: GroundKind, hasSnow: boolean, tile: Point): HTMLCanvasElement {
  const style = getGroundStyles(hasSnow)[ground];

  return createTilePicture(style.edge, (context, corner) =>
    style.draw(createFloorSurface(context, corner, { width: 1, depth: 1 }, tile)),
  );
}

/** A tile of the path, which is made of the floor that the player is going to. */
function createPathPicture({ shape, floor }: Room, i: number): HTMLCanvasElement {
  if (shape.isOutdoors) {
    const ground = getGround(shape, shape.door.x, shape.door.y) ?? 'path';

    return createGroundPicture(ground, isSnowy(shape), { x: 0, y: i });
  }

  const style = FLOORS[floor];

  return createTilePicture(style.line, (context, corner) =>
    drawFloorTile(context, projectPoint(corner, 0, -i), 0, i, style),
  );
}

interface WalkerPicture {
  canvas: HTMLCanvasElement;
  feetX: number;
  feetY: number;
}

/** The player as they look now, also after some magic. */
function getWalkerPicture(look: Look, progress: number, isWalking: boolean): WalkerPicture {
  const getFrame = (frameCount: number) => (isWalking ? Math.floor(progress * frameCount) % frameCount : 0);
  const charmColour = getCharmColour(player);
  const colour = (canvas: HTMLCanvasElement) =>
    charmColour ? getColouredCanvas(canvas, charmColour, CHARM_SHARE) : canvas;

  if (isFrog(player)) {
    const pose = isWalking ? 'walk' : 'sit';
    const stance = { pose, frame: getFrame(ANIMAL_FRAME_COUNTS[pose]), isBlinking: false } as const;

    return { ...ANIMAL_SIZE, canvas: colour(getFrogSprite(look, WALK_FACING, stance).canvas) };
  }

  const stance = getStance(player);
  const pose = isWalking ? 'walk' : 'stand';
  const frame = getFrame(POSE_FRAME_COUNTS[pose]);
  const blend = isWalking ? BLEND_STEPS : 0;
  const { body } = getAvatarSprites(look, WALK_FACING, { ...stance, pose, frame, blend, isSeated: false });

  return { ...AVATAR_SIZE, canvas: colour(body.canvas) };
}

/** Where everything is, compared to the spot in front of the door, in pixels. */
interface Extent {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Journey {
  /** What has to be made before it can be drawn. */
  steps: Step[];
  /** Draws it, and returns where it ends at the bottom. The way that the player walked is in tiles. */
  draw: (context: Context2D, size: { width: number; height: number }, time: JourneyTime) => number;
}

interface JourneyTime {
  walked: number;
  isWalking: boolean;
  /** In seconds. Infinite for someone who asked for less movement. */
  age: number;
}

export function createJourney(destination: Room): Journey {
  const { type, corner, rotation } = getLandmark(destination);
  const definition = CATALOGUE[type];
  const { width, depth } = getFootprint(definition, rotation);
  const { room: place } = getExit(destination);
  const building = place.furniture.find((furniture) => furniture.type === type);
  const yardGround = (building && getGround(place.shape, building.x, building.y)) ?? 'grass';
  const hasSnow = isSnowy(place.shape);

  // The windows are lit, because it is dark on the way.
  const surroundings: Surroundings = { musicOn: false, beat: 0, isDark: true, hasSnow, now: 0 };
  const pathPictures: HTMLCanvasElement[] = [];
  const yard: { picture: HTMLCanvasElement; tile: Point }[] = [];
  let sprites: FurnitureSprite[] = [];
  let extent: Extent = { left: 0, right: 0, top: 0, bottom: 0 };

  const steps: Step[] = [
    () => {
      for (let i = 0; i <= PATH_LENGTH; i++) {
        pathPictures.push(createPathPicture(destination, PATH_LENGTH - i));
      }

      for (let y = 0; y < depth; y++) {
        for (let x = 0; x < width; x++) {
          const tile = { x: corner.x + x, y: corner.y + y };
          yard.push({ picture: createGroundPicture(yardGround, hasSnow, tile), tile });
        }
      }
    },
    () => {
      if (!definition.isFlat && !definition.isOnWall) {
        sprites = getFurnitureSprites(definition, rotation, getVariant(definition, 0, surroundings), 0, hasSnow);
      }
    },
    () => {
      const [left] = projectPoint([0, 0], 0, PATH_LENGTH + 1);
      const [, bottom] = projectPoint([0, 0], 1, PATH_LENGTH + 1);
      const [right] = projectPoint([0, 0], corner.x + width, corner.y);
      const [, back] = projectPoint([0, 0], corner.x, corner.y);
      const height = Math.max(0, ...sprites.map(getSpriteHeight));
      extent = { left, right, top: back - height, bottom: bottom + TILE_THICKNESS };
    },
  ];

  return {
    steps,

    draw(context, size, { walked, isWalking, age }) {
      const arrived = ease(age / ARRIVAL_SECONDS);

      // Rounded before anything is added, or the player would shake when the view moves along with them.
      const [walkerX, walkerY] = projectPoint([0, 0], 0.5, PATH_LENGTH - walked + 0.5).map(Math.round);

      // The view only moves sideways. A building that goes up and down, even by one pixel, looks like a mistake.
      const [, focusY] = projectPoint([0, 0], 0.5, (PATH_LENGTH + 1) / 2, FOCUS_HEIGHT);
      const originX = getPlacement(size.width, extent.left, extent.right, walkerX);
      const originY = getPlacement(size.height, extent.top, extent.bottom, focusY);
      const origin: Vector = [originX, originY];

      const drawTile = (picture: HTMLCanvasElement, { x, y }: Point, offset: number, alpha: number) => {
        const [screenX, screenY] = projectPoint(origin, x, y);
        context.globalAlpha = alpha * arrived;
        context.drawImage(picture, screenX - TILE_HALF_WIDTH, Math.round(screenY + offset));
      };

      drawGlow(context, projectPoint(origin, 0.5, 0.5), arrived);
      yard.forEach(({ picture, tile }) => drawTile(picture, tile, 0, 1));
      context.globalAlpha = arrived;
      const [cornerX, cornerY] = projectPoint(origin, corner.x, corner.y);

      for (const sprite of sprites) {
        context.drawImage(sprite.canvas, cornerX - sprite.originX, cornerY - sprite.originY);
      }

      // From the back to the front, so from the door to where the player started.
      for (let i = PATH_LENGTH; i >= 0; i--) {
        const { offset, alpha } = getTileMotion(i, walked);
        drawTile(pathPictures[i], { x: 0, y: PATH_LENGTH - i }, offset, alpha);
      }

      context.globalAlpha = arrived;
      drawWalker(context, [originX + walkerX, originY + walkerY], walked, isWalking);
      context.globalAlpha = 1;

      return originY + extent.bottom;
    },
  };
}

/** How high a sprite reaches above its back corner. Its canvas has space for more. */
function getSpriteHeight({ mask, width, originY }: FurnitureSprite): number {
  return originY - Math.floor(mask.findIndex((value) => value > 0) / width);
}

function drawGlow(context: Context2D, [x, y]: Vector, strength: number): void {
  context.globalAlpha = strength;
  context.fillStyle = GLOW_COLOUR;

  for (const size of GLOW_SIZES) {
    context.beginPath();
    context.ellipse(x, y, size, size / 2, 0, 0, Math.PI * 2);
    context.fill();
  }
}

function drawWalker(context: Context2D, [x, y]: Vector, walked: number, isWalking: boolean): void {
  if (!player.look) {
    return;
  }

  const { canvas, feetX, feetY } = getWalkerPicture(player.look, walked * STRIDES_PER_TILE, isWalking);
  context.fillStyle = 'rgba(20,14,50,.3)';
  context.fillRect(x - 6, y - 1, 12, 2);
  context.drawImage(canvas, x - feetX, y - feetY);
}
