import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import type { Furniture, Room } from '../types';
import { placeAt, player, stepInto, updateCharacter } from './characters';
import { findPath } from './pathfinding';
import { furnishPublicRooms } from './publicRooms';
import { addFurniture, removeFurniture } from './room';
import { createOwnRoom, goToRoom } from './rooms';
import { ROOM_SHAPES } from './roomShapes';
import { grounds, ownRooms, room, sportsGrounds } from './state';
import { findTeleporterExit, getNewState, getTeleporterFront } from './teleporters';

let firstRoom: Room;
let secondRoom: Room;

/** Places a teleporter in the current room, like a player does. */
function placeTeleporter(x: number, y: number, rotation = 0, type = 'teleporter'): Furniture {
  return addFurniture(type, x, y, rotation, getNewState(CATALOGUE[type]));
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

    expect(findTeleporterExit(teleporters[0])).toEqual({ room, furniture: teleporters[1] });
    expect(findTeleporterExit(teleporters[1])).toEqual({ room, furniture: teleporters[0] });
  });

  it('can lead to another room of the player', () => {
    const teleporter = placeTeleporter(2, 2);
    goToRoom(secondRoom);
    const otherTeleporter = placeTeleporter(4, 4);

    expect(findTeleporterExit(otherTeleporter)).toEqual({ room: firstRoom, furniture: teleporter });
    goToRoom(firstRoom);
    expect(findTeleporterExit(teleporter)).toEqual({ room: secondRoom, furniture: otherTeleporter });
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
      placeTeleporter(1 + (i % 3) * 2, Math.floor(i / 3)),
    );

    expect(teleporters.map(findTeleporterExit)).not.toContain(null);
  });

  it('can lead to another kind of teleporter', () => {
    const booth = placeTeleporter(2, 2, 0, 'phoneBooth');
    const tube = placeTeleporter(4, 4, 0, 'travelTube');

    expect(findTeleporterExit(booth)?.furniture).toBe(tube);
  });

  it('skips one with something in front of it', () => {
    const teleporter = placeTeleporter(2, 2);
    placeTeleporter(4, 5);
    addFurniture('rug', 5, 4);
    expect(findTeleporterExit(teleporter)).not.toBeNull();

    addFurniture('chair', 5, 5);
    expect(findTeleporterExit(teleporter)).toBeNull();
  });

  it('skips one that faces a wall', () => {
    const teleporter = placeTeleporter(2, 2);
    placeTeleporter(0, 5, 2);

    expect(findTeleporterExit(teleporter)).toBeNull();
  });

  it.each([0, 1, 2, 3])('is left by its front with rotation %i', (rotation) => {
    const teleporter = placeTeleporter(3, 3, rotation);
    const front = getTeleporterFront(teleporter);

    for (const target of [
      { x: 0, y: 3 },
      { x: 6, y: 3 },
      { x: 3, y: 0 },
      { x: 3, y: 6 },
    ]) {
      expect(findPath(teleporter, target)?.[0]).toEqual(front);
      expect(findPath(teleporter, target)?.at(-1)).toEqual(target);
    }
  });

  it('can be left by another side if something is in front of it', () => {
    const teleporter = placeTeleporter(3, 3);
    addFurniture('chair', 4, 3);

    expect(findPath(teleporter, { x: 0, y: 3 })?.at(-1)).toEqual({ x: 0, y: 3 });
  });

  it('can be stepped into from its front, but nobody walks through it', () => {
    const teleporter = placeTeleporter(3, 3);
    let hasArrived = false;
    placeAt(player, getTeleporterFront(teleporter));

    stepInto(player, teleporter, () => {
      hasArrived = true;
    });

    for (let i = 0; i < 20; i++) {
      updateCharacter(player, 0.05);
    }

    expect(hasArrived).toBe(true);
    expect(player).toMatchObject({ x: 3, y: 3, nextTile: null });
    expect(findPath({ x: 2, y: 3 }, { x: 4, y: 3 })).not.toContainEqual({ x: 3, y: 3 });
  });

  it('never connects a room of the player with a public room', () => {
    const teleporter = placeTeleporter(2, 2);

    expect(findTeleporterExit(teleporter)).toBeNull();
    goToRoom(sportsGrounds);
    const publicTeleporters = room.furniture.filter(({ type }) => type === 'travelTube');

    expect(publicTeleporters.map((piece) => findTeleporterExit(piece)?.room)).toEqual([sportsGrounds, sportsGrounds]);
  });
});
