import { randomBelow } from '../random';
import { putBackCopy, type SaveData } from '../save';
import { getCode, saveChoices } from '../themeChoices';
import {
  type Action,
  closeParentScreen,
  createButton,
  createMainButton,
  createMessage,
  createNumberField,
  createRow,
  createText,
  type Section,
  showQuestion,
} from './parentParts';
import { pickUsableCopy, showFirstWindow, showParentWindow } from './parentWindow';

// The ways into the window for parents. It is offered once, before the first game, and they can go on without it. After
// that, it asks for their code, or for a sum that is hard for a child.

/** The sums are larger than the tables that children learn by heart. */
const SMALLEST_FACTORS = [13, 6];
const FACTOR_COUNTS = [7, 4];

function askSum(openId: Section['id']): void {
  const [first, second] = SMALLEST_FACTORS.map((factor, i) => factor + randomBelow(FACTOR_COUNTS[i]));
  const { field, input } = createNumberField(`How much is ${first} × ${second}?`, 4);

  const check = () => {
    if (Number(input.value) === first * second) {
      showParentWindow(openId);
    } else {
      askSum(openId);
    }
  };

  showQuestion(
    'For parents',
    check,
    field,
    createRow(createButton('Back', closeParentScreen), createMainButton('Go on')),
  );
}

function askCode(code: string, openId: Section['id']): void {
  const { field, input } = createNumberField('Your code', 4);
  const message = createMessage();

  const check = () => {
    if (input.value === code) {
      showParentWindow(openId);
    } else {
      input.value = '';
      message.textContent = 'That is another code.';
    }
  };

  showQuestion(
    'For parents',
    check,
    field,
    message,
    createRow(
      createButton('Back', closeParentScreen),
      createButton('I forgot it', () => askSum(openId)),
      createMainButton('Go on'),
    ),
  );
}

/** Lets a parent in, once they have shown that they aren't a child. */
export function openParentScreen(openId: Section['id'] = 'club'): void {
  const code = getCode();

  if (code === null) {
    askSum(openId);
  } else {
    askCode(code, openId);
  }
}

/**
 * Comes before the first game, which has everything in it for who goes on right away. Who lost everything comes here too,
 * so they can put back a copy.
 */
export function showFirstChoice(startGame: Action): void {
  const message = createMessage();

  const start = () => {
    closeParentScreen();
    startGame();
  };

  const play = () => {
    saveChoices([], null);
    start();
  };

  const playCopy = (copy: SaveData) => {
    if (putBackCopy(copy)) {
      play();
    } else {
      message.textContent = 'That didn’t work. Maybe this browser can’t save anything.';
    }
  };

  showQuestion(
    'Welcome to the club!',
    play,
    createText('p', 'It is made for children from 6 to 9. Parents can leave something out, but they don’t have to.'),
    createRow(
      createMainButton('Play'),
      createButton('Choose what is in it', () => showFirstWindow(() => showFirstChoice(startGame), start)),
      createButton('Put back a copy', () => pickUsableCopy(message, playCopy)),
    ),
    message,
  );
}
