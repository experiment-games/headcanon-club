import type { IconName } from '../drawing/icons';
import { changeSettings, getSettings, isCalm, isDeviceCalm, LOUDEST } from '../settings';
import { playBlip, playMusicSample, unlockAudio } from '../sound';
import {
  closeDialog,
  createBackButton,
  createButton,
  createMainButton,
  createRow,
  createSwitch,
  createText,
  showDialog,
} from './dialog';
import { season } from '../world/season';
import { room } from '../world/state';
import { createIcon, getElement } from './elements';
import { openParentScreen } from './parentScreen';
import { startTrip } from './travelScreen';

// The settings, behind the cog next to the clock. They count right away, so that players hear and see what they do. What
// only parents decide is behind the button at the bottom.

function createSettingRow(icon: IconName, name: string, control: HTMLInputElement): HTMLElement {
  const row = document.createElement('label');
  row.className = 'setting-row';
  row.append(createIcon(icon), createText('b', name), control);

  return row;
}

function createVolumeSlider(volume: number, onChange: (volume: number) => void): HTMLInputElement {
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'slider';
  slider.max = String(LOUDEST);
  slider.value = String(volume);

  const showVolume = () => slider.style.setProperty('--filled', `${(Number(slider.value) / LOUDEST) * 100}%`);
  showVolume();

  slider.oninput = () => {
    unlockAudio();
    showVolume();
    onChange(Number(slider.value));
  };

  return slider;
}

/** It snows or melts behind the same cover as on the way to another place, because the land takes long to paint. */
function createSnowSwitch(): HTMLInputElement {
  const input = createSwitch(season.isWinter);

  input.onchange = () => {
    changeSettings({ hasSnow: input.checked });

    if (room.shape.isOutdoors && !room.shape.isAlwaysSummer) {
      startTrip(room);
    }
  };

  return input;
}

/** Lets the styles know, because they have most of what moves on top of the room. */
function showMotion(): void {
  document.documentElement.classList.toggle('calm', isCalm());
}

function createCalmSwitch(): HTMLInputElement {
  const input = createSwitch(isCalm());

  // Who asked their device for this gets it everywhere.
  input.disabled = isDeviceCalm();

  input.onchange = () => {
    changeSettings({ isCalm: input.checked });
    showMotion();
  };

  return input;
}

/** Keys and the browser can end this too, so the switch follows what really happens. */
function createWholeScreenSwitch(): HTMLInputElement {
  const input = createSwitch(document.fullscreenElement !== null);
  const follow = () => (input.checked = document.fullscreenElement !== null);

  input.onchange = () => {
    const change = input.checked ? document.documentElement.requestFullscreen() : document.exitFullscreen();
    change.then(follow, follow);
  };

  document.addEventListener('fullscreenchange', () => input.isConnected && follow());

  return input;
}

function showSettings(): void {
  const { music, sounds } = getSettings();

  const rows = [
    createSettingRow(
      'note',
      'Music',
      createVolumeSlider(music, (volume) => {
        changeSettings({ music: volume });
        playMusicSample();
      }),
    ),
    createSettingRow(
      'speaker',
      'Sounds',
      createVolumeSlider(sounds, (volume) => {
        changeSettings({ sounds: volume });
        playBlip(660, 0.1);
      }),
    ),
    createSettingRow('snowflake', 'Snow', createSnowSwitch()),
    createSettingRow('feather', 'Less movement', createCalmSwitch()),

    // An iPhone can't do this.
    ...(document.fullscreenEnabled ? [createSettingRow('wholeScreen', 'Whole screen', createWholeScreenSwitch())] : []),
  ];

  const doneButton = createMainButton('Done');
  showDialog(
    'settings',
    closeDialog,
    createText('h2', 'Settings'),
    ...rows,
    createRow(
      createButton('For parents', () => openParentScreen()),
      doneButton,
    ),
    createBackButton(closeDialog),
  );
  doneButton.focus({ preventScroll: true });
}

export function setUpSettings(): void {
  const button = getElement('settingsButton');
  button.append(createIcon('settings'));
  button.onclick = showSettings;
  showMotion();
}
