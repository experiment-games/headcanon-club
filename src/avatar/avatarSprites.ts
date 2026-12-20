import { BODY_LAYER, HANGING_LEGS_LAYER } from '../clothing/patterns';
import { CLOTHING_SLOTS } from '../clothing/wardrobe';
import { createSculptor } from '../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../drawing/turnedSprites';
import type { Look, Sprite } from '../types';
import { buildAvatar } from './avatarParts';
import type { Stance } from './posture';

export const AVATAR_SIZE: SpriteSize = { width: 40, height: 72, feetX: 20, feetY: 52 };

export interface AvatarSprites {
  body: Sprite;
  /** Only for someone seated. Drawn before the body. */
  hangingLegs?: Sprite;
}

const MAXIMUM_SPRITE_COUNT = 3000;

const spriteCache = new Map<string, AvatarSprites>();

function createAvatarSprites(look: Look, facing: number, stance: Stance): AvatarSprites {
  const { model, sculptor } = createSculptor();
  buildAvatar(sculptor, look, facing, stance);
  const sprites = createTurnedSprites(model, 2, facing, AVATAR_SIZE);
  const body = sprites[BODY_LAYER];

  return stance.isSeated ? { body, hangingLegs: sprites[HANGING_LEGS_LAYER] } : { body };
}

/** Makes room for new sprites. There is no end to the looks that visitors can have. */
function removeOldestSprites(): void {
  for (const key of spriteCache.keys()) {
    if (spriteCache.size < MAXIMUM_SPRITE_COUNT) {
      return;
    }

    spriteCache.delete(key);
  }
}

export function getAvatarSprites(look: Look, facing: number, stance: Stance): AvatarSprites {
  const { body, skin, hair, style, clothes } = look;
  const { pose, frame, blend, reach, heldProp, isSeated, isBlinking, isBreathingIn, hasSkates } = stance;
  const clothesKey = CLOTHING_SLOTS.map(
    (slot) => `${clothes[slot]?.id} ${clothes[slot]?.colour} ${clothes[slot]?.trim}`,
  ).join('|');
  const lookKey = [body, skin, hair, style, clothesKey, facing].join('|');
  const stanceKey = [pose, frame, blend, reach, heldProp, isSeated, isBlinking, isBreathingIn, hasSkates].join('|');
  const key = `${lookKey}|${stanceKey}`;
  let sprites = spriteCache.get(key);

  if (!sprites) {
    sprites = createAvatarSprites(look, facing, stance);
    removeOldestSprites();
    spriteCache.set(key, sprites);
  }

  return sprites;
}
