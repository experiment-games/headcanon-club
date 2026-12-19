import { clock } from './world/state';

/** What developers can do in the console of the browser. Players never get these. */
const DEBUG_COMMANDS = {
  /** Stops the clock at an hour from 0 to 24, such as 18.5 for half past six in the evening. */
  setHour(hour: number): void {
    if (!(hour >= 0 && hour <= 24)) {
      throw new RangeError('The hour has to be from 0 to 24.');
    }

    clock.hour = hour;
    clock.isPaused = true;
  },

  pauseTime(): void {
    clock.isPaused = true;
  },

  /** Goes back to the local time. */
  resumeTime(): void {
    clock.isPaused = false;
  },
};

declare global {
  interface Window {
    /** Only there in development. */
    debug?: typeof DEBUG_COMMANDS;
  }
}

export function setUpDebugCommands(): void {
  window.debug = DEBUG_COMMANDS;
}
