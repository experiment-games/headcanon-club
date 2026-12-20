import { COLOURS } from '../../drawing/palette';
import { createSpriteCanvas, getContext } from '../../drawing/canvas';
import { createSculptor, type Sculptor } from '../../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../../drawing/turnedSprites';
import { CATALOGUE } from '../../furniture/catalogue';
import { getFurnitureSprites, getSpritesArea } from '../../furniture/furnitureSprites';
import { getFootprint } from '../../furniture/geometry';
import { addRaft } from '../../furniture/raftShape';
import type { Context2D, Point } from '../../types';
import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../../config';
import { OBSTACLE_SIZES } from './race';

// Pictures of models for the race, each with its middle at floor height.

interface Picture {
  canvas: HTMLCanvasElement;
  middle: Point;
}

const MODEL_SIZE: SpriteSize = { width: 76, height: 76, feetX: 38, feetY: 52 };

const FOAM = '#dff8fb';

/** How far the foam goes around the rocks, in pixels. */
const ROCKS_FOAM = 1;

const pictures = new Map<string, Picture>();

function getPicture(key: string, create: () => Picture): Picture {
  let picture = pictures.get(key);

  if (!picture) {
    picture = create();
    pictures.set(key, picture);
  }

  return picture;
}

function createModelPicture(build: (sculptor: Sculptor) => void, facing: number): Picture {
  const { model, sculptor } = createSculptor();
  build(sculptor);
  const [{ canvas }] = createTurnedSprites(model, 1, facing, MODEL_SIZE);

  return { canvas, middle: { x: MODEL_SIZE.feetX, y: MODEL_SIZE.feetY } };
}

/** The same raft as at the beach, turned like a character with this facing. */
export function getRaftPicture(facing: number, flagColour: string): Picture {
  return getPicture(`raft|${facing}|${flagColour}`, () =>
    createModelPicture((sculptor) => addRaft(sculptor, { x: 0.5, y: 0.5 }, flagColour), facing),
  );
}

/** A barrel that floats, with only its upper part above the water. */
export function getBarrelPicture(): Picture {
  return getPicture('barrel', () =>
    createModelPicture(({ startShape, addCylinder }) => {
      startShape();
      addCylinder(0.5, 0.5, 0.42, 0, 0.6, FOAM);
      startShape();
      addCylinder(0.5, 0.5, 0.34, 0, 11, COLOURS.wood, { taper: 0.05 });
      startShape();
      addCylinder(0.5, 0.5, 0.345, 4, 6, COLOURS.metal);
      startShape();
      addCylinder(0.5, 0.5, 0.23, 11, 11.5, COLOURS.darkWood);
    }, 1),
  );
}

/** A piece from a room. All its parts go in one picture, because nobody goes through it here. */
export function getPiecePicture(type: string, rotation: number): Picture {
  return getPicture(`${type}|${rotation}`, () => {
    const definition = CATALOGUE[type];

    if (definition.isFlat || definition.isOnWall) {
      throw new Error(`${type} doesn't stand on the ground`);
    }

    const sprites = getFurnitureSprites(definition, rotation, 0, 0);
    const { left, top, width, height } = getSpritesArea(sprites);
    const { canvas, context } = createSpriteCanvas(width, height);
    sprites
      .toSorted((first, second) => first.tileDepth - second.tileDepth)
      .forEach((sprite) => context.drawImage(sprite.canvas, -sprite.originX - left, -sprite.originY - top));
    const size = getFootprint(definition, rotation);

    return {
      canvas,
      middle: {
        x: -left + ((size.width - size.depth) / 2) * TILE_HALF_WIDTH,
        y: -top + ((size.width + size.depth) / 2) * TILE_HALF_HEIGHT,
      },
    };
  });
}

/** Finds the pixels of a picture that show something. */
function getBounds(canvas: HTMLCanvasElement): { left: number; right: number; bottom: number } {
  const { data } = getContext(canvas).getImageData(0, 0, canvas.width, canvas.height);
  const bounds = { left: canvas.width, right: 0, bottom: 0 };

  for (let i = 0; i < canvas.width * canvas.height; i++) {
    if (data[i * 4 + 3]) {
      const x = i % canvas.width;
      bounds.left = Math.min(bounds.left, x);
      bounds.right = Math.max(bounds.right, x + 1);
      bounds.bottom = Math.floor(i / canvas.width) + 1;
    }
  }

  return bounds;
}

/** The rocks from the sea, with their middle where they are seen, because that is where a raft bumps into them. */
export function getRocksPicture(rotation: number): Picture {
  return getPicture(`rocks|${rotation}`, () => {
    const { canvas } = getPiecePicture('seaRocks', rotation);
    const { left, right, bottom } = getBounds(canvas);

    return { canvas, middle: { x: (left + right) / 2, y: bottom - ROCKS_FOAM - OBSTACLE_SIZES.rocks.along } };
  });
}

/** Draws a picture with its middle at a point. */
export function drawPicture(context: Context2D, { canvas, middle }: Picture, { x, y }: Point): void {
  context.drawImage(canvas, Math.round(x - middle.x), Math.round(y - middle.y));
}
