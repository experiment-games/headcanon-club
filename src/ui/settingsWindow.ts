import { version } from '../../package.json';
import type { IconName } from '../drawing/icons';
import { saveLanguage } from '../languages/choice';
import { getLanguageName, LANGUAGES } from '../languages/language';
import { fillIn, getLanguage, texts } from '../languages/texts';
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
import { restart } from './restart';
import { startTrip } from './travelScreen';

// The settings, behind the cog next to the clock. They count right away, so that players hear and see what they do. What
// only parents decide is behind the button at the bottom.

function createSettingRow(icon: IconName, name: string, control: HTMLElement): HTMLElement {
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

/** Every language has its own name, for who can't read the one that the game is in. */
function createLanguageSelect(): HTMLSelectElement {
  const select = document.createElement('select');
  select.append(...LANGUAGES.map((code) => new Option(getLanguageName(code), code)));
  select.value = getLanguage();

  select.onchange = () => {
    if (saveLanguage(select.value)) {
      restart();
    } else {
      select.value = getLanguage();
    }
  };

  return select;
}

function showSettings(): void {
  const { music, sounds } = getSettings();

  const rows = [
    createSettingRow(
      'note',
      texts.menus.music,
      createVolumeSlider(music, (volume) => {
        changeSettings({ music: volume });
        playMusicSample();
      }),
    ),
    createSettingRow(
      'speaker',
      texts.menus.sounds,
      createVolumeSlider(sounds, (volume) => {
        changeSettings({ sounds: volume });
        playBlip(660, 0.1);
      }),
    ),
    createSettingRow('snowflake', texts.menus.snow, createSnowSwitch()),
    createSettingRow('feather', texts.menus.lessMovement, createCalmSwitch()),
    ...(LANGUAGES.length > 1 ? [createSettingRow('globe', texts.menus.language, createLanguageSelect())] : []),

    // An iPhone can't do this.
    ...(document.fullscreenEnabled
      ? [createSettingRow('wholeScreen', texts.menus.wholeScreen, createWholeScreenSwitch())]
      : []),
  ];

  const doneButton = createMainButton(texts.menus.done);
  showDialog(
    'settings',
    closeDialog,
    createText('h2', texts.menus.settings),
    ...rows,
    createRow(
      createButton(texts.menus.forParents, () => openParentScreen()),
      doneButton,
    ),
    createBackButton(closeDialog),

    // For who tells us about a problem, because the app can be older than the website.
    createText('p', fillIn(texts.menus.version, { version })),
  );
  doneButton.focus({ preventScroll: true });
}

export function setUpSettings(): void {
  const button = getElement('settingsButton');
  button.append(createIcon('settings'));
  button.onclick = showSettings;
  showMotion();
}
