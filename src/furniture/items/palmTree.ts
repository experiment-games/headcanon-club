import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addRing } from '../ringShape';

const TRUNK = '#b98a55';
const POT = '#e8b23a';
const SOIL = '#5b3a2c';
const SOIL_HEIGHT = 9;

/** The trunk bends: where each part of it is, from the ground up. */
const TRUNK_PARTS = [
  { x: 0.44, y: 0.5 },
  { x: 0.45, y: 0.5 },
  { x: 0.47, y: 0.5 },
  { x: 0.5, y: 0.5 },
  { x: 0.54, y: 0.5 },
];
const TRUNK_BOTTOM = 9;
const PART_HEIGHT = 6.5;
const CROWN = { x: 0.55, y: 0.5, z: TRUNK_BOTTOM + TRUNK_PARTS.length * PART_HEIGHT };

const LEAF_COUNT = 9;
const LEAF_LENGTH = 0.52;

export default {
  name: 'Palm tree',
  category: 'garden',
  searchWords: 'pirate island beach plant coconut',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addCylinder, addBall, addLeaf } = shapes;

    // The earth lies deeper than the rim of the pot.
    startShape();
    addCylinder(0.46, 0.5, 0.25, 0, SOIL_HEIGHT, POT, { taper: -0.08 });
    startShape();
    addCylinder(0.46, 0.5, 0.29, SOIL_HEIGHT, SOIL_HEIGHT + 0.5, SOIL);
    startShape();
    addRing(
      shapes,
      { x: 0.46, y: 0.5, z: SOIL_HEIGHT - 1 },
      { radius: 0.37, thickness: 0.07, height: 5, segments: 16 },
      shadeColour(POT, 0.15),
    );

    TRUNK_PARTS.forEach(({ x, y }, i) => {
      startShape();
      addCylinder(x, y, 0.08, TRUNK_BOTTOM + i * PART_HEIGHT, TRUNK_BOTTOM + (i + 1) * PART_HEIGHT, TRUNK, {
        taper: -0.015,
      });
    });

    for (const [x, y] of [
      [0.64, 0.42],
      [0.6, 0.6],
      [0.46, 0.44],
    ]) {
      startShape();
      addBall({ x, y, z: CROWN.z - 2 }, { x: 0.075, y: 0.075, z: 2.4 }, '#7a4a2c');
    }

    // Leaves in turn higher and lower, so that the crown is full from every side
    for (let i = 0; i < LEAF_COUNT; i++) {
      const angle = (i / LEAF_COUNT) * Math.PI * 2;
      const isHigh = i % 2 === 0;
      const tip = {
        x: CROWN.x + Math.cos(angle) * LEAF_LENGTH * (isHigh ? 0.85 : 1),
        y: CROWN.y + Math.sin(angle) * LEAF_LENGTH * (isHigh ? 0.85 : 1),
        z: CROWN.z + (isHigh ? 5 : -5),
      };
      startShape();
      addLeaf(
        { ...CROWN, z: CROWN.z + 1 },
        tip,
        0.26,
        mixColours(COLOURS.leaf, COLOURS.lightLeaf, isHigh ? 0.8 : 0.25),
      );
    }
  },
} satisfies SolidDefinition;
