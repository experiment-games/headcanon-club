import { saveGame } from '../save';
import { uiState } from './uiState';

/** Starts again with a new choice, because much of the game is only made when it starts. */
export function restart(): void {
  uiState.isRestarting = true;
  saveGame();
  location.reload();
}
