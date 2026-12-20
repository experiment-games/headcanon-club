import { describe, expect, it } from 'vitest';
import { ICON_NAMES } from '../drawing/icons';
import { BOT_LINES } from '../chat/botLines';
import { FLOORS, WALLS } from '../drawing/palette';
import { CATALOGUE } from '../furniture/catalogue';
import { getPlaceData, PLACE_IDS } from './places';
import { getGround, hasTile, isInsideShape } from './roomShapes';
import { furnishPublicRooms, PUBLIC_ROOMS } from './publicRooms';

it('has an id for every file', () => {
  const files = Object.keys(import.meta.glob('./places/*.json'));

  expect(files.map((file) => file.slice('./places/'.length, -'.json'.length)).sort()).toEqual([...PLACE_IDS].sort());
});

describe.each(PLACE_IDS)('the file of %s', (id) => {
  const data = getPlaceData(id);

  it('only has things that exist', () => {
    expect(ICON_NAMES).toContain(data.icon);
    expect(BOT_LINES).toHaveProperty(data.smallTalk);
    expect(FLOORS[data.floor]).toBeDefined();
    expect(WALLS[data.wall]).toBeDefined();

    for (const [type] of [...data.furniture, ...data.landmarks]) {
      expect(CATALOGUE, type).toHaveProperty(type);
    }
  });

  it('has a tile and a level for every place', () => {
    expect(new Set([...data.tiles, ...data.levels].map((row) => row.length)).size).toBe(1);
    expect(data.levels).toHaveLength(data.tiles.length);
  });

  it('has another teleporter for every one', () => {
    const teleporters = data.furniture.filter(([type]) => CATALOGUE[type].isTeleporter);

    expect(teleporters.length).not.toBe(1);
  });

  it('has a piece at both ends of every wire', () => {
    const { room } = PUBLIC_ROOMS.find((publicRoom) => publicRoom.id === id)!;
    furnishPublicRooms();

    expect(room.wires).toHaveLength(data.wires.length);
  });

  it('has every guest once', () => {
    expect(new Set(data.guests.map(([name]) => name)).size).toBe(data.guests.length);
  });
});

describe.each(PUBLIC_ROOMS.map(({ room }) => room.shape).filter(({ isOutdoors }) => isOutdoors))(
  'the place outside $name',
  (shape) => {
    it('only has letters that stand for a kind of ground', () => {
      for (let y = 0; y < shape.depth; y++) {
        for (let x = 0; x < shape.width; x++) {
          expect(hasTile(shape, x, y), `${x},${y}`).toBe(getGround(shape, x, y) !== null);
        }
      }
    });

    it('has no walls, and lets people come in on land', () => {
      expect(shape.walls).toEqual([]);
      expect(isInsideShape(shape, shape.door.x, shape.door.y)).toBe(true);
    });
  },
);
