import { describe, expect, it } from 'vitest';
import type { Vector } from '../types';
import { fitRoom } from './roomFit';

const ROOM = { left: -160, right: 176, top: -76, bottom: 174 };
const DOOR: Vector = [-80, 48];

describe('fitRoom', () => {
  it('centres the room if it fits there', () => {
    const { scale, width, originX } = fitRoom({ width: 1920, height: 950 }, { width: 1584, height: 880 }, ROOM, DOOR);

    expect(scale).toBe(3);
    expect(originX + (ROOM.left + ROOM.right) / 2).toBe(width / 2);
  });

  it('moves the room out of the part that is not free', () => {
    const free = { width: 944, height: 650 };
    const { scale, originX } = fitRoom({ width: 1280, height: 720 }, free, ROOM, DOOR);

    expect(scale).toBe(2);
    expect((originX + ROOM.left) * scale).toBeGreaterThan(0);
    expect((originX + ROOM.right) * scale).toBeLessThan(free.width);
  });

  it('moves the room up if the bottom is not free', () => {
    const free = { width: 768, height: 573 };
    const { scale, originY } = fitRoom({ width: 768, height: 1024 }, free, ROOM, DOOR);

    expect(scale).toBe(2);
    expect((originY + ROOM.top) * scale).toBeGreaterThan(0);
    expect((originY + ROOM.bottom) * scale).toBeLessThan(free.height);
  });

  it('does not move a room that fits when the player walks', () => {
    const stage = { width: 1366, height: 768 };
    const free = { width: 1030, height: 698 };

    expect(fitRoom(stage, free, ROOM, [150, 80])).toEqual(fitRoom(stage, free, ROOM, DOOR));
  });

  it('never uses a scale below 1', () => {
    expect(fitRoom({ width: 200, height: 200 }, { width: 100, height: 100 }, ROOM, DOOR).scale).toBe(1);
  });
});

describe('a room that is too large', () => {
  const LARGE_ROOM = { left: -144, right: 896, top: -76, bottom: 526 };
  const stage = { width: 1366, height: 768 };
  const free = { width: 1030, height: 698 };
  const fit = (playerPosition: Vector) => fitRoom(stage, free, LARGE_ROOM, playerPosition);

  it('is drawn as large as other rooms', () => {
    expect(fit(DOOR).scale).toBe(fitRoom(stage, free, ROOM, DOOR).scale);
  });

  it('moves along with the player, who stays in the middle of the free part', () => {
    const { originX, originY, scale } = fit([400, 240]);

    expect((originX + 400) * scale).toBeCloseTo(free.width / 2, -1);
    expect((originY + 240) * scale).toBeCloseTo(free.height / 2, -1);
    expect(fit([416, 248])).toMatchObject({ originX: originX - 16, originY: originY - 8 });
  });

  it('stops at its ends, so that there is not more empty space than needed', () => {
    const { originX: firstX, scale } = fit([-140, 60]);
    const { originX: lastX } = fit([890, 520]);

    expect(firstX + LARGE_ROOM.left).toBeGreaterThanOrEqual(0);
    expect(firstX + LARGE_ROOM.left).toBeLessThan(10);
    expect((lastX + LARGE_ROOM.right) * scale).toBeLessThanOrEqual(free.width);
    expect((lastX + LARGE_ROOM.right) * scale).toBeGreaterThan(free.width - 20);
  });
});
