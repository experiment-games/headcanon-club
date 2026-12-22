import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { createServer } from 'vite';

// Takes pictures of the game, each of a scene that sets up a moment exactly: which place, who is where, what they do and
// say, and when. A scene runs the commands of src/debugScene.ts in the page. The game starts with held frames, the same
// chances and a fixed date, so that a scene gives the same picture every time.
//
//   npm run picture -- tools/pictures/clubhouse.js
//   npm run picture -- tools/pictures
//   npm run picture -- --run "await debug.go('castle'); debug.step(2)" --out screenshots/castle.png
//
// Each browser starts without anything saved, so the saves on this computer are never touched.

/** @typedef {import('../src/debug.ts').DebugCommands} DebugCommands */

/**
 * @typedef {object} Scene
 * @property {string} [out] Where the picture goes, from the folder of the project.
 * @property {number} [width] Of the window, in CSS pixels.
 * @property {number} [height]
 * @property {number} [pixelRatio] How many pixels of the picture a CSS pixel is, as on a screen with a scale of its own.
 * @property {boolean | { trim?: boolean, box?: { left: number, top: number, width: number, height: number } }} [room]
 *   Only the room, with each of its pixels as one pixel, instead of the whole window. See picture() in debugScene.ts.
 * @property {string} [date] The local date and time, which decide the time of day and the snow. Such as 2026-06-20T14:00.
 * @property {string} [language] Such as "nl".
 * @property {boolean} [calm] The setting for less movement.
 * @property {boolean} [snow] Snow outside or not, instead of what the date says.
 * @property {string} [place] Where the player starts: the id of a place. Poppy only welcomes the player on the grounds.
 * @property {number} [seed] For every chance in the game.
 * @property {Record<string, unknown>} [storage] More to save in the browser before the game starts, by key, such as a
 *   whole file of src/oldSaves. It replaces what the scene would save under the same key.
 * @property {(debug: DebugCommands) => unknown} [run] Runs in the page, once the room can be seen. Only its own text goes
 *   there, so it can't use anything from around it.
 */

const ROOT = resolve(import.meta.dirname, '..');
const OUT_FOLDER = 'screenshots';
const PLAY_PATH = 'play/';

/** @type {Required<Omit<Scene, 'out' | 'snow' | 'storage' | 'run'>>} */
const DEFAULTS = {
  width: 1280,
  height: 720,
  pixelRatio: 1,
  room: false,
  // A Saturday afternoon in the summer.
  date: '2026-06-20T14:00:00',
  language: 'en',
  calm: false,
  place: 'clubhouse',
  seed: 1,
};

/** The time zone decides where it is winter, so it is the same everywhere. */
const TIME_ZONE = 'Europe/Amsterdam';

/** How long the game may take to load and open, in milliseconds. */
const START_TIMEOUT = 60_000;

/**
 * What the game saves in the browser, by the keys that it uses. These keys never change, because players would lose their
 * games otherwise.
 * @param {Required<Omit<Scene, 'out' | 'storage' | 'run' | 'snow'>> & Scene} scene
 */
function createStorage({ language, calm, snow, place, storage }) {
  return {
    'headcanon-club.choices.v1': { version: 1, closed: [], code: null },
    'headcanon-club.language.v1': { version: 1, code: language },
    'headcanon-club.settings.v1': { version: 1, music: 0, sounds: 0, isCalm: calm, hasSnow: snow ?? null },
    'headcanon-club.room.v1': {
      version: 1,
      name: 'Sam',
      look: { body: 0, skin: '#e8b48c', hair: '#3b2a1f', style: 0, clothes: {} },
      rooms: [],
      currentRoom: place,
      play: { done: {}, rows: {}, quests: {}, collecting: {}, song: null },
      wallet: { coins: 0, unlocked: [] },
    },
    ...storage,
  };
}

/**
 * Runs in the page before any of the game. Only the first load gets the storage, so that a restart of the game keeps
 * what it saved itself.
 * @param {Record<string, unknown>} storage
 * @param {number} seed
 */
function createStartScript(storage, seed) {
  return `
    if (!sessionStorage.getItem('headcanon-club.debug.startHeld')) {
      for (const [key, value] of Object.entries(${JSON.stringify(storage)})) {
        localStorage.setItem(key, JSON.stringify(value));
      }
      sessionStorage.setItem('headcanon-club.debug.startHeld', 'on');
    }

    // The same generator as createRandom() in src/random.ts. The game needs it before its first line runs.
    let state = ${seed} >>> 0;
    Math.random = () => {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  `;
}

/**
 * @param {string[]} paths Files and folders of scenes.
 * @returns {Promise<{ name: string, scene: Scene }[]>}
 */
async function readScenes(paths) {
  const files = paths.flatMap((path) => {
    const fullPath = resolve(path);

    return statSync(fullPath).isDirectory()
      ? readdirSync(fullPath)
          .filter((file) => extname(file) === '.js')
          .map((file) => resolve(fullPath, file))
      : [fullPath];
  });

  return Promise.all(
    files.map(async (file) => ({
      name: basename(file, extname(file)),
      scene: /** @type {{ default: Scene }} */ (await import(pathToFileURL(file).href)).default,
    })),
  );
}

/**
 * Makes a scene of the options for one picture without a file.
 * @param {Record<string, string | boolean | undefined>} values
 * @returns {Scene}
 */
function createInlineScene(values) {
  const number = (/** @type {string | boolean | undefined} */ value) =>
    value === undefined ? undefined : Number(value);
  const isRoom = values.room === true || values.trim === true;

  /** @type {Scene} */
  const scene = {
    width: number(values.width),
    height: number(values.height),
    pixelRatio: number(values['pixel-ratio']),
    room: isRoom ? { trim: values.trim === true } : undefined,
    date: /** @type {string | undefined} */ (values.date),
    language: /** @type {string | undefined} */ (values.language),
    place: /** @type {string | undefined} */ (values.place),
  };

  return /** @type {Scene} */ (Object.fromEntries(Object.entries(scene).filter(([, value]) => value !== undefined)));
}

/**
 * The text of a function that runs a scene, as an expression. A method such as "async run(debug) {}" isn't one by itself.
 * @param {Scene['run']} run
 */
function getRunSource(run) {
  const source = String(run ?? (() => {}));

  try {
    new Function(`return (${source});`);

    return source;
  } catch {
    return `Object.values({ ${source} })[0]`;
  }
}

/**
 * Starts the game in a new browser, sets up the scene, and saves the picture. Returns what went wrong in the page, and
 * what could be wrong in the picture.
 * @param {import('playwright').Browser} browser
 * @param {string} address Of the game.
 * @param {Scene} sceneValues
 * @param {string} runSource The text of a function that gets the debug commands.
 * @param {string} out
 */
async function takePicture(browser, address, sceneValues, runSource, out) {
  const scene = { ...DEFAULTS, ...sceneValues };
  const context = await browser.newContext({
    viewport: { width: scene.width, height: scene.height },
    deviceScaleFactor: scene.pixelRatio,
    locale: scene.language,
    timezoneId: TIME_ZONE,
  });
  /** @type {string[]} */
  const problems = [];

  try {
    await context.addInitScript({ content: createStartScript(createStorage(scene), scene.seed) });
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    await page.clock.setFixedTime(new Date(scene.date));
    await page.goto(address);
    await page.waitForFunction(() => window.debug, null, { timeout: START_TIMEOUT });
    await page.evaluate(`(async (debug) => {
      await debug.ready();
      await (${runSource})(debug);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    })(window.debug)`);
    const warnings = await page.evaluate(() => window.debug?.check() ?? []);

    mkdirSync(dirname(out), { recursive: true });

    if (scene.room) {
      const options = scene.room === true ? {} : scene.room;
      const dataAddress = await page.evaluate((pictureOptions) => window.debug?.picture(pictureOptions), options);
      writeFileSync(out, Buffer.from(String(dataAddress).split(',')[1], 'base64'));
    } else {
      await page.screenshot({ path: out });
    }

    return { problems, warnings };
  } finally {
    await context.close();
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      run: { type: 'string' },
      out: { type: 'string' },
      url: { type: 'string' },
      width: { type: 'string' },
      height: { type: 'string' },
      'pixel-ratio': { type: 'string' },
      room: { type: 'boolean' },
      trim: { type: 'boolean' },
      date: { type: 'string' },
      language: { type: 'string' },
      place: { type: 'string' },
    },
  });

  const scenes = values.run !== undefined ? [{ name: 'picture', scene: createInlineScene(values) }] : [];
  scenes.push(...(await readScenes(positionals)));

  if (!scenes.length) {
    console.error('Give a scene file, a folder of them, or --run with commands. See the top of tools/picture.js.');
    process.exitCode = 1;

    return;
  }

  if (values.out && scenes.length > 1) {
    console.error('--out only works for one picture.');
    process.exitCode = 1;

    return;
  }

  // A running "npm run dev" is faster, because its files are ready.
  const server = values.url ? null : await createServer({ logLevel: 'error', server: { open: false } });
  await server?.listen();
  const address = new URL(PLAY_PATH, values.url ?? server?.resolvedUrls?.local[0]).href;
  const browser = await chromium.launch();

  try {
    for (const { name, scene } of scenes) {
      const runSource = values.run !== undefined ? `async (debug) => { ${values.run} }` : getRunSource(scene.run);
      const out = resolve(ROOT, values.out ?? scene.out ?? `${OUT_FOLDER}/${name}.png`);

      try {
        const { problems, warnings } = await takePicture(browser, address, scene, runSource, out);
        console.log(`${name}: ${out}`);
        problems.forEach((problem) => console.warn(`  In the page: ${problem}`));
        warnings.forEach((warning) => console.warn(`  Check: ${warning}`));
      } catch (error) {
        // Only the message is about the scene. The rest is where in Playwright it came by.
        const message = error instanceof Error ? error.message.split('\n    at ')[0] : String(error);
        console.error(`${name}: ${message}`);
        process.exitCode = 1;
      }
    }
  } finally {
    await browser.close();
    await server?.close();
  }
}

await main();
