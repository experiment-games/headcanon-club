import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { customers } from '../play/jobs/customers';
import { JOB_DEFINITIONS, JOBS } from '../play/jobs/jobList';
import { getStationTypes } from '../play/jobs/stations';
import { play } from '../play/playState';
import { startActivity } from '../play/runActivity';
import { runFor, runUntil } from '../play/simulate';
import { mika, player, sitOn } from './characters';
import { furnishPublicRooms, PUBLIC_ROOMS } from './publicRooms';
import { addFurniture, canPlace, rebuildTileMaps } from './room';
import { getRoomName, MAXIMUM_ROOM_NAME_LENGTH, renameRoom } from './roomNames';
import { createOwnRoom, goToRoom, isOwnRoom, listRooms } from './rooms';
import { ROOM_SHAPES } from './roomShapes';
import { clubhouse, ownRooms, room, tileMaps } from './state';

beforeEach(() => {
  goToRoom(clubhouse);
  ownRooms.length = 0;
  furnishPublicRooms();
});

describe('going to another room', () => {
  it('takes only the player along, to the door', () => {
    const newRoom = createOwnRoom(ROOM_SHAPES.zigzag);
    goToRoom(newRoom);

    expect(room).toBe(newRoom);
    expect(room.characters).toEqual([player]);
    expect(player).toMatchObject(ROOM_SHAPES.zigzag.door);
    expect(clubhouse.characters).toContain(mika);
    expect(clubhouse.characters).not.toContain(player);
    expect(tileMaps.solid).toHaveLength(ROOM_SHAPES.zigzag.depth);
  });

  it('keeps the furniture of every room', () => {
    const clubhouseFurniture = [...clubhouse.furniture];
    const newRoom = createOwnRoom(ROOM_SHAPES.small);
    goToRoom(newRoom);
    const chair = addFurniture('chair', 2, 2);
    goToRoom(clubhouse);

    expect(clubhouse.furniture).toEqual(clubhouseFurniture);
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
    startActivity(JOBS[0]);
    runFor(2);

    expect(customers.length).toBeGreaterThan(0);
    goToRoom(createOwnRoom(ROOM_SHAPES.small));

    expect(play.activity).toBeNull();
    expect(customers).toEqual([]);
    expect(clubhouse.characters.some(({ role }) => role === 'customer')).toBe(false);
    expect(clubhouse.furniture.flatMap(({ occupants }) => occupants).some((occupant) => occupant?.role)).toBe(false);
  });
});

describe('own rooms', () => {
  it('can be changed, but public rooms can not', () => {
    const newRoom = createOwnRoom(ROOM_SHAPES.long);

    expect(listRooms().map(isOwnRoom)).toEqual([...PUBLIC_ROOMS.map(() => false), true]);
    expect([getRoomName(clubhouse), getRoomName(newRoom)]).toEqual(['The Clubhouse', 'My room 1']);
  });

  it('can get a name, and have a number without one', () => {
    const [firstRoom, secondRoom] = [createOwnRoom(ROOM_SHAPES.small), createOwnRoom(ROOM_SHAPES.small)];
    renameRoom(firstRoom, '  The   den ');
    expect([firstRoom, secondRoom].map(getRoomName)).toEqual(['The den', 'My room 2']);

    renameRoom(firstRoom, '   ');
    expect(getRoomName(firstRoom)).toBe('My room 1');
  });

  it('never have a name that is too long for their card', () => {
    const newRoom = createOwnRoom(ROOM_SHAPES.small);
    renameRoom(newRoom, 'den '.repeat(20));

    expect(getRoomName(newRoom).length).toBeLessThanOrEqual(MAXIMUM_ROOM_NAME_LENGTH);
  });

  it.each(Object.values(ROOM_SHAPES))('have space for every job in the shape $name', (shape) => {
    for (const [i, job] of JOB_DEFINITIONS.entries()) {
      goToRoom(createOwnRoom(shape));
      startActivity(JOBS[i]);

      expect(runUntil(() => customers.some(({ status }) => status === 'waiting'))).toBe(true);

      for (const stationType of getStationTypes(job)) {
        expect(room.furniture.some(({ type }) => type === stationType)).toBe(true);
      }
    }
  });
});

describe.each(PUBLIC_ROOMS)('$name', (publicRoom) => {
  beforeEach(() => goToRoom(publicRoom.room));

  it('has furniture that fits without overlapping, also with the bots inside', () => {
    for (const { type, x, y, rotation } of [...room.furniture]) {
      const piece = room.furniture.shift()!;
      rebuildTileMaps();
      expect(canPlace(CATALOGUE[type], x, y, rotation), `${type} at ${x},${y}`).toBe(true);
      room.furniture.push(piece);
    }
  });

  it('has bots to meet', () => {
    expect(room.characters.filter(({ isPlayer, kind }) => !isPlayer && kind === 'avatar').length).toBeGreaterThan(1);
  });
});
