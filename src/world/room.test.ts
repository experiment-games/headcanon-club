import { beforeEach, describe, expect, it } from 'vitest';
import { DOOR, ROOM_WIDTH } from '../config';
import { CATALOGUE } from '../furniture/catalogue';
import { getNearestWallSpot, getWallSpan } from '../furniture/wallSpots';
import { player } from './characters';
import {
  addFurniture,
  canPlace,
  findOnWall,
  furnishDefaultRoom,
  getSeatTiles,
  rebuildTileMaps,
  removeFurniture,
} from './room';
import { room, tileMaps } from './state';

beforeEach(() => {
  room.furniture = [];
  rebuildTileMaps();
  player.x = DOOR.x;
  player.y = DOOR.y;
});

describe('canPlace', () => {
  it('allows a free tile', () => {
    expect(canPlace(CATALOGUE.chair, 2, 2, 0)).toBe(true);
  });

  it('refuses tiles outside the room, taking rotation into account', () => {
    expect(canPlace(CATALOGUE.sofa, 10, 1, 0)).toBe(true);
    expect(canPlace(CATALOGUE.sofa, 10, 1, 1)).toBe(false);
  });

  it('keeps the door free', () => {
    player.x = 9;

    expect(canPlace(CATALOGUE.chair, DOOR.x, DOOR.y, 0)).toBe(false);
  });

  it('refuses a tile with someone on it, unless the item is flat', () => {
    player.x = 2;
    player.y = 2;

    expect(canPlace(CATALOGUE.chair, 2, 2, 0)).toBe(false);
    expect(canPlace(CATALOGUE.rug, 2, 2, 0)).toBe(true);
  });

  it('refuses a taken tile, except for the piece that is being moved', () => {
    const chair = addFurniture('chair', 2, 2);

    expect(canPlace(CATALOGUE.chair, 2, 2, 1)).toBe(false);
    expect(canPlace(CATALOGUE.chair, 2, 2, 1, chair)).toBe(true);
  });
});

describe('items on a wall', () => {
  it('only hang on a wall, looking into the room', () => {
    expect(canPlace(CATALOGUE.painting, 0, 2, 0)).toBe(true);
    expect(canPlace(CATALOGUE.painting, 2.5, 0, 1)).toBe(true);
    expect(canPlace(CATALOGUE.painting, 2, 2, 0)).toBe(false);
    expect(canPlace(CATALOGUE.painting, 0, 2, 1)).toBe(false);
    expect(canPlace(CATALOGUE.painting, 0, 2, 2)).toBe(false);
  });

  it('stay within the wall and snap to half tiles', () => {
    expect(canPlace(CATALOGUE.painting, ROOM_WIDTH - 2, 0, 1)).toBe(true);
    expect(canPlace(CATALOGUE.painting, ROOM_WIDTH - 1.5, 0, 1)).toBe(false);
    expect(canPlace(CATALOGUE.painting, -0.5, 0, 1)).toBe(false);
    expect(canPlace(CATALOGUE.painting, 2.3, 0, 1)).toBe(false);
    expect(canPlace(CATALOGUE.painting, NaN, 0, 1)).toBe(false);
  });

  it('keep the door free', () => {
    expect(canPlace(CATALOGUE.painting, 0, DOOR.y - 2, 0)).toBe(true);
    expect(canPlace(CATALOGUE.painting, 0, DOOR.y - 1.5, 0)).toBe(false);
    expect(canPlace(CATALOGUE.painting, 0, DOOR.y + 1, 0)).toBe(true);
  });

  it('do not overlap, except with the piece that is being moved', () => {
    const painting = addFurniture('painting', 3, 0, 1);

    expect(canPlace(CATALOGUE.window, 4.5, 0, 1)).toBe(false);
    expect(canPlace(CATALOGUE.window, 5, 0, 1)).toBe(true);
    expect(canPlace(CATALOGUE.window, 0, 2.5, 0)).toBe(true);
    expect(canPlace(CATALOGUE.painting, 3.5, 0, 1, painting)).toBe(true);
  });

  it('leave the floor free', () => {
    addFurniture('window', 1, 0, 1);

    expect(canPlace(CATALOGUE.shelf, 1, 0, 1)).toBe(true);
  });

  it('can be found by a point on the wall', () => {
    const painting = addFurniture('painting', 3, 0, 1);

    expect(findOnWall({ side: 'right', distance: 4, height: 50 })).toBe(painting);
    expect(findOnWall({ side: 'right', distance: 4, height: 10 })).toBeNull();
    expect(findOnWall({ side: 'right', distance: 6, height: 50 })).toBeNull();
    expect(findOnWall({ side: 'left', distance: 4, height: 50 })).toBeNull();
  });

  it('always snap to a spot that is on the wall', () => {
    for (const side of ['left', 'right'] as const) {
      for (const distance of [0, 0.7, 4.3, 8.9, 30]) {
        for (const definition of [CATALOGUE.window, CATALOGUE.neonSign, CATALOGUE.painting]) {
          const spot = getNearestWallSpot(definition, { side, distance, height: 50 });

          expect(getWallSpan(definition, spot)?.side).toBe(side);
        }
      }
    }
  });
});

describe('furniture', () => {
  it('covers tiles until it is removed', () => {
    const sofa = addFurniture('sofa', 3, 3);
    expect([tileMaps.solid[3][3], tileMaps.solid[4][3]]).toEqual([sofa, sofa]);

    removeFurniture(sofa);
    expect([tileMaps.solid[3][3], tileMaps.solid[4][3]]).toEqual([null, null]);
  });

  it('turns its seats along', () => {
    expect(getSeatTiles(addFurniture('sofa', 3, 3, 1))).toEqual([
      { x: 4, y: 3 },
      { x: 3, y: 3 },
    ]);
  });

  it('fits in the default room without overlapping', () => {
    furnishDefaultRoom();

    for (const { type, x, y, rotation } of [...room.furniture]) {
      const piece = room.furniture.shift()!;
      rebuildTileMaps();
      expect(canPlace(CATALOGUE[type], x, y, rotation), `${type} at ${x},${y}`).toBe(true);
      room.furniture.push(piece);
    }
  });
});
