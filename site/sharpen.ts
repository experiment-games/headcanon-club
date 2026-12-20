import { getContext } from '../src/drawing/canvas';

// Lines in pixel art only look straight if all its pixels are equally large on the screen. The styles show every picture
// at a whole size for that. It isn't whole on a screen with a scale of its own, such as 125%, or when someone zooms in.
// There, a picture is first enlarged to the next whole size, after which the browser shrinks it smoothly.

type Picture = HTMLImageElement | HTMLCanvasElement;

/** The logo in the header isn't one of them, because it has outlines instead of pixels. */
const PICTURES = 'img:not(.brand img), canvas';

/** How far from a whole number a size can be without anyone seeing it. */
const TOLERANCE = 0.01;

/** The pictures at their own size, and how many times larger each was made. */
const originals = new WeakMap<Picture, HTMLCanvasElement>();
const enlargements = new WeakMap<Picture, number>();

function createEnlarged(picture: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = getContext(canvas);
  context.imageSmoothingEnabled = false;
  context.drawImage(picture, 0, 0, width, height);

  return canvas;
}

function getOriginal(picture: Picture): HTMLCanvasElement {
  const original =
    originals.get(picture) ??
    (picture instanceof HTMLImageElement
      ? createEnlarged(picture, picture.naturalWidth, picture.naturalHeight)
      : createEnlarged(picture, picture.width, picture.height));
  originals.set(picture, original);

  return original;
}

function replace(picture: Picture, canvas: HTMLCanvasElement): void {
  if (picture instanceof HTMLCanvasElement) {
    picture.width = canvas.width;
    picture.height = canvas.height;
    getContext(picture).drawImage(canvas, 0, 0);

    return;
  }

  canvas.toBlob((blob) => {
    if (blob) {
      const previousAddress = picture.src;
      picture.src = URL.createObjectURL(blob);
      URL.revokeObjectURL(previousAddress);
    }
  });
}

function sharpen(picture: Picture): void {
  const original = getOriginal(picture);
  const size = (picture.clientWidth * devicePixelRatio) / original.width;

  // It is hidden on this screen.
  if (!size) {
    return;
  }

  const isWhole = Math.abs(size - Math.round(size)) < TOLERANCE;
  const enlargement = isWhole ? 1 : Math.ceil(size);

  if (enlargement !== (enlargements.get(picture) ?? 1)) {
    enlargements.set(picture, enlargement);
    replace(picture, createEnlarged(original, original.width * enlargement, original.height * enlargement));
  }

  picture.style.imageRendering = isWhole ? '' : 'auto';
}

/** Sharpens every picture inside an element. Those that still have to load follow when they have. */
export function sharpenPictures(parent: ParentNode): void {
  for (const picture of parent.querySelectorAll<Picture>(PICTURES)) {
    if (picture instanceof HTMLCanvasElement || (picture.complete && picture.naturalWidth)) {
      sharpen(picture);
    } else {
      picture.addEventListener('load', () => sharpen(picture), { once: true });
    }
  }
}

// Zooming, and moving the window to another screen, also count as this.
addEventListener('resize', () => sharpenPictures(document));
