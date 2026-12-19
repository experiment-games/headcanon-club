import { shadeColour } from '../../drawing/colour';
import { createRandom } from '../../random';
import type { SolidDefinition } from '../definition';

const STRAW = '#dcb35c';

/** The shell and its spots, per state. */
const EGGS: [shell: string, spot: string][] = [
  ['#f7a8c4', '#d9688f'],
  ['#8fc4ee', '#4f86c9'],
  ['#ffd98a', '#e09a3c'],
];

/** How far the egg leans over, per frame in degrees. Most of the time, it lies still. */
const LEANS = [0, 0, 0, 0, 0, 0, 0, 9, -9, 7, -5, 0];

const STRAW_COUNT = 14;

/** An egg that wobbles now and then. It never hatches, so that nobody has to wait for it. */
export default {
  name: 'Dragon egg',
  category: 'pets',
  searchWords: 'nest wobble castle magic',
  unlockPrice: 30,
  width: 1,
  depth: 1,
  stateCount: EGGS.length,
  frameCount: LEANS.length,
  framesPerSecond: 5,
  interaction: {
    use({ furniture }) {
      furniture.state = (furniture.state + 1) % EGGS.length;
    },
  },
  build({ startShape, addCylinder, addBox, addBall, addMark, turnParts }, state, frame) {
    const [shell, spot] = EGGS[state];
    const random = createRandom(4);
    startShape();
    addCylinder(0.5, 0.5, 0.36, 0, 5, shadeColour(STRAW, -0.2), { taper: -0.04 });

    for (let i = 0; i < STRAW_COUNT; i++) {
      const angle = (i / STRAW_COUNT) * Math.PI * 2;
      const x = 0.5 + Math.cos(angle) * 0.36;
      const y = 0.5 + Math.sin(angle) * 0.36;
      const z = 1 + random() * 4;
      startShape();
      turnParts({ x, y, z }, { sideways: random() * 60 - 30, twist: (angle * 180) / Math.PI }, () =>
        addBox(x - 0.03, y - 0.1, z, x + 0.03, y + 0.1, z + 1.5, shadeColour(STRAW, random() * 0.4 - 0.2)),
      );
    }

    startShape();
    turnParts({ x: 0.5, y: 0.5, z: 4 }, { sideways: LEANS[frame] }, () => {
      const centre = { x: 0.5, y: 0.5, z: 11 };
      addBall(centre, { x: 0.29, y: 0.29, z: 7 }, shell, { maxZ: 11 });
      addBall(centre, { x: 0.29, y: 0.29, z: 11 }, shell, { minZ: 11 });
      addMark({ x: 0.74, y: 0.44, z: 15 }, 3, 2, spot);
      addMark({ x: 0.7, y: 0.69, z: 11 }, 3, 3, spot);
      addMark({ x: 0.56, y: 0.72, z: 17 }, 2, 2, spot);
      addMark({ x: 0.78, y: 0.52, z: 9 }, 2, 2, spot);
    });
  },
} satisfies SolidDefinition;
