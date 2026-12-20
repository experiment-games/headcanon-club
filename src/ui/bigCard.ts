import { texts } from '../languages/texts';
import { clock } from '../world/state';
import { getElement } from './elements';

// A large card in the middle of the screen, for something worth a small party. It goes away by itself.

const CARD_SECONDS = 7;

const bigCard = getElement('bigCard');

let cardUntil = 0;

interface BigCard {
  picture: HTMLElement;
  title: string;
  name: string;
  /** Shown below the name. */
  extra?: HTMLElement;
  /** What happens when the player picks it, and what to call that. Without this, it only goes away. */
  action?: { label: string; run: () => void };
}

export function showBigCard({ picture, title, name, extra, action }: BigCard): void {
  const heading = document.createElement('b');
  heading.textContent = title;

  const text = document.createElement('span');
  text.textContent = name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.title = action?.label ?? texts.menus.close;
  card.append(picture, heading, text, ...(extra ? [extra] : []));

  card.onclick = () => {
    cardUntil = 0;
    action?.run();
  };

  cardUntil = clock.now + CARD_SECONDS;
  bigCard.replaceChildren(card);
}

/** Called every frame. */
export function updateBigCard(): void {
  bigCard.hidden = clock.now >= cardUntil;
}
