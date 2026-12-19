import { createFloorSurface } from '../drawing/floors';
import { projectPoint } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import type { Surroundings } from '../furniture/definition';
import { getFootprint } from '../furniture/geometry';
import { getVariant } from '../furniture/states';
import type { Context2D, Furniture, RoomShape, Vector } from '../types';
import { getFloorHeight } from '../world/roomShapes';

/** Larger items go underneath smaller ones. */
function compareFlatFurniture(first: Furniture, second: Furniture): number {
  return CATALOGUE[second.type].width - CATALOGUE[first.type].width || first.x + first.y - second.x - second.y;
}

/** Draws the furniture that lies on the floor, and skips everything else. */
export function drawFlatFurniture(
  context: Context2D,
  origin: Vector,
  shape: RoomShape,
  furniture: Furniture[],
  surroundings: Surroundings,
): void {
  const flatFurniture = furniture.filter(({ type }) => CATALOGUE[type].isFlat).sort(compareFlatFurniture);

  for (const { type, x, y, rotation, state } of flatFurniture) {
    const definition = CATALOGUE[type];

    if (definition.isFlat) {
      const footprint = getFootprint(definition, rotation);
      const corner = projectPoint(origin, x, y, getFloorHeight(shape, x, y));
      const floor = createFloorSurface(context, corner, footprint, { x, y });
      definition.draw(floor, surroundings, getVariant(definition, state, surroundings));
    }
  }
}
