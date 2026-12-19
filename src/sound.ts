const BEATS_PER_MINUTE = 116;
const STEPS_PER_BEAT = 4;
const STEPS_PER_BAR = 16;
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

let mixer: Mixer | null = null;
let songStart = 0;
let nextStep = 0;
let nextStepTime = 0;
let sequencerTimer: ReturnType<typeof setInterval> | undefined;

function createMixer(): Mixer | null {
  try {
    const context = new AudioContext();
    const output = context.createGain();
    output.gain.value = VOLUME;
    output.connect(context.destination);

    const noise = context.createBuffer(1, 2205, 44100);
    const samples = noise.getChannelData(0);

    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }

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

function playHiHat({ context, output, noise }: Mixer, time: number): void {
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = noise;
  gain.gain.setValueAtTime(0.05, time);
  gain.gain.exponentialRampToValueAtTime(SILENCE, time + 0.04);
  source.connect(gain);
  gain.connect(output);
  source.start(time);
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

/** Plays one sixteenth note of the jukebox song, which repeats the same four bars. */
function playSongStep(target: Mixer, songStep: number, time: number): void {
  const bar = Math.floor(songStep / STEPS_PER_BAR);
  const step = songStep % STEPS_PER_BAR;
  const root = [57, 53, 48, 55][bar];
  const third = [3, 4, 4, 4][bar];
  const melody = [0, third, 7, 12, 7, third, 12, 7];
  const melodyNote = root + 12 + melody[step % melody.length];

  if (step % 4 === 0) {
    playTone(target, { frequency: 130, endFrequency: 42, time, duration: 0.14, wave: 'sine', volume: 0.5 });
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
}

export function startJukebox(): void {
  stopJukebox();
  const target = unlockAudio();

  if (!target) {
    return;
  }

  songStart = target.context.currentTime + 0.06;
  nextStepTime = songStart;
  nextStep = 0;

  // Schedule notes slightly ahead, because timers are not precise enough to play them on time.
  sequencerTimer = setInterval(() => {
    while (nextStepTime < target.context.currentTime + 0.15) {
      playSongStep(target, nextStep, nextStepTime);
      nextStepTime += 60 / BEATS_PER_MINUTE / STEPS_PER_BEAT;
      nextStep = (nextStep + 1) % STEPS_PER_SONG;
    }
  }, 40);
}

/** The beat of the song while it plays. Without music or sound, a beat that follows the game clock. */
export function getBeat(musicOn: boolean, now: number): number {
  const seconds = musicOn && mixer ? Math.max(0, mixer.context.currentTime - songStart) : now;

  return (seconds * BEATS_PER_MINUTE) / 60;
}
