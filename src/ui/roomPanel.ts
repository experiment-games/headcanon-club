import { saveGame } from '../save';
import { playBlip } from '../sound';
import { discardFurniture } from '../world/furnitureActions';
import { room } from '../world/state';
import { getElement } from './elements';
import { fillStylePicker, updateStylePicker } from './stylePicker';

const floorStyles = getElement('floorStyles');
const wallStyles = getElement('wallStyles');
const emptyRoomButton = getElement('emptyRoomButton');

/** Only a second click empties the room, so that nobody loses everything by accident. */
let isEmptyingChosen = false;

function chooseEmptying(isChosen: boolean): void {
  isEmptyingChosen = isChosen;
  emptyRoomButton.textContent = isChosen ? 'Really?' : 'Empty room';
  emptyRoomButton.classList.toggle('chosen', isChosen);
}

/** Shows how the current room looks. */
export function showRoomSettings(): void {
  updateStylePicker(floorStyles, 'floor');
  updateStylePicker(wallStyles, 'wall');
  chooseEmptying(false);
}

function emptyRoom(): void {
  [...room.furniture].forEach(discardFurniture);
  playBlip(300, 0.08);
  saveGame();
}

export function setUpRoomPanel(): void {
  fillStylePicker(floorStyles, 'floor');
  fillStylePicker(wallStyles, 'wall');

  emptyRoomButton.onclick = () => {
    if (isEmptyingChosen) {
      emptyRoom();
    }

    chooseEmptying(!isEmptyingChosen);
  };

  emptyRoomButton.onblur = () => chooseEmptying(false);
}
