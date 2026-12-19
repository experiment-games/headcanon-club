import { createFloorSurface } from '../drawing/floors';
import { projectPoint } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import type { Surroundings } from '../furniture/definition';
import { getFootprint } from '../furniture/geometry';
import { getVariant } from '../furniture/states';
import type { Context2D, Furniture, Vector } from '../types';

/** Larger items go underneath smaller ones. */
function compareFlatFurniture(first: Furniture, second: Furniture): number {
  return CATALOGUE[second.type].width - CATALOGUE[first.type].width || first.x + first.y - second.x - second.y;
}

/** Draws the furniture that lies on the floor, and skips everything else. */
export function drawFlatFurniture(
  context: Context2D,
  origin: Vector,
  furniture: Furniture[],
  surroundings: Surroundings,
): void {
  const flatFurniture = furniture.filter(({ type }) => CATALOGUE[type].isFlat).sort(compareFlatFurniture);

  for (const { type, x, y, rotation, state } of flatFurniture) {
    const definition = CATALOGUE[type];

    if (definition.isFlat) {
      const footprint = getFootprint(definition, rotation);
      const floor = createFloorSurface(context, projectPoint(origin, x, y), footprint, { x, y });
      definition.draw(floor, surroundings, getVariant(definition, state, surroundings));
    }
  }
}
