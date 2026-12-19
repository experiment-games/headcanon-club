import type { Vector } from '../types';
import type { SolidDefinition } from './definition';
import { rotatePoint } from './geometry';
import { buildModel } from './model';

/**
 * The shape of an item from straight above, which is that of its shadow. It is a list of convex outlines that overlap, in
 * tiles from the back corner of the item.
 */
export function listShadowOutlines(definition: SolidDefinition, rotation: number, variant: number): Vector[][] {
  const { solids, glasses, hulls } = buildModel(definition, variant, 0);

  const outlines = [
    ...[...solids, ...glasses].flatMap(({ bottom, top }) => [bottom, top]),
    ...hulls.flatMap(({ panels }) => panels.map(({ corners }) => corners.map(({ x, y }): Vector => [x, y]))),
  ];

  return outlines.map((outline) => outline.map(([x, y]) => rotatePoint(x, y, rotation, definition)));
}
