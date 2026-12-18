import { mixColours, shadeColour } from '../drawing/colour';
import { COLOURS, DANCE_COLOURS } from '../drawing/palette';
import { fillEllipse, fillPolygon, projectPoint } from '../drawing/pixels';
import { createRandom } from '../random';
import type { Context2D, Fill, Furniture, Vector } from '../types';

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

/** Draws a custom shape around the given point, which is the middle of the tile on the sprite. */
export type DrawShape = (context: Context2D, x: number, y: number) => void;

/** Adds a custom shape that does not rotate. Its bounds are only used to sort it by depth. */
export type AddShape = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  draw: DrawShape,
) => void;

/** Room conditions that change how furniture looks. */
export interface Surroundings {
  musicOn: boolean;
  beat: number;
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
  /** Size in tiles, before rotation. */
  width: number;
  depth: number;
  seats?: Vector[];
  seatHeight?: number;
  /** Whether the state of the item changes how it looks. */
  hasState?: boolean;
  frameCount?: number;
  framesPerSecond?: number;
  /** What happens when it is clicked. */
  action?: 'toggleLamp' | 'toggleMusic';
  getLight?: (furniture: Furniture, surroundings: Surroundings) => FurnitureLight | null;
}

export interface SolidDefinition extends BaseDefinition {
  isFlat?: false;
  build: (addBox: AddBox, addShape: AddShape, state: number, frame: number) => void;
}

/** Lies on the floor and can be walked over. */
export interface FlatDefinition extends BaseDefinition {
  isFlat: true;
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

export type FurnitureDefinition = (SolidDefinition | FlatDefinition) & { id: string };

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

// A box reads as: from corner (x, y, z), to corner (x, y, z), colour. x and y are in tiles, z is in pixels.
const ITEMS: Record<string, SolidDefinition | FlatDefinition> = {
  chair: {
    name: 'Chair',
    width: 1,
    depth: 1,
    seats: [[0, 0]],
    seatHeight: 12,
    build(addBox) {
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
    build(addBox) {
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
    build(addBox) {
      const fabric = COLOURS.mustard;
      addBox(0.08, 0.08, 0, 0.92, 0.92, 8, shadeColour(fabric, -0.15));
      addBox(0.3, 0.24, 8, 0.92, 0.76, 11, shadeColour(fabric, 0.12));
      addBox(0.08, 0.08, 8, 0.3, 0.92, 25, fabric, 'back');
      addBox(0.3, 0.08, 8, 0.92, 0.24, 16, fabric, 'leftArm');
      addBox(0.3, 0.76, 8, 0.92, 0.92, 16, fabric, 'rightArm');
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
    build(addBox) {
      const fabric = COLOURS.coral;
      addBox(0.08, 0.08, 0, 0.92, 1.92, 8, shadeColour(fabric, -0.18));
      addBox(0.3, 0.24, 8, 0.92, 0.98, 11, shadeColour(fabric, 0.1));
      addBox(0.3, 1.02, 8, 0.92, 1.76, 11, shadeColour(fabric, 0.1));
      addBox(0.08, 0.08, 8, 0.3, 1.92, 25, fabric, 'back');
      addBox(0.3, 0.08, 8, 0.92, 0.24, 16, fabric, 'leftArm');
      addBox(0.3, 1.76, 8, 0.92, 1.92, 16, fabric, 'rightArm');
    },
  },

  table: {
    name: 'Café table',
    width: 1,
    depth: 1,
    build(addBox) {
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
    build(addBox) {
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
    build(addBox, addShape) {
      addBox(0.3, 0.3, 0, 0.7, 0.7, 10, COLOURS.pot);
      addShape(0.2, 0.2, 10, 0.8, 0.8, 36, (context, x, y) => {
        const potTop = y - 10;
        fillEllipse(context, x, potTop - 9, 2, 9, COLOURS.leaf);
        fillEllipse(context, x - 6, potTop - 11, 5, 4, COLOURS.leaf);
        fillEllipse(context, x + 6, potTop - 10, 5, 4, shadeColour(COLOURS.leaf, -0.12));
        fillEllipse(context, x, potTop - 17, 7, 6, COLOURS.leaf);
        fillEllipse(context, x - 4, potTop - 22, 4, 4, COLOURS.lightLeaf);
        fillEllipse(context, x + 5, potTop - 20, 4, 3, COLOURS.lightLeaf);
        fillEllipse(context, x - 7, potTop - 12, 2, 1, COLOURS.lightLeaf);
        fillEllipse(context, x + 1, potTop - 16, 3, 2, COLOURS.lightLeaf);
      });
    },
  },

  lamp: {
    name: 'Floor lamp',
    width: 1,
    depth: 1,
    hasState: true,
    action: 'toggleLamp',
    getLight: (lamp) => (lamp.state ? { z: 34, radius: 76, colour: '#ffd98a', intensity: 1 } : null),
    build(addBox, addShape, isOn) {
      addBox(0.36, 0.36, 0, 0.64, 0.64, 2, COLOURS.dark);
      addBox(0.47, 0.47, 2, 0.53, 0.53, 32, COLOURS.metal);
      addShape(0.3, 0.3, 32, 0.7, 0.7, 46, (context, x, y) => {
        const bottom = y - 30;
        const top = bottom - 14;
        const colour = isOn ? '#ffe9a6' : '#b9ad94';
        const lampshade: Vector[] = [
          [x - 4, top],
          [x + 4, top],
          [x + 8, bottom],
          [x - 8, bottom],
        ];
        const leftHalf: Vector[] = [
          [x - 4, top],
          [x, top],
          [x, bottom],
          [x - 8, bottom],
        ];

        fillPolygon(context, lampshade, colour);
        fillPolygon(context, leftHalf, shadeColour(colour, isOn ? 0.25 : 0.12));
        context.fillStyle = isOn ? '#fffbe0' : '#8f856f';
        context.fillRect(x - 7, bottom - 1, 14, 1);
      });
    },
  },

  shelf: {
    name: 'Bookshelf',
    width: 1,
    depth: 1,
    build(addBox) {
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
    build(addBox) {
      addBox(0.1, 0, 0, 0.72, 1, 15, COLOURS.navy);
      addBox(0.72, 0.06, 3, 0.76, 0.94, 12, shadeColour(COLOURS.navy, 0.18));
      addBox(0.04, 0, 15, 0.86, 1, 18, COLOURS.wood);
    },
  },

  arcade: {
    name: 'Arcade',
    width: 1,
    depth: 1,
    frameCount: 2,
    framesPerSecond: 2,
    getLight: () => ({ z: 24, radius: 38, colour: '#5ef2ff', intensity: 0.55 }),
    build(addBox, _addShape, _state, frame) {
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
    build(addBox, _addShape, isPlaying, frame) {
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
    frameCount: 2,
    framesPerSecond: 1.4,
    getLight: () => ({ z: 18, radius: 40, colour: '#7fe4ff', intensity: 0.5 }),
    build(addBox, addShape, _state, frame) {
      addBox(0.1, 0.1, 0, 0.9, 0.9, 10, COLOURS.navy);
      addBox(0.12, 0.12, 10, 0.88, 0.88, 26, { top: '#c6f1fb', left: '#58c3e6', right: '#3aa3cf' });
      addShape(0.88, 0.12, 10, 0.9, 0.88, 26, (context, x, y) => {
        // Orange fish, whose tail changes sides
        context.fillStyle = '#ffb347';
        context.fillRect(x - 9 + frame * 2, y - 8, 3, 2);
        context.fillRect(x - 10 + frame * 6, y - 8, 1, 2);

        // Coral fish
        context.fillStyle = '#ff7a6b';
        context.fillRect(x + 5 - frame, y - 13, 3, 2);

        // Air bubbles
        context.fillStyle = '#e9fbff';
        context.fillRect(x - 3, y - 16 + frame, 1, 1);
        context.fillRect(x + 9, y - 6 - frame, 1, 1);

        // Water plants
        context.fillStyle = '#3f9a5a';
        context.fillRect(x - 12, y - 4, 1, 4);
        context.fillRect(x + 11, y - 5, 1, 4);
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
  Object.entries(ITEMS).map(([id, item]) => [id, { ...item, id }]),
);
