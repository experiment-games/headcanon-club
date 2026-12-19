import { createSpriteCanvas } from '../drawing/canvas';

const colouredCanvases = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();

/**
 * A sprite with a layer of colour over all of it. The share is how much of that colour there is, from 0 to 1. The rest is
 * that of the sprite, so that everything on it stays visible. Every share is a canvas of its own, so use only a few.
 */
export function getColouredCanvas(sprite: HTMLCanvasElement, colour: string, share: number): HTMLCanvasElement {
  const key = `${colour}|${share}`;
  const versions = colouredCanvases.get(sprite) ?? new Map<string, HTMLCanvasElement>();
  colouredCanvases.set(sprite, versions);
  let coloured = versions.get(key);

  if (!coloured) {
    const { canvas, context } = createSpriteCanvas(sprite.width, sprite.height);
    context.drawImage(sprite, 0, 0);
    context.globalCompositeOperation = 'source-atop';
    context.globalAlpha = share;
    context.fillStyle = colour;
    context.fillRect(0, 0, sprite.width, sprite.height);
    coloured = canvas;
    versions.set(key, coloured);
  }

  return coloured;
}
