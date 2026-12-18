import { mixColours, shadeColour } from '../drawing/colour';
import { COLOURS, DANCE_COLOURS } from '../drawing/palette';
import { fillPolygon, projectPoint } from '../drawing/pixels';
import type { WallSurface } from '../drawing/walls';
import { createRandom } from '../random';
import type { Sky } from '../rendering/sky';
import type { Context2D, Fill, Furniture, Point3D, Vector } from '../types';
import { UNLOCKABLE_ITEMS } from './unlockableItems';
import { WALL_ITEMS } from './wallItems';

/** Parts of a seat that are drawn in front of whoever is sitting, depending on the rotation. */
export type SeatPart = 'back' | 'leftArm' | 'rightArm';

export type AddBox = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  fill: Fill,
  seatPart?: SeatPart,
) => void;

/** Adds a box whose top is smaller than its bottom, by the taper (in tiles) on every side. */
export type AddTaperedBox = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  taper: number,
  fill: Fill,
) => void;

/** Adds a see-through box, which is drawn over everything inside it. */
export type AddGlass = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  fill: Fill,
) => void;

export type AddLeaf = (stem: Point3D, tip: Point3D, width: number, colour: string) => void;

/** The shapes that furniture is made of. They all turn along when the item is rotated. */
export interface ShapeBuilder {
  addBox: AddBox;
  addTaperedBox: AddTaperedBox;
  addGlass: AddGlass;
  addLeaf: AddLeaf;
}

/** Room conditions that change how furniture looks. */
export interface Surroundings {
  musicOn: boolean;
  beat: number;
}

/** Room conditions that change how items on a wall look. */
export interface WallSurroundings {
  /** The colour of painted wood in the current wall style. */
  trim: string;
  sky: Sky;
  /** From 0 (day) to 1 (night). */
  darkness: number;
  /** Seconds since the start. */
  now: number;
}

export interface FurnitureLight {
  /** Height above the floor. */
  z: number;
  radius: number;
  colour: string;
  intensity: number;
  /** Adds colour, but does not push back the dark. */
  glowOnly?: boolean;
}

interface BaseDefinition {
  name: string;
  /** In coins. Without a price, the item is free. */
  unlockPrice?: number;
  /** Size in tiles, before rotation. */
  width: number;
  depth: number;
  seats?: Vector[];
  seatHeight?: number;
  /** Whether the state of the item changes how it looks. */
  hasState?: boolean;
  frameCount?: number;
  framesPerSecond?: number;
  /** Whether it is a bar counter with something on it, so it can stand between other counters. */
  isCounter?: boolean;
  /** What happens when it is clicked. */
  action?: 'toggleLamp' | 'toggleMusic';
  getLight?: (furniture: Furniture, surroundings: Surroundings) => FurnitureLight | null;
}

export interface SolidDefinition extends BaseDefinition {
  isFlat?: false;
  isOnWall?: false;
  build: (shapes: ShapeBuilder, state: number, frame: number) => void;
}

/** Lies on the floor and can be walked over. */
export interface FlatDefinition extends BaseDefinition {
  isFlat: true;
  isOnWall?: false;
  /** Draws the item. The size is after rotation. Without furniture, draws a preview. */
  draw: (
    context: Context2D,
    origin: Vector,
    width: number,
    depth: number,
    furniture: Furniture | null,
    surroundings: Surroundings,
  ) => void;
}

/** Hangs on a wall, always at the same height. Its depth is how many tiles of the wall it covers. */
export interface WallDefinition extends BaseDefinition {
  isFlat?: false;
  isOnWall: true;
  /** It covers no floor. */
  width: 0;
  /** In pixels above the floor. */
  bottom: number;
  top: number;
  /** The part that lets light through: across in tiles from its left edge, height in pixels above the floor. */
  glass?: { left: number; right: number; bottom: number; top: number };
  draw: (wall: WallSurface, surroundings: WallSurroundings) => void;
}

export type FurnitureDefinition = (SolidDefinition | FlatDefinition | WallDefinition) & { id: string };

function getDanceTileColour(tile: Furniture, { musicOn, beat }: Surroundings): string {
  const step = musicOn ? Math.floor(beat) : 0;
  const colour = DANCE_COLOURS[(tile.x * 3 + tile.y * 5 + step) % DANCE_COLOURS.length];

  return musicOn ? shadeColour(colour, (1 - (beat % 1)) * 0.3) : colour;
}

/** Fills the floor under an item, leaving a margin on every side. */
function fillFloorArea(
  context: Context2D,
  origin: Vector,
  width: number,
  depth: number,
  margin: number,
  colour: string,
): void {
  const corners = [
    projectPoint(origin, margin, margin),
    projectPoint(origin, width - margin, margin),
    projectPoint(origin, width - margin, depth - margin),
    projectPoint(origin, margin, depth - margin),
  ];

  fillPolygon(context, corners, colour);
}

function addCounter(addBox: AddBox): void {
  addBox(0.1, 0, 0, 0.72, 1, 15, COLOURS.navy);
  addBox(0.72, 0.06, 3, 0.76, 0.94, 12, shadeColour(COLOURS.navy, 0.18));
  addBox(0.04, 0, 15, 0.86, 1, 18, COLOURS.wood);
}

// A box reads as: from corner (x, y, z), to corner (x, y, z), colour. x and y are in tiles, z is in pixels.
const FLOOR_ITEMS: Record<string, SolidDefinition | FlatDefinition> = {
  chair: {
    name: 'Chair',
    width: 1,
    depth: 1,
    seats: [[0, 0]],
    seatHeight: 12,
    build({ addBox }) {
      addBox(0.18, 0.18, 0, 0.3, 0.3, 9, COLOURS.darkWood);
      addBox(0.7, 0.18, 0, 0.82, 0.3, 9, COLOURS.darkWood);
      addBox(0.18, 0.7, 0, 0.3, 0.82, 9, COLOURS.darkWood);
      addBox(0.7, 0.7, 0, 0.82, 0.82, 9, COLOURS.darkWood);
      addBox(0.14, 0.14, 9, 0.86, 0.86, 12, COLOURS.teal);
      addBox(0.14, 0.14, 12, 0.27, 0.86, 27, COLOURS.wood, 'back');
    },
  },

  stool: {
    name: 'Stool',
    width: 1,
    depth: 1,
    seats: [[0, 0]],
    seatHeight: 15,
    build({ addBox }) {
      addBox(0.3, 0.3, 0, 0.7, 0.7, 2, COLOURS.dark);
      addBox(0.44, 0.44, 2, 0.56, 0.56, 12, COLOURS.metal);
      addBox(0.24, 0.24, 12, 0.76, 0.76, 15, COLOURS.coral);
    },
  },

  armchair: {
    name: 'Armchair',
    width: 1,
    depth: 1,
    seats: [[0, 0]],
    seatHeight: 11,
    build({ addBox }) {
      const fabric = COLOURS.mustard;
      addBox(0.08, 0.08, 0, 0.92, 0.92, 8, shadeColour(fabric, -0.15));
      addBox(0.3, 0.24, 8, 0.92, 0.76, 11, shadeColour(fabric, 0.12));
      addBox(0.08, 0.08, 8, 0.3, 0.92, 25, fabric, 'back');
      addBox(0.3, 0.08, 8, 0.92, 0.24, 15, fabric, 'leftArm');
      addBox(0.3, 0.76, 8, 0.92, 0.92, 15, fabric, 'rightArm');
    },
  },

  sofa: {
    name: 'Sofa',
    width: 1,
    depth: 2,
    seats: [
      [0, 0],
      [0, 1],
    ],
    seatHeight: 11,
    build({ addBox }) {
      const fabric = COLOURS.coral;
      addBox(0.08, 0.08, 0, 0.92, 1.92, 8, shadeColour(fabric, -0.18));
      addBox(0.3, 0.24, 8, 0.92, 0.98, 11, shadeColour(fabric, 0.1));
      addBox(0.3, 1.02, 8, 0.92, 1.76, 11, shadeColour(fabric, 0.1));
      addBox(0.08, 0.08, 8, 0.3, 1.92, 25, fabric, 'back');
      addBox(0.3, 0.08, 8, 0.92, 0.24, 15, fabric, 'leftArm');
      addBox(0.3, 1.76, 8, 0.92, 1.92, 15, fabric, 'rightArm');
    },
  },

  table: {
    name: 'Café table',
    width: 1,
    depth: 1,
    build({ addBox }) {
      addBox(0.3, 0.3, 0, 0.7, 0.7, 2, COLOURS.dark);
      addBox(0.43, 0.43, 2, 0.57, 0.57, 14, COLOURS.metal);
      addBox(0.08, 0.08, 14, 0.92, 0.92, 17, COLOURS.cream);
      addBox(0.38, 0.4, 17, 0.5, 0.52, 22, COLOURS.coral);
      addBox(0.56, 0.56, 17, 0.66, 0.66, 19, COLOURS.teal);
    },
  },

  coffee: {
    name: 'Coffee table',
    width: 1,
    depth: 2,
    build({ addBox }) {
      addBox(0.2, 0.2, 0, 0.3, 0.3, 7, COLOURS.darkWood);
      addBox(0.7, 0.2, 0, 0.8, 0.3, 7, COLOURS.darkWood);
      addBox(0.2, 1.7, 0, 0.3, 1.8, 7, COLOURS.darkWood);
      addBox(0.7, 1.7, 0, 0.8, 1.8, 7, COLOURS.darkWood);
      addBox(0.14, 0.14, 7, 0.86, 1.86, 10, COLOURS.wood);
      addBox(0.3, 0.4, 10, 0.66, 0.9, 11, COLOURS.teal);
      addBox(0.42, 1.3, 10, 0.56, 1.44, 14, COLOURS.cream);
    },
  },

  plant: {
    name: 'Monstera',
    width: 1,
    depth: 1,
    build({ addBox, addLeaf }) {
      addBox(0.3, 0.3, 0, 0.7, 0.7, 10, COLOURS.pot);
      addBox(0.36, 0.36, 10, 0.64, 0.64, 11, COLOURS.dark);
      addBox(0.46, 0.46, 11, 0.54, 0.54, 22, shadeColour(COLOURS.leaf, -0.3));

      // Rings of leaves that arch outwards from the stem. The higher ones stand more upright.
      const rings = [
        { stemHeight: 13, tipHeight: 15, length: 0.6, width: 0.36, turn: 0.5, colour: shadeColour(COLOURS.leaf, -0.1) },
        { stemHeight: 16, tipHeight: 22, length: 0.52, width: 0.36, turn: 0, colour: COLOURS.leaf },
        { stemHeight: 20, tipHeight: 29, length: 0.38, width: 0.32, turn: 0.5, colour: COLOURS.leaf },
        { stemHeight: 22, tipHeight: 34, length: 0.2, width: 0.3, turn: 0, colour: COLOURS.lightLeaf },
      ];
      const leavesPerRing = 4;

      for (const { stemHeight, tipHeight, length, width, turn, colour } of rings) {
        for (let i = 0; i < leavesPerRing; i++) {
          const angle = ((i + turn) / leavesPerRing) * Math.PI * 2;
          const tip = { x: 0.5 + Math.cos(angle) * length, y: 0.5 + Math.sin(angle) * length, z: tipHeight };
          addLeaf({ x: 0.5, y: 0.5, z: stemHeight }, tip, width, colour);
        }
      }
    },
  },

  lamp: {
    name: 'Floor lamp',
    width: 1,
    depth: 1,
    hasState: true,
    action: 'toggleLamp',
    getLight: (lamp) => (lamp.state ? { z: 34, radius: 76, colour: '#ffd98a', intensity: 1 } : null),
    build({ addBox, addTaperedBox }, isOn) {
      const shade = isOn ? '#ffe9a6' : '#b9ad94';
      const shadeSides = {
        top: shadeColour(shade, isOn ? 0.5 : 0.2),
        left: shadeColour(shade, isOn ? 0.25 : 0.12),
        right: shade,
      };
      addBox(0.36, 0.36, 0, 0.64, 0.64, 2, COLOURS.dark);
      addBox(0.47, 0.47, 2, 0.53, 0.53, 32, COLOURS.metal);
      addBox(0.25, 0.25, 32, 0.75, 0.75, 33, isOn ? '#fffbe0' : '#8f856f');
      addTaperedBox(0.25, 0.25, 33, 0.75, 0.75, 45, 0.13, shadeSides);
    },
  },

  shelf: {
    name: 'Bookshelf',
    width: 1,
    depth: 1,
    build({ addBox }) {
      addBox(0.06, 0.08, 0, 0.12, 0.92, 40, COLOURS.darkWood);
      addBox(0.12, 0.08, 0, 0.5, 0.14, 40, COLOURS.wood);
      addBox(0.12, 0.86, 0, 0.5, 0.92, 40, COLOURS.wood);

      for (const z of [0, 13, 26, 38]) {
        addBox(0.12, 0.14, z, 0.5, 0.86, z + 2, COLOURS.wood);
      }

      const random = createRandom(7);
      const bookColours = [COLOURS.coral, COLOURS.teal, COLOURS.mustard, COLOURS.plum, COLOURS.navy, COLOURS.cream];

      for (const z of [2, 15, 28]) {
        let y = 0.16;

        while (y < 0.78) {
          const thickness = 0.07 + random() * 0.07;
          const height = 6 + Math.floor(random() * 4);
          const isGap = random() <= 0.18;

          if (!isGap) {
            const colour = bookColours[Math.floor(random() * bookColours.length)];
            addBox(0.2, y, z, 0.44, Math.min(0.84, y + thickness), z + height, colour);
          }

          y += thickness + 0.01;
        }
      }
    },
  },

  counter: {
    name: 'Bar counter',
    width: 1,
    depth: 1,
    build({ addBox }) {
      addCounter(addBox);
    },
  },

  coffeeMachine: {
    name: 'Coffee machine',
    width: 1,
    depth: 1,
    isCounter: true,
    build({ addBox }) {
      addCounter(addBox);

      // Machine, with its controls on the side of the bartender
      addBox(0.14, 0.16, 18, 0.5, 0.84, 34, '#c8453c');
      addBox(0.5, 0.16, 28, 0.64, 0.84, 34, '#c8453c');
      addBox(0.12, 0.14, 34, 0.66, 0.86, 36, COLOURS.metal);
      addBox(0.5, 0.2, 18, 0.66, 0.8, 19, COLOURS.dark);

      // Spouts and cups
      addBox(0.55, 0.3, 25, 0.61, 0.36, 28, COLOURS.dark);
      addBox(0.55, 0.62, 25, 0.61, 0.68, 28, COLOURS.dark);
      addBox(0.53, 0.27, 19, 0.63, 0.39, 22, COLOURS.cream);
      addBox(0.53, 0.59, 19, 0.63, 0.71, 22, COLOURS.cream);
    },
  },

  cakeDisplay: {
    name: 'Cake display',
    width: 1,
    depth: 1,
    isCounter: true,
    build({ addBox, addGlass }) {
      addCounter(addBox);
      addBox(0.14, 0.12, 18, 0.74, 0.88, 19, COLOURS.cream);

      // Cakes
      addBox(0.28, 0.2, 19, 0.56, 0.48, 22, '#8a5230');
      addBox(0.28, 0.2, 22, 0.56, 0.48, 24, '#f7c6d9');
      addBox(0.4, 0.32, 24, 0.45, 0.37, 26, '#e0433d');
      addBox(0.28, 0.56, 19, 0.56, 0.8, 22, COLOURS.mustard);
      addBox(0.28, 0.56, 22, 0.56, 0.8, 23, COLOURS.cream);

      addGlass(0.14, 0.12, 19, 0.74, 0.88, 28, {
        top: 'rgba(230,248,255,.35)',
        left: 'rgba(200,236,250,.3)',
        right: 'rgba(170,214,236,.3)',
      });
    },
  },

  comicRack: {
    name: 'Comic rack',
    width: 1,
    depth: 1,
    build({ addBox }) {
      addBox(0.12, 0.1, 0, 0.6, 0.9, 4, COLOURS.darkWood);
      addBox(0.12, 0.1, 4, 0.24, 0.9, 36, COLOURS.wood);

      const covers = ['#ffc94d', '#ff7a6b', '#4fd1b8', '#5ec8ff', '#f08bb8', '#7b6cf6'];

      // Three shelves, each a bit further back than the one below
      [0.5, 0.42, 0.34].forEach((front, shelf) => {
        const bottom = 4 + shelf * 10;
        addBox(0.24, 0.1, bottom, front, 0.9, bottom + 2, COLOURS.darkWood);

        for (let i = 0; i < 3; i++) {
          const start = 0.14 + i * 0.25;
          const cover = covers[(shelf * 2 + i) % covers.length];
          addBox(front - 0.08, start, bottom + 2, front - 0.04, start + 0.2, bottom + 9, cover);
        }
      });
    },
  },

  arcade: {
    name: 'Arcade',
    width: 1,
    depth: 1,
    frameCount: 2,
    framesPerSecond: 2,
    getLight: () => ({ z: 24, radius: 38, colour: '#5ef2ff', intensity: 0.55 }),
    build({ addBox }, _state, frame) {
      addBox(0.14, 0.14, 0, 0.78, 0.86, 34, COLOURS.plum);
      addBox(0.78, 0.24, 18, 0.82, 0.76, 31, frame ? '#5ef2ff' : '#9bffd9');
      addBox(0.78, 0.2, 11, 0.96, 0.8, 14, COLOURS.dark);
      addBox(0.84, 0.34, 14, 0.9, 0.4, 17, COLOURS.coral);
      addBox(0.14, 0.14, 34, 0.78, 0.86, 39, COLOURS.mustard);
    },
  },

  jukebox: {
    name: 'Jukebox',
    width: 1,
    depth: 1,
    frameCount: 3,
    framesPerSecond: 4,
    action: 'toggleMusic',
    getLight: (_jukebox, { musicOn }) => (musicOn ? { z: 18, radius: 64, colour: '#ff5fa2', intensity: 0.9 } : null),
    build({ addBox }, isPlaying, frame) {
      const casing = '#d9503f';
      const screen = isPlaying ? ['#ffc94d', '#ff5fa2', '#5ec8ff'][frame] : '#2a2740';
      addBox(0.18, 0.14, 0, 0.8, 0.86, 26, casing);
      addBox(0.24, 0.2, 26, 0.74, 0.8, 31, casing);
      addBox(0.32, 0.28, 31, 0.66, 0.72, 34, COLOURS.mustard);
      addBox(0.8, 0.24, 12, 0.84, 0.76, 24, screen);
      addBox(0.8, 0.24, 4, 0.84, 0.76, 10, isPlaying ? '#fff3c4' : '#57507f');
    },
  },

  tank: {
    name: 'Fish tank',
    width: 1,
    depth: 1,
    frameCount: 4,
    framesPerSecond: 2,
    getLight: () => ({ z: 18, radius: 40, colour: '#7fe4ff', intensity: 0.5 }),
    build({ addBox, addGlass }, _state, frame) {
      const stroke = [0, 0.13, 0.26, 0.13][frame];
      const isReturning = frame >= 2;

      addBox(0.1, 0.1, 0, 0.9, 0.9, 10, COLOURS.navy);
      addBox(0.12, 0.12, 10, 0.88, 0.88, 26, { top: '#c6f1fb', left: '#58c3e6', right: '#3aa3cf' });

      // Water plants
      addBox(0.16, 0.76, 10, 0.22, 0.82, 14, COLOURS.leaf);
      addBox(0.26, 0.78, 10, 0.32, 0.84, 13, COLOURS.leaf);
      addBox(0.76, 0.16, 10, 0.82, 0.22, 14, COLOURS.leaf);
      addBox(0.78, 0.26, 10, 0.84, 0.32, 13, COLOURS.leaf);

      // The fish swim back and forth through the middle, which can be seen below the lid from every side.
      // Orange fish, along y
      const orangeStart = 0.24 + stroke;
      const orangeTail = isReturning ? orangeStart + 0.24 : orangeStart - 0.08;
      addBox(0.45, orangeStart, 11, 0.55, orangeStart + 0.24, 14, '#ffa52e');
      addBox(0.48, orangeTail, 11, 0.52, orangeTail + 0.08, 14, '#f07f1c');

      // Coral fish, along x
      const coralStart = 0.5 - stroke;
      const coralTail = isReturning ? coralStart - 0.08 : coralStart + 0.24;
      addBox(coralStart, 0.46, 16, coralStart + 0.24, 0.54, 18, '#ff6a6f');
      addBox(coralTail, 0.48, 16, coralTail + 0.08, 0.52, 18, '#d63f73');

      // Air bubbles
      addBox(0.3, 0.64, 12 + frame, 0.35, 0.69, 13 + frame, '#e9fbff');
      addBox(0.66, 0.34, 15 - frame, 0.71, 0.39, 16 - frame, '#e9fbff');

      addGlass(0.12, 0.12, 10, 0.88, 0.88, 26, {
        top: '#c6f1fb',
        left: 'rgba(88,195,230,.15)',
        right: 'rgba(58,163,207,.15)',
      });
      addBox(0.1, 0.1, 26, 0.9, 0.9, 28, COLOURS.dark);
    },
  },

  rug: {
    name: 'Rug',
    width: 3,
    depth: 2,
    isFlat: true,
    draw(context, origin, width, depth) {
      fillFloorArea(context, origin, width, depth, 0.08, '#f1e3c8');
      fillFloorArea(context, origin, width, depth, 0.2, '#35508f');
      fillFloorArea(context, origin, width, depth, 0.38, '#ee6a5b');
      fillFloorArea(context, origin, width, depth, 0.46, '#35508f');
    },
  },

  dance: {
    name: 'Dance tile',
    width: 1,
    depth: 1,
    isFlat: true,
    getLight(tile, surroundings) {
      if (!surroundings.musicOn) {
        return null;
      }

      return { z: 0, radius: 24, colour: getDanceTileColour(tile, surroundings), intensity: 0.5, glowOnly: true };
    },
    draw(context, origin, width, depth, tile, surroundings) {
      const isLit = surroundings.musicOn || !tile;
      const colour = tile ? getDanceTileColour(tile, surroundings) : DANCE_COLOURS[0];
      const edgeColour = isLit ? colour : mixColours(colour, '#2a2740', 0.62);
      const middleColour = isLit ? shadeColour(colour, 0.3) : mixColours(colour, '#2a2740', 0.5);
      fillFloorArea(context, origin, width, depth, 0, '#1b1730');
      fillFloorArea(context, origin, width, depth, 0.07, edgeColour);
      fillFloorArea(context, origin, width, depth, 0.3, middleColour);
    },
  },
};

export const CATALOGUE: Record<string, FurnitureDefinition> = Object.fromEntries(
  Object.entries({ ...FLOOR_ITEMS, ...WALL_ITEMS, ...UNLOCKABLE_ITEMS }).map(([id, item]) => [id, { ...item, id }]),
);
