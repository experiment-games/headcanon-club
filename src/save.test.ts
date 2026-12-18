import { describe, expect, it } from 'vitest';
import { isValidName } from './chat/names';
import { createSaveData, restoreGame, type SaveData } from './save';
import { player } from './world/characters';
import { room } from './world/state';

const saveData: SaveData = {
  v: 1,
  floor: 2,
  wall: 1,
  name: 'Sleepy Otter',
  look: { shirt: '#4fd1b8' },
  furni: [{ t: 'lamp', x: 2, y: 1, r: 0, s: 0 }],
  decor: [{ t: 'painting', x: 2.5, y: 0, r: 1, s: 1 }],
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
    const lamp = saveData.furni[0];
    restoreGame({ ...saveData, furni: [lamp, lamp, { ...lamp, x: 99 }, { ...lamp, t: 'throne' }], decor: [] });

    expect(room.furniture).toHaveLength(1);
  });

  it('hangs the default items on the walls if the save does not say what is on them', () => {
    restoreGame({ ...saveData, decor: undefined });
    const types = room.furniture.map(({ type }) => type);

    expect(types.filter((type) => type === 'window')).toHaveLength(3);
    expect(types).toContain('neonSign');
    expect(types).toContain('painting');
  });

  it('keeps empty walls empty', () => {
    restoreGame({ ...saveData, decor: [] });
    restoreGame(createSaveData());

    expect(room.furniture.map(({ type }) => type)).toEqual(['lamp']);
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
