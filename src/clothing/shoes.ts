import type { BoxShape, Sculptor } from '../drawing/solids';
import type { ShoesDefinition, ShoeSpace } from './definition';
import { getContrast, WHITE } from './patterns';

const SHOE_SHAPE: BoxShape = { chamfer: 0.035 };

/** How far the toes stick out in front of the shaft of a boot, in tiles. */
const TOE_ROOM = 0.05;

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

  lightUpShoes: {
    name: 'Light-up shoes',
    searchWords: 'glow trainers',
    isUnlockable: true,
    build: (sculptor, space, colour) => addShoeWithSole(sculptor, space, colour, '#8ff5ff', true),
  },

  rollerSkates: {
    name: 'Roller skates',
    searchWords: 'wheels',
    isUnlockable: true,

    build(sculptor, space, colour) {
      const { minX, minY, maxX, maxY, bottom, ankle } = space;
      const wheelLength = (maxX - minX) / 3;

      for (const wheelX of [minX, maxX - wheelLength]) {
        sculptor.addBox(wheelX, minY, bottom, wheelX + wheelLength, maxY, bottom + 1, '#ffc94d');
      }

      addShoe(sculptor, { ...space, bottom: bottom + 1 }, colour);
      sculptor.addBox(minX - 0.01, minY - 0.01, ankle, maxX - TOE_ROOM, maxY + 0.01, ankle + 1, WHITE, SHOE_SHAPE);
      sculptor.addBox(minX, minY, ankle + 1, maxX - TOE_ROOM, maxY, ankle + 3, colour, SHOE_SHAPE);
    },
  },
} satisfies Record<string, ShoesDefinition>;
