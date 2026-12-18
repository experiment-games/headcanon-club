import { getContext } from '../drawing/canvas';
import { getElement } from '../ui/elements';

/** The canvas on the page. */
export const roomCanvas = getElement<HTMLCanvasElement>('roomCanvas');
export const roomContext = getContext(roomCanvas);

/** Holds the walls and floor, which are only repainted when they change. */
export const backgroundCanvas = document.createElement('canvas');
export const backgroundContext = getContext(backgroundCanvas);

/** Where darkness and light are put together before they go over the room. */
export const lightCanvas = document.createElement('canvas');
export const lightContext = getContext(lightCanvas);
