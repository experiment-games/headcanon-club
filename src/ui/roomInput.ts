import type { Activity } from '../play/activity';
import { showEffect } from '../play/effects';
import { isChallenge } from '../play/challenge';
import { isInCloseUp, play } from '../play/playState';
import { findActivityAt, stopActivity } from '../play/runActivity';
import { showBotLine, showBubble } from '../chat/bubbles';
import { openChat } from '../chat/chatBox';
import { CATALOGUE } from '../furniture/catalogue';
import { wand } from '../magic/wandState';
import { talkAboutQuest } from '../quests/questProgress';
import { panBy, startPanning } from '../rendering/camera';
import { roomCanvas } from '../rendering/canvases';
import { findItemAt } from '../rendering/drawList';
import { findIconRowAt, findMarkerTargetAt, isCharacter } from '../rendering/activityMarkers';
import { getFreeSize } from '../rendering/renderRoom';
import type { Size } from '../rendering/roomFit';
import { getTileAt, view } from '../rendering/view';
import { getWallPointAt } from '../rendering/walls';
import { saveGame } from '../save';
import { unlockAudio } from '../sound';
import type { AnimalLook, Character, Furniture, Point, Vector, WallPoint } from '../types';
import { findNearestBot, player, sitOn, togglePlayerDance, walkTo, wave } from '../world/characters';
import { getFacing } from '../world/pathfinding';
import { isRiding } from '../world/lifts';
import { findOnFloor, findOnWall, isInsideRoom } from '../world/room';
import { hasTile } from '../world/roomShapes';
import { slideAlong } from '../world/skating';
import { room, tileMaps } from '../world/state';
import { touchByHand } from '../wires/sparks';
import { spool } from '../wires/spoolState';
import { cancelPlacement, deselect, putDown, rotate, selectAt, updateBuildPanel } from './buildPanel';
import { goToCauldron } from './cauldron';
import { createIcon, getElement } from './elements';
import { doPlayerTrick, putAway, takeThingAt } from './hand';
import { getPlacementHandle, isPlacementAt, movePlacementTo } from './placementInput';
import { goPlay, showLevels } from './playPanel';
import { setMode, toggleMode } from './sidePanel';
import { goToStudioDesk } from './studio';
import { goThroughDoor, goThroughFurniture } from './goThrough';
import { digHere } from './treasure';
import { cancelWire, letGoOfWire, pickEndAt, pullWire } from './spool';
import { tryOnAt } from './tryOn';
import { uiState } from './uiState';
import { cancelLine, drawWith, enchant, findEnchantableAt, finishLine } from './wand';

const LEFT_BUTTON = 0;
const RIGHT_BUTTON = 2;

/** How close a bot has to be to wave back. */
const WAVE_DISTANCE = 5;

/** How far a press can move before it drags the room, in CSS pixels. */
const DRAG_DISTANCE = 8;

/** How close to the edge a finger has to be to move the view while it drags a piece, in CSS pixels. */
const EDGE_SIZE = 56;

/** How fast the view moves at the very edge, in CSS pixels per second. */
const EDGE_SPEED = 420;

interface Press {
  pointerId: number;
  x: number;
  y: number;
  isDrag: boolean;
  /** From the finger to the handle of the piece that it drags. Null if the press is not on that piece. */
  grip: Vector | null;
}

/**
 * A press of the left mouse button or a finger, in build mode or with a wand or spool. It is a click, unless it drags a
 * piece or the room, or draws a line.
 */
let press: Press | null = null;

/** How far the view has moved since a finger came close to the edge with a piece. Null if it isn't there. */
let edgeDistance: Vector | null = null;

/** The last event of the pointer, while it is over the room. */
let pointer: PointerEvent | null = null;

function getPointerPosition(event: Pick<PointerEvent, 'clientX' | 'clientY'>): Vector {
  const { left, top } = roomCanvas.getBoundingClientRect();

  return [(event.clientX - left) / view.scale, (event.clientY - top) / view.scale];
}

/** Every animal likes attention, also when it doesn't need anything. */
function pet(animal: Character, { species }: AnimalLook): void {
  wave(animal);
  showEffect(animal, 'heart');
  showBotLine(animal, species);
}

function greet(character: Character): void {
  if (character.kind === 'vacuum') {
    showBotLine(character, 'vacuum');

    return;
  }

  if (character.animal) {
    pet(character, character.animal);

    return;
  }

  if (!player.seat) {
    player.facing = getFacing(Math.sign(character.x - player.x), Math.sign(character.y - player.y));
  }

  wave(player);
  const questLine = talkAboutQuest(character);

  setTimeout(() => {
    wave(character);

    if (questLine) {
      showBubble(character, questLine);
    } else {
      showBotLine(character, 'greeting');
    }
  }, 500);
}

/** What was clicked: a piece that stands there, or else one that lies on the floor or hangs on the wall. */
function findFurnitureAt(standing: Furniture | undefined, tile: Point, wallPoint: WallPoint | null): Furniture | null {
  return standing ?? findOnFloor(tile) ?? (wallPoint && findOnWall(wallPoint));
}

/** Starts an activity at a piece, after the player has picked a level if it has those. */
function playAt(furniture: Furniture, activity: Activity): void {
  // There can be more of these pieces in the room, and the player can leave it before picking a level.
  const goToPiece = () => {
    if (room.furniture.includes(furniture)) {
      activity.clickFurniture?.(furniture);
    }
  };

  if (isChallenge(activity)) {
    setMode('play');
    showLevels(activity, goToPiece);
  } else {
    goPlay(activity);
    goToPiece();
  }
}

/** Plays with, uses, goes through or sits on a clicked piece. Returns false if it does nothing. */
function clickFurniture(furniture: Furniture): boolean {
  if (play.activity?.clickFurniture?.(furniture)) {
    return true;
  }

  const activity = findActivityAt(furniture);

  if (activity) {
    playAt(furniture, activity);

    return true;
  }

  if (touchByHand(furniture)) {
    saveGame();

    return true;
  }

  if (goToCauldron(furniture) || tryOnAt(furniture) || takeThingAt(furniture) || goThroughFurniture(furniture)) {
    return true;
  }

  if (goToStudioDesk(furniture)) {
    return true;
  }

  if (slideAlong(player, furniture, () => showEffect(player, 'star'))) {
    return true;
  }

  // From a broom, a seat is only something to fly over.
  if (CATALOGUE[furniture.type].seats && !player.isFlying) {
    if (player.seat?.furniture !== furniture) {
      sitOn(player, furniture);
    }

    return true;
  }

  return false;
}

function goToTile({ x, y }: Point): void {
  const { isFlying } = player;

  if (!(isFlying ? hasTile(room.shape, x, y) : isInsideRoom(x, y))) {
    return;
  }

  const furniture = tileMaps.solid[y][x];

  if (furniture && CATALOGUE[furniture.type].seats && !isFlying) {
    sitOn(player, furniture);
  } else {
    walkTo(player, x, y);
  }
}

/** Puts down the current piece, or else selects the clicked one. */
function handleBuildClick(position: Vector): void {
  if (uiState.placement) {
    movePlacementTo(position);
    putDown();
  } else {
    selectAt(findItemAt(...position)?.furniture, getTileAt(...position), getWallPointAt(...position));
  }
}

/** Only a finger drags a piece, because it already follows a mouse. */
function getGrip(event: PointerEvent): Vector | null {
  const [x, y] = getPointerPosition(event);
  const handle = getPlacementHandle();
  const isGrabbed = event.pointerType !== 'mouse' && isPlacementAt([x, y]);

  return isGrabbed && handle ? [handle[0] - x, handle[1] - y] : null;
}

/** Starts a click or a drag with the left mouse button, and lets go of the current piece with the right one. */
function handleBuildPress(event: PointerEvent): void {
  const { button, pointerId, clientX: x, clientY: y } = event;

  if (button === RIGHT_BUTTON) {
    deselect();
  } else if (button === LEFT_BUTTON && !press) {
    press = { pointerId, x, y, isDrag: false, grip: getGrip(event) };
    roomCanvas.setPointerCapture(pointerId);
  }
}

/** Starts a click or a line. Nothing happens until the pointer moves or is let go, because it can still be both. */
function handleDrawingPress({ button, pointerId, clientX: x, clientY: y }: PointerEvent): void {
  if (button === LEFT_BUTTON && !press) {
    press = { pointerId, x, y, isDrag: false, grip: null };
    roomCanvas.setPointerCapture(pointerId);
  }
}

/** Whether the player holds something that they draw a line with. */
function isDrawing(): boolean {
  return wand.isOut || spool.isOut;
}

/** Draws a line that starts where the press did. */
function drawAlong(event: PointerEvent, startedPress: Press): void {
  const { x: clientX, y: clientY, isDrag } = startedPress;
  const draw = spool.isOut ? pullWire : drawWith;

  if (!isDrag) {
    if (Math.hypot(event.clientX - clientX, event.clientY - clientY) <= DRAG_DISTANCE) {
      return;
    }

    startedPress.isDrag = true;
    draw(getPointerPosition({ clientX, clientY }));
  }

  // A fast hand changes direction more than once in a frame, and the event itself only has where it ended.
  const steps = event.getCoalescedEvents?.() ?? [];
  (steps.length ? steps : [event]).forEach((step) => draw(getPointerPosition(step)));
}

/** Drags the room along with the pointer. A piece is dragged every frame instead, because the view can move under it. */
function handleDrag(event: PointerEvent): void {
  const { pointerId, clientX, clientY } = event;

  if (press?.pointerId !== pointerId) {
    return;
  }

  if (uiState.mode !== 'build') {
    drawAlong(event, press);

    return;
  }

  const distance: Vector = [clientX - press.x, clientY - press.y];

  if (!press.isDrag && Math.hypot(...distance) > DRAG_DISTANCE) {
    press.isDrag = true;

    if (!press.grip) {
      startPanning();
    }
  }

  if (press.isDrag && !press.grip) {
    panBy(distance);
  }
}

/**
 * How fast the view has to move along one axis, from -1 to 1. A piece that was already close to an edge only moves the
 * view when it is dragged closer, or it would slide away as soon as someone touches it.
 */
function getEdgePush(position: number, pressedAt: number, length: number): number {
  const fromStart = Math.min(0, position - Math.min(EDGE_SIZE, pressedAt));
  const fromEnd = Math.max(0, position - Math.max(length - EDGE_SIZE, pressedAt));

  return Math.max(-1, Math.min(1, (fromStart + fromEnd) / EDGE_SIZE));
}

/** Moves the view when a finger with a piece is close to the edge, because the room can be larger than the screen. */
function moveViewAtEdge([x, y]: Vector, [pressedX, pressedY]: Vector, { width, height }: Size, seconds: number): void {
  const pushX = getEdgePush(x, pressedX, width);
  const pushY = getEdgePush(y, pressedY, height);

  if (!pushX && !pushY) {
    edgeDistance = null;

    return;
  }

  if (!edgeDistance) {
    edgeDistance = [0, 0];
    startPanning();
  }

  const reach = EDGE_SPEED * seconds;
  edgeDistance = [edgeDistance[0] - pushX * reach, edgeDistance[1] - pushY * reach];
  panBy(edgeDistance);
}

/** The part of the stage next to the open panel, or above it. */
function getSizeBesidePanel(): Size {
  const { clientWidth: width, clientHeight: height } = getElement('stage');
  const free = getFreeSize({ width, height });

  return free.width < width ? { width: free.width, height } : free;
}

/** Moves a piece along with the finger, but never under the panel. */
function dragPlacement(event: PointerEvent, pressedAt: Point, [gripX, gripY]: Vector, seconds: number): void {
  const { left, top } = roomCanvas.getBoundingClientRect();
  const free = getSizeBesidePanel();
  const x = Math.max(0, Math.min(free.width, event.clientX - left));
  const y = Math.max(0, Math.min(free.height, event.clientY - top));

  moveViewAtEdge([x, y], [pressedAt.x - left, pressedAt.y - top], free, seconds);
  movePlacementTo([x / view.scale + gripX, y / view.scale + gripY]);
}

/** Does whatever there is to do at the clicked place, outside build mode. */
function handlePlayClick(position: Vector, tile: Point, wallPoint: WallPoint | null): void {
  const { activity } = play;

  // Nobody can step out of something that hangs in the air.
  if (isRiding()) {
    return;
  }

  if (activity?.clickAnywhere?.()) {
    return;
  }

  const flyingId = findIconRowAt(position);

  if (flyingId !== undefined && activity?.clickFlyingProp?.(flyingId)) {
    return;
  }

  const item = findItemAt(...position);
  const target = findMarkerTargetAt(position);

  if (!target && item?.figure !== undefined && activity?.clickFigure?.(item.figure)) {
    return;
  }

  if (!target && activity?.clickTile?.(tile)) {
    return;
  }

  const markedCharacter = target && isCharacter(target) ? target : undefined;
  const markedFurniture = target && !isCharacter(target) ? target : undefined;
  const character = markedFurniture ? undefined : (markedCharacter ?? item?.character);
  const furniture = markedFurniture ?? findFurnitureAt(item?.furniture, tile, wallPoint);

  if (character && !character.isPlayer) {
    if (!activity?.clickCharacter?.(character)) {
      greet(character);
    }
  } else if (!(furniture && clickFurniture(furniture)) && !(!item && goThroughDoor(wallPoint))) {
    goToTile(tile);
  }
}

function hoverAt(position: Vector): void {
  uiState.hoveredTile = getTileAt(...position);
  uiState.hoveredWallPoint = getWallPointAt(...position);
}

function handlePointerDown(event: PointerEvent): void {
  const position = getPointerPosition(event);
  unlockAudio();
  hoverAt(position);

  if (uiState.mode === 'build') {
    handleBuildPress(event);
  } else if (isDrawing()) {
    handleDrawingPress(event);
  } else {
    handlePlayClick(position, getTileAt(...position), getWallPointAt(...position));
  }
}

/** Finishes a line, uses what was picked to do here, or else does what a click does with empty hands. */
function releaseDrawing(event: PointerEvent, isDrag: boolean): void {
  if (isDrag) {
    (spool.isOut ? letGoOfWire : finishLine)();

    return;
  }

  const position = getPointerPosition(event);
  const { pickedSpell } = wand;
  const target = pickedSpell && findEnchantableAt(position);

  if (pickedSpell && target) {
    enchant(pickedSpell, target);
  } else if (!pickEndAt(position)) {
    handlePlayClick(position, getTileAt(...position), getWallPointAt(...position));
  }
}

function letGo(): void {
  press = null;
  edgeDistance = null;
}

function cancelPress(): void {
  letGo();
  cancelLine();
  cancelWire();
}

function handlePointerUp(event: PointerEvent): void {
  if (press?.pointerId !== event.pointerId) {
    return;
  }

  const { isDrag, grip } = press;
  const pressedAt = press;
  letGo();

  if (uiState.mode !== 'build') {
    releaseDrawing(event, isDrag);

    return;
  }

  if (grip) {
    if (isDrag) {
      dragPlacement(event, pressedAt, grip, 0);
      edgeDistance = null;
    }

    putDown();
  } else if (!isDrag) {
    const position = getPointerPosition(event);
    hoverAt(position);
    handleBuildClick(position);
  }
}

function handleEscape(): void {
  if (uiState.placement) {
    cancelPlacement();
    updateBuildPanel();
  } else if (uiState.mode) {
    setMode(null);
  } else if (isInCloseUp()) {
    stopActivity();
  } else if (!play.activity) {
    putAway();
  }
}

function handleKey(event: KeyboardEvent): void {
  const target = event.target as HTMLElement;
  const isInField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);

  if (isInField) {
    if (event.key === 'Escape') {
      target.blur();
    }

    return;
  }

  switch (event.key) {
    case 'Escape':
      handleEscape();
      break;

    case 'Enter':
      // On these buttons, and next to a close-up, Enter presses the one that has the focus.
      if (!isInCloseUp() && !target.closest('#sidePanel, #furnitureTools')) {
        event.preventDefault();
        openChat();
      }

      break;

    case 'r':
    case 'R':
      rotate();
      break;

    case 'd':
    case 'D':
      digHere();
      break;

    case 'b':
    case 'B':
      toggleMode('build');
      break;

    case ' ':
      // Anywhere else, the space bar presses the button that has the focus.
      if (player.isSkating && target === document.body) {
        event.preventDefault();
        doPlayerTrick();
      }

      break;
  }
}

/** After a fast drag, a browser would scroll on, and use the next tap only to stop that. Two fingers can still zoom. */
function preventScrolling(event: TouchEvent): void {
  if ((uiState.mode === 'build' || isDrawing()) && event.touches.length === 1 && event.cancelable) {
    event.preventDefault();
  }
}

function waveAtNearestBot(): void {
  unlockAudio();
  wave(player);
  const bot = findNearestBot();

  if (bot && Math.hypot(bot.x - player.x, bot.y - player.y) < WAVE_DISTANCE) {
    setTimeout(() => wave(bot), 600);
  }
}

/** Finds out what is under the pointer. Called every frame, because the view and the characters move. */
export function updateHover(seconds: number): void {
  if (!pointer) {
    return;
  }

  const position = getPointerPosition(pointer);
  hoverAt(position);
  uiState.hoveredItem = findItemAt(...position);

  if (press?.isDrag && press.grip) {
    dragPlacement(pointer, press, press.grip, seconds);
  } else if (pointer.pointerType === 'mouse') {
    movePlacementTo(position);
  }
}

/** Takes away everything that was under the pointer. A piece that is being moved stays where it is. */
function handlePointerLeave(): void {
  pointer = null;
  Object.assign(uiState, { hoveredTile: null, hoveredWallPoint: null, hoveredItem: null });

  if (uiState.placement && !uiState.placement.movedFurniture) {
    uiState.placement.position = null;
  }
}

export function setUpRoomInput(): void {
  roomCanvas.addEventListener('pointerdown', handlePointerDown);
  roomCanvas.addEventListener('pointerup', handlePointerUp);

  roomCanvas.addEventListener('pointercancel', cancelPress);
  roomCanvas.addEventListener('pointerleave', handlePointerLeave);
  roomCanvas.addEventListener('touchmove', preventScrolling, { passive: false });

  roomCanvas.addEventListener('contextmenu', (event) => {
    if (uiState.mode === 'build') {
      event.preventDefault();
    }
  });

  roomCanvas.addEventListener('pointermove', (event) => {
    // Another finger doesn't take over from the one that drags.
    if (press && press.pointerId !== event.pointerId) {
      return;
    }

    pointer = event;
    handleDrag(event);
  });

  addEventListener('keydown', handleKey);

  const waveButton = getElement('waveButton');
  waveButton.prepend(createIcon('hand'));
  waveButton.onclick = waveAtNearestBot;

  const danceButton = getElement('danceButton');
  danceButton.prepend(createIcon('note'));

  danceButton.onclick = () => {
    unlockAudio();
    togglePlayerDance();
  };
}
