import { describe, expect, it } from 'vitest';
import { fitRoom } from './roomFit';

const ROOM = { left: -160, right: 176, top: -76, bottom: 174 };

describe('fitRoom', () => {
  it('centres the room if it fits there', () => {
    const { scale, width, originX } = fitRoom({ width: 1920, height: 950 }, { width: 1584, height: 880 }, ROOM);

    expect(scale).toBe(3);
    expect(originX + (ROOM.left + ROOM.right) / 2).toBe(width / 2);
  });

  it('moves the room out of the part that is not free', () => {
    const free = { width: 944, height: 650 };
    const { scale, originX } = fitRoom({ width: 1280, height: 720 }, free, ROOM);

    expect(scale).toBe(2);
    expect((originX + ROOM.left) * scale).toBeGreaterThan(0);
    expect((originX + ROOM.right) * scale).toBeLessThan(free.width);
  });

  it('moves the room up if the bottom is not free', () => {
    const free = { width: 768, height: 573 };
    const { scale, originY } = fitRoom({ width: 768, height: 1024 }, free, ROOM);

    expect(scale).toBe(2);
    expect((originY + ROOM.top) * scale).toBeGreaterThan(0);
    expect((originY + ROOM.bottom) * scale).toBeLessThan(free.height);
  });

  it('never uses a scale below 1', () => {
    expect(fitRoom({ width: 200, height: 200 }, { width: 100, height: 100 }, ROOM).scale).toBe(1);
  });
});
