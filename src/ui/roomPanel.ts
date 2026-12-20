import { saveGame } from '../save';
import { playBlip } from '../sound';
import { discardFurniture } from '../world/furnitureActions';
import { getNumberedName, MAXIMUM_ROOM_NAME_LENGTH, renameRoom } from '../world/roomNames';
import { room } from '../world/state';
import { getElement } from './elements';
import { fillStylePicker, updateStylePicker } from './stylePicker';

const nameField = getElement<HTMLInputElement>('roomNameField');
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

/** Shows what the current room is called, and how it looks. */
export function showRoomSettings(): void {
  nameField.value = room.name;
  nameField.placeholder = getNumberedName(room);
  updateStylePicker(floorStyles, 'floor');
  updateStylePicker(wallStyles, 'wall');
  chooseEmptying(false);
}

function emptyRoom(): void {
  [...room.furniture].forEach(discardFurniture);
  playBlip(300, 0.08);
  saveGame();
}

function setUpNameField(): void {
  nameField.maxLength = MAXIMUM_ROOM_NAME_LENGTH;

  // Saved with every letter, because the panel can close while the player is still in the field.
  nameField.oninput = () => {
    renameRoom(room, nameField.value);
    saveGame();
  };

  nameField.onkeydown = ({ key }) => {
    if (key === 'Enter') {
      nameField.blur();
    }
  };
}

export function setUpRoomPanel(): void {
  setUpNameField();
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
