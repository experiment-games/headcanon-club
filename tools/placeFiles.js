import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ADDRESS = '/__places/';
const FOLDER = resolve(import.meta.dirname, '../src/world/places');
const LARGEST_BODY = 5_000_000;

function listFiles() {
  return readdirSync(FOLDER).filter((name) => name.endsWith('.json'));
}

/** @param {import('node:http').IncomingMessage} request */
async function readBody(request) {
  let body = '';

  for await (const part of request) {
    body += part;

    if (body.length > LARGEST_BODY) {
      throw new Error('This is too large for a room.');
    }
  }

  return body;
}

/** Whether the game itself asks for this. Another website that is open in the browser can't send JSON without asking. */
/** @param {import('node:http').IncomingMessage} request */
function isFromGame({ method, headers }) {
  const isSameHost = [`http://${headers.host}`, `https://${headers.host}`].includes(headers.origin ?? '');

  return method === 'POST' && isSameHost && headers['content-type'] === 'application/json';
}

/**
 * Lets the editor in src/editor/ save the files of the public rooms while developing. It can only overwrite the ones that
 * exist. The page doesn't reload for a file that it saved itself.
 *
 * @returns {import('vite').Plugin}
 */
export function placeFiles() {
  /** What the editor saved last, by the path of the file. */
  const savedTexts = new Map();

  return {
    name: 'place-files',
    apply: 'serve',

    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (!request.url?.startsWith(ADDRESS)) {
          next();

          return;
        }

        const answer = (/** @type {number} */ status, /** @type {string} */ text) => {
          response.statusCode = status;
          response.end(text);
        };

        const name = `${request.url.slice(ADDRESS.length)}.json`;

        if (!isFromGame(request) || !listFiles().includes(name)) {
          answer(403, 'Only the editor can save the rooms that exist.');

          return;
        }

        try {
          const path = resolve(FOLDER, name);
          const data = JSON.parse(await readBody(request));
          const { format, resolveConfig } = await import('prettier');
          const text = await format(JSON.stringify(data), { ...(await resolveConfig(path)), filepath: path });
          savedTexts.set(path.replaceAll('\\', '/'), text);
          writeFileSync(path, text);
          answer(200, 'Saved');
        } catch (error) {
          answer(400, String(error));
        }
      });
    },

    hotUpdate({ file }) {
      return savedTexts.has(file) && savedTexts.get(file) === readFileSync(file, 'utf8') ? [] : undefined;
    },
  };
}
