import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import type { Interaction } from '../furniture/definition';
import { player } from './characters';
import { discardFurniture, useFurniture } from './furnitureActions';
import { setMusic } from './music';
import { addFurniture, switchRoom } from './room';
import { ROOM_SHAPES } from './roomShapes';
import { createRoom, room } from './state';

const TEST_ITEM = 'testItem';

function addTestItem(interaction: Interaction) {
  CATALOGUE[TEST_ITEM] = { ...CATALOGUE.chair, id: TEST_ITEM, interaction };

  return addFurniture(TEST_ITEM, 3, 3);
}

beforeEach(() => switchRoom(createRoom(ROOM_SHAPES.big)));

afterEach(() => {
  setMusic(false);
  delete CATALOGUE[TEST_ITEM];
});

describe('useFurniture', () => {
  it('does nothing with an item without an interaction', () => {
    expect(useFurniture(addFurniture('plant', 2, 2), player)).toBe(false);
  });

  it('passes on what is used, where and by whom', () => {
    const use = vi.fn();
    const furniture = addTestItem({ use });

    expect(useFurniture(furniture, player)).toBe(true);
    expect(use).toHaveBeenCalledWith(expect.objectContaining({ furniture, room, user: player }));
  });

  it('only uses an item while that is possible', () => {
    const furniture = addTestItem({
      isAvailable: (context) => context.furniture.state === 0,
      use: (context) => {
        context.furniture.state = 1;
      },
    });

    expect(useFurniture(furniture, player)).toBe(true);
    expect(useFurniture(furniture, player)).toBe(false);
  });

  it('switches a lamp, which is on at first', () => {
    const lamp = addFurniture('lamp', 2, 2);
    const states = [lamp.state];

    for (let i = 0; i < 2; i++) {
      useFurniture(lamp, player);
      states.push(lamp.state);
    }

    expect(states).toEqual([1, 0, 1]);
  });
});

describe('discardFurniture', () => {
  it('stops the music with the last jukebox', () => {
    const jukeboxes = [addFurniture('jukebox', 2, 2), addFurniture('jukebox', 4, 2)];
    useFurniture(jukeboxes[0], player);
    expect(room.musicOn).toBe(true);

    discardFurniture(jukeboxes[0]);
    expect(room.musicOn).toBe(true);

    discardFurniture(jukeboxes[1]);
    expect(room.musicOn).toBe(false);
    expect(room.furniture).toEqual([]);
  });
});
