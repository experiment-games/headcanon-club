import { showBubble, updateBubbles } from './chat/bubbles';
import { setUpChatBox } from './chat/chatBox';
import { setUpDebugCommands } from './debug';
import { play } from './play/playState';
import { updateActivities } from './play/runActivity';
import { renderRoom, resizeRoom } from './rendering/renderRoom';
import { createSaveData, readSavedGame, restoreGame, type SaveData } from './save';
import { getBeat } from './sound';
import { setUpBuildPanel } from './ui/buildPanel';
import { isRoomCovered, setUpCloseUp, updateCloseUp } from './ui/closeUp';
import { getElement } from './ui/elements';
import { setUpFurnitureTools, updateFurnitureTools } from './ui/furnitureTools';
import { uiState } from './ui/uiState';
import { setUpUnlockShop, updateUnlockShop } from './ui/unlockShop';
import { setUpPlayPanel, updatePlayPanel } from './ui/playPanel';
import { setUpRoomInput, updateHover } from './ui/roomInput';
import { setMode, setUpSidePanel } from './ui/sidePanel';
import { updateStatusBar } from './ui/statusBar';
import { setUpYouPanel } from './ui/youPanel';
import { chooseBotAction } from './world/bots';
import { updateVisits } from './world/buildingVisits';
import { poppy, updateCharacter } from './world/characters';
import { clock, grounds, room } from './world/state';
import { getLocalHour } from './world/timeOfDay';

declare global {
  interface Window {
    /** Only there when the game is hosted as a Claude artifact. Keeps the game when the page is replaced. */
    claude?: {
      hot?: {
        data?: SaveData;
        snapshot?: (createData: () => SaveData) => void;
        ready?: (start: (data?: SaveData) => void) => void;
      };
    };
  }
}

/** Longest step in game time, so that nothing jumps after the tab was in the background. */
const MAXIMUM_FRAME_SECONDS = 0.05;

let lastTimestamp = 0;

function runFrame(timestamp: number): void {
  const seconds = Math.min(MAXIMUM_FRAME_SECONDS, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  clock.now += seconds;
  clock.beat = getBeat(room.musicOn, clock.now);

  if (!clock.isPaused) {
    clock.hour = getLocalHour(new Date());
  }

  updateActivities(seconds);

  // Workstations can be removed in build mode.
  if (uiState.mode !== 'build') {
    play.activity?.prepareRoom?.();
  }

  // Customers can leave the room while this goes on, so go through a copy.
  for (const character of [...room.characters]) {
    updateCharacter(character, seconds);

    if (!character.isPlayer) {
      character.thinkDelay -= seconds;

      if (character.thinkDelay <= 0 && !character.nextTile && !character.path.length) {
        chooseBotAction(character);
      }
    }
  }

  updateVisits();
  updateHover();

  if (!isRoomCovered()) {
    renderRoom();
  }

  updateBubbles(seconds);
  updateStatusBar();
  updateFurnitureTools();
  updatePlayPanel(() => setMode(null));
  updateCloseUp(seconds);
  updateUnlockShop();
  requestAnimationFrame(runFrame);
}

function hideHint(): void {
  getElement('hint').style.opacity = '0';
}

function welcomePlayer(): void {
  // The hint and the welcome are about the grounds.
  if (room !== grounds) {
    hideHint();

    return;
  }

  setTimeout(() => showBubble(poppy, 'hey, welcome to the club! click any tile to walk'), 1200);
  setTimeout(() => showBubble(poppy, 'click a building to go inside'), 5200);

  setTimeout(hideHint, 11000);
}

function startGame(hotData?: SaveData): void {
  restoreGame(hotData?.rooms ? hotData : readSavedGame());

  setUpBuildPanel();
  setUpFurnitureTools();
  setUpYouPanel();
  setUpSidePanel();
  setUpPlayPanel();
  setUpUnlockShop();
  setUpRoomInput();
  setUpCloseUp();
  setUpChatBox();
  setMode(null);

  if (import.meta.env.DEV) {
    setUpDebugCommands();
  }

  resizeRoom();
  new ResizeObserver(resizeRoom).observe(getElement('stage'));

  welcomePlayer();
  requestAnimationFrame(runFrame);
}

const hot = window.claude?.hot;
hot?.snapshot?.(createSaveData);

if (hot?.ready) {
  hot.ready(startGame);
} else {
  startGame(hot?.data);
}
