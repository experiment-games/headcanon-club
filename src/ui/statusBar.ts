import { mixColours } from '../drawing/colour';
import { getDarkness, getSky } from '../rendering/sky';
import { getCharacterPosition, view } from '../rendering/view';
import { toggleMuted } from '../sound';
import type { Character } from '../types';
import { getHeight, player } from '../world/characters';
import { getRoomName } from '../world/rooms';
import { clock, room } from '../world/state';
import { getElement, setPressed } from './elements';
import { uiState } from './uiState';

const FRAMES_BETWEEN_UPDATES = 20;

const hourSlider = getElement<HTMLInputElement>('hourSlider');
const clockButton = getElement('clockButton');
const danceButton = getElement<HTMLButtonElement>('danceButton');
const nameTag = getElement('nameTag');

let framesUntilUpdate = 0;

function formatHour(hour: number): string {
  const hours = String(Math.floor(hour) % 24).padStart(2, '0');
  const minutes = String(Math.floor((hour % 1) * 60)).padStart(2, '0');

  return `${hours}:${minutes}`;
}

function updateClock(): void {
  const sky = getSky(clock.hour);
  const topColour = mixColours(sky.top, '#0b091c', 0.7);
  const bottomColour = mixColours(sky.bottom, '#0b091c', 0.72);
  getElement('stage').style.background = `linear-gradient(${topColour},${bottomColour})`;
  getElement('clockText').textContent = formatHour(clock.hour);
  getElement('clockOrb').className = getDarkness(clock.hour) > 0.5 ? 'moon' : '';

  if (document.activeElement !== hourSlider) {
    hourSlider.value = String(clock.hour);
  }
}

function describeCharacter({ name, isPlayer, role }: Character): string {
  if (isPlayer) {
    return `${name} (you)`;
  }

  return role === 'customer' ? `${name} (customer)` : name;
}

function updateNameTag(): void {
  const character = uiState.hoveredItem?.character;
  nameTag.style.display = character ? 'block' : 'none';

  if (character) {
    const [x, y] = getCharacterPosition(character);
    const height = character.kind === 'avatar' ? 48 : getHeight(character);
    nameTag.textContent = describeCharacter(character);
    nameTag.style.left = `${x * view.scale}px`;
    nameTag.style.top = `${(y - height) * view.scale}px`;
  }
}

/** Updates everything on top of the room. Called every frame. */
export function updateStatusBar(): void {
  updateNameTag();
  setPressed(danceButton, player.gesture === 'dance');
  danceButton.disabled = player.seat !== null;

  if (framesUntilUpdate > 0) {
    framesUntilUpdate--;

    return;
  }

  const guestCount = room.characters.filter((character) => character.kind === 'avatar').length;
  getElement('roomInfo').textContent = `${getRoomName(room)} · ${guestCount} inside`;
  updateClock();
  framesUntilUpdate = FRAMES_BETWEEN_UPDATES - 1;
}

function setClockRunning(isRunning: boolean): void {
  clock.isDayPassing = isRunning;
  setPressed(clockButton, !isRunning);
  clockButton.textContent = isRunning ? 'Pause' : 'Play';
}

export function setUpStatusBar(): void {
  hourSlider.addEventListener('input', () => {
    clock.hour = Number(hourSlider.value) % 24;
    setClockRunning(false);
    framesUntilUpdate = 0;
  });

  clockButton.onclick = () => setClockRunning(!clock.isDayPassing);

  const muteButton = getElement('muteButton');
  muteButton.onclick = () => setPressed(muteButton, toggleMuted());
}
