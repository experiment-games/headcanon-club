import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { FRUIT_COLOURS } from '../blenderContents';
import { addCounter, BAMBOO } from '../counterShape';
import { addCrate, CRATE_FLOOR } from '../crateShape';
import type { SolidDefinition } from '../definition';

/** Where every pineapple stands, and how far it leans to the side, in degrees. */
const PINEAPPLES = [
  { x: 0.32, y: 0.32, lean: -8 },
  { x: 0.34, y: 0.68, lean: 10 },
  { x: 0.56, y: 0.5, lean: 0 },
];
const LEAF_ANGLES = [0, 72, 144, 216, 288];

export default {
  name: 'Pineapples',
  category: 'work',
  searchWords: 'juice bar fruit yellow drink pirate',
  width: 1,
  depth: 1,
  isCounter: true,
  build(shapes) {
    const { startShape, addBall, addBox, addMark, turnParts } = shapes;
    addCounter(shapes, BAMBOO);
    addCrate(shapes);

    for (const { x, y, lean } of PINEAPPLES) {
      turnParts({ x, y, z: CRATE_FLOOR }, { sideways: lean }, () => {
        startShape();
        addBall({ x, y, z: 26 }, { x: 0.14, y: 0.14, z: 6.5 }, FRUIT_COLOURS.pineapple, { minZ: CRATE_FLOOR });

        for (const [offset, height] of [
          [-0.07, 25],
          [0.05, 25],
          [-0.01, 28],
          [-0.08, 30],
          [0.07, 30],
        ]) {
          addMark({ x: x + 0.12, y: y + offset, z: height }, 2, 1, shadeColour(FRUIT_COLOURS.pineapple, -0.28));
        }

        for (const twist of LEAF_ANGLES) {
          turnParts({ x, y, z: 32 }, { twist }, () =>
            turnParts({ x, y, z: 32 }, { forward: -24 }, () => {
              startShape();
              addBox(x - 0.03, y - 0.04, 31, x + 0.03, y + 0.04, 38, COLOURS.leaf, { taper: 0.025 });
            }),
          );
        }
      });
    }
  },
} satisfies SolidDefinition;
