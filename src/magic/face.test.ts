import { describe, expect, it } from 'vitest';
import { EYES_HEIGHT, EYES_WIDTH, findFace } from './face';

const WIDTH = 40;
const HEIGHT = 50;

/** A sprite with one rectangle on it. */
function createSprite(left: number, top: number, width: number, height: number) {
  const mask = new Uint8Array(WIDTH * HEIGHT).map((_value, i) => {
    const x = i % WIDTH;
    const y = Math.floor(i / WIDTH);

    return x >= left && x < left + width && y >= top && y < top + height ? 1 : 0;
  });

  return { mask, width: WIDTH, height: HEIGHT, originX: 0, originY: 0 };
}

describe('findFace', () => {
  it('puts the eyes in the upper part of something large', () => {
    const { left, top } = findFace([createSprite(5, 10, 30, 36)]);

    expect(Math.abs(left + EYES_WIDTH / 2 - 20)).toBeLessThanOrEqual(1);
    expect(top).toBeGreaterThan(10);
    expect(top + EYES_HEIGHT).toBeLessThan(28);
  });

  it('moves them to where a piece is wide enough, such as the shade of a lamp', () => {
    const pole = createSprite(19, 10, 2, 36);
    const shade = createSprite(12, 4, 17, 8);
    const { spriteIndex, top } = findFace([pole, shade]);

    expect(spriteIndex).toBe(1);
    expect(top).toBeGreaterThanOrEqual(4);
    expect(top + EYES_HEIGHT).toBeLessThanOrEqual(12);
  });

  it('uses the sprite in front, so that nothing of the piece hides them', () => {
    expect(findFace([createSprite(5, 10, 30, 36), createSprite(5, 10, 30, 36)]).spriteIndex).toBe(1);
  });

  it('also finds a place on something too small for them', () => {
    const { left, top } = findFace([createSprite(18, 30, 4, 4)]);

    expect(left).toBeLessThanOrEqual(18);
    expect(left + EYES_WIDTH).toBeGreaterThanOrEqual(22);
    expect(top).toBeLessThanOrEqual(30);
    expect(top + EYES_HEIGHT).toBeGreaterThanOrEqual(34);
  });
});
