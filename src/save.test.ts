import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAXIMUM_NAME_LENGTH } from './chat/names';
import { wear } from './clothing/wardrobe';
import {
  createCopy,
  createSaveData,
  putBackCopy,
  readCopy,
  readSavedGame,
  restoreGame,
  saveGame,
  type SaveData,
} from './save';
import { player } from './world/characters';
import { grounds, gym, ownRooms, room } from './world/state';

const saveData: SaveData = {
  version: 1,
  name: 'Zoë 2',
  look: {
    body: 3,
    skin: '#c98d63',
    hair: '#f4d35e',
    style: 1,
    clothes: wear({ hoodie: '#4fd1b8', shorts: '#2f376b', boots: '#6b4a2f', cape: '#ee5a5a' }),
  },
  rooms: [
    {
      name: 'The den',
      shape: 'small',
      floor: 2,
      wall: 1,
      furniture: [
        { type: 'lamp', x: 2, y: 1, rotation: 0, state: 0 },
        { type: 'painting', x: 2.5, y: 0, rotation: 1, state: 0 },
        { type: 'lever', x: 4, y: 3, rotation: 0, state: 1 },
      ],
      wires: [[2, 0]],
    },
    {
      name: '',
      shape: 'zigzag',
      floor: 0,
      wall: 3,
      furniture: [{ type: 'chair', x: 11, y: 0, rotation: 2, state: 0 }],
      wires: [],
    },
  ],
  currentRoom: 1,
  play: {
    done: { cafe: 3 },
    rows: { 'hurdles.easy': { current: 1, best: 2 } },
    collecting: { rooftopRun: { goal: 'visor', done: 1 } },
    song: { drums: 1, bass: 2, chords: 0, tune: 4 },
    quests: { dustyParty: 2 },
  },
  wallet: { coins: 4, unlocked: ['beanbag', 'cape'] },
};

describe('restoreGame', () => {
  it('restores what was saved', () => {
    restoreGame(saveData);

    expect(createSaveData()).toMatchObject(saveData);
  });

  it('puts the player in the room where they were', () => {
    restoreGame(saveData);

    expect(room).toBe(ownRooms[1]);
    expect(room.characters).toEqual([player]);
  });

  it('remembers a public room by its id', () => {
    restoreGame({ ...saveData, currentRoom: 'gym' });

    expect(room).toBe(gym);
    expect(createSaveData().currentRoom).toBe('gym');
  });

  it.each(['volcano', 7])('starts on the grounds when the current room is %s', (currentRoom) => {
    restoreGame({ ...saveData, currentRoom });

    expect(room).toBe(grounds);
    expect(ownRooms).toHaveLength(2);
    expect(room.characters.filter((character) => character === player)).toHaveLength(1);
  });

  it('starts on the furnished grounds without a save', () => {
    restoreGame(null);

    expect(room).toBe(grounds);
    expect(ownRooms).toEqual([]);
    expect(room.furniture.length).toBeGreaterThan(20);
  });

  it('never saves the furniture of public rooms', () => {
    restoreGame(null);

    expect(createSaveData()).toMatchObject({ rooms: [], currentRoom: 'grounds' });
  });

  it('skips furniture that does not exist or does not fit', () => {
    const [firstRoom] = saveData.rooms;
    const [lamp] = firstRoom.furniture;
    const furniture = [lamp, lamp, { ...lamp, x: 99 }, { ...lamp, type: 'throne' }];
    restoreGame({ ...saveData, rooms: [{ ...firstRoom, furniture }] });

    expect(ownRooms[0].furniture).toHaveLength(1);
  });

  it('never brings scenery into a room of the player', () => {
    const [firstRoom] = saveData.rooms;
    const furniture = [{ type: 'hedge', x: 3, y: 3, rotation: 0, state: 0 }];
    restoreGame({ ...saveData, rooms: [{ ...firstRoom, furniture }] });

    expect(ownRooms[0].furniture).toEqual([]);
  });

  it.each([2, -1, 0.5, undefined])('replaces the unknown state %s of a piece', (state) => {
    const [firstRoom] = saveData.rooms;
    const lamp = { ...firstRoom.furniture[0], state: state as number };
    restoreGame({ ...saveData, rooms: [{ ...firstRoom, furniture: [lamp] }] });

    expect(ownRooms[0].furniture[0].state).toBe(1);
  });

  it.each([
    { version: undefined },
    { name: undefined },
    { rooms: undefined },
    { look: undefined },
    { look: { ...saveData.look, clothes: undefined } },
    { look: { ...saveData.look, body: undefined } },
    { look: { ...saveData.look, body: 9 } },
    { play: undefined },
    { wallet: undefined },
    { rooms: [null] },
    { rooms: [{ ...saveData.rooms[0], name: undefined }] },
    { rooms: [{ ...saveData.rooms[0], shape: 'castle' }] },
    { rooms: [{ ...saveData.rooms[0], furniture: [null] }] },
  ])('does not use a save with %j', (change) => {
    restoreGame({ ...saveData, ...change } as never);

    expect(room).toBe(grounds);
    expect(ownRooms).toEqual([]);
  });

  it('takes off clothes that are still locked', () => {
    restoreGame({ ...saveData, wallet: { coins: 4, unlocked: [] } });

    expect(player.look.clothes.extra).toBeUndefined();
    expect(player.look.clothes.top).toEqual(saveData.look.clothes.top);
  });

  it.each([{ skin: 'url(x)' }, { hair: undefined }, { style: 99 }, { style: -1 }, { style: 0.5 }])(
    'keeps what the player has instead of the unknown look %j',
    (change) => {
      restoreGame(saveData);
      restoreGame({ ...saveData, look: { ...saveData.look, ...change } as never });

      expect(player.look).toMatchObject(saveData.look);
    },
  );

  it.each([-1, 99, 0.5, 'red', undefined])('has ordinary walls and floors instead of number %s', (number) => {
    const [firstRoom] = saveData.rooms;
    restoreGame({ ...saveData, rooms: [{ ...firstRoom, floor: number, wall: number } as never] });

    expect([ownRooms[0].floor, ownRooms[0].wall]).toEqual([0, 0]);
  });

  it('makes a name fit that is too long', () => {
    restoreGame({ ...saveData, name: 'a'.repeat(999) });

    expect(player.name).toHaveLength(MAXIMUM_NAME_LENGTH);
  });

  it('keeps the look of someone who has no name yet', () => {
    restoreGame({ ...saveData, name: '' });

    expect(player.name).toBe('');
    expect(player.look).toEqual(saveData.look);
  });
});

describe('a save that the game cannot read', () => {
  const SAVE_KEY = 'headcanon-club.room.v1';
  const DAMAGED = JSON.stringify(saveData).slice(0, -40);
  const INCOMPLETE = JSON.stringify({ ...saveData, wallet: undefined });
  let items: Map<string, string>;

  const listRefused = () => [...items].filter(([key]) => key.includes('refused')).map(([, text]) => text);

  const openGame = () => restoreGame(readSavedGame());

  beforeEach(() => {
    items = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it.each([DAMAGED, INCOMPLETE])('is still there after the player started over: %s', (text) => {
    items.set(SAVE_KEY, text);
    openGame();
    saveGame();

    expect(ownRooms).toEqual([]);
    expect(items.get(SAVE_KEY)).not.toBe(text);
    expect(listRefused()).toEqual([text]);
  });

  it('is kept once, and stays in its place until the player starts over', () => {
    items.set(SAVE_KEY, DAMAGED);
    openGame();
    openGame();

    expect(items.get(SAVE_KEY)).toBe(DAMAGED);
    expect(listRefused()).toEqual([DAMAGED]);
  });

  it('never takes the place of one that was kept before', () => {
    for (const text of [DAMAGED, INCOMPLETE]) {
      items.set(SAVE_KEY, text);
      openGame();
    }

    expect(listRefused()).toEqual([DAMAGED, INCOMPLETE]);
  });

  it('is only kept if there is something wrong with it', () => {
    openGame();
    items.set(SAVE_KEY, JSON.stringify(saveData));
    openGame();

    expect(createSaveData()).toMatchObject(saveData);
    expect(listRefused()).toEqual([]);
  });
});

describe('a copy of the game', () => {
  let isFull = false;

  beforeEach(() => {
    const items = new Map<string, string>();
    isFull = false;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem(key: string, value: string) {
        if (isFull) {
          throw new Error('full');
        }

        items.set(key, value);
      },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('brings everything back', () => {
    restoreGame(saveData);
    const copy = createCopy();
    restoreGame(null);

    expect(putBackCopy(readCopy(copy)!)).toBe(true);
    expect(createSaveData()).toMatchObject(saveData);
    expect(readSavedGame()).toMatchObject(saveData);
  });

  it.each(['', 'null', '5', '[]', '{}', 'a photo', '{"version":1}', JSON.stringify(saveData).slice(0, -40)])(
    'is not made of "%s"',
    (text) => {
      expect(readCopy(text)).toBeNull();
    },
  );

  it.each([
    { furniture: [{ type: 'lamp', x: 'left', y: {}, rotation: null, state: 0 }] },
    { furniture: [{ type: 'constructor', x: 1, y: 1, rotation: 0, state: 0 }] },
    { wires: [[0, 'lamp']] },
  ])('never leaves the game broken, also with %j', (change) => {
    const [firstRoom] = saveData.rooms;
    restoreGame({ ...saveData, currentRoom: 'gym' });
    const before = createSaveData();
    const copy = { ...saveData, rooms: [{ ...firstRoom, ...change }] };
    const isPutBack = putBackCopy(readCopy(JSON.stringify(copy))!);

    if (!isPutBack) {
      expect(createSaveData()).toEqual(before);
    }

    const saved = createSaveData();
    restoreGame(saved);
    expect(createSaveData()).toEqual(saved);
  });

  it('changes nothing when the browser has no space for it', () => {
    restoreGame(null);
    const before = createSaveData();
    isFull = true;

    expect(putBackCopy(saveData)).toBe(false);
    expect(createSaveData()).toEqual(before);
  });
});
