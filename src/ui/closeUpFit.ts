import type { Area } from '../drawing/paint';
import type { Size } from '../rendering/roomFit';

// Where a close-up goes on the screen, and how much of it there is to see.

/** Space to keep free around a picture in a frame, in CSS pixels. */
const MARGIN = 8;

/** How far down the focus is in the space that it leaves on a small screen. The rest below it is for thumbs. */
const FOCUS_HEIGHT = 0.4;

export interface Fit {
  /** CSS pixels per low-resolution pixel. */
  scale: number;
  /** Where the canvas is on the stage, in CSS pixels. */
  left: number;
  top: number;
  /** Everything that the canvas shows, in pixels of the game. */
  view: Area;
}

/** The largest scale at which something fits with sharp pixels: each of them is a whole number of pixels on the screen. */
function getSharpScale(free: Size, { width, height }: Size, devicePixelRatio: number): number {
  const fittingScale = Math.min(free.width / width, free.height / height);

  return Math.max(1, Math.floor(fittingScale * devicePixelRatio)) / devicePixelRatio;
}

/** Puts a picture in the middle of the stage, or as far from there as the free part needs. */
export function fitPicture(stage: Size, free: Area, picture: Area, devicePixelRatio: number): Fit {
  const { width, height } = picture;
  const space = { width: free.width - MARGIN * 2, height: free.height - MARGIN * 2 };
  const scale = getSharpScale(space, picture, devicePixelRatio);
  const middleLeft = (stage.width - width * scale) / 2;
  const lastLeft = free.left + free.width - MARGIN - width * scale;

  return {
    scale,
    left: Math.round(Math.min(middleLeft, lastLeft)),
    top: Math.round(free.top + (free.height - height * scale) / 2),
    view: picture,
  };
}

/** Fills the whole stage, with the focus as large as possible in the free part. */
export function fillStage(stage: Size, free: Area, focus: Area, devicePixelRatio: number): Fit {
  const scale = getSharpScale(free, focus, devicePixelRatio);
  const focusLeft = free.left + (free.width - focus.width * scale) / 2;
  const focusTop = free.top + (free.height - focus.height * scale) * FOCUS_HEIGHT;

  return {
    scale,
    left: 0,
    top: 0,
    view: {
      left: Math.round(focus.left - focusLeft / scale),
      top: Math.round(focus.top - focusTop / scale),
      width: Math.ceil(stage.width / scale),
      height: Math.ceil(stage.height / scale),
    },
  };
}
