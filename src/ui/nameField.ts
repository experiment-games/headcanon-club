import { saveGame } from '../save';

/** Lets players write a name in a panel. */
export function setUpNameField(field: HTMLInputElement, maximumLength: number, rename: (name: string) => void): void {
  field.maxLength = maximumLength;

  // Saved with every letter, because the panel can close while the player is still in the field.
  field.oninput = () => {
    rename(field.value);
    saveGame();
  };

  field.onkeydown = ({ key }) => {
    if (key === 'Enter') {
      field.blur();
    }
  };
}
