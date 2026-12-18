import { showBotLine } from '../chat/bubbles';
import { CATALOGUE } from '../furniture/catalogue';
import { roomCanvas } from '../rendering/canvases';
import { findItemAt } from '../rendering/drawList';
import { getTileAt, view } from '../rendering/view';
import { saveGame } from '../save';
import { unlockAudio } from '../sound';
import type { Character, Furniture, Point, Vector } from '../types';
import { findNearestBot, player, sitOn, standUp, togglePlayerDance, walkTo, wave } from '../world/characters';
import { activateFurniture } from '../world/furnitureActions';
import { getFacing } from '../world/pathfinding';
import { isInsideRoom } from '../world/room';
import { tileMaps } from '../world/state';
import { cancelPlacement, placeAt, rotate, selectAt, updateBuildPanel } from './buildPanel';
import { getElement } from './elements';
import { setMode, toggleMode } from './sidePanel';
import { uiState } from './uiState';

/** How close a bot has to be to wave back. */
const WAVE_DISTANCE = 5;

function getPointerPosition(event: PointerEvent): Vector {
  const { left, top } = roomCanvas.getBoundingClientRect();

  return [(event.clientX - left) / view.scale, (event.clientY - top) / view.scale];
}

function greet(character: Character): void {
  if (character.kind === 'vacuum') {
    showBotLine(character, 'vacuum');

    return;
  }

  player.facing = getFacing(Math.sign(character.x - player.x), Math.sign(character.y - player.y));
  wave(player);

  setTimeout(() => {
    wave(character);
    showBotLine(character, 'greeting');
  }, 500);
}

/** Sits on or uses a clicked piece. Returns false if it does nothing. */
function useFurniture(furniture: Furniture): boolean {
  if (CATALOGUE[furniture.type].seats) {
    if (player.seat?.furniture !== furniture) {
      sitOn(player, furniture);
    }

    return true;
  }

  if (activateFurniture(furniture)) {
    saveGame();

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

function handlePointerDown(event: PointerEvent): void {
  const position = getPointerPosition(event);
  const tile = getTileAt(...position);
  const item = findItemAt(...position);
  unlockAudio();
  uiState.hoveredTile = tile;
  getElement('hint').style.opacity = '0';

  if (uiState.mode === 'build') {
    if (uiState.placement) {
      placeAt(tile);
    } else {
      selectAt(item?.furniture, tile);
    }
  } else if (item?.character && !item.character.isPlayer) {
    greet(item.character);
  } else if (!item?.furniture || !useFurniture(item.furniture)) {
    goToTile(tile);
  }
}

function handleEscape(): void {
  if (uiState.placement) {
    cancelPlacement();
    updateBuildPanel();
  } else if (uiState.mode) {
    setMode(null);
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
      event.preventDefault();
      getElement('chatInput').focus();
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
  standUp(player);
  wave(player);
  const bot = findNearestBot();

  if (bot && Math.hypot(bot.x - player.x, bot.y - player.y) < WAVE_DISTANCE) {
    setTimeout(() => wave(bot), 600);
  }
}

export function setUpRoomInput(): void {
  roomCanvas.addEventListener('pointerdown', handlePointerDown);

  roomCanvas.addEventListener('pointermove', (event) => {
    const position = getPointerPosition(event);
    uiState.hoveredTile = getTileAt(...position);
    uiState.hoveredItem = findItemAt(...position);
  });

  roomCanvas.addEventListener('pointerleave', () => {
    uiState.hoveredTile = null;
    uiState.hoveredItem = null;
  });

  addEventListener('keydown', handleKey);
  getElement('waveButton').onclick = waveAtNearestBot;

  getElement('danceButton').onclick = () => {
    unlockAudio();
    togglePlayerDance();
  };
}
