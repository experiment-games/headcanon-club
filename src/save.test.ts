import { describe, expect, it } from 'vitest';
import { isValidName } from './chat/names';
import { createSaveData, restoreGame, type SaveData } from './save';
import { player } from './world/characters';
import { room } from './world/state';

const saveData: SaveData = {
  version: 1,
  floor: 2,
  wall: 1,
  name: 'Sleepy Otter',
  look: { shirt: '#4fd1b8' },
  furniture: [
    { type: 'lamp', x: 2, y: 1, rotation: 0, state: 0 },
    { type: 'painting', x: 2.5, y: 0, rotation: 1, state: 1 },
  ],
  work: { served: {} },
};

describe('restoreGame', () => {
  it('restores what was saved', () => {
    restoreGame(saveData);

    expect(createSaveData()).toMatchObject(saveData);
  });

  it('uses the default room without a save', () => {
    restoreGame(null);

    expect(room.furniture.length).toBeGreaterThan(20);
  });

  it('skips furniture that does not exist or does not fit', () => {
    const lamp = saveData.furniture[0];
    restoreGame({ ...saveData, furniture: [lamp, lamp, { ...lamp, x: 99 }, { ...lamp, type: 'throne' }] });

    expect(room.furniture).toHaveLength(1);
  });

  it.each(['version', 'furniture', 'work'])('uses the default room if a save has no %s', (key) => {
    restoreGame({ ...saveData, [key]: undefined });

    expect(room.furniture.length).toBeGreaterThan(20);
  });

  it('keeps an empty room empty', () => {
    restoreGame({ ...saveData, furniture: [] });
    restoreGame(createSaveData());

    expect(room.furniture).toEqual([]);
  });

  it('replaces a typed name, so that it cannot hold contact details', () => {
    player.name = 'Guest';
    restoreGame({ ...saveData, name: 'call 0612345' });

    expect(player.name).not.toContain('06');
    expect(isValidName(player.name)).toBe(true);
  });
});

describe('isValidName', () => {
  it.each(['Sleepy', 'Otter Sleepy', 'Sleepy Otter 06', 'sleepy otter', '', undefined])('refuses "%s"', (name) => {
    expect(isValidName(name)).toBe(false);
  });
});
