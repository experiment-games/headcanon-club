import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { getNearestWallSpot, getWallSpan } from '../furniture/wallSpots';
import { movePlayerTo, player } from './characters';
import { isPassable } from './pathfinding';
import { addFurniture, canPlace, findOnWall, getSeatTiles, rebuildTileMaps, removeFurniture, switchRoom } from './room';
import { ROOM_SHAPES } from './roomShapes';
import { createRoom, room, tileMaps } from './state';

const TEST_ROOM = createRoom(ROOM_SHAPES.big);
const { door: DOOR, width: ROOM_WIDTH, walls: WALLS } = TEST_ROOM.shape;
const [LEFT_WALL, RIGHT_WALL] = WALLS;

beforeEach(() => {
  movePlayerTo(TEST_ROOM);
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

describe('a floor with different heights', () => {
  beforeEach(() => switchRoom(createRoom(ROOM_SHAPES.stage)));

  it('keeps furniture on one level, and off the steps', () => {
    expect(canPlace(CATALOGUE.sofa, 5, 1, 0)).toBe(true);
    expect(canPlace(CATALOGUE.sofa, 5, 2, 0)).toBe(false);
    expect(canPlace(CATALOGUE.rug, 5, 2, 0)).toBe(false);
    expect(canPlace(CATALOGUE.chair, 0, 3, 0)).toBe(false);
    expect(canPlace(CATALOGUE.chair, 2, 3, 0)).toBe(true);
  });

  it('keeps what hangs on a wall at one height', () => {
    expect(canPlace(CATALOGUE.painting, 0, 1, 0)).toBe(true);
    expect(canPlace(CATALOGUE.painting, 0, 4, 0)).toBe(false);
    expect(canPlace(CATALOGUE.painting, 0, 5, 0)).toBe(true);
  });
});

describe('something that hangs over tiles', () => {
  it('leaves those free to walk and to put things on', () => {
    const palm = addFurniture('coconutPalm', 3, 3);

    expect(tileMaps.solid[3][3]).toBe(palm);
    expect([tileMaps.solid[3][4], tileMaps.solid[4][3], tileMaps.solid[4][4]]).toEqual([null, null, null]);
    expect(canPlace(CATALOGUE.chair, 3, 4, 0)).toBe(true);
    expect(canPlace(CATALOGUE.chair, 3, 3, 0)).toBe(false);
  });

  it('is still in the way of a broom', () => {
    addFurniture('coconutPalm', 3, 3);

    expect([isPassable(3, 4, false), isPassable(3, 4, true)]).toEqual([true, false]);
  });

  it('stands on another tile after a turn', () => {
    const palm = addFurniture('coconutPalm', 3, 3, 2);

    expect([tileMaps.solid[3][3], tileMaps.solid[4][4]]).toEqual([null, palm]);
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

  it('hang on every wall of a room with more than two, but not where a wall is missing', () => {
    switchRoom(createRoom(ROOM_SHAPES.nook));

    expect(canPlace(CATALOGUE.painting, 4, 1, 0)).toBe(true);
    expect(canPlace(CATALOGUE.painting, 1, 4, 1)).toBe(true);
    expect(canPlace(CATALOGUE.painting, 0, 1, 0)).toBe(false);
    expect(canPlace(CATALOGUE.painting, 3, 4, 1)).toBe(false);
  });

  it('leave the floor free', () => {
    addFurniture('window', 1, 0, 1);

    expect(canPlace(CATALOGUE.shelf, 1, 0, 1)).toBe(true);
  });

  it('can be found by a point on the wall', () => {
    const painting = addFurniture('painting', 3, 0, 1);

    expect(findOnWall({ wall: RIGHT_WALL, distance: 4, height: 50 })).toBe(painting);
    expect(findOnWall({ wall: RIGHT_WALL, distance: 4, height: 10 })).toBeNull();
    expect(findOnWall({ wall: RIGHT_WALL, distance: 6, height: 50 })).toBeNull();
    expect(findOnWall({ wall: LEFT_WALL, distance: 4, height: 50 })).toBeNull();
  });

  it('always snap to a spot that is on the wall', () => {
    for (const wall of WALLS) {
      for (const distance of [0, 0.7, 4.3, 8.9, 30]) {
        for (const definition of [CATALOGUE.window, CATALOGUE.neonSign, CATALOGUE.painting]) {
          const spot = getNearestWallSpot(definition, { wall, distance, height: 50 });

          const span = getWallSpan(definition, spot)!;

          expect(span.side).toBe(wall.side);
          expect(span.start).toBeGreaterThanOrEqual(wall.start);
          expect(span.end).toBeLessThanOrEqual(wall.end);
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

  it('stays on the floor of a room that is not a rectangle', () => {
    switchRoom(createRoom(ROOM_SHAPES.nook));

    expect(canPlace(CATALOGUE.chair, 3, 3, 0)).toBe(false);
    expect(canPlace(CATALOGUE.chair, 4, 3, 0)).toBe(true);
  });
});
