import { playBlip } from '../../sound';
import type { SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';

/** For how many beats of the music a spark has to wait, which the amount of sand shows. */
const WAITS = [1, 2, 4];

const SAND = '#f2b84b';
const GLASS = '#bfe9f2';
const WIDE = 0.25;
const NARROW = 0.06;

/** Where the neck is, and how high each half of the glass is, in pixels. */
const NECK = 16;
const HALF_HEIGHT = 11;

export default {
  name: 'Hourglass',
  category: 'machines',
  searchWords: 'wire spark wait later slow time sand',
  width: 1,
  depth: 1,
  stateCount: WAITS.length,
  interaction: {
    use({ furniture }) {
      furniture.state = (furniture.state + 1) % WAITS.length;
      playBlip(360 + furniture.state * 90);
    },
  },
  onSpark: ({ furniture }) => ({ heldBeats: WAITS[furniture.state] }),
  build({ startShape, addCylinder, addBall }, state) {
    const sand = 3 + state * 2.5;
    const slope = (WIDE - NARROW) / HALF_HEIGHT;
    const bottom = NECK - 1 - HALF_HEIGHT;
    const top = NECK + 1;

    for (const z of [0, top + HALF_HEIGHT + 1]) {
      startShape();
      addCylinder(0.5, 0.5, 0.36, z, z + 3, '#b9733f', { bevel: 0.04 });
    }

    for (const z of [3, top + HALF_HEIGHT]) {
      startShape();
      addCylinder(0.5, 0.5, 0.31, z, z + 1, INVENTOR.brass);
    }

    // Both halves have sand at the bottom, with glass above it
    startShape();
    addCylinder(0.5, 0.5, WIDE, bottom, bottom + sand, SAND, { taper: sand * slope });
    addCylinder(0.5, 0.5, WIDE - sand * slope, bottom + sand, NECK - 1, GLASS, {
      taper: (HALF_HEIGHT - sand) * slope,
    });
    startShape();
    addCylinder(0.5, 0.5, NARROW, top, top + sand, SAND, { taper: -sand * slope });
    addCylinder(0.5, 0.5, NARROW + sand * slope, top + sand, top + HALF_HEIGHT, GLASS, {
      taper: -(HALF_HEIGHT - sand) * slope,
    });
    startShape();
    addCylinder(0.5, 0.5, NARROW + 0.03, NECK - 1, NECK + 1, INVENTOR.brass);

    for (const [x, y] of [
      [0.78, 0.5],
      [0.36, 0.74],
      [0.36, 0.26],
    ]) {
      startShape();
      addCylinder(x, y, 0.03, 3, top + HALF_HEIGHT + 1, INVENTOR.darkBrass);
    }

    startShape();
    addBall({ x: 0.5, y: 0.5, z: top + HALF_HEIGHT + 5 }, { x: 0.08, y: 0.08, z: 2 }, INVENTOR.brass);
  },
} satisfies SolidDefinition;
