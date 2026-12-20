import { fillIn, texts } from '../languages/texts';
import { randomBelow } from '../random';
import { putBackCopy, type SaveData } from '../save';
import { getCode, saveChoices } from '../themeChoices';
import {
  type Action,
  closeDialog,
  createBackButton,
  createButton,
  createMainButton,
  createMessage,
  createNumberField,
  createRow,
  createText,
  showQuestion,
} from './dialog';
import type { Section } from './parentSection';
import { pickUsableCopy, showFirstWindow, showParentWindow } from './parentWindow';

// The ways into the window for parents. It is offered once, before the first game, and they can go on without it. After
// that, it asks for their code, or for a sum that is hard for a child.

/** The sums are larger than the tables that children learn by heart. */
const SMALLEST_FACTORS = [13, 6];
const FACTOR_COUNTS = [7, 4];

function askSum(openId: Section['id']): void {
  const [first, second] = SMALLEST_FACTORS.map((factor, i) => factor + randomBelow(FACTOR_COUNTS[i]));
  const { field, input } = createNumberField(fillIn(texts.parents.sum, { first, second }), 4);

  const check = () => {
    if (Number(input.value) === first * second) {
      showParentWindow(openId);
    } else {
      askSum(openId);
    }
  };

  showQuestion(
    texts.menus.forParents,
    check,
    field,
    createRow(createBackButton(closeDialog), createMainButton(texts.parents.goOn)),
  );
}

function askCode(code: string, openId: Section['id']): void {
  const { field, input } = createNumberField(texts.parents.yourCode, 4);
  const message = createMessage();

  const check = () => {
    if (input.value === code) {
      showParentWindow(openId);
    } else {
      input.value = '';
      message.textContent = texts.parents.wrongCode;
    }
  };

  showQuestion(
    texts.menus.forParents,
    check,
    field,
    message,
    createRow(
      createBackButton(closeDialog),
      createButton(texts.parents.forgotCode, () => askSum(openId)),
      createMainButton(texts.parents.goOn),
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
    closeDialog();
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
      message.textContent = texts.parents.copyFailedAtStart;
    }
  };

  showQuestion(
    texts.parents.welcome,
    play,
    createText('p', texts.parents.introduction),
    createRow(
      createMainButton(texts.menus.play),
      createButton(texts.parents.chooseThemes, () => showFirstWindow(() => showFirstChoice(startGame), start)),
      createButton(texts.parents.putBackCopy, () => pickUsableCopy(message, playCopy)),
    ),
    message,
  );
}
