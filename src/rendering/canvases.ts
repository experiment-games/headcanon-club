import { getContext } from '../drawing/canvas';
import { getElement } from '../ui/elements';

/** The canvas on the page. */
export const roomCanvas = getElement<HTMLCanvasElement>('roomCanvas');
export const roomContext = getContext(roomCanvas);

/** Holds the walls and floor, which are only repainted when they change. */
export const backgroundCanvas = document.createElement('canvas');
export const backgroundContext = getContext(backgroundCanvas);

/** Holds what is in front of a place outside, which is only repainted along with the background. */
export const foregroundCanvas = document.createElement('canvas');
export const foregroundContext = getContext(foregroundCanvas);

/** Where darkness and light are put together before they go over the room. */
export const lightCanvas = document.createElement('canvas');
export const lightContext = getContext(lightCanvas);

/** Where the glass of the walls is in the view, without what is in front of it. */
export const glassCanvas = document.createElement('canvas');
export const glassContext = getContext(glassCanvas);
