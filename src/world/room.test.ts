import { beforeEach, describe, expect, it } from 'vitest';
import { DOOR } from '../config';
import { CATALOGUE } from '../furniture/catalogue';
import { player } from './characters';
import { addFurniture, canPlace, furnishDefaultRoom, getSeatTiles, rebuildTileMaps, removeFurniture } from './room';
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
