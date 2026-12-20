import { describe, expect, it } from 'vitest';
import { isValidName } from './chat/names';
import { wear } from './clothing/wardrobe';
import { createSaveData, restoreGame, type SaveData } from './save';
import { player } from './world/characters';
import { grounds, gym, ownRooms, room } from './world/state';

const saveData: SaveData = {
  version: 1,
  name: 'Sleepy Otter',
  look: {
    body: 3,
    skin: '#c98d63',
    hair: '#f4d35e',
    style: 1,
    clothes: wear({ hoodie: '#4fd1b8', shorts: '#2f376b', boots: '#6b4a2f', cape: '#ee5a5a' }),
  },
  rooms: [
    {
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
    { rooms: undefined },
    { look: undefined },
    { look: { ...saveData.look, clothes: undefined } },
    { look: { ...saveData.look, body: undefined } },
    { look: { ...saveData.look, body: 9 } },
    { play: undefined },
    { wallet: undefined },
    { rooms: [null] },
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
