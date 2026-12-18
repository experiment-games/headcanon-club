import { createTurnedSprite, type SpriteSize } from '../drawing/turnedBoxes';
import type { Look, Sprite } from '../types';
import { buildAvatar, type Pose } from './avatarParts';

export const AVATAR_SIZE: SpriteSize = { width: 40, height: 72, feetX: 20, feetY: 52 };

const spriteCache = new Map<string, Sprite>();

export function getAvatarSprite(look: Look, facing: number, pose: Pose, frame: number): Sprite {
  const key = [look.skin, look.hair, look.style, look.shirt, look.pants, facing, pose, frame].join('|');
  let sprite = spriteCache.get(key);

  if (!sprite) {
    sprite = createTurnedSprite(buildAvatar(look, facing, pose, frame), facing, AVATAR_SIZE);
    spriteCache.set(key, sprite);
  }

  return sprite;
}
