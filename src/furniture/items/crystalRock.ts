import { mixColours, shadeColour } from '../../drawing/colour';
import type { BallForm } from '../../drawing/solids';
import type { SolidDefinition } from '../definition';

const ROCK = '#7f7a9c';
const CRYSTALS = { blue: '#5ec8ff', pink: '#f08bd0', violet: '#a98bff' };
const ROUGH: BallForm = { squareness: 3 };

/** The crystals: where they stand, how wide and high they are, and how they lean to the front and the side. */
const SPIKES = [
  { x: 0.44, y: 0.5, radius: 0.14, bottom: 8, length: 25, forward: 0, sideways: 0, colour: CRYSTALS.blue },
  { x: 0.62, y: 0.6, radius: 0.1, bottom: 8, length: 15, forward: -24, sideways: -16, colour: CRYSTALS.violet },
  { x: 0.58, y: 0.32, radius: 0.1, bottom: 8, length: 17, forward: -14, sideways: 26, colour: CRYSTALS.pink },
  { x: 0.34, y: 0.72, radius: 0.09, bottom: 8, length: 16, forward: 8, sideways: -26, colour: CRYSTALS.pink },
  { x: 0.26, y: 0.36, radius: 0.09, bottom: 8, length: 15, forward: 24, sideways: 14, colour: CRYSTALS.violet },
  { x: 0.8, y: 0.46, radius: 0.07, bottom: 4, length: 10, forward: -34, sideways: 4, colour: CRYSTALS.blue },
];

export default {
  name: 'Crystal rock',
  category: 'work',
  searchWords: 'wand shop magic gem stone light glow castle',
  width: 1,
  depth: 1,
  stateCount: 2,
  getLight: ({ state }) => ({ z: 20, radius: state ? 76 : 50, colour: '#9fd8ff', intensity: state ? 1 : 0.65 }),
  build({ startShape, addBall, addCylinder, turnParts }, state) {
    startShape();
    addBall({ x: 0.46, y: 0.5, z: 4 }, { x: 0.4, y: 0.42, z: 8 }, ROCK, { minZ: 0 }, ROUGH);
    startShape();
    addBall({ x: 0.74, y: 0.64, z: 2 }, { x: 0.2, y: 0.22, z: 6 }, shadeColour(ROCK, 0.1), { minZ: 0 }, ROUGH);
    startShape();
    addBall({ x: 0.72, y: 0.28, z: 1 }, { x: 0.18, y: 0.18, z: 5 }, shadeColour(ROCK, -0.1), { minZ: 0 }, ROUGH);

    for (const { x, y, radius, bottom, length, forward, sideways, colour } of SPIKES) {
      const shaftTop = bottom + Math.round(length * 0.65);
      const shown = state ? mixColours(colour, '#ffffff', 0.35) : colour;
      turnParts({ x, y, z: bottom }, { forward, sideways }, () => {
        startShape();
        addCylinder(x, y, radius * 0.8, bottom, shaftTop, shown, { taper: -radius * 0.2 });
        startShape();
        addCylinder(x, y, radius, shaftTop, bottom + length, mixColours(shown, '#ffffff', 0.3), {
          taper: radius * 0.9,
          isGlowing: true,
        });
      });
    }
  },
} satisfies SolidDefinition;
