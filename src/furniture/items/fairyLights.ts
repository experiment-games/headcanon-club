import { mixColours } from '../../drawing/colour';
import type { WallSurface } from '../../drawing/walls';
import type { WallDefinition, WallSurroundings } from '../definition';

const DEPTH = 4;
const STRING = '#4a3d52';
const STRING_STEP = 0.06;
const BULB_COUNT = 11;
const BULB_COLOURS = ['#ffe9a6', '#ffc94d', '#fff6d6'];

/** How high the string is, in pixels above the floor. It hangs from three hooks, and sags between them. */
function getStringHeight(across: number): number {
  const part = ((across / DEPTH) * 2) % 1;

  return 66 - 32 * part * (1 - part);
}

function drawFairyLights({ context, toScreen, fill }: WallSurface, { now }: WallSurroundings): void {
  for (let across = STRING_STEP; across < DEPTH - STRING_STEP; across += STRING_STEP) {
    const height = getStringHeight(across);
    fill(across, across + STRING_STEP, height, height + 1, STRING);
  }

  for (let i = 0; i < BULB_COUNT; i++) {
    const across = ((i + 0.5) / BULB_COUNT) * DEPTH;
    const [x, y] = toScreen(across, getStringHeight(across)).map(Math.round);
    const twinkle = 0.5 + 0.5 * Math.sin(now * 1.6 + i * 2.1);
    context.fillStyle = STRING;
    context.fillRect(x, y + 1, 1, 1);
    context.fillStyle = mixColours('#e8a93c', BULB_COLOURS[i % BULB_COLOURS.length], twinkle);
    context.fillRect(x - 1, y + 2, 3, 3);
    context.fillStyle = '#fffdf6';
    context.fillRect(x, y + 2, 1, 1);
  }
}

export default {
  name: 'Fairy lights',
  category: 'lights',
  searchWords: 'light string party garland',
  isOnWall: true,
  width: 0,
  depth: DEPTH,
  bottom: 52,
  top: 68,
  getLight: () => ({ z: 56, radius: 62, colour: '#ffd98a', intensity: 0.85 }),
  draw: drawFairyLights,
} satisfies WallDefinition;
