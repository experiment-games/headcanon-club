import { createSceneCommands, type FrameControl } from './debugScene';
import { uiState } from './ui/uiState';
import { findOnFloor, findOnWall } from './world/room';
import { clock } from './world/state';

/** Remembers that ids are shown when the page reloads, which it does after most changes to the code. */
const SHOW_IDS_KEY = 'headcanon-club.debug.showIds';

/** How far the id is from the mouse, in CSS pixels. */
const ID_TAG_DISTANCE = 16;

const pointer = { x: 0, y: 0, isControlHeld: false };

/** The id of the furniture under the mouse, or who it is for anyone else. */
function findHoveredId(): string | undefined {
  const { hoveredItem, hoveredTile, hoveredWallPoint } = uiState;

  if (hoveredItem?.character) {
    const { name, kind, animal } = hoveredItem.character;

    return `${name} (${animal?.species ?? kind})`;
  }

  const furniture =
    hoveredItem?.furniture ??
    (hoveredTile && findOnFloor(hoveredTile)) ??
    (hoveredWallPoint && findOnWall(hoveredWallPoint));

  return furniture?.type;
}

function updateIdTag(idTag: HTMLElement): void {
  const id = sessionStorage.getItem(SHOW_IDS_KEY) && pointer.isControlHeld ? findHoveredId() : undefined;
  idTag.hidden = !id;
  idTag.textContent = id ?? '';
  idTag.style.left = `${pointer.x + ID_TAG_DISTANCE}px`;
  idTag.style.top = `${pointer.y + ID_TAG_DISTANCE}px`;
  requestAnimationFrame(() => updateIdTag(idTag));
}

function setUpIdTag(): void {
  const idTag = document.createElement('div');
  idTag.style.cssText =
    'position:fixed;z-index:1000;padding:3px 7px;pointer-events:none;border-radius:5px;background:#1b1730;color:#ffc94d;font:13px monospace';
  document.body.append(idTag);

  for (const type of ['keydown', 'keyup'] as const) {
    addEventListener(type, ({ ctrlKey }) => {
      pointer.isControlHeld = ctrlKey;
    });
  }

  addEventListener('pointermove', ({ clientX, clientY, ctrlKey }) => {
    Object.assign(pointer, { x: clientX, y: clientY, isControlHeld: ctrlKey });
  });

  // Nothing tells when the key is let go in another window.
  addEventListener('blur', () => {
    pointer.isControlHeld = false;
  });

  updateIdTag(idTag);
}

/** Opens the editor of the public rooms, or closes it. Its code is only loaded for this. */
async function toggleEditor(): Promise<void> {
  const editor = await import('./editor/editor');
  editor.toggleEditor();
}

/** What developers can do in the console of the browser. Players never get these. */
const DEBUG_COMMANDS = {
  /** Stops the clock at an hour from 0 to 24, such as 18.5 for half past six in the evening. */
  setHour(hour: number): void {
    if (!(hour >= 0 && hour <= 24)) {
      throw new RangeError('The hour has to be from 0 to 24.');
    }

    clock.hour = hour;
    clock.isPaused = true;
  },

  pauseTime(): void {
    clock.isPaused = true;
  },

  /** Goes back to the local time. */
  resumeTime(): void {
    clock.isPaused = false;
  },

  /** Opens or closes the editor of the public rooms, like F2. */
  edit(): void {
    void toggleEditor();
  },

  /** Shows the id of what is under the mouse while Control is held. */
  showIds(): void {
    sessionStorage.setItem(SHOW_IDS_KEY, 'on');
  },

  hideIds(): void {
    sessionStorage.removeItem(SHOW_IDS_KEY);
  },
};

export type DebugCommands = typeof DEBUG_COMMANDS & ReturnType<typeof createSceneCommands>;

declare global {
  interface Window {
    /** Only there in development. */
    debug?: DebugCommands;
  }
}

export function setUpDebugCommands(frames: FrameControl): void {
  window.debug = { ...DEBUG_COMMANDS, ...createSceneCommands(frames) };
  setUpIdTag();

  addEventListener('keydown', (event) => {
    if (event.key === 'F2') {
      event.preventDefault();
      void toggleEditor();
    }
  });
}
