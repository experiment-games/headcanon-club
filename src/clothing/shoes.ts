import { mixColours } from '../drawing/colour';
import type { BoxShape, Sculptor } from '../drawing/solids';
import type { ShoesDefinition, ShoeSpace } from './definition';
import { getContrast, WHITE } from './patterns';

const SHOE_SHAPE: BoxShape = { chamfer: 0.035 };

/** How far the toes stick out in front of the shaft of a boot, in tiles. */
const TOE_ROOM = 0.05;

const WHEEL = '#5ef2ff';

/** How high the springs under a boot are, in pixels. */
const SPRING_HEIGHT = 3;
const SPRING = '#dfe5f4';
const SPRING_GAP = '#4b4866';
const BRASS = '#e0a63c';

/** How far a rain boot comes up the leg above the ankle, in pixels. */
const RAIN_BOOT_HEIGHT = 5;

/** Adds the wheels of a skate, and puts the shoe on top of them. Skates go under every kind of shoe. */
export function addSkate(sculptor: Sculptor, space: ShoeSpace, addShoeOn: (space: ShoeSpace) => void): void {
  const { minX, minY, maxX, maxY, bottom } = space;
  const wheelLength = (maxX - minX) / 3;

  for (const wheelX of [minX, maxX - wheelLength]) {
    sculptor.addBox(wheelX, minY, bottom, wheelX + wheelLength, maxY, bottom + 1, WHEEL, { isGlowing: true });
  }

  addShoeOn({ ...space, bottom: bottom + 1, ankle: space.ankle + 1 });
}

function addShoe({ addBox }: Sculptor, space: ShoeSpace, colour: string): void {
  const { minX, minY, maxX, maxY, bottom, ankle } = space;
  addBox(minX, minY, bottom, maxX, maxY, ankle, colour, SHOE_SHAPE);
}

/** Adds a shoe with a sole in another colour. */
function addShoeWithSole(
  { addBox }: Sculptor,
  space: ShoeSpace,
  colour: string,
  sole: string,
  isGlowing = false,
): void {
  const { minX, minY, maxX, maxY, bottom, ankle } = space;
  addBox(minX, minY, bottom, maxX, maxY, bottom + 1, sole, { ...SHOE_SHAPE, isGlowing });
  addBox(minX, minY, bottom + 1, maxX, maxY, ankle, colour, SHOE_SHAPE);
}

export const SHOES = {
  shoes: { build: addShoe },

  trainers: {
    build: (sculptor, space, colour) => addShoeWithSole(sculptor, space, colour, WHITE),
  },

  boots: {
    build(sculptor, space, colour) {
      const { minX, minY, maxX, maxY, ankle } = space;
      addShoe(sculptor, space, colour);
      sculptor.addBox(minX - 0.02, minY - 0.02, ankle, maxX - TOE_ROOM, maxY + 0.02, ankle + 3, colour, SHOE_SHAPE);
    },
  },

  seaBoots: {
    firstColour: '#6b4a2f',
    foundAt: 'treasure',

    build(sculptor, space, colour) {
      const { minX, minY, maxX, maxY, ankle } = space;
      addShoe(sculptor, space, colour);
      sculptor.addBox(minX - 0.02, minY - 0.02, ankle, maxX - TOE_ROOM, maxY + 0.02, ankle + 4, colour, SHOE_SHAPE);

      // The upper part is folded down.
      sculptor.addBox(
        minX - 0.045,
        minY - 0.045,
        ankle + 3,
        maxX - TOE_ROOM + 0.025,
        maxY + 0.045,
        ankle + 6,
        getContrast(colour),
        SHOE_SHAPE,
      );
    },
  },

  highTops: {
    firstColour: '#3a3658',
    foundAt: 'activity',
    collectedWith: 'rooftopRun',

    build(sculptor, space, colour) {
      const { minX, minY, maxX, maxY, ankle } = space;
      const back = maxX - TOE_ROOM;
      addShoeWithSole(sculptor, space, colour, '#ff8fc8', true);
      sculptor.addBox(minX - 0.02, minY - 0.02, ankle, back, maxY + 0.02, ankle + 3, colour, SHOE_SHAPE);
      sculptor.addBox(minX - 0.03, minY - 0.03, ankle + 1, back + 0.015, maxY + 0.03, ankle + 2, WHITE, SHOE_SHAPE);
    },
  },

  springBoots: {
    firstColour: '#1f5c57',
    foundAt: 'activity',
    collectedWith: 'scrapyardRun',

    build(sculptor, space, colour) {
      const { minX, minY, maxX, maxY, bottom, ankle } = space;
      const sole = bottom + SPRING_HEIGHT;
      const top = ankle + SPRING_HEIGHT;
      const back = maxX - TOE_ROOM;

      // Two coils with a gap between them, under a sole of brass
      sculptor.addBox(minX, minY, bottom, maxX, maxY, bottom + 1, SPRING, SHOE_SHAPE);
      sculptor.addBox(minX + 0.03, minY + 0.03, bottom + 1, maxX - 0.03, maxY - 0.03, bottom + 2, SPRING_GAP);
      sculptor.addBox(minX, minY, bottom + 2, maxX, maxY, sole, SPRING, SHOE_SHAPE);
      sculptor.addBox(minX - 0.01, minY - 0.01, sole, maxX + 0.01, maxY + 0.01, sole + 1, BRASS, SHOE_SHAPE);
      sculptor.addBox(minX, minY, sole + 1, maxX, maxY, top, colour, SHOE_SHAPE);
      sculptor.addBox(minX - 0.02, minY - 0.02, top, back, maxY + 0.02, top + 2, colour, SHOE_SHAPE);
      sculptor.addBox(minX - 0.03, minY - 0.03, top + 1, back + 0.015, maxY + 0.03, top + 2, BRASS, SHOE_SHAPE);
    },
  },

  rainBoots: {
    firstColour: '#ee5a5a',
    foundAt: 'activity',
    collectedWith: 'gloopTunnels',

    build(sculptor, space, colour) {
      const { minX, minY, maxX, maxY, bottom, ankle } = space;
      const back = maxX - TOE_ROOM;
      const top = ankle + RAIN_BOOT_HEIGHT;

      // A thick sole with a round toe, and a wide shaft with a lighter rim
      sculptor.addBox(
        minX - 0.01,
        minY - 0.01,
        bottom,
        maxX + 0.02,
        maxY + 0.01,
        bottom + 1,
        getContrast(colour),
        SHOE_SHAPE,
      );
      sculptor.addBox(minX, minY, bottom + 1, maxX + 0.01, maxY, ankle, colour, { ...SHOE_SHAPE, bevel: 0.03 });
      sculptor.addBox(minX - 0.025, minY - 0.025, ankle, back, maxY + 0.025, top, colour, SHOE_SHAPE);
      sculptor.addBox(
        minX - 0.04,
        minY - 0.04,
        top - 1,
        back + 0.015,
        maxY + 0.04,
        top,
        mixColours(colour, WHITE, 0.4),
        SHOE_SHAPE,
      );
    },
  },

  lightUpShoes: {
    isUnlockable: true,
    build: (sculptor, space, colour) => addShoeWithSole(sculptor, space, colour, '#8ff5ff', true),
  },
} satisfies Record<string, ShoesDefinition>;
