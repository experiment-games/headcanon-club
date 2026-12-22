import { AVATAR_SIZE, getAvatarSprites } from '../../avatar/avatarSprites';
import { BLEND_STEPS, POSE_FRAME_COUNTS, type Stance, STANDING_STILL } from '../../avatar/posture';
import { wear } from '../../clothing/wardrobe';
import { shadeColour, withAlpha } from '../../drawing/colour';
import { drawIcon, ICON_SIZE } from '../../drawing/icons';
import { type Area, createLayer, fill } from '../../drawing/paint';
import { drawLine, fillEllipse } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { Context2D, Look, Point } from '../../types';
import { INK, MARKER } from '../closeUpParts';
import { type Board, findPointedSuspect, getCluePlace, getPortraitPlace, listTallyPlaces } from './board';
import { type Clue, fits, GARMENT_COLOURS } from './mystery';

const CORK = '#b98552';
const PAPER = '#fffdf6';
const PHOTO = '#8fb7c9';
const CLUE_PAPER = '#fff0c4';
const STRING = '#d9423c';
const CROSS = '#d9423c';
const RIGHT = '#3fae5a';

/** The colours of someone nobody has seen, apart from what the clue is about. */
const UNKNOWN = { skin: '#c9c3da', hair: '#a9a2c0', top: '#b7b0cc', bottoms: '#9b94b5', shoes: '#857e9f' };

const PORTRAIT_FACING = 1;
const CHEERS_PER_SECOND = 0.9;

/** From the feet of someone to the bottom of their picture. */
const FEET_MARGIN = 5;

/** Where the thing that went missing is, with a thread to every clue. */
const MISSING: Point = { x: -89, y: -64 };

export interface Setting {
  view: Area;
  /** Who is left out for a player with help, as indexes. */
  leftOut: number[];
  now: number;
}

const drawCork = createLayer<Setting>(
  ({ view }) => view,
  () => 'cork',
  (context, { view }) => {
    const random = createRandom(18);
    fill(context, view.left, view.top, view.width, view.height, CORK);

    for (let i = 0; i < (view.width * view.height) / 22; i++) {
      const x = view.left + Math.floor(random() * view.width);
      const y = view.top + Math.floor(random() * view.height);
      fill(context, x, y, 1 + Math.floor(random() * 2), 1, shadeColour(CORK, random() < 0.6 ? -0.14 : 0.16));
    }
  },
);

function drawPin(context: Context2D, x: number, y: number, colour: string): void {
  fill(context, x - 1, y + 1, 4, 3, withAlpha(INK, 0.3));
  fill(context, x - 2, y - 1, 4, 3, shadeColour(colour, -0.2));
  fill(context, x - 1, y - 2, 3, 3, colour);
  fill(context, x, y - 2, 1, 1, PAPER);
}

function drawPaper(context: Context2D, { left, top, width, height }: Area, colour: string): void {
  fill(context, left + 2, top + 2, width, height, withAlpha(INK, 0.28));
  fill(context, left - 1, top - 1, width + 2, height + 2, INK);
  fill(context, left, top, width, height, colour);
  fill(context, left, top + height - 1, width, 1, shadeColour(colour, -0.18));
}

/** Draws someone in a picture, and leaves out whatever is outside of it. */
function drawPerson(context: Context2D, look: Look, stance: Stance, { left, top, width, height }: Area): void {
  const { canvas } = getAvatarSprites(look, PORTRAIT_FACING, stance).body;
  context.save();
  context.beginPath();
  context.rect(left, top, width, height);
  context.clip();
  const x = Math.round(left + width / 2) - AVATAR_SIZE.feetX;
  context.drawImage(canvas, x, top + height - FEET_MARGIN - AVATAR_SIZE.feetY);
  context.restore();
}

/** Someone who only has what the clue is about. */
function createClueLook({ trait, value }: Clue): Look {
  const { skin, hair, top, bottoms, shoes } = UNKNOWN;
  const garment = value as keyof typeof GARMENT_COLOURS;
  const isWorn = trait !== 'top' && trait !== 'hair';

  return {
    body: 0,
    skin,
    hair: trait === 'hair' ? value : hair,
    style: trait === 'hair' ? 1 : 0,
    clothes: wear({
      tshirt: trait === 'top' ? value : top,
      trousers: bottoms,
      shoes,
      ...(isWorn && { [garment]: GARMENT_COLOURS[garment] }),
    }),
  };
}

function drawCross(context: Context2D, { left, top, width, height }: Area): void {
  for (const offset of [0, 1, 2]) {
    drawLine(context, [left + 4 + offset, top + 6], [left + width - 7 + offset, top + height - 7], CROSS);
    drawLine(context, [left + width - 7 + offset, top + 6], [left + 4 + offset, top + height - 7], CROSS);
  }
}

/** Draws a round stamp with a check or a cross in it. */
function drawStamp(context: Context2D, x: number, y: number, isRight: boolean): void {
  fillEllipse(context, x, y, 6, 6, INK);
  fillEllipse(context, x, y, 5, 5, isRight ? RIGHT : CROSS);

  if (isRight) {
    drawLine(context, [x - 3, y], [x - 1, y + 2], PAPER);
    drawLine(context, [x - 1, y + 2], [x + 3, y - 2], PAPER);
  } else {
    drawLine(context, [x - 2, y - 2], [x + 2, y + 2], PAPER);
    drawLine(context, [x - 2, y + 2], [x + 2, y - 2], PAPER);
  }
}

/** Draws threads from what is missing to all clues. */
function drawThreads(context: Context2D, { mystery }: Board): void {
  mystery.clues.forEach((_clue, i) => {
    const { left, top, width } = getCluePlace(mystery, i);
    drawLine(context, [MISSING.x, MISSING.y], [Math.round(left + width / 2), top + 1], STRING);
  });
}

/** Draws what somebody took, on a small note. */
function drawMissing(context: Context2D, { missing }: Board['mystery']): void {
  const note = { left: MISSING.x - 8, top: MISSING.y - 7, width: 17, height: 17 };
  drawPaper(context, note, PAPER);
  drawIcon(context, missing, note.left + 4, note.top + 5);
  drawPin(context, MISSING.x, note.top - 1, MARKER);
}

/** Draws the clues. With the answer, a stamp shows which of them were right. */
function drawClues(context: Context2D, { mystery, picked }: Board): void {
  const { clues, suspects, culprit, wrongClueCount } = mystery;

  clues.forEach((clue, i) => {
    const place = getCluePlace(mystery, i);
    const { left, top, width, height } = place;
    drawPaper(context, place, CLUE_PAPER);
    drawPerson(context, createClueLook(clue), STANDING_STILL, place);

    if (clue.isNot) {
      drawCross(context, place);
    }

    drawPin(context, Math.round(left + width / 2), top + 1, STRING);

    if (picked !== null) {
      drawStamp(context, left + width - 4, top + height - 4, fits(suspects[culprit], clue));
    }
  });

  if (picked === null) {
    listTallyPlaces(mystery).forEach(({ x, y }, i) => drawStamp(context, x, y, i < clues.length - wrongClueCount));
  }
}

function getStance({ picked, mystery }: Board, index: number, now: number): Stance {
  if (picked === null || index !== mystery.culprit) {
    return STANDING_STILL;
  }

  const frameCount = POSE_FRAME_COUNTS.danceArmsUp;
  const frame = Math.floor(now * CHEERS_PER_SECOND * frameCount) % frameCount;

  return { ...STANDING_STILL, pose: 'danceArmsUp', blend: BLEND_STEPS, frame };
}

function drawPortraits(context: Context2D, board: Board, { leftOut, now }: Setting): void {
  const { mystery, picked } = board;
  const pointed = picked === null ? findPointedSuspect(board, leftOut) : null;

  mystery.suspects.forEach(({ look }, i) => {
    const place = getPortraitPlace(mystery, i);
    const { left, top, width, height } = place;
    const isFound = picked !== null && i === mystery.culprit;
    const photo = { left: left + 2, top: top + 2, width: width - 4, height: height - 7 };

    if (i === pointed || isFound) {
      fill(context, left - 4, top - 4, width + 8, height + 8, INK);
      fill(context, left - 3, top - 3, width + 6, height + 6, isFound ? RIGHT : MARKER);
    }

    drawPaper(context, place, PAPER);
    fill(context, photo.left, photo.top, photo.width, photo.height, PHOTO);
    fill(context, photo.left, photo.top + photo.height - 9, photo.width, 9, shadeColour(PHOTO, -0.22));
    drawPerson(context, look, getStance(board, i, now), photo);

    // Faded, and never crossed out, because they are guests of the club.
    if (leftOut.includes(i) || (picked !== null && i === picked && !isFound)) {
      fill(context, photo.left, photo.top, photo.width, photo.height, withAlpha(PAPER, 0.5));
    }

    // They only borrowed it, for a surprise.
    if (isFound) {
      const bubble = { left: left + width - 10, top: top - 8, width: ICON_SIZE + 6, height: ICON_SIZE + 6 };
      const heartBubble = { ...bubble, left: left - 6 };
      drawPaper(context, bubble, PAPER);
      drawIcon(context, mystery.missing, bubble.left + 3, bubble.top + 3);
      drawPaper(context, heartBubble, PAPER);
      drawIcon(context, 'heart', heartBubble.left + 3, heartBubble.top + 3);
    }

    drawPin(context, Math.round(left + width / 2), top, ['#5ec8ff', '#6cc873', '#b58cff'][i % 3]);
  });
}

/** Draws the magnifying glass, which shows where the player points. */
function drawMagnifier(context: Context2D, { x, y }: Point): void {
  const [left, top] = [Math.round(x), Math.round(y)];

  for (const [offset, colour] of [
    [-1, INK],
    [2, INK],
    [0, '#8a5230'],
    [1, '#b9733f'],
  ] as const) {
    drawLine(context, [left + 6 + offset, top + 7], [left + 14 + offset, top + 15], colour);
  }

  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    fill(context, left + Math.cos(angle) * 8, top + Math.sin(angle) * 8, 1, 1, INK);
    fill(context, left + Math.cos(angle) * 7, top + Math.sin(angle) * 7, 1, 1, MARKER);
  }

  fill(context, left - 4, top - 4, 3, 1, withAlpha(PAPER, 0.9));
  fill(context, left - 5, top - 3, 1, 3, withAlpha(PAPER, 0.9));
}

export function drawBoard(context: Context2D, board: Board, setting: Setting): void {
  drawCork(context, setting);
  drawThreads(context, board);
  drawMissing(context, board.mystery);
  drawClues(context, board);
  drawPortraits(context, board, setting);

  if (board.isStarted && board.picked === null) {
    drawMagnifier(context, board.pointer);
  }
}
