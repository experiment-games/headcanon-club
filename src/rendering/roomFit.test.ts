import { describe, expect, it } from 'vitest';
import type { Vector } from '../types';
import { fitRoom, getFocusOn, type Size, type Stage } from './roomFit';

const ROOM = { left: -160, right: 176, top: -76, bottom: 174 };
const LARGE_ROOM = { left: -144, right: 896, top: -76, bottom: 526 };
const DOOR: Vector = [-80, 48];

function createStage(size: Size, free: Size, clear = { top: 0, bottom: free.height }): Stage {
  return { size, free, clear };
}

const FULL_HD = createStage({ width: 1920, height: 950 }, { width: 1584, height: 880 });
const LAPTOP = createStage({ width: 1366, height: 768 }, { width: 1030, height: 698 });
const PHONE = createStage({ width: 390, height: 844 }, { width: 390, height: 473 }, { top: 62, bottom: 774 });
const SMALL_PHONE = createStage({ width: 360, height: 640 }, { width: 360, height: 358 }, { top: 62, bottom: 570 });
const SIDEWAYS_PHONE = createStage({ width: 844, height: 390 }, { width: 524, height: 320 }, { top: 62, bottom: 310 });

describe('fitRoom', () => {
  it('centres the room if it fits there', () => {
    const { scale, width, originX } = fitRoom(FULL_HD, ROOM, DOOR);

    expect(scale).toBe(3);
    expect(originX + (ROOM.left + ROOM.right) / 2).toBe(width / 2);
  });

  it('moves the room out of the part that is not free', () => {
    const stage = createStage({ width: 1400, height: 950 }, { width: 1064, height: 880 });
    const { scale, originX } = fitRoom(stage, ROOM, DOOR);

    expect((originX + ROOM.left) * scale).toBeGreaterThan(0);
    expect((originX + ROOM.right) * scale).toBeLessThan(stage.free.width);
  });

  it('moves the room up if the bottom is not free', () => {
    const stage = createStage({ width: 1100, height: 1500 }, { width: 1100, height: 840 });
    const { scale, originY } = fitRoom(stage, ROOM, DOOR);

    expect((originY + ROOM.top) * scale).toBeGreaterThan(0);
    expect((originY + ROOM.bottom) * scale).toBeLessThan(stage.free.height);
  });

  it('does not move a room that fits when the player walks', () => {
    expect(fitRoom(FULL_HD, ROOM, [150, 80])).toEqual(fitRoom(FULL_HD, ROOM, DOOR));
  });

  it('draws everyone as large on a small screen as on a large one, in every room', () => {
    for (const stage of [LAPTOP, PHONE, SIDEWAYS_PHONE]) {
      for (const room of [ROOM, LARGE_ROOM]) {
        expect(fitRoom(stage, room, DOOR).scale).toBe(fitRoom(FULL_HD, room, DOOR).scale);
      }
    }
  });
});

describe('a room that is too large', () => {
  it('moves along with the player, who stays in the middle', () => {
    const { originX, originY, scale } = fitRoom(LAPTOP, LARGE_ROOM, [400, 240]);

    expect(Math.abs((originX + 400) * scale - LAPTOP.free.width / 2)).toBeLessThanOrEqual(scale);
    expect(Math.abs((originY + 240) * scale - LAPTOP.free.height / 2)).toBeLessThanOrEqual(scale);
    expect(fitRoom(LAPTOP, LARGE_ROOM, [416, 248])).toMatchObject({ originX: originX - 16, originY: originY - 8 });
  });

  it('stops at its ends, so that there is not more empty space than needed', () => {
    const { originX: firstX, scale } = fitRoom(LAPTOP, LARGE_ROOM, [-140, 60]);
    const { originX: lastX } = fitRoom(LAPTOP, LARGE_ROOM, [890, 520]);

    expect(firstX + LARGE_ROOM.left).toBeGreaterThanOrEqual(0);
    expect(firstX + LARGE_ROOM.left).toBeLessThan(10);
    expect((lastX + LARGE_ROOM.right) * scale).toBeLessThanOrEqual(LAPTOP.free.width);
    expect((lastX + LARGE_ROOM.right) * scale).toBeGreaterThan(LAPTOP.free.width - 20);
  });

  it('always has the player in the part that a panel leaves free', () => {
    const corners: Vector[] = [DOOR, [0, 4], [170, 92], [8, 150]];
    const feetHeight = 20;

    for (const stage of [PHONE, SMALL_PHONE, SIDEWAYS_PHONE]) {
      for (const [x, y] of corners) {
        const { originX, originY, scale } = fitRoom(stage, ROOM, [x, y]);

        expect((originX + x) * scale).toBeGreaterThan(0);
        expect((originX + x) * scale).toBeLessThan(stage.free.width);
        expect((originY + y) * scale).toBeGreaterThan(0);
        expect((originY + y + feetHeight) * scale).toBeLessThan(stage.free.height);
      }
    }
  });
});

describe('getFocusOn', () => {
  it('looks halfway between the player and what they have to see', () => {
    expect(getFocusOn([[160, 30]], [100, 50], PHONE, 3)).toEqual([130, 40]);
  });

  it('shows all of what they have to see if the player is far away', () => {
    const danceFloor: Vector[] = [
      [-48, 124],
      [0, 100],
      [48, 124],
      [0, 148],
    ];

    for (const stage of [PHONE, SMALL_PHONE, SIDEWAYS_PHONE]) {
      const [x, y] = getFocusOn(danceFloor, [900, -700], stage, 3);

      expect(x + stage.free.width / 3 / 2).toBeGreaterThan(48);
      expect(x - stage.free.width / 3 / 2).toBeLessThan(-48);
      expect(y + (stage.clear.bottom - stage.clear.top) / 3 / 2).toBeGreaterThan(148);
      expect(y - (stage.clear.bottom - stage.clear.top) / 3 / 2).toBeLessThan(100);
    }
  });

  it('looks at the middle of what is too large to see at once', () => {
    expect(
      getFocusOn(
        [
          [0, 0],
          [400, 0],
        ],
        [0, 0],
        PHONE,
        3,
      )[0],
    ).toBe(200);
  });

  it('looks right at the main sight if not everything fits', () => {
    const books: Vector[] = [
      [0, 0],
      [200, 40],
    ];

    expect(getFocusOn(books, [100, 100], PHONE, 3, [200, 40])).toEqual([200, 40]);
  });

  it('keeps space around the main sight if everything fits', () => {
    const books: Vector[] = [
      [0, 0],
      [20, 10],
    ];
    const [x] = getFocusOn(books, [100, 0], PHONE, 3, [20, 10]);
    const halfWidth = PHONE.free.width / 3 / 2;

    expect(x - halfWidth).toBeLessThan(-30);
    expect(x + halfWidth).toBeGreaterThan(50);
  });
});
