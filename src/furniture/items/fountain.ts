import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { addRing } from '../ringShape';

const STONE = '#b9b6c9';
const WATER = '#5cc3ea';
const FOAM = '#e6f9ff';
const DROP = '#a5e3f8';
const FRAME_COUNT = 4;
const STREAM_COUNT = 8;
const DROPS_PER_STREAM = 4;
const ICE = '#cdeefa';
const ICICLE_COUNT = 12;

export default {
  name: 'Fountain',
  category: 'garden',
  searchWords: 'water statue pond',
  unlockPrice: 50,
  width: 2,
  depth: 2,
  frameCount: FRAME_COUNT,
  framesPerSecond: 6,
  // Version 1 is frozen.
  getVariant: (_state, { hasSnow }) => (hasSnow ? 1 : 0),
  build(shapes, variant, frame) {
    const { startShape, addCylinder, addBall, addMark } = shapes;

    // Basin
    startShape();
    addCylinder(1, 1, 0.94, 0, 2, shadeColour(STONE, -0.12), { bevel: 0.03 });
    startShape();
    addCylinder(1, 1, 0.8, 2, 8, WATER);

    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4 + frame * 0.35;
      const distance = 0.42 + (i % 3) * 0.12;
      const point = { x: 1 + Math.cos(angle) * distance, y: 1 + Math.sin(angle) * distance, z: 8 };
      addMark(point, 3, 1, shadeColour(WATER, i % 2 ? 0.45 : 0.25));
    }

    startShape();
    addRing(shapes, { x: 1, y: 1, z: 2 }, { radius: 0.88, thickness: 0.12, height: 8, segments: 20 }, STONE);

    // Column with an upper bowl
    startShape();
    addCylinder(1, 1, 0.17, 8, 11, STONE, { taper: 0.05 });
    addCylinder(1, 1, 0.11, 11, 22, STONE);
    startShape();
    addCylinder(1, 1, 0.13, 22, 26, shadeColour(STONE, 0.06), { taper: -0.25 });
    startShape();
    addCylinder(1, 1, 0.33, 26, 27, WATER);
    startShape();
    addRing(
      shapes,
      { x: 1, y: 1, z: 25 },
      { radius: 0.4, thickness: 0.08, height: 3, segments: 16 },
      shadeColour(STONE, 0.1),
    );
    startShape();
    addCylinder(1, 1, 0.07, 27, 32, STONE, { taper: 0.02 });

    if (variant === 1) {
      // Icicles along the upper bowl
      for (let i = 0; i < ICICLE_COUNT; i++) {
        const angle = (i / ICICLE_COUNT) * Math.PI * 2;
        const x = 1 + Math.cos(angle) * 0.37;
        const y = 1 + Math.sin(angle) * 0.37;
        startShape();
        addCylinder(x, y, 0.02, 21 - ((i * 5) % 4) * 1.5, 25, ICE, { taper: -0.025 });
      }

      return;
    }

    // Drops fall in arcs from the top into the basin. After the last frame, each is where the next one started.
    for (let i = 0; i < STREAM_COUNT * DROPS_PER_STREAM; i++) {
      const angle = ((Math.floor(i / DROPS_PER_STREAM) + 0.5) / STREAM_COUNT) * Math.PI * 2;
      const progress = ((i % DROPS_PER_STREAM) + frame / FRAME_COUNT) / DROPS_PER_STREAM;
      const distance = 0.06 + progress * 0.56;
      const drop = {
        x: 1 + Math.cos(angle) * distance,
        y: 1 + Math.sin(angle) * distance,
        z: 32 + progress * 34 - progress * progress * 58,
      };
      startShape();
      addBall(drop, { x: 0.038, y: 0.038, z: 1.3 }, progress > 0.75 ? FOAM : DROP);
    }

    startShape();
    addBall({ x: 1, y: 1, z: 34 + (frame % 2) }, { x: 0.07, y: 0.07, z: 2 }, FOAM);
  },
} satisfies SolidDefinition;
