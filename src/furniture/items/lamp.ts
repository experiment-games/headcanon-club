import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { ON_OFF_SWITCH } from '../interactions';

export default {
  name: 'Floor lamp',
  category: 'lights',
  searchWords: 'light',
  width: 1,
  depth: 1,
  stateCount: 2,
  initialState: 1,
  interaction: ON_OFF_SWITCH,
  getLight: (lamp) => (lamp.state ? { z: 34, radius: 76, colour: '#ffd98a', intensity: 1 } : null),
  build({ addBox, addTaperedBox }, isOn) {
    const shade = isOn ? '#ffe9a6' : '#b9ad94';
    const shadeSides = {
      top: shadeColour(shade, isOn ? 0.5 : 0.2),
      left: shadeColour(shade, isOn ? 0.25 : 0.12),
      right: shade,
    };
    addBox(0.36, 0.36, 0, 0.64, 0.64, 2, COLOURS.dark);
    addBox(0.47, 0.47, 2, 0.53, 0.53, 32, COLOURS.metal);
    addBox(0.25, 0.25, 32, 0.75, 0.75, 33, isOn ? '#fffbe0' : '#8f856f');
    addTaperedBox(0.25, 0.25, 33, 0.75, 0.75, 45, 0.13, shadeSides);
  },
} satisfies SolidDefinition;
