import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import { PUBLIC_ROOMS } from '../world/publicRooms';
import { ROOM_SHAPES } from '../world/roomShapes';
import { createRoom } from '../world/state';
import { getLandmark, getPlacement, getTileMotion, PATH_LENGTH } from './journeyPath';

describe('getLandmark', () => {
  it.each(PUBLIC_ROOMS)('puts what stands for $name right behind the end of the path', ({ room, building }) => {
    const { type, corner, rotation } = getLandmark(room);
    const { width, depth } = getFootprint(CATALOGUE[type], rotation);
    expect(type).toBe(building ?? 'fountain');
    expect(corner.y + depth).toBe(0);
    expect(corner.x).toBeLessThanOrEqual(0);
    expect(corner.x + width).toBeGreaterThan(0);
  });

  it('leads to the guesthouse for a room of the player', () => {
    expect(getLandmark(createRoom(ROOM_SHAPES.small)).type).toBe('guesthouse');
  });
});

describe('getTileMotion', () => {
  it.each([0, 1.5, 3, PATH_LENGTH])('has solid ground under the player after %d tiles', (walked) => {
    for (const tile of [Math.floor(walked), Math.ceil(walked)]) {
      expect(getTileMotion(tile, walked)).toEqual({ offset: 0, alpha: 1 });
    }
  });

  it('makes the path appear in front of the player, and disappear behind them', () => {
    expect(getTileMotion(4, 0).alpha).toBe(0);
    expect(getTileMotion(0, 3).alpha).toBe(0);
  });

  it('always shows where the path ends', () => {
    expect(getTileMotion(PATH_LENGTH, 0).alpha).toBe(1);
  });
});

describe('getPlacement', () => {
  it('puts what fits in the middle', () => {
    expect(getPlacement(200, -40, 60, 0)).toBe(90);
  });

  it('follows the focus if not everything fits, but not beyond the ends', () => {
    expect(getPlacement(100, -100, 100, 20)).toBe(30);
    expect(getPlacement(100, -100, 100, -100)).toBe(110);
    expect(getPlacement(100, -100, 100, 100)).toBe(-10);
  });
});
