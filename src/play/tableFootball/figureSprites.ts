import { createSpriteCanvas } from '../../drawing/canvas';
import { shadeColour } from '../../drawing/colour';
import { drawRows, fill } from '../../drawing/paint';
import { outlineImage } from '../../drawing/pixels';
import { FOOSBALL_SKIN } from '../../furniture/foosballShape';
import type { Context2D, Point } from '../../types';

// The figures on the rods. They are as simple as those on the table in the room: pieces of plastic without a face. They
// kick to the right, and are mirrored for a team that plays to the left.

/** The frames of a kick, from hanging straight down to the foot all the way forward. */
const FRAME_COUNT = 6;

const SIZE = { width: 32, height: 34 };

/** Where the bottom of the foot is inside the sprite, when the figure hangs straight down. */
const FOOT: Point = { x: 15, y: 28 };

/** A round head on a body, with one letter for every pixel: s for the head, c for the body, and capitals for light. */
const BODY = [
  '..sssss..',
  '.sSSssst.',
  '.sSsssst.',
  '.sssssst.',
  '.ssssstt.',
  '..ssttt..',
  '.CCcccd..',
  'CCcccccdd',
  'CCcccccdd',
  'CCcccccdd',
  'CCcccccdd',
  'CCcccccdd',
  '.Ccccccd.',
  '.Ccccccd.',
];
const BODY_LEFT = -4;

/** The leg is one piece, with a block for the foot at its end. */
const LEG_LENGTH = 7;
const LEG_WIDTH = 5;

/** How far the head goes back in a kick, in pixels, and how far the leg turns forward, in degrees. */
const LEAN = 3;
const LEG_TURN = 80;

function drawLeg(context: Context2D, shirt: string, swing: number): void {
  const angle = (swing * LEG_TURN * Math.PI) / 180;
  const [alongX, alongY] = [Math.sin(angle), Math.cos(angle)];
  const top = FOOT.y - LEG_LENGTH;
  const colour = shadeColour(shirt, -0.22);
  const reach = Math.floor(LEG_WIDTH / 2);

  for (let i = 0; i <= LEG_LENGTH - 2; i += 0.5) {
    const size = LEG_WIDTH - (i > 1 ? 1 : 0);
    fill(context, FOOT.x + alongX * i - reach, top + alongY * i - reach, size, size, colour);
  }

  const footX = Math.round(FOOT.x + alongX * LEG_LENGTH);
  const footY = Math.round(top + alongY * LEG_LENGTH);
  fill(context, footX - 3, footY - 3, 7, 4, shadeColour(shirt, -0.42));
  fill(context, footX - 3, footY - 3, 7, 1, shadeColour(shirt, -0.12));
}

function drawBody(context: Context2D, shirt: string, swing: number): void {
  const colours = {
    s: FOOSBALL_SKIN,
    S: shadeColour(FOOSBALL_SKIN, 0.6),
    t: shadeColour(FOOSBALL_SKIN, -0.18),
    c: shirt,
    C: shadeColour(shirt, 0.3),
    d: shadeColour(shirt, -0.22),
  };
  const top = FOOT.y - LEG_LENGTH - BODY.length + 1;

  BODY.forEach((row, i) => {
    const lean = Math.round(swing * LEAN * (1 - i / BODY.length));
    drawRows(context, [row], colours, { x: FOOT.x + BODY_LEFT - lean, y: top + i });
  });
}

const spriteCache = new Map<string, HTMLCanvasElement>();

function getFigureSprite(shirt: string, frame: number): HTMLCanvasElement {
  const key = `${shirt}|${frame}`;
  let canvas = spriteCache.get(key);

  if (!canvas) {
    const sprite = createSpriteCanvas(SIZE.width, SIZE.height);
    const swing = frame / (FRAME_COUNT - 1);
    drawLeg(sprite.context, shirt, swing);
    drawBody(sprite.context, shirt, swing);
    outlineImage(sprite.canvas);
    canvas = sprite.canvas;
    spriteCache.set(key, canvas);
  }

  return canvas;
}

/** Draws a figure with its foot on a point. The swing is how far it is into a kick, from 0 to 1. */
export function drawFigureSprite(
  context: Context2D,
  { x, y }: Point,
  { shirt, direction, swing }: { shirt: string; direction: 1 | -1; swing: number },
): void {
  context.save();

  // The middle of a figure is a pixel, which ends up on the other side of the point when it is mirrored.
  context.translate(direction === 1 ? x : x + 1, y);
  context.scale(direction, 1);
  context.drawImage(getFigureSprite(shirt, Math.round(swing * (FRAME_COUNT - 1))), -FOOT.x, -FOOT.y);
  context.restore();
}
