import { GROUNDS } from '../drawing/ground';
import { FLOORS, WALLS } from '../drawing/palette';
import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition } from '../furniture/definition';
import { startPlacing } from '../ui/buildPanel';
import { FURNITURE_CATEGORIES, setUpCatalogueBrowser } from '../ui/catalogueBrowser';
import { setPressed } from '../ui/elements';
import { createThumbnail } from '../ui/thumbnails';
import { uiState } from '../ui/uiState';
import type { PlaceId } from '../world/places';
import { findPublicRoom, PUBLIC_ROOMS } from '../world/publicRooms';
import { GROUND_LETTERS } from '../world/roomShapes';
import { season } from '../world/season';
import { clock, room } from '../world/state';
import {
  chooseTool,
  closeEditor,
  editor,
  editRoom,
  type HeightAction,
  LARGEST_BRUSH,
  lookAt,
  redoChange,
  saveChanges,
  setBrushSize,
  toggleNight,
  toggleSeason,
  type Tool,
  TOOLS,
  undoChange,
  zoomBy,
} from './editor';
import { listProblems } from './problems';
import { canRedo, canUndo, change, getData, listUnsavedIds } from './session';
import { NOTHING, type StepLetter } from './terrain';

// The panel of the editor. Only developers see it, so its text can be about tiles and levels.

const TOOL_NAMES: Record<Tool, string> = {
  objects: 'Objects',
  guests: 'Guests',
  ground: 'Ground',
  height: 'Height',
  steps: 'Steps',
  door: 'Door',
};

const TOOL_HELP: Record<Tool, string> = {
  objects: 'Click to pick or put down. R turns, Delete removes.',
  guests: 'Where the guests start. Click one, then a tile. R turns.',
  ground: 'Paint next to the place to make it larger.',
  height: 'What is behind comes along when you raise it, and what is in front when you lower it.',
  steps: 'Paint them at a ledge, next to a wall or higher floor. Grass and sand slope.',
  door: 'Where people come in.',
};

const HEIGHT_NAMES: Record<HeightAction, string> = { raise: 'Raise', lower: 'Lower', even: 'Even out' };
const STEP_NAMES: Record<StepLetter, string> = { '>': 'Down right ↘', v: 'Down left ↙' };

const GROUND_NAMES: Record<string, string> = { '#': 'Floor', [NOTHING]: 'Nothing' };

let panel: HTMLElement | null = null;

/** Everything that has to be shown again after a change. */
let updates: (() => void)[] = [];

/** The room that the problems were last looked up for, because that takes a moment. */
let checkedData: unknown = null;

function createElement<Name extends keyof HTMLElementTagNameMap>(
  name: Name,
  properties: Partial<HTMLElementTagNameMap[Name]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[Name] {
  const element = document.createElement(name);
  Object.assign(element, properties);
  element.append(...children);

  return element;
}

function createButton(text: string, title: string, onclick: () => void): HTMLButtonElement {
  return createElement('button', { type: 'button', className: 'button', title, onclick }, text);
}

/** A row of buttons of which one is chosen. */
function createChoice<Value extends string>(
  names: Record<Value, string>,
  getChosen: () => Value,
  choose: (value: Value) => void,
): HTMLElement {
  const buttons = (Object.keys(names) as Value[]).map((value) => {
    const button = createButton(names[value], names[value], () => {
      choose(value);
      updatePanel();
    });
    updates.push(() => setPressed(button, getChosen() === value));

    return button;
  });

  return createElement('div', { className: 'row' }, ...buttons);
}

function createSwatches(
  swatches: { name: string; background: string; isChosen: () => boolean; choose: () => void }[],
): HTMLElement {
  const buttons = swatches.map(({ name, background, isChosen, choose }) => {
    const button = createElement('button', { type: 'button', className: 'swatch', title: name });
    button.style.background = background;
    button.onclick = () => {
      choose();
      updatePanel();
    };

    updates.push(() => setPressed(button, isChosen()));

    return createElement('label', { className: 'named-swatch' }, button, name);
  });

  return createElement('div', { className: 'swatches' }, ...buttons);
}

function createBrushSize(): HTMLElement {
  const size = createElement('b');
  updates.push(() => {
    size.textContent = String(editor.brushSize);
  });
  const slider = createElement('input', {
    type: 'range',
    min: '1',
    max: String(LARGEST_BRUSH),
    title: 'Brush ([ and ])',
  });
  slider.oninput = () => setBrushSize(Number(slider.value));
  updates.push(() => {
    slider.value = String(editor.brushSize);
  });

  return createElement('label', { className: 'brush-size' }, 'Brush', slider, size);
}

function createObjectOptions(): HTMLElement {
  const buttons = new Map<string, HTMLElement>();

  const getItemButton = (definition: FurnitureDefinition) => {
    let button = buttons.get(definition.id);

    if (!button) {
      button = createElement(
        'button',
        { type: 'button', title: definition.id },
        createThumbnail(definition),
        definition.name,
      );
      button.onclick = () => {
        startPlacing(definition.id);
        updatePanel();
      };

      buttons.set(definition.id, button);
    }

    return button;
  };

  const options = createElement(
    'div',
    { className: 'object-options' },
    createElement('input', { type: 'search', className: 'search-field', placeholder: 'Search…' }),
    createElement('div', { className: 'categories' }),
    createElement('p', { className: 'catalogue-message' }),
    createElement('div', { className: 'catalogue' }),
  );
  setUpCatalogueBrowser(options, {
    categories: FURNITURE_CATEGORIES,
    getCategoryId: ({ category }) => category,
    listItems: () => Object.values(CATALOGUE),
    getItemButton,
  });
  updates.push(() => {
    const { placement } = uiState;
    const placedType = placement && !placement.movedFurniture ? placement.type : null;
    buttons.forEach((button, id) => setPressed(button, id === placedType));
  });

  return options;
}

function createGroundOptions(): HTMLElement {
  const letters = room.shape.isOutdoors ? [...Object.keys(GROUND_LETTERS), NOTHING] : ['#', NOTHING];
  const getBackground = (letter: string) => {
    const ground = GROUND_LETTERS[letter];

    return ground ? GROUNDS[ground].colour : letter === NOTHING ? 'transparent' : FLOORS[room.floor].oddTile;
  };

  if (!letters.includes(editor.groundLetter)) {
    editor.groundLetter = letters[0];
  }

  const grounds = createSwatches(
    letters.map((letter) => ({
      name: GROUND_NAMES[letter] ?? GROUND_LETTERS[letter],
      background: getBackground(letter),
      isChosen: () => editor.groundLetter === letter,
      choose() {
        editor.groundLetter = letter;
      },
    })),
  );
  const options = createElement('div', { className: 'tool-options' }, grounds, createBrushSize());

  if (!room.shape.isOutdoors) {
    const createStyles = (key: 'floor' | 'wall', styles: { name: string; background: string }[]) =>
      createSwatches(
        styles.map(({ name, background }, i) => ({
          name,
          background,
          isChosen: () => getData()[key] === i,
          choose: () => change({ ...getData(), [key]: i }),
        })),
      );
    options.append(
      createElement('h3', {}, 'Floor'),
      createStyles(
        'floor',
        FLOORS.map(({ name, oddTile, evenTile }) => ({
          name,
          background: `linear-gradient(135deg,${oddTile} 50%,${evenTile} 50%)`,
        })),
      ),
      createElement('h3', {}, 'Walls'),
      createStyles(
        'wall',
        WALLS.map(({ name, colour }) => ({ name, background: colour })),
      ),
    );
  }

  return options;
}

function createToolOptions(tool: Tool): HTMLElement {
  switch (tool) {
    case 'objects':
      return createObjectOptions();
    case 'ground':
      return createGroundOptions();
    case 'height':
      return createElement(
        'div',
        { className: 'tool-options' },
        createChoice(
          HEIGHT_NAMES,
          () => editor.heightAction,
          (action) => {
            editor.heightAction = action;
          },
        ),
        createBrushSize(),
      );
    case 'steps':
      return createElement(
        'div',
        { className: 'tool-options' },
        createChoice(
          STEP_NAMES,
          () => editor.stepLetter,
          (letter) => {
            editor.stepLetter = letter;
          },
        ),
        createBrushSize(),
      );
    default:
      return createElement('div', { className: 'tool-options' });
  }
}

function createHeader(): HTMLElement {
  const select = createElement(
    'select',
    { className: 'name-select', title: 'Room' },
    ...PUBLIC_ROOMS.map(({ id, name }) => createElement('option', { value: id }, name)),
  );
  select.onchange = () => {
    editRoom(select.value as PlaceId);
    select.blur();
  };

  updates.push(() => {
    const unsavedIds = listUnsavedIds();
    select.value = findPublicRoom(room)?.id ?? '';
    [...select.options].forEach((option, i) => {
      const { id, name } = PUBLIC_ROOMS[i];
      option.textContent = unsavedIds.includes(id) ? `${name} •` : name;
    });
  });

  const undoButton = createButton('Undo', 'Undo (Ctrl+Z)', undoChange);
  const redoButton = createButton('Redo', 'Redo (Ctrl+Y)', redoChange);
  const saveButton = createButton('Save', 'Write all changed rooms to their files (Ctrl+S)', () => void saveChanges());
  updates.push(() => {
    undoButton.disabled = !canUndo();
    redoButton.disabled = !canRedo();
    saveButton.disabled = !listUnsavedIds().length;
  });

  return createElement(
    'header',
    {},
    select,
    createElement(
      'div',
      { className: 'row' },
      undoButton,
      redoButton,
      saveButton,
      createButton('Close', 'Back to the game (F2)', closeEditor),
    ),
  );
}

function createToolButtons(): HTMLElement {
  const buttons = TOOLS.map((tool, i) => {
    const button = createButton(TOOL_NAMES[tool], `${TOOL_NAMES[tool]} (${i + 1})`, () => chooseTool(tool));
    updates.push(() => setPressed(button, editor.tool === tool));

    return button;
  });

  return createElement('div', { className: 'tool-buttons' }, ...buttons);
}

function createProblemList(): HTMLElement {
  const title = createElement('summary');
  const list = createElement('div');
  const details = createElement('details', { className: 'problems' }, title, list);

  updates.push(() => {
    const data = getData();

    // A piece that is being moved is missing for a while.
    if (data === checkedData || uiState.placement?.movedFurniture) {
      return;
    }

    checkedData = data;
    const problems = listProblems(data);
    title.textContent = problems.length ? `Problems: ${problems.length}` : 'No problems';
    details.classList.toggle('has-problems', problems.length > 0);
    list.replaceChildren(
      ...problems.map(({ text, tile }) =>
        createElement('button', { type: 'button', onclick: () => lookAt(tile) }, `${text} (${tile.x}, ${tile.y})`),
      ),
    );
  });

  return details;
}

function createFooter(): HTMLElement {
  const seasonButton = createButton('', 'Only here, not for players', toggleSeason);
  const nightButton = createButton('', 'Only here, not for players', toggleNight);
  updates.push(() => {
    seasonButton.textContent = season.isWinter ? 'Winter' : 'Summer';
    nightButton.textContent = clock.hour === 12 ? 'Day' : 'Night';
  });

  return createElement(
    'footer',
    { className: 'row' },
    createButton('−', 'Smaller (wheel)', () => zoomBy(-1)),
    createButton('+', 'Larger (wheel)', () => zoomBy(1)),
    seasonButton,
    nightButton,
  );
}

export function createPanel(parent: HTMLElement): void {
  updates = [];
  checkedData = null;
  const options = createElement('div', { className: 'options' });
  const help = createElement('p', { className: 'help' });
  const message = createElement('p', { className: 'message', role: 'status' });
  let shownOptions = '';

  panel = createElement(
    'aside',
    { id: 'placeEditor', className: 'card' },
    createHeader(),
    createToolButtons(),
    help,
    message,
    options,
    createProblemList(),
    createFooter(),
  );
  const fixedUpdates = updates;

  fixedUpdates.unshift(() => {
    const key = `${editor.tool} ${room.shape.isOutdoors}`;

    if (key !== shownOptions) {
      shownOptions = key;
      updates = [];
      options.replaceChildren(createToolOptions(editor.tool));
      updates = [...fixedUpdates, ...updates];
    }

    help.textContent = editor.heldGuest ? `${editor.heldGuest} is in your hand.` : TOOL_HELP[editor.tool];
    message.textContent = editor.message;
  });
  parent.append(panel);
}

export function removePanel(): void {
  panel?.remove();
  panel = null;
}

export function updatePanel(): void {
  if (panel) {
    updates[0]();
    updates.slice(1).forEach((update) => update());
  }
}
