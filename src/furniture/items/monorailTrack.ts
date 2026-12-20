import type { SolidDefinition } from '../definition';
import { addPillar, addRail, getLitVariant, getRailLight, PILLAR_DISTANCE } from '../monorailShape';

/** A piece of the rail on its pillar. It goes on where the rail of the station or of the next piece ends. */
export default {
  name: 'Monorail track',
  category: 'scenery',
  isBuilding: true,
  width: 2,
  depth: PILLAR_DISTANCE,
  getVariant: getLitVariant,
  getLight: getRailLight,
  build(shapes, variant) {
    addPillar(shapes, PILLAR_DISTANCE / 2);
    addRail(shapes, [0, PILLAR_DISTANCE], variant === 1);
  },
} satisfies SolidDefinition;
