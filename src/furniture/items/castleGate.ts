import { COLOURS } from '../../drawing/palette';
import { addLantern, type Walls } from '../buildingShape';
import { addBattlements, addShields, addStones, CASTLE_STONE, CASTLE_TRIM } from '../castleShape';
import type { SolidDefinition } from '../definition';

const BEAM: Walls = { minX: 0.16, minY: 0, maxX: 0.84, maxY: 3 };
const BEAM_BOTTOM = 56;
const TOP = 78;

/** The towers on both sides of the opening. */
const PILLARS: Walls[] = [
  { minX: 0.08, minY: 0, maxX: 0.92, maxY: 0.72 },
  { minX: 0.08, minY: 2.28, maxX: 0.92, maxY: 3 },
];

export default {
  name: 'Castle gate',
  category: 'scenery',
  width: 1,
  depth: 3,
  height: 92,
  entrance: [1, 1],
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: 36, position: [0.9, 1.5], radius: 72, colour: '#ffc46b', intensity: 0.8 } : null,
  build(shapes) {
    const { startShape, addBox } = shapes;

    for (const pillar of PILLARS) {
      const { minX, minY, maxX, maxY } = pillar;
      startShape();
      addBox(minX - 0.04, minY, 0, maxX + 0.04, maxY, 6, CASTLE_TRIM);
      startShape();
      addBox(minX, minY, 6, maxX, maxY, BEAM_BOTTOM + 2, CASTLE_STONE);
      addStones(shapes, pillar, { bottom: 8, top: BEAM_BOTTOM - 2, count: 7, seed: 31 + Math.round(minY) });
      addLantern(shapes, pillar, (minY + maxY) / 2, 32, true);
    }

    // The arch: wider at its sides than in the middle
    startShape();
    addBox(BEAM.minX, 0.6, BEAM_BOTTOM - 8, BEAM.maxX, 1, BEAM_BOTTOM, CASTLE_STONE, { taper: [0, -0.2] });
    addBox(BEAM.minX, 2, BEAM_BOTTOM - 8, BEAM.maxX, 2.4, BEAM_BOTTOM, CASTLE_STONE, { taper: [0, -0.2] });
    addBox(BEAM.minX, BEAM.minY, BEAM_BOTTOM, BEAM.maxX, BEAM.maxY, TOP - 3, CASTLE_STONE);
    addBattlements(shapes, BEAM, TOP, 8);
    addShields(shapes, BEAM, 1.5, BEAM_BOTTOM + 2, 'castle');

    // A banner on each tower
    for (const { maxX, minY } of PILLARS) {
      startShape();
      addBox(maxX, minY + 0.16, 41, maxX + 0.03, minY + 0.56, 55, COLOURS.coral, { taper: [0, -0.02] });
      addBox(maxX, minY + 0.16, 41, maxX + 0.04, minY + 0.56, 43, COLOURS.mustard);
    }
  },
} satisfies SolidDefinition;
