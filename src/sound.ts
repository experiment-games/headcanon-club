import { BASS_LINES, BEATS, CHORD_RHYTHMS, type Song, TUNES } from './songParts';
import { getSongAt, startWithSong, STEPS_PER_BAR, switchToSong } from './songSwitch';

const BEATS_PER_MINUTE = 116;
export const BEAT_SECONDS = 60 / BEATS_PER_MINUTE;
const STEPS_PER_BEAT = 4;
const STEPS_PER_SONG = 64;
const VOLUME = 0.5;

/** Near-silence, because a volume can't fade exponentially to zero. */
const SILENCE = 0.0001;

interface Mixer {
  context: AudioContext;
  output: GainNode;
  noise: AudioBuffer;
}

interface Tone {
  frequency: number;
  /** If given, the tone slides to this frequency. */
  endFrequency?: number;
  time: number;
  duration: number;
  wave: OscillatorType;
  volume: number;
}

/** From 0 to 1. */
const volumes = { music: 1, sounds: 1 };

let mixer: Mixer | null = null;

/** The same as the mixer, but with the volume of the music. */
let musicMixer: Mixer | null = null;
let songStart = 0;
let nextStep = 0;
let nextStepTime = 0;
let sequencerTimer: ReturnType<typeof setInterval> | undefined;

function createOutput(context: AudioContext, volume: number): GainNode {
  const output = context.createGain();
  output.gain.value = VOLUME * volume;
  output.connect(context.destination);

  return output;
}

function createMixer(): Mixer | null {
  try {
    const context = new AudioContext();
    const output = createOutput(context, volumes.sounds);

    const noise = context.createBuffer(1, 2205, 44100);
    const samples = noise.getChannelData(0);

    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }

    musicMixer = { context, output: createOutput(context, volumes.music), noise };

    return { context, output, noise };
  } catch {
    return null; // The game also works without sound.
  }
}

/** Browsers only allow sound after a click or key press, so call this when handling those. */
export function unlockAudio(): Mixer | null {
  mixer ??= createMixer();

  if (mixer?.context.state === 'suspended') {
    mixer.context.resume().catch(() => {});
  }

  return mixer;
}

/** How loud the music and everything else are, from 0 to 1. Also changes what plays already. */
export function setVolumes({ music, sounds }: typeof volumes): void {
  Object.assign(volumes, { music, sounds });

  for (const [target, volume] of [
    [musicMixer, music],
    [mixer, sounds],
  ] as const) {
    target?.output.gain.setTargetAtTime(VOLUME * volume, target.context.currentTime, 0.02);
  }
}

function playTone({ context, output }: Mixer, tone: Tone): void {
  const { frequency, endFrequency, time, duration, wave, volume } = tone;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, time);

  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
  }

  gain.gain.setValueAtTime(SILENCE, time);
  gain.gain.linearRampToValueAtTime(volume, time + 0.008);
  gain.gain.exponentialRampToValueAtTime(SILENCE, time + duration);
  oscillator.connect(gain);
  gain.connect(output);
  oscillator.start(time);
  oscillator.stop(time + duration + 0.03);
}

/** The notes of a happy ending: their pitch, when they start and how long they are, in seconds. */
const FANFARE = [
  [523, 0, 0.14],
  [659, 0.13, 0.14],
  [784, 0.26, 0.14],
  [1047, 0.39, 0.3],
  [784, 0.62, 0.14],
  [1047, 0.76, 0.7],
  [1319, 0.76, 0.7],
];

export function playFanfare(): void {
  if (mixer) {
    const { currentTime } = mixer.context;

    for (const [frequency, start, duration] of FANFARE) {
      playTone(mixer, { frequency, time: currentTime + start, duration, wave: 'triangle', volume: 0.16 });
    }
  }
}

/** Plays a short piece of noise, which sounds like a cymbal or a snare drum. */
function playNoise({ context, output, noise }: Mixer, time: number, volume: number, duration: number): void {
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = noise;
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(SILENCE, time + duration);
  source.connect(gain);
  gain.connect(output);
  source.start(time);
}

function playHiHat(target: Mixer, time: number): void {
  playNoise(target, time, 0.05, 0.04);
}

function playKick(target: Mixer, time: number): void {
  playTone(target, { frequency: 130, endFrequency: 42, time, duration: 0.14, wave: 'sine', volume: 0.5 });
}

function playSnare(target: Mixer, time: number): void {
  playNoise(target, time, 0.16, 0.05);
  playTone(target, { frequency: 210, endFrequency: 130, time, duration: 0.09, wave: 'triangle', volume: 0.16 });
}

/** Plays a short beep as feedback. */
export function playBlip(frequency: number, duration = 0.07, volume = 0.06): void {
  if (mixer) {
    playTone(mixer, { frequency, time: mixer.context.currentTime, duration, wave: 'square', volume });
  }
}

/** Plays a tone that slides from one frequency to another. */
export function playSlide(frequency: number, endFrequency: number, duration: number, volume = 0.12): void {
  if (mixer) {
    const time = mixer.context.currentTime;
    playTone(mixer, { frequency, endFrequency, time, duration, wave: 'triangle', volume });
  }
}

export function playErrorBlip(): void {
  playBlip(180, 0.09);
}

function noteToFrequency(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

/** Plays the sound of a metal tube: a note with a soft, higher one in it that fades sooner. */
export function playChime(note: number): void {
  if (mixer) {
    const time = mixer.context.currentTime;
    const frequency = noteToFrequency(note + OCTAVE);
    playTone(mixer, { frequency, time, duration: 1.1, wave: 'sine', volume: 0.16 });
    playTone(mixer, { frequency: frequency * 2.76, time, duration: 0.3, wave: 'sine', volume: 0.05 });
  }
}

/** The note that the chord of every bar is built on, and how far above it its second note is. All songs share these. */
const CHORD_ROOTS = [57, 53, 48, 55];
const CHORD_THIRDS = [3, 4, 4, 4];
const FIFTH = 7;
const OCTAVE = 12;

/** The A that the notes of a tune are counted from. */
const TUNE_ROOT = 69;

const STEP_SECONDS = 60 / BEATS_PER_MINUTE / STEPS_PER_BEAT;

function playDrums(target: Mixer, version: number, step: number, time: number): void {
  const { kick, snare, hat } = BEATS[version - 1];

  if (kick.includes(step)) {
    playKick(target, time);
  }

  if (snare.includes(step)) {
    playSnare(target, time);
  }

  if (hat.includes(step)) {
    playHiHat(target, time);
  }
}

function playBass(target: Mixer, version: number, step: number, root: number, time: number): void {
  for (const [noteStep, interval] of BASS_LINES[version - 1]) {
    if (noteStep === step) {
      const frequency = noteToFrequency(root - OCTAVE * 2 + interval);
      playTone(target, { frequency, time, duration: 0.2, wave: 'triangle', volume: 0.24 });
    }
  }
}

function playChords(target: Mixer, version: number, step: number, root: number, third: number, time: number): void {
  const { steps, length, isBroken } = CHORD_RHYTHMS[version - 1];

  if (!steps.includes(step)) {
    return;
  }

  const notes = [0, third, FIFTH, OCTAVE];

  for (const interval of isBroken ? [notes[step % notes.length]] : notes.slice(0, 3)) {
    playTone(target, {
      frequency: noteToFrequency(root + interval),
      time,
      duration: length * STEP_SECONDS,
      wave: isBroken ? 'square' : 'triangle',
      volume: isBroken ? 0.03 : 0.055,
    });
  }
}

function playTune(target: Mixer, version: number, songStep: number, time: number): void {
  const note = songStep % 2 ? null : TUNES[version - 1][songStep / 2];

  if (note !== null) {
    const frequency = noteToFrequency(TUNE_ROOT + note);
    playTone(target, { frequency, time, duration: 0.22, wave: 'square', volume: 0.045 });
  }
}

/** Plays one sixteenth note of a song that the player made. */
function playOwnSongStep(target: Mixer, song: Song, songStep: number, time: number): void {
  const bar = Math.floor(songStep / STEPS_PER_BAR);
  const step = songStep % STEPS_PER_BAR;

  if (song.drums) {
    playDrums(target, song.drums, step, time);
  }

  if (song.bass) {
    playBass(target, song.bass, step, CHORD_ROOTS[bar], time);
  }

  if (song.chords) {
    playChords(target, song.chords, step, CHORD_ROOTS[bar], CHORD_THIRDS[bar], time);
  }

  if (song.tune) {
    playTune(target, song.tune, songStep, time);
  }
}

/** Plays one sixteenth note of the jukebox song, which repeats the same four bars. */
function playSongStep(target: Mixer, songStep: number, time: number): void {
  const bar = Math.floor(songStep / STEPS_PER_BAR);
  const step = songStep % STEPS_PER_BAR;
  const root = CHORD_ROOTS[bar];
  const third = CHORD_THIRDS[bar];
  const melody = [0, third, 7, 12, 7, third, 12, 7];
  const melodyNote = root + 12 + melody[step % melody.length];

  if (step % 4 === 0) {
    playKick(target, time);
  }

  if ([0, 3, 6, 8, 11, 14].includes(step)) {
    playTone(target, { frequency: noteToFrequency(root - 24), time, duration: 0.2, wave: 'triangle', volume: 0.22 });
  }

  playTone(target, { frequency: noteToFrequency(melodyNote), time, duration: 0.1, wave: 'square', volume: 0.035 });

  if (step % 4 === 2) {
    playHiHat(target, time);
  }
}

export function stopJukebox(): void {
  clearInterval(sequencerTimer);
  sequencerTimer = undefined;
}

/** Goes on with a song that the player has changed, from the next bar. Without sound, it changes right away. */
export function changeSong(song: Song): void {
  (sequencerTimer === undefined ? startWithSong : switchToSong)(song);
}

/** Lets someone hear how loud the music is, if nothing plays already. */
export function playMusicSample(): void {
  if (!musicMixer || sequencerTimer !== undefined) {
    return;
  }

  const { currentTime } = musicMixer.context;

  for (const [i, frequency] of [440, 523, 659].entries()) {
    playTone(musicMixer, { frequency, time: currentTime + i * 0.1, duration: 0.2, wave: 'triangle', volume: 0.2 });
  }
}

/** Plays from the start: a song that the player made, or null for the one that every jukebox knows. */
export function startJukebox(song: Song | null): void {
  stopJukebox();
  startWithSong(song);
  unlockAudio();
  const target = musicMixer;

  if (!target) {
    return;
  }

  songStart = target.context.currentTime + 0.06;
  nextStepTime = songStart;
  nextStep = 0;

  // Schedule notes slightly ahead, because timers are not precise enough to play them on time.
  sequencerTimer = setInterval(() => {
    while (nextStepTime < target.context.currentTime + 0.15) {
      const ownSong = getSongAt(nextStep);

      if (ownSong) {
        playOwnSongStep(target, ownSong, nextStep, nextStepTime);
      } else {
        playSongStep(target, nextStep, nextStepTime);
      }

      nextStepTime += STEP_SECONDS;
      nextStep = (nextStep + 1) % STEPS_PER_SONG;
    }
  }, 40);
}

/** The beat of the song while it plays. Without music or sound, a beat that follows the game clock. */
export function getBeat(musicOn: boolean, now: number): number {
  const seconds = musicOn && mixer ? Math.max(0, mixer.context.currentTime - songStart) : now;

  return (seconds * BEATS_PER_MINUTE) / 60;
}
