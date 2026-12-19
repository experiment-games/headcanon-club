import { describe, expect, it } from 'vitest';
import { GROUNDS_SHAPE } from '../world/outdoorShapes';
import { switchRoom } from '../world/room';
import { hasTile, ROOM_SHAPES } from '../world/roomShapes';
import { createRoom } from '../world/state';
import { getTileAt, toScreen } from './view';

describe.each([ROOM_SHAPES.big, ROOM_SHAPES.stage, ROOM_SHAPES.sunken, ROOM_SHAPES.terraces, GROUNDS_SHAPE])(
  'the shape $name',
  (shape) => {
    it('has every tile where it is drawn', () => {
      switchRoom(createRoom(shape));

      for (let y = 0; y < shape.depth; y++) {
        for (let x = 0; x < shape.width; x++) {
          for (const [acrossX, acrossY] of [
            [0.5, 0.5],
            [0.1, 0.1],
            [0.9, 0.1],
            [0.1, 0.9],
            [0.9, 0.9],
          ]) {
            if (hasTile(shape, x, y)) {
              expect(getTileAt(...toScreen(x + acrossX, y + acrossY))).toEqual({ x, y });
            }
          }
        }
      }
    });
  },
);

it('counts the side of a higher floor as that floor', () => {
  switchRoom(createRoom(ROOM_SHAPES.stage));
  const [x, y] = toScreen(5.5, 2.99);

  expect(getTileAt(x, y + 8)).toEqual({ x: 5, y: 2 });
});
