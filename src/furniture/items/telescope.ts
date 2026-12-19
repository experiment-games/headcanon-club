import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const BRASS = COLOURS.mustard;

/** Where the tube turns around, and how far it is turned from pointing up to pointing to the front, in degrees. */
const HINGE = { x: 0.46, y: 0.5, z: 28 };
const AIM = -66;

export default {
  name: 'Telescope',
  category: 'decoration',
  searchWords: 'pirate ship stars look spyglass',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addCylinder, turnParts }) {
    // Three legs that meet under the tube
    for (const twist of [0, 120, 240]) {
      turnParts({ ...HINGE, z: 0 }, { twist }, () =>
        turnParts({ x: HINGE.x, y: HINGE.y, z: HINGE.z - 2 }, { forward: 24 }, () => {
          startShape();
          addBox(HINGE.x - 0.03, HINGE.y - 0.03, 0, HINGE.x + 0.03, HINGE.y + 0.03, HINGE.z - 2, COLOURS.wood);
        }),
      );
    }

    startShape();
    addCylinder(HINGE.x, HINGE.y, 0.09, HINGE.z - 4, HINGE.z, COLOURS.darkWood);

    turnParts(HINGE, { forward: AIM }, () => {
      startShape();
      addCylinder(HINGE.x, HINGE.y, 0.07, HINGE.z - 10, HINGE.z - 4, BRASS);
      startShape();
      addCylinder(HINGE.x, HINGE.y, 0.1, HINGE.z - 4, HINGE.z + 5, '#7a3f5c');
      startShape();
      addCylinder(HINGE.x, HINGE.y, 0.13, HINGE.z + 4, HINGE.z + 12, shadeColour(BRASS, 0.08));
      startShape();
      addCylinder(HINGE.x, HINGE.y, 0.15, HINGE.z + 11, HINGE.z + 13, BRASS);
      startShape();
      addCylinder(HINGE.x, HINGE.y, 0.11, HINGE.z + 13, HINGE.z + 13.3, '#a9dcf2');
    });
  },
} satisfies SolidDefinition;
