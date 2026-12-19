import { DOOR_HEIGHT } from '../config';
import { mixColours } from '../drawing/colour';
import { getDarkness, getSky } from '../rendering/sky';
import { getCharacterPosition, toScreen, view } from '../rendering/view';
import { toggleMuted } from '../sound';
import type { Character, Point, Vector } from '../types';
import { getHeight, player } from '../world/characters';
import { EXIT_NAME, getEntranceName, getEntranceTile } from '../world/doors';
import { getRoomName } from '../world/rooms';
import { clock, room } from '../world/state';
import { getElement, setPressed } from './elements';
import { isDoorHovered, uiState } from './uiState';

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

/** What the name tag says, and where it is in the view. */
interface Tag {
  text: string;
  position: Vector;
}

/** The name of the place behind a door or building, at the height of a door. */
function createEntranceTag(text: string, { x, y }: Point): Tag {
  return { text, position: toScreen(x + 0.5, y + 0.5, DOOR_HEIGHT + 4) };
}

function findTag(): Tag | null {
  const { character, furniture } = uiState.hoveredItem ?? {};

  if (character) {
    const [x, y] = getCharacterPosition(character);
    const height = character.kind === 'avatar' ? 48 : getHeight(character);

    return { text: describeCharacter(character), position: [x, y - height] };
  }

  const entranceTile = furniture && getEntranceTile(furniture);

  if (entranceTile) {
    return createEntranceTag(getEntranceName(furniture), entranceTile);
  }

  return isDoorHovered() ? createEntranceTag(EXIT_NAME, room.shape.door) : null;
}

function updateNameTag(): void {
  const tag = findTag();
  nameTag.style.display = tag ? 'block' : 'none';

  if (tag) {
    const [x, y] = tag.position;
    nameTag.textContent = tag.text;
    nameTag.style.left = `${x * view.scale}px`;
    nameTag.style.top = `${y * view.scale}px`;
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
  getElement('roomInfo').textContent = `${getRoomName(room)} · ${guestCount} here`;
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
