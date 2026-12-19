import { mixColours, shadeColour } from '../../drawing/colour';
import { shadeWall, type WallSurface } from '../../drawing/walls';
import type { WallDefinition, WallSurroundings } from '../definition';

/** Across in tiles from the left edge of the item, height in pixels above the floor. */
const OPENING = { left: 0.25, right: 1.75, bottom: 40, top: 71 };
const FRAME_SIZE = 0.125;

/** How much lower the sides of the arch are than its middle, in pixels. */
const ARCH_HEIGHT = 13;

/** The width of a pixel along a wall, in tiles. */
const PIXEL = 1 / 16;

const LEAD = '#2f2b4d';
const STONE = '#d8d3e6';
const PANES = ['#ee6a5b', '#ffc94d', '#4fd1b8', '#5c8fd6', '#b079d8'];

/** The size of a pane, in pixels. */
const PANE_WIDTH = 6;
const PANE_HEIGHT = 7;

/** How high the arch is at a distance from its left edge, for an opening that is a margin larger. */
function getArchTop(across: number, margin: number): number {
  const half = (OPENING.right - OPENING.left) / 2 + margin;
  const distance = Math.abs(across - (OPENING.left + OPENING.right) / 2) / half;

  return OPENING.top + margin * 16 - ARCH_HEIGHT * distance ** 2;
}

/** Fills an arch column by column. */
function fillArch(wall: WallSurface, margin: number, getColour: (column: number, height: number) => string): void {
  const left = OPENING.left - margin;
  const columnCount = Math.round((OPENING.right - OPENING.left + margin * 2) / PIXEL);

  for (let column = 0; column < columnCount; column++) {
    const start = left + column * PIXEL;
    const top = Math.round(getArchTop(start + PIXEL / 2, margin));

    for (let height = OPENING.bottom - margin * 16; height < top; height++) {
      wall.fill(start, start + PIXEL, height, height + 1, getColour(column, height));
    }
  }
}

/** The colour of a pane, or of the lead around it. Panes are brighter when there is more light behind them. */
function getGlassColour(column: number, height: number, { sky, darkness }: WallSurroundings): string {
  const row = Math.floor((height - OPENING.bottom) / PANE_HEIGHT);
  const isLead = column % PANE_WIDTH === 0 || (height - OPENING.bottom) % PANE_HEIGHT === 0;

  if (isLead) {
    return LEAD;
  }

  const pane = PANES[(Math.floor(column / PANE_WIDTH) * 2 + row * 3) % PANES.length];

  return mixColours(pane, sky.bottom, 0.1 + darkness * 0.3);
}

export default {
  name: 'Coloured window',
  category: 'walls',
  searchWords: 'stained glass castle church arch',
  unlockPrice: 20,
  isOnWall: true,
  width: 0,
  depth: 2,
  bottom: OPENING.bottom - 3,
  top: OPENING.top + 2,
  glass: { left: OPENING.left, right: OPENING.right, bottom: OPENING.bottom, top: OPENING.top - ARCH_HEIGHT },
  draw(wall, surroundings) {
    const stone = shadeWall(wall.side, STONE);
    fillArch(wall, FRAME_SIZE, () => stone);
    wall.fill(
      OPENING.left - 0.2,
      OPENING.right + 0.2,
      OPENING.bottom - 3,
      OPENING.bottom - 1,
      shadeColour(stone, -0.2),
    );
    fillArch(wall, 0, (column, height) => getGlassColour(column, height, surroundings));
  },
} satisfies WallDefinition;
