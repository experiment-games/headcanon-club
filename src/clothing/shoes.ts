import type { BoxShape, Sculptor } from '../drawing/solids';
import type { ShoesDefinition, ShoeSpace } from './definition';
import { getContrast, WHITE } from './patterns';

const SHOE_SHAPE: BoxShape = { chamfer: 0.035 };

/** How far the toes stick out in front of the shaft of a boot, in tiles. */
const TOE_ROOM = 0.05;

const WHEEL = '#5ef2ff';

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
  shoes: { name: 'Shoes', build: addShoe },

  trainers: {
    name: 'Trainers',
    build: (sculptor, space, colour) => addShoeWithSole(sculptor, space, colour, WHITE),
  },

  boots: {
    name: 'Boots',

    build(sculptor, space, colour) {
      const { minX, minY, maxX, maxY, ankle } = space;
      addShoe(sculptor, space, colour);
      sculptor.addBox(minX - 0.02, minY - 0.02, ankle, maxX - TOE_ROOM, maxY + 0.02, ankle + 3, colour, SHOE_SHAPE);
    },
  },

  seaBoots: {
    name: 'Sea boots',
    searchWords: 'pirate high',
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
    name: 'High tops',
    searchWords: 'glow trainers city skate',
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

  lightUpShoes: {
    name: 'Light-up shoes',
    searchWords: 'glow trainers',
    isUnlockable: true,
    build: (sculptor, space, colour) => addShoeWithSole(sculptor, space, colour, '#8ff5ff', true),
  },
} satisfies Record<string, ShoesDefinition>;
