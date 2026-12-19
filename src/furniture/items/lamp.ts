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
  build({ startShape, addCylinder }, isOn) {
    const light = { isGlowing: Boolean(isOn) };
    startShape();
    addCylinder(0.5, 0.5, 0.2, 0, 2, COLOURS.dark, { bevel: 0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.04, 2, 32, COLOURS.metal);
    startShape();
    addCylinder(0.5, 0.5, 0.31, 32, 33, isOn ? '#fffbe0' : '#8f856f', light);
    addCylinder(0.5, 0.5, 0.31, 33, 45, isOn ? '#ffe9a6' : '#b9ad94', { ...light, taper: 0.13 });
    startShape();
    addCylinder(0.5, 0.5, 0.05, 45, 47, COLOURS.metal);
  },
} satisfies SolidDefinition;
