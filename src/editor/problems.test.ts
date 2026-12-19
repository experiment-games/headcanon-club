import { expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import { furnishPublicRooms, PUBLIC_ROOMS } from '../world/publicRooms';
import { addFurniture } from '../world/room';
import { goToRoom } from '../world/rooms';
import { createShape } from '../world/roomShapes';
import { getPlaceData } from '../world/places';
import { room } from '../world/state';
import { findTerrainProblem } from './terrain';
import { listProblems } from './problems';

it.each(PUBLIC_ROOMS)('finds nothing wrong with $name', ({ id, room: publicRoom }) => {
  furnishPublicRooms();
  goToRoom(publicRoom);

  expect(listProblems(getPlaceData(id))).toEqual([]);
  expect(findTerrainProblem(room.shape)).toBeNull();
});

it('finds what blocks the place from where something is used', () => {
  furnishPublicRooms();
  const { id, room: castle } = PUBLIC_ROOMS.find((publicRoom) => publicRoom.id === 'castle')!;
  goToRoom(castle);
  const shed = room.furniture.find(({ type }) => type === 'broomShed')!;
  const [tile] = getCoveredTiles(CATALOGUE.broomShed, shed.x, shed.y, shed.rotation, [CATALOGUE.broomShed.useTile!]);
  addFurniture('boulder', tile.x, tile.y);

  expect(listProblems(getPlaceData(id))).toContainEqual({ text: expect.stringContaining('can only be used'), tile });
});

it('finds what stands in the way, and what has no floor', () => {
  furnishPublicRooms();
  const { id, room: gym } = PUBLIC_ROOMS.find((publicRoom) => publicRoom.id === 'gym')!;
  goToRoom(gym);
  const { door } = room.shape;
  addFurniture('plant', door.x, door.y);

  expect(listProblems(getPlaceData(id)).map(({ text }) => text)).toContain('Something stands in front of the door');

  const { shape } = room;
  room.shape = createShape(id, { ...getPlaceData(id), tiles: shape.tiles.map((row) => row.replace(/#$/, '.')) });
  addFurniture('plant', shape.width - 1, 5);

  expect(listProblems(getPlaceData(id)).map(({ text }) => text)).toContain(`${CATALOGUE.plant.name} doesn't fit here`);
  room.shape = shape;
});
