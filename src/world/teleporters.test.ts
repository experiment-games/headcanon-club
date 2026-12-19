import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import type { Furniture, Room } from '../types';
import { furnishPublicRooms } from './publicRooms';
import { addFurniture, removeFurniture } from './room';
import { createOwnRoom, goToRoom } from './rooms';
import { ROOM_SHAPES } from './roomShapes';
import { grounds, ownRooms, room, sportsGrounds } from './state';
import { findTeleporterExit, getNewState } from './teleporters';

let firstRoom: Room;
let secondRoom: Room;

/** Places a teleporter in the current room, like a player does. */
function placeTeleporter(x: number, y: number): Furniture {
  return addFurniture('teleporter', x, y, 0, getNewState(CATALOGUE.teleporter));
}

beforeEach(() => {
  goToRoom(grounds);
  ownRooms.length = 0;
  furnishPublicRooms();
  firstRoom = createOwnRoom(ROOM_SHAPES.small);
  secondRoom = createOwnRoom(ROOM_SHAPES.small);
  goToRoom(firstRoom);
});

describe('a teleporter', () => {
  it('leads nowhere on its own', () => {
    expect(findTeleporterExit(placeTeleporter(2, 2))).toBeNull();
  });

  it('is connected to the one that is placed after it, in both directions', () => {
    const teleporters = [placeTeleporter(2, 2), placeTeleporter(5, 5)];

    expect(findTeleporterExit(teleporters[0])).toEqual({ room, tile: { x: 5, y: 5 } });
    expect(findTeleporterExit(teleporters[1])).toEqual({ room, tile: { x: 2, y: 2 } });
  });

  it('can lead to another room of the player', () => {
    const teleporter = placeTeleporter(2, 2);
    goToRoom(secondRoom);
    const otherTeleporter = placeTeleporter(4, 4);

    expect(findTeleporterExit(otherTeleporter)).toEqual({ room: firstRoom, tile: { x: 2, y: 2 } });
    goToRoom(firstRoom);
    expect(findTeleporterExit(teleporter)).toEqual({ room: secondRoom, tile: { x: 4, y: 4 } });
  });

  it('gets another colour for every pair', () => {
    const states = [1, 2, 3, 4].map((x) => placeTeleporter(x, 2).state);

    expect(states).toEqual([0, 0, 1, 1]);
  });

  it('completes the pair of one that lost its partner', () => {
    const teleporters = [1, 2, 3, 4].map((x) => placeTeleporter(x, 2));
    removeFurniture(teleporters[0]);

    expect(placeTeleporter(5, 5).state).toBe(teleporters[1].state);
  });

  it('always leads somewhere, also when every colour has a pair', () => {
    const count = CATALOGUE.teleporter.stateCount! * 2 + 3;
    const teleporters = Array.from({ length: count }, (_value, i) =>
      placeTeleporter(1 + (i % 5), 1 + Math.floor(i / 5)),
    );

    expect(teleporters.map(findTeleporterExit)).not.toContain(null);
  });

  it('skips one with something on top of it', () => {
    const teleporter = placeTeleporter(2, 2);
    placeTeleporter(5, 5);
    addFurniture('chair', 5, 5);

    expect(findTeleporterExit(teleporter)).toBeNull();
  });

  it('never connects a room of the player with a public room', () => {
    const teleporter = placeTeleporter(2, 2);

    expect(findTeleporterExit(teleporter)).toBeNull();
    goToRoom(sportsGrounds);
    const publicTeleporters = room.furniture.filter(({ type }) => type === 'teleporter');

    expect(publicTeleporters.map((piece) => findTeleporterExit(piece)?.room)).toEqual([sportsGrounds, sportsGrounds]);
  });
});
