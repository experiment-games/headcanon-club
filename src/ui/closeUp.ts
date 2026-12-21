import { removeAllBubbles } from '../chat/bubbles';
import { closeChat } from '../chat/chatBox';
import { getContext } from '../drawing/canvas';
import type { Area } from '../drawing/paint';
import type { CloseUp } from '../play/activity';
import { BORDER, drawFrame } from '../play/closeUpParts';
import { play } from '../play/playState';
import { getFreeSize } from '../rendering/renderRoom';
import { unlockAudio } from '../sound';
import type { Point, Vector } from '../types';
import { fillStage, type Fit, fitPicture } from './closeUpFit';
import { createIcon, getElement, setPressed, setText } from './elements';
import { smallScreen } from './smallScreen';

// Shows the close-up of an activity over the room, and passes the mouse, fingers and keys on to it. On a phone, it fills
// the screen and has its own buttons.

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

/** The space between the start button and what is above and below it, in CSS pixels. */
const START_MARGIN = 14;

/** How much further something moves than the finger, because a thumb can't reach across the whole screen. */
const FINGER_REACH = 1.3;

const uprightScreen = matchMedia('(orientation: portrait)');

const stage = getElement('stage');
const overlay = getElement('closeUp');
const canvas = getElement<HTMLCanvasElement>('closeUpCanvas');
const context = getContext(canvas);
const playBar = getElement('playBar');
const playStatus = getElement('playStatus');
const playButtons = getElement('playButtons');
const turnButton = getElement('turnButton');
const startButton = getElement('startButton');
const tip = getElement('closeUpTip');

const heldKeys = new Set<string>();

let shownCloseUp: CloseUp | null = null;
let fit: Fit | null = null;

/**
 * Whether the player turned the game on a phone that is upright. A page can't turn the screen itself, and it stays
 * upright for everyone who has locked it.
 */
let isTurned = false;

/** Where the first finger was last. Null for a mouse. */
let fingerPosition: Point | null = null;

function isFilled(): boolean {
  return shownCloseUp !== null && smallScreen.matches;
}

/** Whether the room doesn't have to be drawn, because there is nothing to see of it. */
export function isRoomCovered(): boolean {
  return isFilled();
}

function updateStage(): void {
  const isUpright = uprightScreen.matches;
  const canTurn = isFilled() && isUpright && shownCloseUp?.isBestSideways === true;
  isTurned &&= canTurn;

  stage.classList.toggle('filled', isFilled());
  stage.classList.toggle('sideways', isFilled() && (isTurned || !isUpright));
  stage.classList.toggle('turned', isTurned);
  stage.classList.toggle('can-turn', canTurn);
  setPressed(turnButton, isTurned);
}

/** The part of a filled screen that has no buttons. They are at the top, or at both sides if it is wider than high. */
function getFreeArea(): Area {
  const { clientWidth, clientHeight } = overlay;

  if (stage.classList.contains('sideways')) {
    const left = playStatus.offsetLeft + playStatus.offsetWidth;

    return { left, top: 0, width: playButtons.offsetLeft - left, height: clientHeight };
  }

  const top = Math.max(...[playStatus, playButtons].map(({ offsetTop, offsetHeight }) => offsetTop + offsetHeight));

  return { left: 0, top, width: clientWidth, height: clientHeight - top };
}

/** The space between the bar at the top and the toolbar, next to the place of the side panel. */
function getFreeAreaInRoom(): Area {
  const free = getFreeSize({ width: overlay.clientWidth, height: overlay.clientHeight });
  const top = playBar.offsetTop + playBar.offsetHeight;

  return { left: 0, top, width: free.width, height: free.height - top };
}

function addBorder({ left, top, width, height }: Area): Area {
  return { left: left - BORDER, top: top - BORDER, width: width + BORDER * 2, height: height + BORDER * 2 };
}

function drawCloseUp({ draw, picture }: CloseUp, { view }: Fit): void {
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.translate(-view.left, -view.top);

  if (isFilled()) {
    draw(context, view);
  } else {
    drawFrame(context, view);
    context.beginPath();
    context.rect(picture.left, picture.top, picture.width, picture.height);
    context.clip();
    draw(context, picture);
  }

  context.restore();
}

/** Puts the start button below what the player has to see, or as low as there is space for it. */
function placeStartButton({ focus, picture }: CloseUp, { scale, left, top, view }: Fit): void {
  const getY = (y: number) => (y - view.top) * scale + top;
  const bottom = isFilled() ? overlay.clientHeight : getY(picture.top + picture.height);
  const lowest = bottom - START_MARGIN - startButton.offsetHeight;
  startButton.style.left = `${(focus.left + focus.width / 2 - view.left) * scale + left}px`;
  startButton.style.top = `${Math.min(getY(focus.top + focus.height) + START_MARGIN, lowest)}px`;
}

/** Shows a few words about what the player points at, above the spot in the picture that they are about. */
function showTip({ getTip }: CloseUp, { scale, left, top, view }: Fit): void {
  const shown = getTip?.() ?? null;

  if (tip.hidden !== (shown === null)) {
    tip.hidden = shown === null;
  }

  if (shown) {
    const x = `${(shown.place.x - view.left) * scale + left}px`;
    const y = `${(shown.place.y - view.top) * scale + top}px`;
    setText(tip, shown.text);

    if (tip.style.left !== x || tip.style.top !== y) {
      Object.assign(tip.style, { left: x, top: y });
    }
  }
}

function fitCloseUp(): void {
  updateStage();

  if (!shownCloseUp) {
    return;
  }

  const { focus, picture } = shownCloseUp;
  const stageSize = { width: overlay.clientWidth, height: overlay.clientHeight };

  fit = isFilled()
    ? fillStage(stageSize, getFreeArea(), focus, devicePixelRatio)
    : fitPicture(stageSize, getFreeAreaInRoom(), addBorder(picture), devicePixelRatio);

  const { scale, left, top, view } = fit;
  canvas.width = view.width;
  canvas.height = view.height;
  context.imageSmoothingEnabled = false;
  canvas.style.width = `${view.width * scale}px`;
  canvas.style.height = `${view.height * scale}px`;
  canvas.style.left = `${left}px`;
  canvas.style.top = `${top}px`;
  placeStartButton(shownCloseUp, fit);

  // A canvas is empty after it changes size, which would show until the next frame.
  drawCloseUp(shownCloseUp, fit);
}

function showCloseUp(closeUp: CloseUp | null): void {
  shownCloseUp = closeUp;
  isTurned = false;
  fingerPosition = null;
  heldKeys.clear();
  overlay.classList.toggle('open', closeUp !== null);
  stage.classList.remove('started');
  tip.hidden = true;
  fitCloseUp();

  // What was said before would cover the game, and the chat would keep the keys away from it.
  if (closeUp) {
    removeAllBubbles();
    closeChat();
  }
}

/** Shows the close-up of the current activity, if it has one now. Called every frame. */
export function updateCloseUp(seconds: number): void {
  const closeUp = play.activity?.getCloseUp?.() ?? null;

  if (closeUp !== shownCloseUp) {
    showCloseUp(closeUp);
  }

  if (!closeUp || !fit) {
    return;
  }

  const isWaiting = closeUp.isWaiting();

  if (startButton.hidden === isWaiting) {
    startButton.hidden = !isWaiting;
    placeStartButton(closeUp, fit);
  }

  for (const key of heldKeys) {
    const [directionX, directionY] = STEER_KEYS[key];
    const distance = closeUp.keySpeed * seconds;
    closeUp.moveBy({ x: directionX * distance, y: directionY * distance });
  }

  drawCloseUp(closeUp, fit);
  showTip(closeUp, fit);
}

/** Where the pointer is on the stage, in CSS pixels. */
function getStagePosition({ clientX, clientY }: PointerEvent): Point {
  const { left, top, right } = overlay.getBoundingClientRect();

  return isTurned ? { x: clientY - top, y: right - clientX } : { x: clientX - left, y: clientY - top };
}

function pointAt({ x, y }: Point): void {
  if (fit) {
    const { scale, left, top, view } = fit;
    shownCloseUp?.pointAt({ x: (x - left) / scale + view.left, y: (y - top) / scale + view.top });
  }
}

/** A finger only tells how far to go. It would cover the game if it had to be where the player wants to go. */
function moveAlong(from: Point, to: Point): void {
  if (fit) {
    const reach = FINGER_REACH / fit.scale;
    shownCloseUp?.moveBy({ x: (to.x - from.x) * reach, y: (to.y - from.y) * reach });
  }
}

/** Only the first finger steers, so that another one can press. */
function followPointer(event: PointerEvent): void {
  if (!event.isPrimary) {
    return;
  }

  const position = getStagePosition(event);

  if (event.pointerType !== 'touch' || shownCloseUp?.picksWhatIsTouched) {
    pointAt(position);

    return;
  }

  if (event.type === 'pointermove' && fingerPosition) {
    moveAlong(fingerPosition, position);
  }

  fingerPosition = position;
}

function pressCloseUp(): void {
  unlockAudio();
  stage.classList.add('started');
  shownCloseUp?.press();
}

/** Typing in a field, and the keys of a button that has the focus, don't do anything in the close-up. */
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
    pressCloseUp();
    event.preventDefault();
  }
}

function turnTo(isNowTurned: boolean): void {
  isTurned = isNowTurned;
  fitCloseUp();
}

function setUpButtons(): void {
  // Only the click counts, or it would start twice.
  startButton.onpointerdown = (event) => event.stopPropagation();

  startButton.onclick = () => {
    pressCloseUp();

    // Otherwise the space bar would press this button again, instead of playing.
    startButton.blur();
  };

  turnButton.prepend(createIcon('turn'));
  getElement('turnTipPhone').append(createIcon('turn'));
  getElement('stopPlayButton').prepend(createIcon('cross'));

  turnButton.onclick = () => {
    turnTo(!isTurned);

    // Otherwise the space bar would press this button again, instead of playing.
    turnButton.blur();
  };

  getElement('turnTip').onclick = () => turnTo(true);
}

export function setUpCloseUp(): void {
  overlay.addEventListener('pointermove', followPointer);

  overlay.addEventListener('pointerdown', (event) => {
    followPointer(event);
    pressCloseUp();
  });

  addEventListener('keydown', handleKeyDown);
  addEventListener('keyup', ({ code }) => heldKeys.delete(code));
  addEventListener('blur', () => heldKeys.clear());
  new ResizeObserver(fitCloseUp).observe(overlay);
  setUpButtons();
}
