import { randomBelow } from '../random';
import { saveGame } from '../save';
import { getCode, isCode, isLeftOut, saveChoices } from '../themeChoices';
import { type Theme, THEMES } from '../themes';
import { createIcon, getElement } from './elements';

// Where parents choose what is in the club. It comes up by itself only once, before the first game, and then they can skip
// it. After that, it asks for their code, or for a sum that is hard for a child.

const parentScreen = getElement('parentScreen');

/** The sums are larger than the tables that children learn by heart. */
const SMALLEST_FACTORS = [13, 6];
const FACTOR_COUNTS = [7, 4];

type Action = () => void;

function createText(tag: 'h2' | 'p' | 'b', text: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;

  return element;
}

function createButton(text: string, onClick?: Action): HTMLButtonElement {
  const button = document.createElement('button');
  button.className = 'button';
  button.textContent = text;

  // A button without an action of its own sends the form that it is in.
  if (onClick) {
    button.type = 'button';
    button.onclick = onClick;
  }

  return button;
}

/** The one that most people need. */
function createMainButton(text: string, onClick?: Action): HTMLButtonElement {
  const button = createButton(text, onClick);
  button.classList.add('main');

  return button;
}

function createRow(...buttons: HTMLElement[]): HTMLElement {
  const row = document.createElement('div');
  row.className = 'parent-buttons';
  row.append(...buttons);

  return row;
}

function createNumberField(label: string, length: number): { field: HTMLElement; input: HTMLInputElement } {
  const input = document.createElement('input');
  input.inputMode = 'numeric';
  input.maxLength = length;
  input.autocomplete = 'off';
  const field = document.createElement('label');
  field.className = 'parent-field';
  field.append(createText('b', label), input);

  return { field, input };
}

/** Says what is wrong with what someone filled in. */
function createMessage(): HTMLElement {
  const message = createText('p', '');
  message.className = 'parent-message';
  message.setAttribute('role', 'status');

  return message;
}

function show(title: string, onSubmit: Action, ...content: HTMLElement[]): void {
  const form = document.createElement('form');
  form.className = 'card';
  form.append(createText('h2', title), ...content);

  form.onsubmit = (event) => {
    event.preventDefault();
    onSubmit();
  };

  parentScreen.replaceChildren(form);
  parentScreen.hidden = false;
  form.querySelector<HTMLElement>('input[inputmode], .main')?.focus({ preventScroll: true });
}

function close(): void {
  parentScreen.hidden = true;
  parentScreen.replaceChildren();
}

function createThemeRow({ name, description, icon }: Theme, input: HTMLInputElement): HTMLElement {
  const texts = document.createElement('span');
  texts.append(createText('b', name), description);
  const row = document.createElement('label');
  row.className = 'theme-row';
  row.append(createIcon(icon), texts, input);

  return row;
}

function createSwitch(theme: Theme): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.className = 'switch';
  input.checked = !isLeftOut(theme);

  return input;
}

function showThemes(onDone: Action): void {
  const switches = new Map(THEMES.map((theme) => [theme.id, createSwitch(theme)]));
  const rows = document.createElement('div');
  rows.className = 'theme-rows';
  rows.append(...THEMES.map((theme) => createThemeRow(theme, switches.get(theme.id)!)));

  /** What is a part of something else can't be there without it. */
  const updateParts = () => {
    for (const { id, partOf } of THEMES) {
      switches.get(id)!.disabled = partOf !== undefined && !switches.get(partOf)!.checked;
    }
  };

  rows.onchange = updateParts;
  updateParts();

  const { field, input } = createNumberField('Code for later', 4);
  input.value = getCode() ?? '';
  const message = createMessage();

  const save = () => {
    const newCode = input.value.trim();

    if (newCode && !isCode(newCode)) {
      message.textContent = 'A code has four digits.';

      return;
    }

    saveChoices(
      THEMES.filter(({ id }) => !switches.get(id)!.checked).map(({ id }) => id),
      newCode || null,
    );
    onDone();
  };

  show(
    'What is in the club?',
    save,
    createText(
      'p',
      'Turn off what doesn’t suit your child, and it is gone from the game. You can always turn it on again.',
    ),
    rows,
    field,
    createText('p', 'Four digits that you need to change this later. Without a code, we ask you a sum.'),
    message,
    createRow(createMainButton('Done')),
  );
  parentScreen.scrollTop = 0;
}

/** Starts again with the new choices, because much of the game is only made when it starts. */
function restart(): void {
  saveGame();
  location.reload();
}

function askSum(): void {
  const [first, second] = SMALLEST_FACTORS.map((factor, i) => factor + randomBelow(FACTOR_COUNTS[i]));
  const { field, input } = createNumberField(`How much is ${first} × ${second}?`, 4);

  const check = () => {
    if (Number(input.value) === first * second) {
      showThemes(restart);
    } else {
      askSum();
    }
  };

  show('For parents', check, field, createRow(createButton('Back', close), createMainButton('Go on')));
}

function askCode(code: string): void {
  const { field, input } = createNumberField('Your code', 4);
  const message = createMessage();

  const check = () => {
    if (input.value === code) {
      showThemes(restart);
    } else {
      input.value = '';
      message.textContent = 'That is another code.';
    }
  };

  show(
    'For parents',
    check,
    field,
    message,
    createRow(createButton('Back', close), createButton('I forgot it', askSum), createMainButton('Go on')),
  );
}

/** Lets a parent change what is in the club, once they have shown that they aren't a child. */
export function openParentScreen(): void {
  const code = getCode();

  if (code === null) {
    askSum();
  } else {
    askCode(code);
  }
}

/** Asks what should be in the club before the first game. Everything is, for who goes on right away. */
export function showFirstChoice(startGame: Action): void {
  const start = () => {
    close();
    startGame();
  };

  const play = () => {
    saveChoices([], null);
    start();
  };

  show(
    'Welcome to the club!',
    play,
    createText('p', 'It is made for children from 6 to 9. Parents can leave something out, but they don’t have to.'),
    createRow(
      createMainButton('Play'),
      createButton('Choose what is in it', () => showThemes(start)),
    ),
  );
}

export function setUpParentScreen(): void {
  // Keeps what is typed here from doing something in the room.
  parentScreen.addEventListener('keydown', (event) => event.stopPropagation());
}
