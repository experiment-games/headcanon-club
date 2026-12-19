import { shadeColour, withAlpha } from '../../drawing/colour';
import { fill } from '../../drawing/paint';
import { COLOURS } from '../../drawing/palette';
import { fillEllipse } from '../../drawing/pixels';
import type { Context2D } from '../../types';
import { BORDER, drawFrame, INK } from '../closeUpParts';
import { BUTTON_X, drawCase, STICK_X } from './cabinetCase';
import { type CabinetLook, PANEL_TOP, PICTURE, SCREEN_LEFT, SCREEN_TOP, SIGN, VIEW } from './cabinetLook';
import { drawScreen } from './drawScreen';
import type { Visit } from './visit';

const BULB_DISTANCE = 10;
const BULB_STEPS_PER_SECOND = 4;

/** How long the button stays down after a shot. */
const PRESS_SECONDS = 0.12;

/** Bulbs around the sign, which light up one after another. They go faster to celebrate. */
function drawBulbs(context: Context2D, { phase }: Visit, now: number): void {
  const { left, top, width, height } = SIGN;
  const step = Math.floor(now * BULB_STEPS_PER_SECOND * (phase === 'cleared' ? 3 : 1));
  const count = Math.floor((width - 4) / BULB_DISTANCE);

  for (const [row, y] of [top + 1, top + height - 3].entries()) {
    for (let i = 0; i <= count; i++) {
      const x = left + 4 + i * BULB_DISTANCE;
      const isLit = (row ? i + step : i - step + 3000) % 3 === 0;

      if (isLit) {
        fillEllipse(context, x + 1, y + 1, 4, 3, withAlpha('#ffe9a3', 0.35));
      }

      fill(context, x, y, 2, 2, isLit ? '#fffbe6' : '#a8743a');
    }
  }
}

/** The stick leans to where the rocket goes. */
function drawStick(context: Context2D, { rocketX, targetX }: Visit): void {
  const isMoving = Math.abs(targetX - rocketX) > 1;
  const lean = isMoving ? Math.sign(targetX - rocketX) * 5 : 0;
  const bottom = PANEL_TOP + 14;
  fillEllipse(context, STICK_X, bottom, 12, 4, INK);
  fillEllipse(context, STICK_X, bottom - 1, 10, 3, '#3a3560');
  fillEllipse(context, STICK_X, bottom - 1, 5, 1, INK);

  for (let i = 0; i < 12; i++) {
    const x = STICK_X - 2 + Math.round((lean * i) / 12);
    fill(context, x - 1, bottom - 2 - i, 6, 1, INK);
    fill(context, x, bottom - 2 - i, 4, 1, COLOURS.metal);
    fill(context, x, bottom - 2 - i, 1, 1, '#e3e9f6');
  }

  const x = STICK_X + lean;
  const y = bottom - 15;
  fillEllipse(context, x, y, 8, 7, INK);
  fillEllipse(context, x, y, 7, 6, shadeColour(COLOURS.coral, -0.28));
  fillEllipse(context, x - 1, y - 1, 6, 5, COLOURS.coral);
  fillEllipse(context, x - 2, y - 3, 3, 2, shadeColour(COLOURS.coral, 0.35));
  fill(context, x - 4, y - 4, 2, 1, '#ffffff');
}

/** The button goes down with every shot, and lights up while the game waits for the first one. */
function drawButton(context: Context2D, { phase, seconds, secondsSinceShot }: Visit): void {
  const top = PANEL_TOP + 11;
  const height = secondsSinceShot < PRESS_SECONDS ? 1 : 4;
  const isLit = phase === 'ready' && Math.floor(seconds * 3) % 2 === 0;
  const colour = isLit ? shadeColour(COLOURS.mustard, 0.4) : COLOURS.mustard;

  fillEllipse(context, BUTTON_X, top + 2, 15, 6, INK);
  fillEllipse(context, BUTTON_X, top + 1, 13, 5, '#8d96b3');
  fillEllipse(context, BUTTON_X, top + 1, 11, 4, INK);

  for (let i = 0; i < height; i++) {
    fillEllipse(context, BUTTON_X, top - i, 10, 4, shadeColour(COLOURS.mustard, -0.36));
  }

  fillEllipse(context, BUTTON_X, top - height, 10, 4, colour);
  fillEllipse(context, BUTTON_X - 2, top - height - 1, 6, 1, shadeColour(colour, 0.4));
}

/** Draws the cabinet from up close, in the colours that it has in the room. */
export function drawCabinet(context: Context2D, visit: Visit, look: CabinetLook): void {
  drawFrame(context, PICTURE);
  context.save();
  context.beginPath();
  context.rect(BORDER, BORDER, VIEW.width, VIEW.height);
  context.clip();
  context.translate(SCREEN_LEFT, SCREEN_TOP);
  drawCase(context, look);
  drawBulbs(context, visit, look.now);
  drawScreen(context, visit, look.now);
  drawButton(context, visit);
  drawStick(context, visit);
  context.restore();
}
