import { TILE_HALF_HEIGHT } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { shadeColour } from '../drawing/colour';
import { sortBackToFront } from '../drawing/depthSort';
import { fillPolygon, outlineLayers, projectPoint } from '../drawing/pixels';
import type { Context2D, Look, Sprite, Vector } from '../types';
import { type AvatarPart, buildAvatar, type Pose } from './avatarParts';

export const AVATAR_WIDTH = 40;
const AVATAR_HEIGHT = 72;

/** Where the feet are inside the sprite. */
export const AVATAR_FEET_X = 20;
export const AVATAR_FEET_Y = 52;

const TOLERANCE = 1e-6;

const spriteCache = new Map<string, Sprite>();

/** Draws a box turned by any angle around the middle of the tile: its top, and the sides that face the camera. */
function drawTurnedBox(context: Context2D, origin: Vector, box: AvatarPart, angle: number): void {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);

  const project = ([x, y]: Vector, z: number): Vector => {
    const turnedX = 0.5 + (x - 0.5) * cosine - (y - 0.5) * sine;
    const turnedY = 0.5 + (x - 0.5) * sine + (y - 0.5) * cosine;

    return projectPoint(origin, turnedX, turnedY, z);
  };

  const corners: Vector[] = [
    [box.minX, box.minY],
    [box.maxX, box.minY],
    [box.maxX, box.maxY],
    [box.minX, box.maxY],
  ];

  /** The direction that each side points in. Side i lies between corner i and the next one. */
  const sideDirections: Vector[] = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  sideDirections.forEach(([x, y], i) => {
    const turnedX = x * cosine - y * sine;
    const turnedY = x * sine + y * cosine;
    const facesCamera = turnedX + turnedY >= 0.01;

    if (facesCamera) {
      const start = corners[i];
      const end = corners[(i + 1) % corners.length];
      const shadow = (-0.22 * Math.max(0, turnedX)) / (Math.abs(turnedX) + Math.abs(turnedY));
      fillPolygon(
        context,
        [project(start, box.maxZ), project(end, box.maxZ), project(end, box.minZ), project(start, box.minZ)],
        shadeColour(box.colour, shadow),
      );
    }
  });

  const top = corners.map((corner) => project(corner, box.maxZ));
  fillPolygon(context, top, shadeColour(box.colour, 0.16));
}

function createAvatarSprite(look: Look, facing: number, pose: Pose, frame: number): Sprite {
  const angle = (facing * Math.PI) / 4;

  // The direction towards the camera, seen from the avatar.
  const cameraX = Math.cos(angle) + Math.sin(angle);
  const cameraY = Math.cos(angle) - Math.sin(angle);

  const isBehind = (part: AvatarPart, other: AvatarPart) =>
    (cameraX > 0.01 && part.maxX <= other.minX + TOLERANCE) ||
    (cameraX < -0.01 && part.minX >= other.maxX - TOLERANCE) ||
    (cameraY > 0.01 && part.maxY <= other.minY + TOLERANCE) ||
    (cameraY < -0.01 && part.minY >= other.maxY - TOLERANCE) ||
    part.maxZ <= other.minZ + TOLERANCE;

  const { canvas, context } = createSpriteCanvas(AVATAR_WIDTH, AVATAR_HEIGHT);
  const origin: Vector = [AVATAR_FEET_X, AVATAR_FEET_Y - TILE_HALF_HEIGHT];

  for (const part of sortBackToFront(buildAvatar(look, facing, pose, frame), isBehind)) {
    drawTurnedBox(context, origin, part, angle);
  }

  const [mask] = outlineLayers([canvas]);

  return { canvas, mask, width: AVATAR_WIDTH, height: AVATAR_HEIGHT };
}

export function getAvatarSprite(look: Look, facing: number, pose: Pose, frame: number): Sprite {
  const key = [look.skin, look.hair, look.style, look.shirt, look.pants, facing, pose, frame].join('|');
  let sprite = spriteCache.get(key);

  if (!sprite) {
    sprite = createAvatarSprite(look, facing, pose, frame);
    spriteCache.set(key, sprite);
  }

  return sprite;
}
