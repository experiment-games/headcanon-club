import { join, parse, resolve, sep } from 'node:path';

/**
 * The file that an address of the game stands for. Null if that is outside of the folder of the game.
 *
 * @param {string} folder
 * @param {string} address
 * @returns {string | null}
 */
export function findGameFile(folder, address) {
  try {
    const file = resolve(folder, `.${decodeURIComponent(new URL(address).pathname)}`);

    return file.startsWith(folder + sep) ? file : null;
  } catch {
    // Not every % in an address stands for a character.
    return null;
  }
}

/**
 * A path in a folder that isn't taken yet, so that an earlier copy of the same day is never overwritten.
 *
 * @param {string} folder
 * @param {string} fileName
 * @param {(path: string) => boolean} isTaken
 * @returns {string}
 */
export function findFreePath(folder, fileName, isTaken) {
  const { name, ext } = parse(fileName);
  let path = join(folder, fileName);

  for (let i = 1; isTaken(path); i++) {
    path = join(folder, `${name} (${i})${ext}`);
  }

  return path;
}
