import type { Room } from '../types';
import { createEmptyRoomImage } from './background';
import { drawPicturedSolidFurniture } from './drawList';
import { drawPicturedFlatFurniture } from './flatFurniture';
import { getPictureWallSurroundings, PICTURE_SURROUNDINGS } from './surroundings';
import { drawPicturedWallFurniture } from './wallFurniture';

/** Draws a picture of a room with its furniture, but without anyone in it. */
export function createRoomPicture(room: Room): HTMLCanvasElement {
  const { canvas, context, origin } = createEmptyRoomImage(room);
  drawPicturedWallFurniture(context, origin, room, getPictureWallSurroundings(room.wall), PICTURE_SURROUNDINGS);
  drawPicturedFlatFurniture(context, origin, room.shape, room.furniture, PICTURE_SURROUNDINGS);
  drawPicturedSolidFurniture(context, origin, room.shape, room.furniture, PICTURE_SURROUNDINGS);

  return canvas;
}
