import { createSculptor } from '../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../drawing/turnedSprites';
import type { Look, Sprite } from '../types';
import { BODY_LAYER, buildAvatar, HANGING_LEGS_LAYER } from './avatarParts';
import type { Stance } from './posture';

export const AVATAR_SIZE: SpriteSize = { width: 40, height: 72, feetX: 20, feetY: 52 };

export interface AvatarSprites {
  body: Sprite;
  /** Only for someone seated. Drawn before the body. */
  hangingLegs?: Sprite;
}

const spriteCache = new Map<string, AvatarSprites>();

function createAvatarSprites(look: Look, facing: number, stance: Stance): AvatarSprites {
  const { model, sculptor } = createSculptor();
  buildAvatar(sculptor, look, facing, stance);
  const sprites = createTurnedSprites(model, 2, facing, AVATAR_SIZE);
  const body = sprites[BODY_LAYER];

  return stance.isSeated ? { body, hangingLegs: sprites[HANGING_LEGS_LAYER] } : { body };
}

export function getAvatarSprites(look: Look, facing: number, stance: Stance): AvatarSprites {
  const { pose, frame, isSeated, reach, heldProp } = stance;
  const lookKey = [look.skin, look.hair, look.style, look.shirt, look.pants];
  const key = [...lookKey, facing, pose, frame, isSeated, reach, heldProp].join('|');
  let sprites = spriteCache.get(key);

  if (!sprites) {
    sprites = createAvatarSprites(look, facing, stance);
    spriteCache.set(key, sprites);
  }

  return sprites;
}
