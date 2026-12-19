import { createSpriteCanvas } from '../drawing/canvas';

/** How much of the new colour there is. The rest is that of the sprite, so that everything on it stays visible. */
const COLOUR_SHARE = 0.5;

const colouredCanvases = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();

/** A sprite with a layer of colour over all of it. */
export function getColouredCanvas(sprite: HTMLCanvasElement, colour: string): HTMLCanvasElement {
  const versions = colouredCanvases.get(sprite) ?? new Map<string, HTMLCanvasElement>();
  colouredCanvases.set(sprite, versions);
  let coloured = versions.get(colour);

  if (!coloured) {
    const { canvas, context } = createSpriteCanvas(sprite.width, sprite.height);
    context.drawImage(sprite, 0, 0);
    context.globalCompositeOperation = 'source-atop';
    context.globalAlpha = COLOUR_SHARE;
    context.fillStyle = colour;
    context.fillRect(0, 0, sprite.width, sprite.height);
    coloured = canvas;
    versions.set(colour, coloured);
  }

  return coloured;
}
