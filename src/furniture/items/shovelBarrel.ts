import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const TOP = 21;
const PAPER = '#f0dcae';

/** The shovels that stick out of it: where, and how they lean to the front and the side. */
const SHOVELS = [
  { x: 0.4, y: 0.4, forward: 10, sideways: 12, blade: '#b4bdd4' },
  { x: 0.58, y: 0.56, forward: -12, sideways: -10, blade: '#f2876b' },
  { x: 0.4, y: 0.62, forward: 12, sideways: -14, blade: '#4fd1b8' },
];

/** The maps between them. */
const MAPS = [
  { x: 0.6, y: 0.36, sideways: 14 },
  { x: 0.48, y: 0.5, sideways: -6 },
];

export default {
  name: 'Barrel of shovels',
  category: 'scenery',
  searchWords: 'treasure dig pirate map',
  givesThing: 'shovel',
  width: 1,
  depth: 1,
  build({ startShape, addCylinder, addBox, turnParts }) {
    startShape();
    addCylinder(0.5, 0.5, 0.31, 0, 11, COLOURS.wood, { taper: -0.06 });
    addCylinder(0.5, 0.5, 0.37, 11, TOP, COLOURS.wood, { taper: 0.05 });

    for (const [z, radius] of [
      [3, 0.345],
      [15, 0.37],
    ]) {
      startShape();
      addCylinder(0.5, 0.5, radius, z, z + 2, COLOURS.metal);
    }

    startShape();
    addCylinder(0.5, 0.5, 0.28, TOP, TOP + 0.3, shadeColour(COLOURS.darkWood, -0.45));

    for (const { x, y, sideways } of MAPS) {
      turnParts({ x, y, z: TOP }, { sideways }, () => {
        startShape();
        addCylinder(x, y, 0.06, TOP, TOP + 12, PAPER);
        startShape();
        addCylinder(x, y, 0.067, TOP + 5, TOP + 7, COLOURS.coral);
      });
    }

    // With the blade up
    for (const { x, y, forward, sideways, blade } of SHOVELS) {
      turnParts({ x, y, z: TOP }, { forward, sideways }, () => {
        startShape();
        addBox(x - 0.03, y - 0.03, TOP, x + 0.03, y + 0.03, TOP + 13, COLOURS.wood);
        startShape();
        addBox(x - 0.035, y - 0.12, TOP + 12, x + 0.035, y + 0.12, TOP + 18, blade);
        addBox(x - 0.035, y - 0.12, TOP + 18, x + 0.035, y + 0.12, TOP + 23, blade, { taper: [0, 0.09] });
      });
    }
  },
} satisfies SolidDefinition;
