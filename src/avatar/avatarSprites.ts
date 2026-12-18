import { createTurnedSprites, type SpriteSize } from '../drawing/turnedBoxes';
import type { Look, Sprite } from '../types';
import { buildAvatar, type Stance } from './avatarParts';

export const AVATAR_SIZE: SpriteSize = { width: 40, height: 72, feetX: 20, feetY: 52 };

export interface AvatarSprites {
  body: Sprite;
  /** Only for someone seated. Drawn before the body. */
  hangingLegs?: Sprite;
}

const spriteCache = new Map<string, AvatarSprites>();

function createAvatarSprites(look: Look, facing: number, stance: Stance): AvatarSprites {
  const { body, hangingLegs } = buildAvatar(look, facing, stance);

  if (!hangingLegs.length) {
    const [bodySprite] = createTurnedSprites([body], facing, AVATAR_SIZE);

    return { body: bodySprite };
  }

  const [legsSprite, bodySprite] = createTurnedSprites([hangingLegs, body], facing, AVATAR_SIZE);

  return { body: bodySprite, hangingLegs: legsSprite };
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
