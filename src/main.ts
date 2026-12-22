import { WELCOME_LINES } from './chat/botLines';
import { showBubble, updateBubbles } from './chat/bubbles';
import { updateParrots } from './chat/parrots';
import { setUpChatBox } from './chat/chatBox';
import { setUpDebugCommands } from './debug';
import { play } from './play/playState';
import { updateActivities } from './play/runActivity';
import { TREASURE_MAPS } from './play/treasureMaps';
import { updateQuests } from './quests/questProgress';
import { renderRoom, resizeRoom } from './rendering/renderRoom';
import { readSavedGame, restoreGame } from './save';
import { getBeat } from './sound';
import { updateBigCard } from './ui/bigCard';
import { restoreSettings } from './settings';
import { restoreChoices } from './themeChoices';
import { setUpBuildPanel } from './ui/buildPanel';
import { setUpCauldron, updateCauldron } from './ui/cauldron';
import { isRoomCovered, setUpCloseUp, updateCloseUp } from './ui/closeUp';
import { setUpClosingTime, updateClosingTime } from './ui/closingTime';
import { updateCollection } from './ui/collectionRow';
import { getElement } from './ui/elements';
import { setUpFurnitureTools, updateFurnitureTools } from './ui/furnitureTools';
import { uiState } from './ui/uiState';
import { setUpHand, updateHand } from './ui/hand';
import { setUpDialog } from './ui/dialog';
import { takeTrips } from './ui/enterRoom';
import { isNewPlayer, showNewPlayer } from './ui/newPlayer';
import { openParentScreen, showFirstChoice } from './ui/parentScreen';
import { setUpUnlockShop, updateUnlockShop } from './ui/unlockShop';
import { setUpPlayPanel, showLevels, showQuest, updatePlayPanel } from './ui/playPanel';
import { setUpQuestNews, updateQuestNews } from './ui/questScreen';
import { setUpRoomInput, updateHover } from './ui/roomInput';
import { setUpRoomPanel } from './ui/roomPanel';
import { setUpSettings } from './ui/settingsWindow';
import { setMode, setUpSidePanel } from './ui/sidePanel';
import { updateStatusBar } from './ui/statusBar';
import { setUpSpool } from './ui/spool';
import { setUpStudio, updateStudio } from './ui/studio';
import { afterTrip, startFirstTrip, updateTravelScreen } from './ui/travelScreen';
import { digHere, setUpTreasure, updateTreasure } from './ui/treasure';
import { setUpWand } from './ui/wand';
import { setUpYouPanel, updateLook } from './ui/youPanel';
import { chooseBotAction } from './world/bots';
import { updateVisits } from './world/buildingVisits';
import { poppy, updateCharacter } from './world/characters';
import { updateLifts } from './world/lifts';
import { clock, grounds, room } from './world/state';
import { getLocalHour } from './world/timeOfDay';
import { updateSparks } from './wires/sparks';

/** The address that the website uses to send parents to their choices. */
const PARENTS_HASH = '#parents';

/** Longest step in game time, so that nothing jumps after the tab was in the background. */
const MAXIMUM_FRAME_SECONDS = 0.05;

let lastTimestamp = 0;

/** Developers can stop the frames from coming by themselves, and then make them one by one. See debug.ts. */
const frames = { isHeld: false };

/** Moves everything forward in time that happens in the room. */
function updateWorld(seconds: number): void {
  updateActivities(seconds);
  takeTrips();
  updateQuests();
  updateCauldron();
  updateHand();
  updateParrots();
  updateTreasure();
  updateCollection();
  updateStudio();
  updateBigCard();
  updateLifts();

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
  updateSparks();
}

/** Moves the game on by the time since the last frame, and draws it. */
function advanceFrame(realSeconds: number): void {
  const seconds = Math.min(MAXIMUM_FRAME_SECONDS, realSeconds);

  if (updateClosingTime(realSeconds)) {
    return;
  }

  // Nothing happens in a room before the player can see it.
  if (updateTravelScreen(seconds)) {
    return;
  }

  clock.now += seconds;
  clock.beat = getBeat(room.musicOn, clock.now);

  if (!clock.isPaused) {
    clock.hour = getLocalHour(new Date());
  }

  if (!uiState.isEditing) {
    updateWorld(seconds);
  }

  updateHover(seconds);

  if (!isRoomCovered()) {
    renderRoom();
  }

  updateBubbles(seconds);
  updateStatusBar();
  updateFurnitureTools();
  updatePlayPanel(() => setMode(null));
  updateQuestNews();
  updateCloseUp(seconds);
  updateUnlockShop();
}

function runFrame(timestamp: number): void {
  if (uiState.isRestarting) {
    return;
  }

  const realSeconds = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;

  if (!frames.isHeld) {
    advanceFrame(realSeconds);
  }

  requestAnimationFrame(runFrame);
}

function welcomePlayer(): void {
  // The welcome is about the grounds.
  if (room !== grounds) {
    return;
  }

  WELCOME_LINES.forEach((line, i) => {
    setTimeout(() => showBubble(poppy, line), 1200 + i * 4000);
  });
}

function setUpThings(): void {
  setUpWand();
  setUpSpool();
  setUpHand({
    show: updateLook,
    dig: digHere,
    openMaps() {
      setMode('play');
      showLevels(TREASURE_MAPS);
    },
  });
  setUpTreasure();
  setUpCauldron();
  setUpStudio();
}

/** The room has to fit between what is at the top and the toolbar, so this comes after everything on the screen. */
function fitRoomToStage(): void {
  setMode(null);
  resizeRoom();
  new ResizeObserver(resizeRoom).observe(getElement('stage'));
}

function startGame(): void {
  startFirstTrip([
    setUpBuildPanel,
    setUpRoomPanel,
    setUpFurnitureTools,
    setUpSidePanel,
    setUpPlayPanel,
    () => setUpQuestNews(showQuest),
    setUpUnlockShop,
    setUpRoomInput,
    setUpThings,
    setUpCloseUp,
    setUpChatBox,
    fitRoomToStage,
  ]);

  if (import.meta.env.DEV) {
    setUpDebugCommands({
      advance: advanceFrame,
      hold(isHeld) {
        frames.isHeld = isHeld;
      },
    });
  }

  afterTrip(welcomePlayer);

  if (location.hash === PARENTS_HASH) {
    history.replaceState(null, '', location.pathname);
    afterTrip(() => openParentScreen());
  }

  // Leaves the browser a moment to show the start screen, before the work begins.
  requestAnimationFrame(() => requestAnimationFrame(runFrame));
}

/** Lets a new player choose who they are before the game starts. */
function letPlayerIn(): void {
  restoreGame(readSavedGame());
  setUpYouPanel(() => setMode(null));

  if (isNewPlayer()) {
    showNewPlayer(startGame);
  } else {
    startGame();
  }
}

/** Starts the game, after asking once what should be in it. */
function openClub(): void {
  restoreSettings();
  setUpDialog();
  setUpSettings();
  setUpClosingTime();

  if (restoreChoices()) {
    letPlayerIn();
  } else {
    showFirstChoice(letPlayerIn);
  }
}

openClub();
