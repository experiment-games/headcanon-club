import { mixColours, shadeColour } from '../drawing/colour';
import type { Sculptor } from '../drawing/solids';
import type { BottomsDefinition, SkirtSpace } from './definition';
import { drapeCloth } from './drape';
import { BODY_LAYER, getContrast, WHITE } from './patterns';

/** A skirt goes over leggings. */
function getLeggings(colour: string): string {
  return shadeColour(colour, -0.4);
}

function addSkirt({ startShape, addBox, addPrism }: Sculptor, space: SkirtSpace, colour: string): void {
  const { x, y, z, width, depth, legEdges, highestAnkle, isSeated } = space;
  startShape(BODY_LAYER);

  if (isSeated) {
    addBox(x - depth, y - width - 0.03, z, x + 0.36, y + width + 0.03, z + 5, colour, { chamfer: 0.05, bevel: 0.03 });
  } else {
    // A foot high off the floor pulls the skirt up, and stays visible below it.
    const hem = { z: Math.max(z - 5, Math.ceil(highestAnkle)), width: width + 0.08, depth: depth + 0.08 };
    const waist = { z: z + 3, width: width + 0.01, depth: depth + 0.01 };

    for (const { bottom, top, minZ, maxZ } of drapeCloth({ x, y, hem, waist, chamfer: 0.08 }, legEdges)) {
      addPrism(bottom, top, minZ, maxZ, colour);
    }
  }
}

/** A tutu gets higher from its edge towards the middle: this many pixels, over this many tiles. */
const TUTU_HEIGHT = 4;
const TUTU_SLOPE = 0.18;

function addTutu(
  { startShape, addCylinder }: Sculptor,
  { x, y, z, width, legEdges, isSeated }: SkirtSpace,
  colour: string,
): void {
  const radius = width + 0.19;
  const lowest = z - 2;
  const highest = z + 3;

  // It is too stiff to bend, so a leg that would stick through it lifts all of it.
  const heightsBelowLegs = legEdges.flat().map((point) => {
    const distanceFromEdge = radius - Math.hypot(point.x - x, point.y - y);

    return point.z - TUTU_HEIGHT * Math.max(0, Math.min(1, distanceFromEdge / TUTU_SLOPE));
  });
  const bottom = isSeated ? highest : Math.min(highest, Math.ceil(Math.max(lowest, ...heightsBelowLegs)));
  startShape(BODY_LAYER);
  addCylinder(x, y, radius, bottom, bottom + 1, mixColours(colour, WHITE, 0.35));
  addCylinder(x, y, radius - 0.04, bottom + 1, bottom + 2, colour);
  addCylinder(x, y, radius - 0.08, bottom + 2, bottom + 4, mixColours(colour, WHITE, 0.2), { taper: 0.1 });
}

export const BOTTOMS = {
  trousers: { name: 'Trousers' },

  shorts: {
    name: 'Shorts',
    getLegColours: (colour, skin) => ({ thigh: colour, shin: skin }),
  },

  skirt: {
    name: 'Skirt',
    getLegColours: (colour) => ({ thigh: getLeggings(colour), shin: getLeggings(colour) }),
    addSkirt,
  },

  dungarees: {
    name: 'Dungarees',
    searchWords: 'overalls trousers',
    isUnlockable: true,

    addBib({ startShape, addBox, addMark }, { x, y, front, back, bottom, top }, colour) {
      startShape(BODY_LAYER);
      addBox(x, y - 0.14, bottom - 1, front + 0.03, y + 0.14, bottom + 6, colour);

      for (const side of [-0.11, 0.11]) {
        addBox(x, y + side - 0.03, bottom + 6, front + 0.02, y + side + 0.03, top, colour);
        addBox(back - 0.02, y + side - 0.03, bottom - 1, x, y + side + 0.03, top, colour);
        addMark({ x: front + 0.03, y: y + side, z: bottom + 5 }, 1, 1, '#ffc94d');
      }
    },
  },

  patchwork: {
    name: 'Patchwork',
    searchWords: 'trousers patches',
    isUnlockable: true,

    getLegColours: (colour, _skin, leg) =>
      leg === 0 ? { thigh: getContrast(colour), shin: colour } : { thigh: colour, shin: getContrast(colour) },
  },

  sashTrousers: {
    name: 'Sash trousers',
    searchWords: 'pirate sailor belt',
    firstColour: '#f6efe2',
    foundAt: 'treasure',
    getLegColours: (colour) => ({ thigh: colour, shin: shadeColour(colour, -0.12) }),

    addBib({ startShape, addBox }, { y, front, back, hipWidth, bottom }, colour) {
      const sash = getContrast(colour);
      startShape(BODY_LAYER);
      addBox(back - 0.025, y - hipWidth - 0.025, bottom - 1, front + 0.03, y + hipWidth + 0.025, bottom + 2, sash, {
        chamfer: 0.05,
      });
      addBox(front - 0.04, y + 0.06, bottom - 6, front + 0.05, y + 0.15, bottom + 1, sash);
    },
  },

  tutu: {
    name: 'Tutu',
    searchWords: 'skirt ballet dance',
    isUnlockable: true,
    getLegColours: (colour) => ({ thigh: getLeggings(colour), shin: getLeggings(colour) }),
    addSkirt: addTutu,
  },
} satisfies Record<string, BottomsDefinition>;
