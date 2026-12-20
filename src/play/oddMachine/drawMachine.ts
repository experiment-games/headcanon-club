import { shadeColour, withAlpha } from '../../drawing/colour';
import { type Area, createLayer, drawRows, fill } from '../../drawing/paint';
import { drawLine, fillEllipse } from '../../drawing/pixels';
import { INVENTOR, WAY_COLOURS } from '../../furniture/inventorShape';
import { createRandom } from '../../random';
import type { Context2D, Point } from '../../types';
import { drawArrow, INK, MARKER } from '../closeUpParts';
import {
  CARD,
  findPointedSlot,
  getEndPlace,
  getHopPlaces,
  getHopStart,
  getSlotPlace,
  HOP_SECONDS,
  isComplete,
  isLeverPointedAt,
  LEVER,
  type Machine,
  SLOT_REACH,
} from './machine';
import type { Part } from './puzzle';

const WHITE = '#fffdf6';
const WALL = '#3c7f86';
const COPPER = '#e08a4f';
const PAPER = '#fff6dc';
const RIGHT = '#3fae5a';
const WRONG = '#d9423c';
const SAND = '#f2b84b';

const PLATE_SIZE = 48;

/** The pictures of the parts. Each letter is a pixel. */
const PART_PICTURES: Record<Part, string[]> = {
  joint: [
    '.............',
    '.............',
    '.........oo..',
    '........ooo..',
    '.......ooo...',
    '.....kkko....',
    'ooookyyyk....',
    'ooookyyyk....',
    '.....kkko....',
    '.......ooo...',
    '........ooo..',
    '.........oo..',
    '.............',
  ],
  railwaySwitch: [
    '.........bb..',
    '.......bbbb..',
    '.........bbb.',
    '........bb.b.',
    '.......bb....',
    '....kkkb.....',
    'aaaakyyk.....',
    'aaaakyyk.....',
    '....kkkf.....',
    '.......ff....',
    '........ff.f.',
    '.........fff.',
    '.......ffff..',
  ],
  countingCog: [
    '.....ccc.....',
    '..c..ccc..c..',
    '.cccccccccc..',
    '..ccccccccc..',
    '..ccckkkccc..',
    'cccck...kcccc',
    'cccck...kcccc',
    'cccck...kcccc',
    '..ccckkkccc..',
    '..ccccccccc..',
    '.cccccccccc..',
    '..c..ccc..c..',
    '.....ccc.....',
  ],
  hourglass: [
    '..nnnnnnnnn..',
    '..nnnnnnnnn..',
    '...wwwwwww...',
    '...wsssssw...',
    '....wsssw....',
    '.....wsw.....',
    '......s......',
    '.....wsw.....',
    '....wwsww....',
    '...wwsssww...',
    '...wsssssw...',
    '..nnnnnnnnn..',
    '..nnnnnnnnn..',
  ],
};

/** What is at the end of the wires: a lamp, a bell and a bowl with soap. */
const END_PICTURES = [
  [
    '....yyyyy....',
    '..yyyyyyyyy..',
    '.yywwyyyyyyy.',
    '.ywwyyyyyyyy.',
    '.ywyyyyyyyyy.',
    '.yyyyyyyyyyy.',
    '.yyyoyoyoyyy.',
    '..yyyoyoyyy..',
    '...yyyyyyy...',
    '....aaaaa....',
    '....aaaaa....',
    '.....aaa.....',
    '.............',
  ],
  [
    '......k......',
    '.....yyy.....',
    '....yyyyy....',
    '...yywyyyy...',
    '...ywyyyyy...',
    '...ywyyyyy...',
    '..yywyyyyyy..',
    '..yyyyyyyyy..',
    '.yyyyyyyyyyy.',
    '.yyyyyyyyyyy.',
    '.ooooooooooo.',
    '.....kkk.....',
    '......k......',
  ],
  [
    '..bbb........',
    '.bw.b...bb...',
    '.b..b..bw.b..',
    '..bb...b..b..',
    '....bb..bb...',
    '...bw.b......',
    '...b..b......',
    '....bb.......',
    '.ppppppppppp.',
    '.pppppppppp..',
    '..ppppppppp..',
    '...ppppppp...',
    '.............',
  ],
];

const LETTER_COLOURS: Record<string, string> = {
  k: INK,
  w: WHITE,
  y: '#ffd75e',
  o: COPPER,
  a: INVENTOR.steel,
  b: WAY_COLOURS[0],
  f: WAY_COLOURS[1],
  c: INVENTOR.copper,
  n: '#b9733f',
  s: SAND,
  p: '#c77ae6',
};

/** What something looks like while nothing happens. */
const DIM_COLOURS = Object.fromEntries(
  Object.entries(LETTER_COLOURS).map(([letter, colour]) => [letter, shadeColour(colour, -0.42)]),
);

const PICTURE_MIDDLE = 6;

const drawWall = createLayer<Area>(
  (view) => view,
  () => 'wall',
  (context, view) => {
    const random = createRandom(31);
    const start = { x: Math.floor(view.left / PLATE_SIZE), y: Math.floor(view.top / PLATE_SIZE) };

    for (let y = start.y * PLATE_SIZE; y < view.top + view.height; y += PLATE_SIZE) {
      for (let x = start.x * PLATE_SIZE; x < view.left + view.width; x += PLATE_SIZE) {
        const colour = shadeColour(WALL, random() * 0.1 - 0.05);
        fill(context, x, y, PLATE_SIZE, PLATE_SIZE, colour);
        fill(context, x, y, PLATE_SIZE, 1, shadeColour(colour, 0.2));
        fill(context, x, y, 1, PLATE_SIZE, shadeColour(colour, 0.12));
        fill(context, x, y + PLATE_SIZE - 1, PLATE_SIZE, 1, shadeColour(colour, -0.32));
        fill(context, x + PLATE_SIZE - 1, y, 1, PLATE_SIZE, shadeColour(colour, -0.26));

        for (const [rivetX, rivetY] of [
          [4, 4],
          [PLATE_SIZE - 6, 4],
          [4, PLATE_SIZE - 6],
          [PLATE_SIZE - 6, PLATE_SIZE - 6],
        ]) {
          fill(context, x + rivetX, y + rivetY, 2, 2, INVENTOR.brass);
          fill(context, x + rivetX, y + rivetY + 2, 2, 1, shadeColour(colour, -0.4));
        }
      }
    }
  },
);

function drawPicture(context: Context2D, rows: string[], { x, y }: Point, isBright: boolean): void {
  drawRows(context, rows, isBright ? LETTER_COLOURS : DIM_COLOURS, { x: x - PICTURE_MIDDLE, y: y - PICTURE_MIDDLE });
}

/** A frame of brass with a dark inside. */
function drawFrame(context: Context2D, { x, y }: Point, reach: number, colour: string, inside: string): void {
  const size = reach * 2 + 1;
  fill(context, x - reach + 1, y - reach + 2, size, size, withAlpha(INK, 0.35));
  fill(context, x - reach - 1, y - reach, size + 2, size, INK);
  fill(context, x - reach, y - reach - 1, size, size + 2, INK);
  fill(context, x - reach, y - reach, size, size, colour);
  fill(context, x - reach, y - reach, size, 1, shadeColour(colour, 0.4));
  fill(context, x - reach + 2, y - reach + 2, size - 4, size - 4, inside);
}

/** A wire that goes across, up or down, and across again. */
function getBend([start, end]: [Point, Point]): Point[] {
  const middle = Math.round((start.x + end.x) / 2) + 2;

  return [start, { x: middle, y: start.y }, { x: middle, y: end.y }, end];
}

function drawWire(context: Context2D, places: [Point, Point], colour: string): void {
  const corners = getBend(places);

  for (const [size, lineColour] of [
    [2, INK],
    [1, colour],
  ] as const) {
    corners.slice(1).forEach((corner, i) => {
      const before = corners[i];
      const left = Math.min(before.x, corner.x) - size;
      const top = Math.min(before.y, corner.y) - size;
      const width = Math.abs(before.x - corner.x) + size * 2;
      const height = Math.abs(before.y - corner.y) + size * 2;
      fill(context, left, top, width, height, lineColour);
    });
  }
}

/** A point along a wire, from 0 to 1. */
function getPointAlong(places: [Point, Point], progress: number): Point {
  const corners = getBend(places);
  const lengths = corners.slice(1).map((corner, i) => Math.hypot(corner.x - corners[i].x, corner.y - corners[i].y));
  let distance = progress * lengths.reduce((sum, length) => sum + length, 0);

  for (const [i, length] of lengths.entries()) {
    if (distance <= length && length > 0) {
      const share = distance / length;

      return {
        x: Math.round(corners[i].x + (corners[i + 1].x - corners[i].x) * share),
        y: Math.round(corners[i].y + (corners[i + 1].y - corners[i].y) * share),
      };
    }

    distance -= length;
  }

  return places[1];
}

function drawWires(context: Context2D, { puzzle, parts }: Machine): void {
  drawWire(context, [LEVER, getSlotPlace(puzzle, 0)], COPPER);

  puzzle.plan.forEach(({ slots, ends }, slot) => {
    const targets = [...slots.map((next) => ({ slot: next })), ...ends.map((end) => ({ end }))];
    const isSwitch = parts[slot] === 'railwaySwitch';

    targets.forEach((to, i) => {
      const colour = isSwitch ? WAY_COLOURS[i % 2] : COPPER;
      drawWire(context, getHopPlaces(puzzle, { from: slot, to, step: 0, waits: 0 }), colour);
    });
  });
}

function drawSlots(context: Context2D, machine: Machine, now: number): void {
  const { puzzle, parts } = machine;
  const pointed = findPointedSlot(machine);

  parts.forEach((part, slot) => {
    const place = getSlotPlace(puzzle, slot);
    const isMissing = puzzle.missing.includes(slot);
    const colour = slot === pointed ? WHITE : isMissing ? MARKER : INVENTOR.steel;
    const reach = isMissing ? SLOT_REACH - 2 : SLOT_REACH - 3;
    drawFrame(context, place, reach, colour, part ? '#f3e6c4' : INVENTOR.darkIron);

    if (part) {
      drawPicture(context, PART_PICTURES[part], place, true);
    } else {
      // The loose ends of the wires
      fill(context, place.x - 9, place.y - 1, 5, 2, COPPER);
      fill(context, place.x + 5, place.y - 1, 5, 2, COPPER);

      if (Math.floor(now * 2) % 2) {
        fill(context, place.x - 3, place.y - 3, 1, 1, MARKER);
        fill(context, place.x - 2, place.y + 2, 1, 1, MARKER);
      }
    }
  });
}

function drawLever(context: Context2D, machine: Machine, now: number): void {
  const { x, y } = LEVER;
  const { test } = machine;
  const isPulled = test !== null && !test.result && test.seconds < 0.18;
  const isPointed = isLeverPointedAt(machine);
  drawFrame(context, LEVER, 14, isPointed ? WHITE : INVENTOR.brass, INVENTOR.darkIron);
  const knob = { x, y: y + (isPulled ? 8 : -20) };

  for (const offset of [-1, 0, 1]) {
    drawLine(context, [x + offset, y], [knob.x + offset, knob.y], offset ? INK : INVENTOR.steel);
  }

  fillEllipse(context, x, y, 4, 4, INVENTOR.steel);
  fillEllipse(context, knob.x, knob.y, 7, 7, INK);
  fillEllipse(context, knob.x, knob.y, 6, 6, isComplete(machine) ? INVENTOR.red : '#8a6a72');
  fill(context, knob.x - 3, knob.y - 4, 2, 2, '#ffb3a3');

  if (!test && isComplete(machine) && machine.isStarted) {
    drawArrow(context, { x, y: y - 31 - (Math.floor(now * 3) % 2) });
  }
}

/** Whether a spark just reached an end. */
function isEndLit({ test }: Machine, end: number): boolean {
  return (
    test !== null &&
    !test.result &&
    test.pulls[test.pull].some((hop) => {
      const age = test.seconds - getHopStart(hop) - HOP_SECONDS;

      return 'end' in hop.to && hop.to.end === end && age >= 0 && age < 0.35;
    })
  );
}

function drawEnds(context: Context2D, machine: Machine): void {
  const isSolved = machine.test?.result === 'solved';

  machine.card.forEach((_row, end) => {
    const place = getEndPlace(machine.puzzle, end);
    const isLit = isSolved || isEndLit(machine, end);
    drawFrame(context, place, 11, isLit ? MARKER : INVENTOR.steel, isLit ? '#fff6d0' : INVENTOR.darkIron);
    drawPicture(context, END_PICTURES[end], place, isLit);
  });
}

/** A dot where something has to happen. Before it is a bar of sand for every hourglass that the spark waits in. */
function drawDot(context: Context2D, { x, y }: Point, waits: number, colour: string): void {
  const left = x + 2 + waits * 4;

  for (let i = 0; i < waits; i++) {
    fill(context, x + 1 + i * 3, y - 3, 2, 7, SAND);
    fill(context, x + 1 + i * 3, y + 3, 2, 1, shadeColour(SAND, -0.35));
  }

  fill(context, left - 1, y - 2, 5, 5, INK);
  fill(context, left, y - 3, 3, 7, INK);
  fill(context, left, y - 2, 3, 5, colour);
  fill(context, left - 1, y - 1, 5, 3, colour);
}

function drawCell(context: Context2D, machine: Machine, end: number, pull: number): void {
  const { card, test, puzzle } = machine;
  const { left, cellWidth, cellHeight } = CARD;
  const place = getEndPlace(puzzle, end);
  const cell = { x: left + pull * cellWidth, y: place.y };
  const wanted = card[end][pull];
  const isCurrent = test !== null && !test.result && test.pull === pull;
  const isDone = test !== null && (test.pull > pull || (test.result !== null && test.pull === pull));
  fill(context, cell.x, cell.y - cellHeight / 2, cellWidth - 1, cellHeight, isCurrent ? '#ffe9a6' : PAPER);
  fill(context, cell.x, cell.y + cellHeight / 2 - 1, cellWidth - 1, 1, shadeColour(PAPER, -0.2));

  if (wanted !== null) {
    drawDot(context, cell, wanted, isDone && test.card[end][pull] === wanted ? RIGHT : MARKER);
  }

  if (isDone && test.card[end][pull] !== wanted) {
    const middle = cell.x + 6;
    drawLine(context, [middle - 4, cell.y - 5], [middle + 4, cell.y + 5], WRONG);
    drawLine(context, [middle - 4, cell.y + 5], [middle + 4, cell.y - 5], WRONG);
    drawLine(context, [middle - 3, cell.y - 5], [middle + 5, cell.y + 5], WRONG);
    drawLine(context, [middle - 3, cell.y + 5], [middle + 5, cell.y - 5], WRONG);
  }
}

function drawCard(context: Context2D, machine: Machine): void {
  const { left, cellWidth, cellHeight } = CARD;

  machine.card.forEach((row, end) => {
    const { y } = getEndPlace(machine.puzzle, end);
    const width = row.length * cellWidth + 3;
    fill(context, left - 1, y - cellHeight / 2, width + 2, cellHeight + 4, withAlpha(INK, 0.35));
    fill(context, left - 3, y - cellHeight / 2 - 3, width + 2, cellHeight + 6, INK);
    fill(context, left - 2, y - cellHeight / 2 - 2, width, cellHeight + 4, '#b98552');
    row.forEach((_waits, pull) => drawCell(context, machine, end, pull));
  });
}

function drawSparks(context: Context2D, { puzzle, test }: Machine): void {
  if (!test || test.result) {
    return;
  }

  for (const hop of test.pulls[test.pull]) {
    const progress = (test.seconds - getHopStart(hop)) / HOP_SECONDS;

    if (progress >= 0 && progress < 1) {
      const { x, y } = getPointAlong(getHopPlaces(puzzle, hop), progress);
      fill(context, x - 5, y, 11, 1, MARKER);
      fill(context, x, y - 5, 1, 11, MARKER);
      fill(context, x - 2, y - 2, 5, 5, MARKER);
      fill(context, x - 1, y - 1, 3, 3, WHITE);
    }
  }
}

/** A small screwdriver, which shows where the player points. */
function drawPointer(context: Context2D, { x, y }: Point): void {
  for (const [offset, colour] of [
    [-1, INK],
    [2, INK],
    [0, INVENTOR.steel],
    [1, INVENTOR.steel],
  ] as const) {
    drawLine(context, [x + offset, y], [x + 7 + offset, y + 7], colour);
  }

  for (const [offset, colour] of [
    [-2, INK],
    [3, INK],
    [-1, INVENTOR.red],
    [0, INVENTOR.red],
    [1, INVENTOR.red],
    [2, '#ffb3a3'],
  ] as const) {
    drawLine(context, [x + 8 + offset, y + 8], [x + 14 + offset, y + 14], colour);
  }
}

export function drawMachine(context: Context2D, machine: Machine, view: Area, now: number): void {
  drawWall(context, view);
  drawWires(context, machine);
  drawSparks(context, machine);
  drawLever(context, machine, now);
  drawSlots(context, machine, now);
  drawEnds(context, machine);
  drawCard(context, machine);

  if (machine.isStarted && !machine.test) {
    drawPointer(context, { x: Math.round(machine.pointer.x), y: Math.round(machine.pointer.y) });
  }
}
