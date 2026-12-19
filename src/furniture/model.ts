import { createSculptor, type Model } from '../drawing/solids';
import type { FurnitureDefinition, SolidDefinition, SurroundingPart } from './definition';

/** The layers of the model are indexes in this list. */
export const PARTS: (SurroundingPart | undefined)[] = [undefined, 'back', 'left', 'right', 'front', 'top'];

export function buildModel(definition: SolidDefinition, variant: number, frame: number): Model {
  const { model, sculptor } = createSculptor();

  const shapes = {
    ...sculptor,
    startShape: (part?: SurroundingPart) => sculptor.startShape(PARTS.indexOf(part)),
  };
  definition.build(shapes, variant, frame);

  return model;
}

const heights = new Map<string, number>();

/** How high an item reaches above the floor, in pixels. */
export function getModelHeight(definition: FurnitureDefinition): number {
  if (definition.isFlat || definition.isOnWall) {
    return 0;
  }

  let height = heights.get(definition.id);

  if (height === undefined) {
    const { solids, glasses, hulls } = buildModel(definition, 0, 0);
    height = 0;

    for (const { maxZ } of [...solids, ...glasses]) {
      height = Math.max(height, maxZ);
    }

    for (const { z } of hulls.flatMap(({ panels }) => panels.flatMap(({ corners }) => corners))) {
      height = Math.max(height, z);
    }

    heights.set(definition.id, height);
  }

  return height;
}
