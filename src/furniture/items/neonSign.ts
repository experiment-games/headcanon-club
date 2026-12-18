import type { WallSurface } from '../../drawing/walls';
import type { WallDefinition } from '../definition';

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

export default {
  name: 'Neon sign',
  category: 'lights',
  searchWords: 'light lofty letters',
  isOnWall: true,
  width: 0,
  depth: NEON_SIGN_DEPTH,
  bottom: 45,
  top: 63,
  getLight: () => ({ z: 54, radius: 46, colour: '#ff6fae', intensity: 0.7 }),
  draw: drawNeonSign,
} satisfies WallDefinition;
