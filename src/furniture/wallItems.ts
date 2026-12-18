import { COLOURS } from '../drawing/palette';
import { fillPolygon } from '../drawing/pixels';
import type { WallSurface } from '../drawing/walls';
import type { WallDefinition } from './catalogue';
import { WINDOW } from './window';

/** Letters of the neon sign, with a 1 for every lit dot. */
const NEON_LETTERS: Record<string, string[]> = {
  L: ['1000', '1000', '1000', '1000', '1111'],
  O: ['0110', '1001', '1001', '1001', '0110'],
  F: ['1111', '1000', '1110', '1000', '1000'],
  T: ['111', '010', '010', '010', '010'],
  Y: ['101', '101', '010', '010', '010'],
};

/** The size of a dot in tiles, which is two pixels. */
const NEON_DOT = 0.125;
const NEON_SIGN_DEPTH = 3.5;

/** Puts letters next to each other, with one dark column in between. */
function createNeonRows(text: string): string[] {
  const letters = [...text].map((letter) => NEON_LETTERS[letter]);

  return letters[0].map((_row, i) => letters.map((rows) => rows[i]).join('0'));
}

const NEON_ROWS = createNeonRows('LOFTY');

function drawNeonSign(wall: WallSurface): void {
  const { context } = wall;
  const textStart = (NEON_SIGN_DEPTH - NEON_ROWS[0].length * NEON_DOT) / 2;
  wall.fill(0.1, NEON_SIGN_DEPTH - 0.1, 45, 63, '#1d1938');
  wall.fill(0.17, NEON_SIGN_DEPTH - 0.17, 46, 62, '#2a2550');

  NEON_ROWS.forEach((row, rowIndex) => {
    [...row].forEach((dot, columnIndex) => {
      if (dot === '1') {
        const [x, y] = wall.toScreen(textStart + columnIndex * NEON_DOT, 59 - rowIndex * 2).map(Math.round);
        context.fillStyle = '#b8336f';
        context.fillRect(x, y + 1, 2, 2);
        context.fillStyle = '#ff8fc0';
        context.fillRect(x, y, 2, 2);
      }
    });
  });
}

const BUNTING_DEPTH = 3;
const BUNTING_COLOURS = ['#ee6a5b', '#ffc94d', '#4fd1b8', '#5ec8ff', '#f08bb8', '#7b6cf6'];

/** How high the string hangs, in pixels above the floor. It sags in the middle. */
function getStringHeight(distance: number): number {
  const fromMiddle = (distance / BUNTING_DEPTH) * 2 - 1;

  return 60 + fromMiddle * fromMiddle * 5;
}

function drawBunting(wall: WallSurface): void {
  const flagWidth = (BUNTING_DEPTH - 0.2) / BUNTING_COLOURS.length;

  BUNTING_COLOURS.forEach((colour, i) => {
    const start = 0.1 + i * flagWidth;
    const middle = start + flagWidth / 2;
    const end = start + flagWidth;
    const left = wall.toScreen(start + 0.04, getStringHeight(start));
    const right = wall.toScreen(end - 0.04, getStringHeight(end));
    const tip = wall.toScreen(middle, getStringHeight(middle) - 11);
    fillPolygon(wall.context, [left, right, tip], colour);
  });

  for (let distance = 0.1; distance < BUNTING_DEPTH - 0.1; distance += 0.1) {
    const height = getStringHeight(distance);
    wall.fill(distance, distance + 0.1, height, height + 1.5, '#f6efe2');
  }
}

// Positions are in tiles from the left edge of the item, and in pixels above the floor.
export const WALL_ITEMS: Record<string, WallDefinition> = {
  window: WINDOW,

  neonSign: {
    name: 'Neon sign',
    isOnWall: true,
    width: 0,
    depth: NEON_SIGN_DEPTH,
    bottom: 45,
    top: 63,
    getLight: () => ({ z: 54, radius: 46, colour: '#ff6fae', intensity: 0.7 }),
    draw: drawNeonSign,
  },

  bunting: {
    name: 'Bunting',
    unlockPrice: 10,
    isOnWall: true,
    width: 0,
    depth: BUNTING_DEPTH,
    bottom: 48,
    top: 68,
    draw: drawBunting,
  },

  painting: {
    name: 'Painting',
    isOnWall: true,
    width: 0,
    depth: 2,
    bottom: 42,
    top: 66,
    draw(wall) {
      wall.fill(0.1, 1.9, 42, 66, COLOURS.darkWood);
      wall.fill(0.2, 1.8, 44, 64, '#f6efe2');
      wall.fill(0.3, 1.7, 46, 62, '#7fd0d8');
      wall.fill(0.3, 1.7, 46, 52, '#2f6f8f');
      wall.fill(0.9, 1.7, 46, 55, '#3f9a5a');
      wall.fill(0.55, 0.8, 56, 60, '#ffc94d');
    },
  },
};
