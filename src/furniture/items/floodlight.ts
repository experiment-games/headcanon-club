import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { ON_OFF_SWITCH } from '../interactions';

export default {
  name: 'Floodlight',
  category: 'lights',
  searchWords: 'light stadium bright sport',
  width: 1,
  depth: 1,
  stateCount: 2,
  initialState: 1,
  interaction: ON_OFF_SWITCH,
  getLight: ({ state }) => (state ? { z: 30, radius: 145, colour: '#fff0c4', intensity: 1 } : null),
  build({ startShape, addBox, addCylinder }, isOn) {
    const light = { isGlowing: Boolean(isOn) };
    startShape();
    addBox(0.22, 0.22, 0, 0.78, 0.78, 3, COLOURS.dark, { chamfer: 0.06, bevel: 0.04 });
    startShape();
    addCylinder(0.46, 0.5, 0.055, 3, 46, COLOURS.metal);

    // Four lamps in a frame
    startShape();
    addBox(0.42, 0.08, 43, 0.56, 0.92, 59, COLOURS.navy, { bevel: 0.02 });

    for (const y of [0.13, 0.52]) {
      for (const z of [44.5, 51.5]) {
        startShape();
        addBox(0.56, y, z, 0.6, y + 0.35, z + 6, isOn ? '#fff3c4' : shadeColour(COLOURS.metal, -0.2), light);
      }
    }
  },
} satisfies SolidDefinition;
