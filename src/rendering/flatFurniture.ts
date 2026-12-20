import { createFloorSurface } from '../drawing/floors';
import { projectPoint } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import type { FlatDefinition, Surroundings } from '../furniture/definition';
import { getFootprint } from '../furniture/geometry';
import { getVariant } from '../furniture/states';
import type { Context2D, Furniture, RoomShape, Vector } from '../types';
import { getFloorHeight } from '../world/roomShapes';
import { room } from '../world/state';
import { createStillLayer } from './stillLayer';
import { getSurroundings } from './surroundings';
import { isAreaInView, view } from './view';

interface FlatPiece {
  definition: FlatDefinition;
  piece: Furniture;
}

/** The furniture that lies on the floor. Larger items go underneath smaller ones. */
function listFlatPieces(furniture: Furniture[]): FlatPiece[] {
  const flatPieces = furniture.flatMap((piece): FlatPiece[] => {
    const definition = CATALOGUE[piece.type];

    return definition.isFlat ? [{ definition, piece }] : [];
  });

  return flatPieces.sort(
    (first, second) =>
      second.definition.width - first.definition.width ||
      first.piece.x + first.piece.y - second.piece.x - second.piece.y,
  );
}

function drawWith(
  draw: FlatDefinition['draw'] | undefined,
  context: Context2D,
  origin: Vector,
  shape: RoomShape,
  { definition, piece: { x, y, rotation, state } }: FlatPiece,
  surroundings: Surroundings,
): void {
  if (draw) {
    const corner = projectPoint(origin, x, y, getFloorHeight(shape, x, y));
    const floor = createFloorSurface(context, corner, getFootprint(definition, rotation), { x, y });
    draw(floor, surroundings, getVariant(definition, state, surroundings));
  }
}

const stillLayer = createStillLayer((context, origin) => {
  const surroundings = getSurroundings();

  for (const flatPiece of listFlatPieces(room.furniture)) {
    drawWith(flatPiece.definition.draw, context, origin, room.shape, flatPiece, surroundings);
  }
});

/** Everything that decides what the still layer looks like. */
function getStillKey(surroundings: Surroundings): string {
  const { musicOn, isDark, hasSnow } = surroundings;
  const pieces = room.furniture
    .filter(({ type }) => CATALOGUE[type].isFlat)
    .map(({ type, x, y, rotation, state }) =>
      [type, x, y, rotation, getVariant(CATALOGUE[type], state, surroundings)].join(),
    );

  return pieces.length ? [musicOn, isDark, hasSnow, ...pieces].join('|') : '';
}

/** Gets the furniture on the floor of the current room ready, so that its first frame doesn't have to. */
export function prepareFlatFurniture(): void {
  stillLayer.prepare(getStillKey(getSurroundings()));
}

/** Draws everything that lies on the floor of the current room. */
export function drawFlatFurniture(context: Context2D): void {
  const surroundings = getSurroundings();
  stillLayer.draw(context, getStillKey(surroundings));

  const movingFurniture = room.furniture.filter(({ type, x, y, rotation }) => {
    const definition = CATALOGUE[type];

    return definition.isFlat && definition.drawMoving && isAreaInView({ x, y }, getFootprint(definition, rotation));
  });

  for (const flatPiece of listFlatPieces(movingFurniture)) {
    const origin: Vector = [view.originX, view.originY];
    drawWith(flatPiece.definition.drawMoving, context, origin, room.shape, flatPiece, surroundings);
  }
}

/** Draws everything that lies on the floor of any room, for a picture of it. */
export function drawPicturedFlatFurniture(
  context: Context2D,
  origin: Vector,
  shape: RoomShape,
  furniture: Furniture[],
  surroundings: Surroundings,
): void {
  for (const flatPiece of listFlatPieces(furniture)) {
    drawWith(flatPiece.definition.draw, context, origin, shape, flatPiece, surroundings);
    drawWith(flatPiece.definition.drawMoving, context, origin, shape, flatPiece, surroundings);
  }
}
