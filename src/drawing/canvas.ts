import type { Context2D } from '../types';

export function getContext(canvas: HTMLCanvasElement, options?: CanvasRenderingContext2DSettings): Context2D {
  const context = canvas.getContext('2d', options);

  if (!context) {
    throw new Error('This browser cannot draw on a canvas.');
  }

  return context;
}

/** Creates an off-screen canvas for a sprite, whose pixels will be read back for its outline and mask. */
export function createSpriteCanvas(width: number, height: number): { canvas: HTMLCanvasElement; context: Context2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  return { canvas, context: getContext(canvas, { willReadFrequently: true }) };
}
