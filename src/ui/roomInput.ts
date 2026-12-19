import type { Activity } from '../play/activity';
import { showEffect } from '../play/effects';
import { isChallenge } from '../play/challenge';
import { play } from '../play/playState';
import { findActivityAt, stopActivity } from '../play/runActivity';
import { showBotLine } from '../chat/bubbles';
import { openChat } from '../chat/chatBox';
import { CATALOGUE } from '../furniture/catalogue';
import { panBy, startPanning } from '../rendering/camera';
import { roomCanvas } from '../rendering/canvases';
import { findItemAt } from '../rendering/drawList';
import { findMarkerTargetAt, isCharacter } from '../rendering/activityMarkers';
import { getTileAt, view } from '../rendering/view';
import { getWallPointAt } from '../rendering/walls';
import { saveGame } from '../save';
import { unlockAudio } from '../sound';
import type { AnimalLook, Character, Furniture, Point, Vector, WallPoint } from '../types';
import { findNearestBot, player, sitOn, togglePlayerDance, walkTo, wave } from '../world/characters';
import { useFurniture } from '../world/furnitureActions';
import { getFacing } from '../world/pathfinding';
import { findOnFloor, findOnWall, isInsideRoom } from '../world/room';
import { room, tileMaps } from '../world/state';
import { cancelPlacement, deselect, placeAtMouse, rotate, selectAt, updateBuildPanel } from './buildPanel';
import { createIcon, getElement } from './elements';
import { goPlay, showLevels } from './playPanel';
import { setMode, toggleMode } from './sidePanel';
import { goThroughDoor, goThroughFurniture } from './goThrough';
import { uiState } from './uiState';

const LEFT_BUTTON = 0;
const RIGHT_BUTTON = 2;

/** How close a bot has to be to wave back. */
const WAVE_DISTANCE = 5;

/** How far a press can move before it drags the room, in CSS pixels. */
const DRAG_DISTANCE = 8;

/** A press of the left mouse button or a finger in build mode. It is a click, unless it drags the room. */
let press: { pointerId: number; x: number; y: number; isDrag: boolean } | null = null;

/** The last event of the pointer, while it is over the room. */
let pointer: PointerEvent | null = null;

function getPointerPosition(event: PointerEvent): Vector {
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

  setTimeout(() => {
    wave(character);
    showBotLine(character, 'greeting');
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

  if (useFurniture(furniture, player)) {
    saveGame();

    return true;
  }

  if (goThroughFurniture(furniture)) {
    return true;
  }

  if (CATALOGUE[furniture.type].seats) {
    if (player.seat?.furniture !== furniture) {
      sitOn(player, furniture);
    }

    return true;
  }

  return false;
}

function goToTile({ x, y }: Point): void {
  if (!isInsideRoom(x, y)) {
    return;
  }

  const furniture = tileMaps.solid[y][x];

  if (furniture && CATALOGUE[furniture.type].seats) {
    sitOn(player, furniture);
  } else {
    walkTo(player, x, y);
  }
}

/** Puts down the current piece, or else selects the clicked one. */
function handleBuildClick(position: Vector): void {
  if (uiState.placement) {
    placeAtMouse();
  } else {
    selectAt(findItemAt(...position)?.furniture, getTileAt(...position), getWallPointAt(...position));
  }
}

/** Starts a click or a drag with the left mouse button, and lets go of the current piece with the right one. */
function handleBuildPress({ button, pointerId, clientX: x, clientY: y }: PointerEvent): void {
  if (button === RIGHT_BUTTON) {
    deselect();
  } else if (button === LEFT_BUTTON && !press) {
    press = { pointerId, x, y, isDrag: false };
    roomCanvas.setPointerCapture(pointerId);
  }
}

function handleDrag({ pointerId, clientX, clientY }: PointerEvent): void {
  if (press?.pointerId !== pointerId || uiState.mode !== 'build') {
    return;
  }

  const distance: Vector = [clientX - press.x, clientY - press.y];

  if (!press.isDrag && Math.hypot(...distance) > DRAG_DISTANCE) {
    press.isDrag = true;
    startPanning();
  }

  if (press.isDrag) {
    panBy(distance);
  }
}

/** Does whatever there is to do at the clicked place, outside build mode. */
function handlePlayClick(position: Vector, tile: Point, wallPoint: WallPoint | null): void {
  const { activity } = play;

  if (activity?.clickAnywhere?.()) {
    return;
  }

  const item = findItemAt(...position);
  const target = findMarkerTargetAt(position);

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
  getElement('hint').style.opacity = '0';

  if (uiState.mode === 'build') {
    handleBuildPress(event);
  } else {
    handlePlayClick(position, getTileAt(...position), getWallPointAt(...position));
  }
}

function handlePointerUp(event: PointerEvent): void {
  if (press?.pointerId !== event.pointerId) {
    return;
  }

  const { isDrag } = press;
  press = null;

  if (!isDrag && uiState.mode === 'build') {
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
  } else if (play.activity?.getCloseUp?.()) {
    stopActivity();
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
      // On these buttons, Enter presses the one that has the focus.
      if (!target.closest('#sidePanel, #furnitureTools')) {
        event.preventDefault();
        openChat();
      }

      break;

    case 'r':
    case 'R':
      rotate();
      break;

    case 'b':
    case 'B':
      toggleMode('build');
      break;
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
export function updateHover(): void {
  if (pointer) {
    const position = getPointerPosition(pointer);
    hoverAt(position);
    uiState.hoveredItem = findItemAt(...position);
  }
}

export function setUpRoomInput(): void {
  roomCanvas.addEventListener('pointerdown', handlePointerDown);
  roomCanvas.addEventListener('pointerup', handlePointerUp);

  roomCanvas.addEventListener('pointercancel', () => {
    press = null;
  });

  roomCanvas.addEventListener('contextmenu', (event) => {
    if (uiState.mode === 'build') {
      event.preventDefault();
    }
  });

  roomCanvas.addEventListener('pointermove', (event) => {
    pointer = event;
    handleDrag(event);
  });

  roomCanvas.addEventListener('pointerleave', () => {
    pointer = null;
    Object.assign(uiState, { hoveredTile: null, hoveredWallPoint: null, hoveredItem: null });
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
