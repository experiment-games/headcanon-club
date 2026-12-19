import { drawRows } from '../../drawing/paint';
import { COLOURS } from '../../drawing/palette';
import type { Context2D, Point } from '../../types';
import { INK } from '../closeUpParts';

// The pixel art of the game. It is simple on purpose, like that of an old arcade game.

export const VISITOR_COLOURS = ['#9bffd9', '#ff8fc0', '#ffc94d', '#5ec8ff'];

interface VisitorShape {
  body: string[];
  /** The last row, for both steps of the march. */
  feet: [string, string];
}

/** One letter for every pixel: a # for the colour of the visitor, and otherwise one of SHAPE_COLOURS. */
export const VISITOR_SHAPES: VisitorShape[] = [
  {
    body: ['.....#.....', '....###....', '..#######..', '.##wk#wk##.', '.##ww#ww##.', '.#########.', '.#.##.##.#.'],
    feet: ['#..#...#..#', '.#..#.#..#.'],
  },
  {
    body: ['.#.......#.', '..#.....#..', '..#######..', '.###www###.', '.###wkw###.', '.#########.', '..#######..'],
    feet: ['.##.....##.', '...##.##...'],
  },
  {
    body: ['.##.....##.', '.#########.', '##wk###wk##', '##ww###ww##', '###########', '.##kkkkk##.', '..#######..'],
    feet: ['..#.#.#.#..', '...#.#.#...'],
  },
];

const ROCKET_SHAPE = [
  '.....c.....',
  '....ccc....',
  '....www....',
  '...wwwww...',
  '...wbbbw...',
  '...wbbbw...',
  '...wwwww...',
  '..cwwwwwc..',
  '.ccwwwwwcc.',
  '.cc.....cc.',
];

const SHAPE_COLOURS = { w: '#fffdf6', k: INK, b: '#5ec8ff', c: COLOURS.coral };

/** Draws a shape around a point. */
function drawShape(context: Context2D, rows: string[], { x, y }: Point, mainColour: string): void {
  const corner = { x: Math.round(x - rows[0].length / 2), y: Math.round(y - rows.length / 2) };
  drawRows(context, rows, { ...SHAPE_COLOURS, '#': mainColour }, corner);
}

export function drawVisitor(context: Context2D, position: Point, kind: number, colour: string, step: number): void {
  const { body, feet } = VISITOR_SHAPES[kind];
  drawShape(context, [...body, feet[step]], position, colour);
}

export function drawRocketShape(context: Context2D, position: Point): void {
  drawShape(context, ROCKET_SHAPE, position, COLOURS.coral);
}
