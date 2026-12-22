import { shadeColour } from '../../drawing/colour';
import type { Vector } from '../../types';
import type { SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';

const COLOURS = ['#ff6fae', '#ffd84a', '#5ec8ff'];

/** The cloth: how many panels it has, how far it reaches from the stick in tiles, and how high it is in pixels. */
const PANELS = 8;
const REACH = 0.4;
const RISE = 5;

/** How high the middle of the open umbrella is above the floor, so that its rim rests on it. */
const MIDDLE_HEIGHT = 8;

/**
 * An open umbrella that blew away in the rain and fell down a drain. It lies on its side, with its inside and its handle
 * towards +x. Its states have other colours.
 */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  stateCount: COLOURS.length,
  build(shapes, variant) {
    const { startShape, addPrism, addCylinder, addBox, turnParts } = shapes;
    const colour = COLOURS[variant];
    const middle = { x: 0.42, y: 0.5, z: MIDDLE_HEIGHT };
    const getRim = (panel: number, reach = REACH): Vector => {
      const angle = (panel / PANELS) * Math.PI * 2;

      return [middle.x + Math.cos(angle) * reach, middle.y + Math.sin(angle) * reach];
    };

    turnParts(middle, { forward: 78, twist: 18 }, () => {
      for (let panel = 0; panel < PANELS; panel++) {
        const tip = [getRim(panel, 0.02), getRim(panel + 0.5, 0.03), getRim(panel + 1, 0.02)];
        startShape();
        addPrism(
          [getRim(panel), getRim(panel + 0.5, REACH * 0.96), getRim(panel + 1)],
          tip,
          middle.z,
          middle.z + RISE,
          panel % 2 ? colour : shadeColour(colour, 0.3),
        );
      }

      // The point on top, and the stick with its handle, which is bent
      startShape();
      addCylinder(middle.x, middle.y, 0.03, middle.z + RISE, middle.z + RISE + 2.5, DRAIN.iron);
      startShape();
      addCylinder(middle.x, middle.y, 0.022, middle.z - 13, middle.z, DRAIN.lightIron);
      startShape();
      addBox(
        middle.x - 0.03,
        middle.y - 0.03,
        middle.z - 16,
        middle.x + 0.03,
        middle.y + 0.03,
        middle.z - 13,
        '#8a5230',
      );
      addBox(
        middle.x - 0.03,
        middle.y - 0.03,
        middle.z - 17.5,
        middle.x + 0.03,
        middle.y + 0.14,
        middle.z - 16,
        '#8a5230',
      );
      addBox(
        middle.x - 0.03,
        middle.y + 0.08,
        middle.z - 16,
        middle.x + 0.03,
        middle.y + 0.14,
        middle.z - 14.5,
        '#8a5230',
      );
    });
  },
} satisfies SolidDefinition;
