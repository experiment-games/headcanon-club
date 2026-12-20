import { app, BrowserWindow, Menu, net, protocol, session } from 'electron';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findFreePath, findGameFile } from './files.js';

// The game as a program of its own. It shows the same files as the website, from the device itself.

/**
 * What the game saves belongs to this address and to the name of the app in package.json. With another one, players would
 * start all over.
 */
const SCHEME = 'app';
const ORIGIN = `${SCHEME}://headcanon-club`;

const GAME_FOLDER = resolve(import.meta.dirname, '../dist');

/** What the page may ask for. Everything else is refused, because the game doesn't need it. */
const ALLOWED_PERMISSIONS = ['fullscreen'];

/** The same as the start screen, so that the window doesn't light up before that is there. */
const BACKGROUND_COLOUR = '#0e0c20';

/** @param {string} address */
function isOurs(address) {
  return address.startsWith(`${ORIGIN}/`);
}

function serveGame() {
  protocol.handle(SCHEME, ({ url }) => {
    const file = findGameFile(GAME_FOLDER, url);

    return file ? net.fetch(pathToFileURL(file).href) : new Response(null, { status: 404 });
  });
}

/** Nothing that a child does leaves the device, also not if a mistake in the game would try to send something. */
function keepOffline() {
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (_details, answer) => answer({ cancel: true }),
  );

  session.defaultSession.setPermissionRequestHandler((_contents, permission, answer) =>
    answer(ALLOWED_PERMISSIONS.includes(permission)),
  );
  session.defaultSession.setPermissionCheckHandler((_contents, permission) => ALLOWED_PERMISSIONS.includes(permission));
}

/**
 * Parents can get a file with a copy of the save, as a backup. The game then says that it is in the Downloads folder, which is
 * where a browser puts it. Electron would ask for a place instead, so this puts it there too.
 */
function saveDownloads() {
  session.defaultSession.on('will-download', (_event, item) => {
    item.setSavePath(findFreePath(app.getPath('downloads'), item.getFilename(), existsSync));
  });
}

/** The menu that Electron makes by itself has links to websites. A Mac needs one for its usual keys, such as to quit. */
function setUpMenu() {
  const isMac = process.platform === 'darwin';
  Menu.setApplicationMenu(
    isMac ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null,
  );
}

function openWindow() {
  const window = new BrowserWindow({
    show: false,
    width: 1280,
    height: 800,
    minWidth: 360,
    minHeight: 480,
    backgroundColor: BACKGROUND_COLOUR,
    icon: resolve(import.meta.dirname, 'icon.png'),
    webPreferences: {
      // Electron gets its word lists for this from the internet.
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => {
    if (!isOurs(event.url)) {
      event.preventDefault();
    }
  });

  window.maximize();
  window.loadURL(`${ORIGIN}/play/index.html`);
}

/** Someone who starts the game again gets the window that is already there. Two would overwrite what the other saves. */
function showWindow() {
  const [window] = BrowserWindow.getAllWindows();

  if (window?.isMinimized()) {
    window.restore();
  }

  window?.focus();
}

function start() {
  serveGame();
  keepOffline();
  saveDownloads();
  setUpMenu();
  openWindow();
}

if (app.requestSingleInstanceLock()) {
  // Only an address like that of a website has a place to save things.
  protocol.registerSchemesAsPrivileged([
    { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);

  app.on('second-instance', showWindow);
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(start);
} else {
  app.quit();
}
