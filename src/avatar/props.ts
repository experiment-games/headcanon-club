import type { Sculptor } from '../drawing/solids';
import { BASKETBALL, BASKETBALL_SEAM } from '../drawing/palette';
import { FRUIT_COLOURS, MIXES } from '../furniture/blenderContents';
import { createForBowls, type FullBowl, NOODLES, SOUPS, type ToppingId, TOPPINGS } from '../furniture/bowlContents';
import type { Point3D } from '../types';

/** Builds something to carry, which rests on the hand. Like avatars, it looks towards +x. */
type BuildProp = (sculptor: Sculptor, hand: Point3D) => void;

const PAPER = '#fffdf6';

/** An open book that flaps its covers like wings. The angle is how far those are up, in degrees. */
function createFlyingBook(angle: number): BuildProp {
  return ({ addBox, turnParts }, { x, y, z }) => {
    for (const side of [-1, 1]) {
      const [start, end] = [y, y + side * 0.34].sort((first, second) => first - second);
      turnParts({ x, y, z: z + 3 }, { sideways: side * angle }, () => {
        addBox(x - 0.22, start, z + 2, x + 0.22, end, z + 3, '#7b4fc9');
        addBox(x - 0.18, start, z + 3, x + 0.18, end, z + 5, PAPER);
      });
    }
  };
}

/** A shovel that stands on its blade. The angle is how far it leans to the side, in degrees. */
function createShovel(angle: number): BuildProp {
  return ({ addBox, turnParts }, { x, y, z }) =>
    turnParts({ x, y, z }, { sideways: angle }, () => {
      addBox(x - 0.03, y - 0.03, z - 5, x + 0.03, y + 0.03, z + 8, '#b9733f');
      addBox(x - 0.03, y - 0.1, z + 8, x + 0.03, y + 0.1, z + 10, '#ee6a5b');
      addBox(x - 0.035, y - 0.13, z - 10, x + 0.035, y + 0.13, z - 4, '#b4bdd4');
      addBox(x - 0.035, y - 0.07, z - 13, x + 0.035, y + 0.07, z - 10, '#b4bdd4');
    });
}

/** A tall glass with a straw. */
function createJuice(colour: string): BuildProp {
  return ({ addCylinder, addBox }, { x, y, z }) => {
    addCylinder(x, y, 0.08, z, z + 7, colour, { taper: -0.03 });
    addCylinder(x, y, 0.11, z + 7, z + 8, '#e9f6ff');
    addBox(x - 0.02, y + 0.02, z + 8, x + 0.02, y + 0.06, z + 12, '#ee6a5b');
  };
}

function createBowl({ soup, noodles, topping }: FullBowl): BuildProp {
  return ({ addCylinder, addBall }, { x, y, z }) => {
    addCylinder(x, y, 0.1, z, z + 5, '#f6efe2', { taper: -0.09 });
    addCylinder(x, y, 0.18, z + 3, z + 4, '#a83f3f', { taper: -0.016 });
    addCylinder(x, y, 0.17, z + 5, z + 5.6, SOUPS[soup].colour);
    addBall({ x: x - 0.04, y: y + 0.07, z: z + 5.6 }, { x: 0.09, y: 0.08, z: 1.4 }, NOODLES[noodles].colour);
    addBall({ x: x + 0.05, y: y - 0.06, z: z + 5.8 }, { x: 0.07, y: 0.07, z: 1.5 }, TOPPINGS[topping].colour);
  };
}

/** A ladle of soup on its way to the bowl. */
function createLadle(colour: string): BuildProp {
  return ({ addCylinder, addBox }, { x, y, z }) => {
    addCylinder(x, y, 0.08, z, z + 4, '#8d96b3', { taper: -0.03 });
    addCylinder(x, y, 0.09, z + 4, z + 4.6, colour);
    addBox(x - 0.02, y + 0.08, z + 3, x + 0.02, y + 0.12, z + 12, '#b9733f');
  };
}

function createNest(colour: string): BuildProp {
  return ({ addBall }, { x, y, z }) => {
    addBall({ x, y, z: z + 2.5 }, { x: 0.14, y: 0.14, z: 2.6 }, colour);
    addBall({ x: x + 0.05, y: y + 0.04, z: z + 4.6 }, { x: 0.07, y: 0.07, z: 1.2 }, colour);
  };
}

function createSlice(topping: ToppingId): BuildProp {
  const { colour, middle } = TOPPINGS[topping];

  return ({ addCylinder, addBall }, { x, y, z }) => {
    addCylinder(x, y, 0.12, z, z + 2, colour);
    addBall({ x, y, z: z + 2 }, { x: 0.06, y: 0.06, z: 1.2 }, middle);
  };
}

/** Things to carry. Their parts are one shape, because lines would hide most of something this small. */
export const PROPS = {
  coffee({ addCylinder }, { x, y, z }) {
    addCylinder(x, y, 0.1, z, z + 5, '#ee5a5a', { taper: -0.02 });
    addCylinder(x, y, 0.085, z + 5, z + 5.5, '#6b3f24');
  },

  cake({ addCylinder, addBall }, { x, y, z }) {
    addCylinder(x, y, 0.17, z, z + 1, PAPER);
    addCylinder(x, y, 0.12, z + 1, z + 4, '#8a5230');
    addCylinder(x, y, 0.12, z + 4, z + 6, '#f7c6d9', { bevel: 0.03 });
    addBall({ x, y, z: z + 7 }, { x: 0.05, y: 0.05, z: 1.5 }, '#e0433d');
  },

  book({ addBox, addMark }, { x, y, z }) {
    const cover = '#5ec8ff';
    addBox(x - 0.06, y - 0.15, z, x - 0.03, y + 0.15, z + 9, cover);
    addBox(x - 0.03, y - 0.13, z, x + 0.03, y + 0.13, z + 8, PAPER);
    addBox(x + 0.03, y - 0.15, z, x + 0.06, y + 0.15, z + 9, cover);
    addMark({ x: x + 0.06, y, z: z + 5.5 }, 3, 3, '#ffc94d');
  },

  comic({ addBox, addMark }, { x, y, z }) {
    addBox(x - 0.02, y - 0.16, z, x + 0.02, y + 0.16, z + 9, '#ffc94d');
    addMark({ x: x + 0.02, y, z: z + 6.5 }, 4, 2, '#ee5a5a');
    addMark({ x: x + 0.02, y, z: z + 3 }, 4, 3, '#4fd1b8');
  },

  basketball({ addBall, addMark }, { x, y, z }) {
    const centre = { x, y, z: z + 4.5 };
    const front = { ...centre, x: x + 0.19 };
    addBall(centre, { x: 0.2, y: 0.2, z: 4.5 }, BASKETBALL);
    addMark(front, 1, 9, BASKETBALL_SEAM);
    addMark(front, 9, 1, BASKETBALL_SEAM);
  },

  seedBag({ addBox, addMark }, { x, y, z }) {
    addBox(x - 0.05, y - 0.13, z, x + 0.05, y + 0.13, z + 8, PAPER, { taper: [0.03, 0] });
    addBox(x - 0.025, y - 0.13, z + 8, x + 0.025, y + 0.13, z + 10, '#f2637e');
    addMark({ x: x + 0.04, y, z: z + 4.5 }, 3, 3, '#ffc94d');
  },

  wateringCan({ addCylinder, addBox, turnParts }, { x, y, z }) {
    const tin = '#5cb8d8';
    const handle = '#3f93b3';
    addCylinder(x, y, 0.14, z, z + 7, tin, { taper: 0.02 });
    turnParts({ x: x + 0.1, y, z: z + 2 }, { forward: 35 }, () =>
      addBox(x + 0.1, y - 0.03, z + 1, x + 0.36, y + 0.03, z + 3, tin),
    );
    addBox(x - 0.2, y - 0.03, z + 3, x - 0.16, y + 0.03, z + 9, handle);
    addBox(x - 0.18, y - 0.03, z + 8, x + 0.06, y + 0.03, z + 9, handle);
  },

  compostBucket({ addCylinder, addBall, addMark }, { x, y, z }) {
    addCylinder(x, y, 0.12, z, z + 6, '#4fa565', { taper: -0.04 });
    addBall({ x, y, z: z + 6 }, { x: 0.13, y: 0.13, z: 2.6 }, '#5b3a2c', { minZ: z + 6 });
    addMark({ x: x + 0.14, y, z: z + 3.5 }, 2, 2, '#a7e0a0');
  },

  petBowl({ addCylinder, addBall }, { x, y, z }) {
    addCylinder(x, y, 0.15, z, z + 4, '#ee6a5b', { taper: -0.03 });
    addBall({ x, y, z: z + 4 }, { x: 0.14, y: 0.14, z: 2.4 }, '#a8683a', { minZ: z + 4 });
  },

  brush({ addBox }, { x, y, z }) {
    addBox(x - 0.05, y - 0.04, z, x + 0.03, y + 0.04, z + 5, '#b9733f');
    addBox(x - 0.06, y - 0.1, z + 5, x + 0.02, y + 0.1, z + 12, '#b9733f', { chamfer: 0.03 });
    addBox(x + 0.02, y - 0.08, z + 6, x + 0.08, y + 0.08, z + 11, '#e9edf6');
  },

  fishingRod({ addBox, turnParts }, { x, y, z }) {
    turnParts({ x, y, z }, { forward: -40 }, () => {
      addBox(x - 0.04, y - 0.04, z - 5, x + 0.04, y + 0.04, z + 3, '#2a2740');
      addBox(x - 0.025, y - 0.025, z + 3, x + 0.025, y + 0.025, z + 22, '#b9733f');
    });
  },

  toyBall({ addBall, addMark }, { x, y, z }) {
    addBall({ x, y, z: z + 3.2 }, { x: 0.14, y: 0.14, z: 3.2 }, '#cfe34a');
    addMark({ x: x + 0.13, y, z: z + 3.5 }, 4, 1, PAPER);
  },

  cocoa({ addCylinder, addBox, addBall }, { x, y, z }) {
    addCylinder(x, y, 0.12, z, z + 6, '#7b5fc0', { taper: -0.015 });
    addBox(x - 0.02, y + 0.1, z + 1, x + 0.02, y + 0.2, z + 5, '#7b5fc0');
    addCylinder(x, y, 0.1, z + 6, z + 6.5, '#6b3f24');
    addBall({ x: x + 0.03, y, z: z + 7 }, { x: 0.05, y: 0.05, z: 1.2 }, PAPER);
    addBall({ x: x - 0.04, y: y + 0.04, z: z + 7 }, { x: 0.045, y: 0.045, z: 1.2 }, '#f7c6d9');
  },

  blanket({ addBox }, { x, y, z }) {
    ['#8fd3e8', '#fffdf6', '#8fd3e8'].forEach((colour, i) =>
      addBox(x - 0.14, y - 0.2, z + i * 2, x + 0.14, y + 0.2, z + i * 2 + 2, colour, { chamfer: 0.04 }),
    );
  },

  polishCloth({ addBox, addMark }, { x, y, z }) {
    addBox(x - 0.1, y - 0.12, z, x + 0.1, y + 0.12, z + 4, '#f7c6d9', { chamfer: 0.05, taper: 0.02 });
    addBox(x - 0.05, y - 0.15, z + 3, x + 0.05, y + 0.15, z + 6, '#fffdf6', { chamfer: 0.03 });
    addMark({ x: x + 0.05, y, z: z + 5 }, 2, 2, '#8fd3e8');
  },

  redJuice: createJuice(MIXES.redJuice.colour),
  yellowJuice: createJuice(MIXES.yellowJuice.colour),
  blueJuice: createJuice(MIXES.blueJuice.colour),
  orangeJuice: createJuice(MIXES.orangeJuice.colour),
  greenJuice: createJuice(MIXES.greenJuice.colour),
  purpleJuice: createJuice(MIXES.purpleJuice.colour),

  ...createForBowls(createBowl),
  redSoup: createLadle(SOUPS.red.colour),
  greenSoup: createLadle(SOUPS.green.colour),
  thinNoodles: createNest(NOODLES.thin.colour),
  thickNoodles: createNest(NOODLES.thick.colour),
  slicedEgg: createSlice('egg'),
  fishCake: createSlice('fishCake'),
  mushroom: createSlice('mushroom'),

  strawberry({ addBall, addBox }, { x, y, z }) {
    addBall({ x, y, z: z + 3 }, { x: 0.13, y: 0.13, z: 3.8 }, FRUIT_COLOURS.strawberry);
    addBox(x - 0.08, y - 0.08, z + 6, x + 0.08, y + 0.08, z + 8, '#4fa565', { taper: 0.04 });
  },

  pineapple({ addBall, addBox, addMark }, { x, y, z }) {
    addBall({ x, y, z: z + 4 }, { x: 0.14, y: 0.14, z: 5.5 }, FRUIT_COLOURS.pineapple);
    addMark({ x: x + 0.14, y, z: z + 4 }, 3, 1, '#d99a2b');
    addBox(x - 0.07, y - 0.07, z + 8, x + 0.07, y + 0.07, z + 13, '#4fa565', { taper: 0.05 });
  },

  blueberry({ addBall, addMark }, { x, y, z }) {
    addBall({ x, y, z: z + 3 }, { x: 0.13, y: 0.13, z: 3.4 }, FRUIT_COLOURS.blueberry);
    addMark({ x, y, z: z + 6 }, 2, 1, '#2f3f8a');
  },

  bookWingsUp: createFlyingBook(38),
  bookWingsDown: createFlyingBook(-14),

  wand({ addBox }, { x, y, z }) {
    addBox(x - 0.025, y - 0.025, z - 4, x + 0.025, y + 0.025, z + 11, '#8a5a3c');
    addBox(x - 0.025, y - 0.025, z + 11, x + 0.025, y + 0.025, z + 14, PAPER, { isGlowing: true });
  },

  broom({ addBox, addCylinder }, { x, y, z }) {
    addBox(x - 0.03, y - 0.03, z - 9, x + 0.03, y + 0.03, z + 14, '#b9733f');
    addCylinder(x, y, 0.07, z + 13, z + 15, '#ffc94d');
    addCylinder(x, y, 0.08, z + 15, z + 22, '#e0b050', { taper: -0.06 });
  },

  spool({ startShape, addCylinder, addBox }, { x, y, z }) {
    addCylinder(x, y, 0.15, z - 1, z + 1, '#a5683a');
    addCylinder(x, y, 0.11, z + 1, z + 7, '#e08a4f');
    startShape();
    addCylinder(x, y, 0.15, z + 7, z + 9, '#a5683a');
    addBox(x + 0.1, y + 0.06, z - 5, x + 0.13, y + 0.09, z + 4, '#e08a4f');
  },

  cogPart({ addCylinder, addBox, turnParts }, { x, y, z }) {
    const centre = { x, y, z: z + 5 };

    for (let i = 0; i < 8; i++) {
      turnParts(centre, { sideways: i * 45 }, () =>
        addBox(x - 0.04, y - 0.035, z + 8, x + 0.04, y + 0.035, z + 10.6, '#e0a63c'),
      );
    }

    turnParts(centre, { forward: -90 }, () => {
      addCylinder(x, y, 0.2, z + 4.2, z + 5.8, '#e0a63c');
      addCylinder(x, y, 0.08, z + 5.8, z + 6.4, '#a8702c');
    });
  },

  bulb({ addCylinder, addBall, addMark }, { x, y, z }) {
    addCylinder(x, y, 0.07, z - 1, z + 3, '#a8702c');
    addBall({ x, y, z: z + 7 }, { x: 0.14, y: 0.14, z: 4.4 }, '#fff0a8');
    addMark({ x: x + 0.14, y, z: z + 7 }, 2, 1, '#ff9f43');
  },

  spring({ addCylinder }, { x, y, z }) {
    for (let i = 0; i < 5; i++) {
      addCylinder(x, y, 0.1, z + i * 2.6, z + i * 2.6 + 1.3, '#a3abc4');
      addCylinder(x, y, 0.06, z + i * 2.6 + 1.3, z + i * 2.6 + 2.6, '#5d6588');
    }
  },

  oilCan({ addCylinder, addBox }, { x, y, z }) {
    addCylinder(x, y, 0.14, z - 1, z + 5, '#2fa59a');
    addCylinder(x, y, 0.13, z + 5, z + 9, '#2fa59a', { taper: 0.1 });
    addBox(x - 0.02, y - 0.02, z + 9, x + 0.02, y + 0.02, z + 13, '#e0a63c');
  },

  battery({ addCylinder }, { x, y, z }) {
    addCylinder(x, y, 0.12, z - 1, z + 3, '#34324f');
    addCylinder(x, y, 0.12, z + 3, z + 9, '#6fe08f');
    addCylinder(x, y, 0.05, z + 9, z + 11, '#e0a63c');
  },

  shovel: createShovel(0),
  shovelTilted: createShovel(16),

  oar({ addBox }, { x, y, z }) {
    addBox(x - 0.03, y - 0.03, z - 8, x + 0.03, y + 0.03, z + 10, '#d9a263');
    addBox(x - 0.03, y - 0.09, z + 9, x + 0.03, y + 0.09, z + 11, '#d9a263');
    addBox(x - 0.035, y - 0.11, z - 17, x + 0.035, y + 0.11, z - 7, '#4fa59b', { taper: [0, 0.04] });
  },

  chest({ addBox, addMark }, { x, y, z }) {
    addBox(x - 0.13, y - 0.22, z, x + 0.13, y + 0.22, z + 6, '#a5683a');
    addBox(x - 0.13, y - 0.22, z + 6, x + 0.13, y + 0.22, z + 10, '#b9794a', { taper: [0.06, 0] });
    addMark({ x: x + 0.13, y, z: z + 6 }, 2, 3, '#ffc94d');
  },

  starWand({ addBox, addBall }, { x, y, z }) {
    const tip = z + 12;
    addBox(x - 0.025, y - 0.025, z - 4, x + 0.025, y + 0.025, tip, '#7b5fc0');
    addBall({ x, y, z: tip }, { x: 0.08, y: 0.1, z: 2.2 }, '#ffd75e');
    addBox(x - 0.03, y - 0.2, tip - 0.5, x + 0.03, y + 0.2, tip + 1.5, '#ffd75e', { isGlowing: true });
    addBox(x - 0.03, y - 0.05, tip - 3, x + 0.03, y + 0.05, tip + 5, '#ffd75e', { isGlowing: true });
  },

  flowerWand({ addBox, addBall, addMark }, { x, y, z }) {
    const tip = z + 12;
    addBox(x - 0.025, y - 0.025, z - 4, x + 0.025, y + 0.025, tip, '#6fa53c');

    for (const [side, up] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      addBall({ x, y: y + side * 0.11, z: tip + up * 2.4 }, { x: 0.07, y: 0.09, z: 2 }, '#f08bb8');
    }

    addBall({ x, y, z: tip }, { x: 0.09, y: 0.07, z: 1.5 }, '#ffd84a');
    addMark({ x: x + 0.09, y, z: tip }, 2, 2, '#ffd84a');
  },

  crystalWand({ addBox, addCylinder }, { x, y, z }) {
    addBox(x - 0.025, y - 0.025, z - 4, x + 0.025, y + 0.025, z + 8, '#8a5a3c');
    addCylinder(x, y, 0.04, z + 8, z + 11, '#4aa9e0', { taper: -0.08, isGlowing: true });
    addCylinder(x, y, 0.12, z + 11, z + 18, '#8fdcff', { taper: 0.11, isGlowing: true });
  },
} satisfies Record<string, BuildProp>;

export type PropName = keyof typeof PROPS;
