import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const HUB = { x: 0.56, y: 0.5, z: 25 };
const SPOKE_COUNT = 8;
const SPOKE_LENGTH = 17;

/** Where the rim starts and ends, from the hub in pixels, and half the length of each part of it in tiles. */
const RIM = { start: 9, end: 12, halfLength: 0.27 };

/** How far the wheel turns with every state, in degrees. After all of them, it looks the same as at the start. */
const TURN = 15;
const STATE_COUNT = 3;

export default {
  name: "Ship's wheel",
  category: 'fun',
  searchWords: 'pirate boat steer captain',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  stateCount: STATE_COUNT,
  interaction: {
    use({ furniture }) {
      furniture.state = (furniture.state + 1) % STATE_COUNT;
    },
  },
  build({ startShape, addBox, addCylinder, turnParts }, state) {
    // Stand
    startShape();
    addCylinder(0.42, 0.5, 0.34, 0, 3, COLOURS.darkWood, { bevel: 0.04 });
    startShape();
    addBox(0.3, 0.38, 3, 0.48, 0.62, 29, COLOURS.wood, { taper: [0, 0.03] });
    startShape();
    addBox(0.27, 0.34, 29, 0.51, 0.66, 32, shadeColour(COLOURS.wood, 0.15), { bevel: 0.03 });

    for (let i = 0; i < SPOKE_COUNT; i++) {
      turnParts(HUB, { sideways: (i * 360) / SPOKE_COUNT + state * TURN }, () => {
        startShape();
        addBox(HUB.x - 0.03, HUB.y - 0.035, HUB.z, HUB.x + 0.03, HUB.y + 0.035, HUB.z + SPOKE_LENGTH, COLOURS.wood);
      });
    }

    startShape();

    for (let i = 0; i < SPOKE_COUNT * 2; i++) {
      turnParts(HUB, { sideways: (i * 180) / SPOKE_COUNT + state * TURN }, () =>
        addBox(
          HUB.x - 0.05,
          HUB.y - RIM.halfLength / 2,
          HUB.z + RIM.start,
          HUB.x + 0.05,
          HUB.y + RIM.halfLength / 2,
          HUB.z + RIM.end,
          COLOURS.darkWood,
        ),
      );
    }

    startShape();
    addBox(HUB.x - 0.08, HUB.y - 0.1, HUB.z - 2, HUB.x + 0.1, HUB.y + 0.1, HUB.z + 2, COLOURS.mustard, {
      chamfer: 0.03,
    });
  },
} satisfies SolidDefinition;
