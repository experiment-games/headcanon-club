import type { SolidDefinition } from '../definition';
import { addLongPillar, addRail, getLitVariant, getRailLight, PILLAR_DISTANCE } from '../monorailShape';

const DEPTH_BELOW = 150;

/** A piece of the rail that stands over something far below, on a pillar that disappears into the haze there. */
export default {
  name: 'Monorail bridge',
  category: 'scenery',
  isBuilding: true,
  width: 2,
  depth: PILLAR_DISTANCE,
  depthBelow: DEPTH_BELOW,
  getVariant: getLitVariant,
  getLight: getRailLight,
  build(shapes, variant) {
    addLongPillar(shapes, PILLAR_DISTANCE / 2, DEPTH_BELOW);
    addRail(shapes, [0, PILLAR_DISTANCE], variant === 1);
  },
} satisfies SolidDefinition;
