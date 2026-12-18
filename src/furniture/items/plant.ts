import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Monstera',
  category: 'decoration',
  searchWords: 'plant green leaf',
  width: 1,
  depth: 1,
  build({ addBox, addLeaf }) {
    addBox(0.3, 0.3, 0, 0.7, 0.7, 10, COLOURS.pot);
    addBox(0.36, 0.36, 10, 0.64, 0.64, 11, COLOURS.dark);
    addBox(0.46, 0.46, 11, 0.54, 0.54, 22, shadeColour(COLOURS.leaf, -0.3));

    // Rings of leaves that arch outwards from the stem. The higher ones stand more upright.
    const rings = [
      { stemHeight: 13, tipHeight: 15, length: 0.6, width: 0.36, turn: 0.5, colour: shadeColour(COLOURS.leaf, -0.1) },
      { stemHeight: 16, tipHeight: 22, length: 0.52, width: 0.36, turn: 0, colour: COLOURS.leaf },
      { stemHeight: 20, tipHeight: 29, length: 0.38, width: 0.32, turn: 0.5, colour: COLOURS.leaf },
      { stemHeight: 22, tipHeight: 34, length: 0.2, width: 0.3, turn: 0, colour: COLOURS.lightLeaf },
    ];
    const leavesPerRing = 4;

    for (const { stemHeight, tipHeight, length, width, turn, colour } of rings) {
      for (let i = 0; i < leavesPerRing; i++) {
        const angle = ((i + turn) / leavesPerRing) * Math.PI * 2;
        const tip = { x: 0.5 + Math.cos(angle) * length, y: 0.5 + Math.sin(angle) * length, z: tipHeight };
        addLeaf({ x: 0.5, y: 0.5, z: stemHeight }, tip, width, colour);
      }
    }
  },
} satisfies SolidDefinition;
