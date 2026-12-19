import { shadeColour } from '../drawing/colour';
import { ICON_SIZE, type IconName, listIconPixels } from '../drawing/icons';
import { COLOURS } from '../drawing/palette';
import { createRandom } from '../random';
import { addPanel, type Walls } from './buildingShape';
import type { ShapeBuilder } from './definition';

// What everything around the castle is made of, so that it looks as if it was all built at once.

export const CASTLE_STONE = '#b3adc9';
export const CASTLE_TRIM = '#8f89ab';
export const CASTLE_ROOF = '#6a4fb3';
export const CASTLE_GLASS = ['#ee6a5b', '#ffc94d', '#4fd1b8', '#5c8fd6', '#b079d8'];

const LIT_GLASS = '#ffe08a';
const DARK_GLASS = '#4b5685';

/** The width of a pixel along a wall, in tiles. */
const PIXEL = 1 / 16;

/** Adds stones in other tones to the front and the side that is seen. */
export function addStones(
  shapes: ShapeBuilder,
  walls: Walls,
  { bottom, top, count, seed }: { bottom: number; top: number; count: number; seed: number },
): void {
  const random = createRandom(seed);
  shapes.startShape();

  for (let i = 0; i < count; i++) {
    const frontSize = walls.maxY - walls.minY;
    const sideSize = walls.maxX - walls.minX;
    const isFront = random() < frontSize / (frontSize + sideSize);
    const [first, size] = isFront ? [walls.minY, frontSize] : [walls.minX, sideSize];
    const length = Math.min(0.3, size * 0.5);
    const start = first + 0.03 + random() * (size - length - 0.06);
    const height = bottom + Math.floor((random() * (top - bottom - 3)) / 4) * 4;
    const place = { start, end: start + length, bottom: height, top: height + 3, depth: 0.01 };
    const colour = shadeColour(CASTLE_STONE, random() < 0.5 ? -0.12 : 0.14);
    addPanel(shapes, walls, { face: isFront ? 'front' : 'right', ...place }, colour);
  }
}

/** Adds the teeth along the top of a wall that runs along y. */
export function addBattlements(
  { startShape, addBox }: ShapeBuilder,
  { minX, minY, maxX, maxY }: Walls,
  bottom: number,
  height: number,
): void {
  startShape();
  addBox(minX - 0.06, minY, bottom - 3, maxX + 0.06, maxY, bottom, CASTLE_TRIM);
  const toothCount = Math.round((maxY - minY) / 0.6);
  const step = (maxY - minY) / toothCount;

  for (let i = 0; i < toothCount; i++) {
    const start = minY + (i + 0.2) * step;
    startShape();
    addBox(minX - 0.04, start, bottom, maxX + 0.04, start + step * 0.6, bottom + height, CASTLE_STONE, { bevel: 0.03 });
  }
}

/** Adds a roof like a pointed hat, with a ball on top. */
export function addConeRoof(
  { startShape, addCylinder, addBall }: ShapeBuilder,
  { x, y }: { x: number; y: number },
  radius: number,
  bottom: number,
  top: number,
  colour = CASTLE_ROOF,
): void {
  const middle = Math.round(bottom + (top - bottom) * 0.45);
  startShape();
  addCylinder(x, y, radius, bottom, middle, colour, { taper: radius * 0.42 });
  startShape();
  addCylinder(x, y, radius * 0.58, middle, top, shadeColour(colour, 0.06), { taper: radius * 0.5 });
  startShape();
  addBall({ x, y, z: top + 1 }, { x: 0.09, y: 0.09, z: 2 }, COLOURS.mustard);
}

/** Adds a narrow window to the front of something round. */
export function addSlits(
  { startShape, addBox }: ShapeBuilder,
  { x, y }: { x: number; y: number },
  radius: number,
  bottom: number,
  isLit: boolean,
): void {
  const glass = { isGlowing: isLit };
  const colour = isLit ? LIT_GLASS : DARK_GLASS;
  startShape();
  addBox(x + radius - 0.2, y - 0.16, bottom - 2, x + radius + 0.02, y + 0.16, bottom + 13, CASTLE_TRIM);
  addBox(x + radius - 0.2, y - 0.08, bottom, x + radius + 0.04, y + 0.08, bottom + 11, colour, glass);
  startShape();
  addBox(x - 0.16, y + radius - 0.2, bottom - 2, x + 0.16, y + radius + 0.02, bottom + 13, CASTLE_TRIM);
  addBox(x - 0.08, y + radius - 0.2, bottom, x + 0.08, y + radius + 0.04, bottom + 11, colour, glass);
}

/** Adds a tall window with panes in many colours, which is a bit narrower at the top. */
export function addColouredWindow(
  shapes: ShapeBuilder,
  walls: Walls,
  place: { face: 'front' | 'right'; middle: number; bottom: number; width: number; height: number },
  isLit: boolean,
): void {
  const { face, middle, bottom, width, height } = place;
  const top = bottom + height;
  const addPart = (halfWidth: number, partBottom: number, partTop: number, depth: number, colour: string) =>
    addPanel(
      shapes,
      walls,
      { face, start: middle - halfWidth, end: middle + halfWidth, bottom: partBottom, top: partTop, depth },
      colour,
    );

  shapes.startShape();
  addPart(width / 2 + PIXEL * 2, bottom - 2, top - 3, 0.04, CASTLE_TRIM);
  addPart(width / 2 - PIXEL, top - 3, top + 1, 0.04, CASTLE_TRIM);
  shapes.startShape();

  const paneHeight = 6;
  const columns = 2;
  const paneWidth = width / columns;

  for (let row = 0; row * paneHeight < height; row++) {
    for (let column = 0; column < columns; column++) {
      const start = middle - width / 2 + column * paneWidth;
      const isTop = (row + 1) * paneHeight >= height;
      const inset = isTop ? PIXEL * 2 : 0;
      const colour = CASTLE_GLASS[(row * 2 + column * 3) % CASTLE_GLASS.length];
      const pane = {
        start: start + PIXEL / 2 + (column === 0 ? inset : 0),
        end: start + paneWidth - PIXEL / 2 - (column === 1 ? inset : 0),
        bottom: bottom + row * paneHeight,
        top: Math.min(top, bottom + (row + 1) * paneHeight - 1),
        depth: 0.06,
      };
      addPanel(shapes, walls, { face, ...pane }, isLit ? colour : shadeColour(colour, -0.3), { isGlowing: isLit });
    }
  }
}

/** Adds a shield with an icon to both sides of a gate, because it is seen from the front in one place and from the back in the other. */
export function addShields(
  { startShape, addBox, addMark }: ShapeBuilder,
  { minX, maxX }: Walls,
  middle: number,
  bottom: number,
  icon: IconName,
): void {
  const halfWidth = 0.42;
  const top = bottom + ICON_SIZE + 5;

  for (const side of [-1, 1]) {
    const wallX = side < 0 ? minX : maxX;
    const addBoard = (margin: number, depth: number, colour: string) => {
      const edges = [wallX, wallX + side * depth].sort((first, second) => first - second);
      addBox(
        edges[0],
        middle - halfWidth + margin,
        bottom + margin * 16,
        edges[1],
        middle + halfWidth - margin,
        top - margin * 16,
        colour,
      );
    };

    startShape();
    addBoard(0, 0.08, COLOURS.mustard);
    startShape();
    addBoard(PIXEL, 0.1, COLOURS.navy);

    for (const { x, y, colour } of listIconPixels(icon)) {
      const point = {
        x: wallX + side * 0.1,
        y: middle + side * (Math.floor(ICON_SIZE / 2) - x) * PIXEL,
        z: bottom + 2 + ICON_SIZE - y,
      };
      addMark(point, 1, 1, colour);
    }
  }
}
