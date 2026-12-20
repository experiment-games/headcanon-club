import type { IconName } from '../drawing/icons';
import { createCopy, createSaveData, putBackCopy, readCopy, saveGame, type SaveData } from '../save';
import { getCode, isCode, isLeftOut, saveChoices } from '../themeChoices';
import { type Theme, THEMES } from '../themes';
import { downloadCopy, pickCopy } from './copyFile';
import { createIcon, setPressed } from './elements';
import {
  type Action,
  closeParentScreen,
  createButton,
  createMainButton,
  createMessage,
  createNumberField,
  createRow,
  createText,
  showQuestion,
  showScreen,
} from './parentParts';
import { uiState } from './uiState';

// The window where parents manage the game. It always has the same size, with its sections at a fixed spot and one of them
// open. Only what is in that section scrolls. Anything else for parents gets a section of its own, so that the others never
// get longer.

interface Section {
  id: 'club' | 'copy' | 'code';
  name: string;
  icon: IconName;
  content: HTMLElement[];
}

/** A section, with what a parent filled in there but didn't save yet. */
interface Choice<Value> {
  section: Section;
  getValue: () => Value;
}

function createSwitch(theme: Theme): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.className = 'switch';
  input.checked = !isLeftOut(theme);

  return input;
}

function createThemeCard({ name, description, icon }: Theme, input: HTMLInputElement): HTMLElement {
  const text = document.createElement('span');
  text.textContent = description;
  const card = document.createElement('label');
  card.className = 'theme-card';
  card.append(createIcon(icon), createText('b', name), input, text);

  return card;
}

/** What is in the club. The value is what is left out, as ids of themes. */
function createClubSection(): Choice<string[]> {
  const switches = new Map(THEMES.map((theme) => [theme.id, createSwitch(theme)]));
  const cards = document.createElement('div');
  cards.className = 'theme-cards';
  cards.append(...THEMES.map((theme) => createThemeCard(theme, switches.get(theme.id)!)));

  /** What is a part of something else can't be there without it. */
  const updateParts = () => {
    for (const { id, partOf } of THEMES) {
      switches.get(id)!.disabled = partOf !== undefined && !switches.get(partOf)!.checked;
    }
  };

  cards.onchange = updateParts;
  updateParts();

  return {
    section: {
      id: 'club',
      name: 'The club',
      icon: 'map',
      content: [createText('p', 'Turn off what doesn’t suit your child, and it is gone from the game.'), cards],
    },
    getValue: () => THEMES.filter(({ id }) => !switches.get(id)!.checked).map(({ id }) => id),
  };
}

/** The value is the new code, or null if there is something wrong with it, which the section then says. */
function createCodeSection(): Choice<string | null> {
  const { field, input } = createNumberField('Four digits', 4);
  input.value = getCode() ?? '';
  const message = createMessage();

  return {
    section: {
      id: 'code',
      name: 'Code',
      icon: 'padlock',
      content: [
        createText(
          'p',
          'You need this code to get back in here. Without one, we ask you a sum that is hard for a child.',
        ),
        field,
        message,
      ],
    },
    getValue() {
      const code = input.value.trim();
      const isRight = !code || isCode(code);
      message.textContent = isRight ? '' : 'A code has four digits.';

      return isRight ? code : null;
    },
  };
}

/** The number of rooms and coins in a save, which tell best which one it is. */
function createSummary(title: string, { rooms, wallet }: SaveData): HTMLElement {
  const summary = document.createElement('div');
  summary.className = 'copy-summary';
  summary.append(createText('b', title));

  for (const [icon, label, amount] of [
    ['house', 'Rooms', rooms.length],
    ['coin', 'Coins', wallet.coins],
  ] as const) {
    const count = document.createElement('span');
    count.className = 'icon-count';
    count.title = label;
    count.append(createIcon(icon), String(amount));
    summary.append(count);
  }

  return summary;
}

/** Lets a parent pick a copy, and says so if the file is something else. */
export function pickUsableCopy(message: HTMLElement, onPick: (copy: SaveData) => void): void {
  pickCopy((text) => {
    const copy = readCopy(text);

    if (copy) {
      onPick(copy);
    } else {
      message.textContent = 'This file is not a copy of the game, or it is damaged.';
    }
  });
}

/** Asks whether a copy should really take the place of the game as it is now. */
function confirmCopy(copy: SaveData): void {
  const message = createMessage();

  const putBack = () => {
    if (!saveGame()) {
      message.textContent = 'This browser can’t save anything now.';

      return;
    }

    uiState.isRestarting = true;

    if (putBackCopy(copy)) {
      location.reload();
    } else {
      message.textContent = 'That didn’t work. Everything is still as it was.';
    }
  };

  const goBack = () => {
    if (uiState.isRestarting) {
      location.reload();
    } else {
      showParentWindow('copy');
    }
  };

  showQuestion(
    'Put back this copy?',
    putBack,
    createText('p', 'It takes the place of everything that is in the game now.'),
    createSummary('The copy', copy),
    createSummary('The game now', createSaveData()),
    message,
    createRow(createButton('Back', goBack), createMainButton('Put it back')),
  );
}

function createCopyCard(title: string, text: string, button: HTMLElement, message: HTMLElement): HTMLElement {
  const card = document.createElement('div');
  card.className = 'copy-card';
  card.append(createText('b', title), createText('p', text), button, message);

  return card;
}

function createCopySection(): Section {
  const keepMessage = createMessage();
  const pickMessage = createMessage();

  const keepCopy = () => {
    downloadCopy(createCopy());
    keepMessage.textContent = 'Saved to your Downloads folder.';
  };

  return {
    id: 'copy',
    name: 'Copy',
    icon: 'chest',
    content: [
      createText('p', 'The game is only saved in this browser. If you empty it, the rooms of your child are gone.'),
      createCopyCard(
        'Keep a copy',
        'You get a file with everything in it. Keep it somewhere safe.',
        createButton('Get the file', keepCopy),
        keepMessage,
      ),
      createCopyCard(
        'Put back a copy',
        'Go on with a file that you kept, also from another device.',
        createButton('Pick a file', () => pickUsableCopy(pickMessage, confirmCopy)),
        pickMessage,
      ),
    ],
  };
}

function createPanel({ name, content }: Section): HTMLElement {
  const panel = document.createElement('section');
  panel.setAttribute('aria-label', name);
  panel.append(...content);

  return panel;
}

function createSectionButton({ name, icon }: Section, onClick: Action): HTMLElement {
  const button = createButton(name, onClick);
  button.prepend(createIcon(icon));

  return button;
}

/** Makes the sections with a button for each. Returns a way to open one of them too. */
function createSections(sections: Section[]): { elements: HTMLElement[]; openSection: (id: Section['id']) => void } {
  const panels = sections.map(createPanel);
  const body = document.createElement('div');
  body.className = 'parent-body';
  body.append(...panels);

  const openSection = (id: Section['id']) => {
    sections.forEach((section, i) => {
      panels[i].hidden = section.id !== id;
      setPressed(buttons[i], section.id === id);
    });
    body.scrollTop = 0;
  };

  const buttons = sections.map((section) => createSectionButton(section, () => openSection(section.id)));
  const menu = document.createElement('nav');
  menu.setAttribute('aria-label', 'For parents');
  menu.append(...buttons);

  return { elements: [menu, body], openSection };
}

/** Starts again with the new choices, because much of the game is only made when it starts. */
function restart(): void {
  uiState.isRestarting = true;
  saveGame();
  location.reload();
}

function showWindow(
  openId: Section['id'],
  title: string,
  otherSections: Section[],
  onBack: Action,
  onDone: (hasOtherClub: boolean) => void,
): void {
  const club = createClubSection();
  const code = createCodeSection();
  const { elements, openSection } = createSections([club.section, ...otherSections, code.section]);

  const finish = () => {
    const newCode = code.getValue();

    if (newCode === null) {
      openSection('code');

      return;
    }

    const leftOut = club.getValue();
    const hasOtherClub = THEMES.some((theme) => isLeftOut(theme) !== leftOut.includes(theme.id));
    saveChoices(leftOut, newCode || null);
    onDone(hasOtherClub);
  };

  showScreen(
    'parent-window',
    finish,
    createText('h2', title),
    ...elements,
    createRow(createButton('Back', onBack), createMainButton('Done')),
  );
  openSection(openId);
}

/** Opens the window while the game runs. */
export function showParentWindow(openId: Section['id'] = 'club'): void {
  showWindow(openId, 'For parents', [createCopySection()], closeParentScreen, (hasOtherClub) => {
    if (hasOtherClub) {
      restart();
    } else {
      closeParentScreen();
    }
  });
}

/** Opens it before the first game, when there is nothing to keep a copy of. */
export function showFirstWindow(onBack: Action, startGame: Action): void {
  showWindow('club', 'What is in the club?', [], onBack, startGame);
}
