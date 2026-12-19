import { getContext } from '../drawing/canvas';
import type { CloseUp } from '../play/activity';
import { play } from '../play/playState';
import { getFreeSize } from '../rendering/renderRoom';
import { unlockAudio } from '../sound';
import type { Point, Vector } from '../types';
import { getElement } from './elements';

// Shows the close-up of an activity over the room, and passes the mouse, fingers and keys on to it.

/** Space to keep free around the picture, in CSS pixels. */
const MARGIN = 8;

const STEER_KEYS: Record<string, Vector> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

const overlay = getElement('closeUp');
const canvas = getElement<HTMLCanvasElement>('closeUpCanvas');
const context = getContext(canvas);

const heldKeys = new Set<string>();

let shownCloseUp: CloseUp | null = null;

/**
 * Puts the picture between the bar at the top and the toolbar, at a size with sharp pixels. Like the room, it is in the
 * middle, or as far from there as the side panel needs.
 */
function fitPicture(): void {
  if (!shownCloseUp) {
    return;
  }

  const { width, height } = shownCloseUp;
  const { offsetTop, offsetHeight } = getElement('playBar');
  const free = getFreeSize({ width: overlay.clientWidth, height: overlay.clientHeight });
  const top = offsetTop + offsetHeight;
  const fittingScale = Math.min((free.width - MARGIN * 2) / width, (free.height - top - MARGIN * 2) / height);
  const scale = Math.max(1, Math.floor(fittingScale * devicePixelRatio)) / devicePixelRatio;
  canvas.style.width = `${width * scale}px`;
  canvas.style.height = `${height * scale}px`;
  const middleLeft = (overlay.clientWidth - width * scale) / 2;
  const lastLeft = free.width - MARGIN - width * scale;
  canvas.style.left = `${Math.round(Math.min(middleLeft, lastLeft))}px`;
  canvas.style.top = `${Math.round(top + (free.height - top - height * scale) / 2)}px`;
}

function showCloseUp(closeUp: CloseUp | null): void {
  shownCloseUp = closeUp;
  heldKeys.clear();
  overlay.classList.toggle('open', closeUp !== null);

  if (closeUp) {
    canvas.width = closeUp.width;
    canvas.height = closeUp.height;
    context.imageSmoothingEnabled = false;
    fitPicture();
  }
}

/** Shows the close-up of the current activity, if it has one now. Called every frame. */
export function updateCloseUp(seconds: number): void {
  const closeUp = play.activity?.getCloseUp?.() ?? null;

  if (closeUp !== shownCloseUp) {
    showCloseUp(closeUp);
  }

  if (!closeUp) {
    return;
  }

  for (const key of heldKeys) {
    closeUp.steer(STEER_KEYS[key], seconds);
  }

  context.clearRect(0, 0, canvas.width, canvas.height);
  closeUp.draw(context);
}

function getPointerPosition({ clientX, clientY }: PointerEvent): Point {
  const { left, top, width } = canvas.getBoundingClientRect();
  const scale = width / canvas.width;

  return { x: (clientX - left) / scale, y: (clientY - top) / scale };
}

/** Only the first finger steers, so that another one can press. */
function followPointer(event: PointerEvent): void {
  if (event.isPrimary) {
    shownCloseUp?.pointAt(getPointerPosition(event));
  }
}

/** Typing in the chat, and the keys of a button that has the focus, don't do anything in the close-up. */
function isForCloseUp({ target }: KeyboardEvent): boolean {
  return shownCloseUp !== null && !(target as HTMLElement).closest('input, select, button');
}

function handleKeyDown(event: KeyboardEvent): void {
  if (!isForCloseUp(event) || event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  if (event.code in STEER_KEYS) {
    heldKeys.add(event.code);
    event.preventDefault();
  } else if (event.code === 'Space' && !event.repeat) {
    unlockAudio();
    shownCloseUp?.press();
    event.preventDefault();
  }
}

export function setUpCloseUp(): void {
  overlay.addEventListener('pointermove', followPointer);

  overlay.addEventListener('pointerdown', (event) => {
    unlockAudio();
    followPointer(event);
    shownCloseUp?.press();
  });

  addEventListener('keydown', handleKeyDown);
  addEventListener('keyup', ({ code }) => heldKeys.delete(code));
  addEventListener('blur', () => heldKeys.clear());
  new ResizeObserver(fitPicture).observe(overlay);
}
