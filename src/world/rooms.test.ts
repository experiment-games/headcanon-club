import { beforeEach, describe, expect, it } from 'vitest';
import { customers } from '../jobs/customers';
import { JOBS } from '../jobs/jobList';
import { startJob, updateJob } from '../jobs/runJob';
import { work } from '../jobs/workState';
import { mika, player, sitOn, updateCharacter } from './characters';
import { addFurniture, furnishLobby } from './room';
import { createOwnRoom, getRoomName, goToRoom, isOwnRoom, listRooms } from './rooms';
import { ROOM_SHAPES } from './roomShapes';
import { lobby, ownRooms, room, tileMaps } from './state';

beforeEach(() => {
  goToRoom(lobby);
  ownRooms.length = 0;
  furnishLobby();
});

describe('going to another room', () => {
  it('takes only the player along, to the door', () => {
    const newRoom = createOwnRoom(ROOM_SHAPES.zigzag);
    goToRoom(newRoom);

    expect(room).toBe(newRoom);
    expect(room.characters).toEqual([player]);
    expect(player).toMatchObject(ROOM_SHAPES.zigzag.door);
    expect(lobby.characters).toContain(mika);
    expect(lobby.characters).not.toContain(player);
    expect(tileMaps.solid).toHaveLength(ROOM_SHAPES.zigzag.depth);
  });

  it('keeps the furniture of every room', () => {
    const lobbyFurniture = [...lobby.furniture];
    const newRoom = createOwnRoom(ROOM_SHAPES.small);
    goToRoom(newRoom);
    const chair = addFurniture('chair', 2, 2);
    goToRoom(lobby);

    expect(lobby.furniture).toEqual(lobbyFurniture);
    expect(newRoom.furniture).toEqual([chair]);
  });

  it('gives up the seat that the player has or is heading for', () => {
    const stool = room.furniture.find(({ type }) => type === 'stool')!;
    sitOn(player, stool);
    expect(stool.occupants).toEqual([player]);
    goToRoom(createOwnRoom(ROOM_SHAPES.small));

    expect(stool.occupants).toEqual([null]);
    expect(player).toMatchObject({ seat: null, goal: null, path: [], nextTile: null });
  });

  it('stops the work, without leaving customers or claimed seats behind', () => {
    startJob(JOBS[0]);

    for (let i = 0; i < 40; i++) {
      updateJob(0.05);
    }

    expect(customers.length).toBeGreaterThan(0);
    goToRoom(createOwnRoom(ROOM_SHAPES.small));

    expect(work.job).toBeNull();
    expect(customers).toEqual([]);
    expect(lobby.characters.some(({ role }) => role === 'customer')).toBe(false);
    expect(lobby.furniture.flatMap(({ occupants }) => occupants).some((occupant) => occupant?.role)).toBe(false);
  });
});

describe('own rooms', () => {
  it('can be changed, but the lobby can not', () => {
    const newRoom = createOwnRoom(ROOM_SHAPES.long);

    expect(listRooms().map(isOwnRoom)).toEqual([false, true]);
    expect([getRoomName(lobby), getRoomName(newRoom)]).toEqual(['The Lobby', 'My room 1']);
  });

  it.each(Object.values(ROOM_SHAPES))('have space for every job in the shape $name', (shape) => {
    for (const job of JOBS) {
      goToRoom(createOwnRoom(shape));
      startJob(job);

      for (let i = 0; i < 2000 && !customers.some(({ status }) => status === 'waiting'); i++) {
        updateJob(0.05);
        [...room.characters].forEach((character) => updateCharacter(character, 0.05));
      }

      expect(customers.some(({ status }) => status === 'waiting')).toBe(true);

      for (const { stationType } of job.products) {
        expect(room.furniture.some(({ type }) => type === stationType)).toBe(true);
      }
    }
  });
});
