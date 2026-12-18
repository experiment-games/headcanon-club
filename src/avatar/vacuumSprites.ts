import { createSpriteCanvas } from '../drawing/canvas';
import { fillEllipse, outlineLayers } from '../drawing/pixels';
import type { Sprite } from '../types';

function createVacuumSprite(lightColour: string): Sprite {
  const { canvas, context } = createSpriteCanvas(24, 16);

  // Sides
  fillEllipse(context, 12, 9, 8, 3, '#8d96b3');
  context.fillStyle = '#8d96b3';
  context.fillRect(4, 6, 16, 3);

  // Top
  fillEllipse(context, 12, 6, 8, 3, '#ecebf5');
  fillEllipse(context, 12, 6, 4, 1, '#cfd3e6');
  context.fillStyle = lightColour;
  context.fillRect(11, 4, 2, 1);

  const [mask] = outlineLayers([canvas]);

  return { canvas, mask, width: canvas.width, height: canvas.height };
}

/** Two frames, for the blinking light. */
export const VACUUM_SPRITES = [createVacuumSprite('#ff7a6b'), createVacuumSprite('#4fd1b8')];
