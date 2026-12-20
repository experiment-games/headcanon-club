# Headcanon Club

An isometric game in pixel art for children from 6 to 9, inspired by classic hotel chat games. Players walk around the grounds of a holiday club, meet and play in its buildings, and make and furnish rooms of their own in the guesthouse. It is for one player: the other guests are bots.

## Getting started

You need an LTS version of [Node.js](https://nodejs.org): 22.13 or newer.

```sh
npm install
npm run dev
```

| Command              | What it does                                           |
| -------------------- | ------------------------------------------------------ |
| `npm run dev`        | Starts the game in your browser and reloads on changes |
| `npm test`           | Runs the tests once                                    |
| `npm run test:watch` | Runs the tests again on every change                   |
| `npm run format`     | Fixes lint problems and formatting                     |
| `npm run check`      | Checks types, lint rules, formatting and tests         |
| `npm run build`      | Builds the game into `dist`                            |
| `npm run preview`    | Shows the result of the last build                     |

The time of day in the game is the local time. To see another one while developing, or to find out what something is called in the code, use these in the console of the browser:

| Command              | What it does                                             |
| -------------------- | -------------------------------------------------------- |
| `debug.setHour(21)`  | Stops the clock at this hour                             |
| `debug.pauseTime()`  | Stops the clock at the current time                      |
| `debug.resumeTime()` | Makes the clock follow the local time again              |
| `debug.showIds()`    | Shows the id of what you point at while you hold Control |
| `debug.hideIds()`    | Stops showing ids                                        |
| `debug.edit()`       | Opens the editor of the public rooms, like F2            |

## Editing the public rooms

Press F2 while `npm run dev` runs. The editor has a tool for furniture, where the guests start, the ground (also water), how high it is, steps, and the door. The number keys pick a tool.

- Drag with the right mouse button or use the arrow keys to look around, and the wheel to zoom.
- The floor can only get lower towards the front, so raising a spot also raises what is behind it, and lowering it lowers what is in front. Everything that is going to change lights up before you let go.
- Paint right next to a place to make it larger, or paint its edge with Nothing to make it smaller.
- The list of problems shows what doesn't fit any more, and everywhere that nobody can get to. You can save anyway, but the tests fail until it's empty.
- Save writes all changed rooms to their JSON files in `src/world/places/`. Until then, changes are only in that tab of the browser.

A new public room needs a JSON file there, its id in `src/world/places.ts`, and a room in `src/world/state.ts` and `src/world/publicRooms.ts`.

## Where everything is

| Folder or file     | Contents                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`       | The page, with all panels and buttons                                                                                               |
| `src/main.ts`      | Starts the game and runs every frame                                                                                                |
| `src/world/`       | The grounds, rooms and their shapes, doors, teleporters, characters, pathfinding and bots. `state.ts` holds everything that changes |
| `src/play/`        | Everything that earns coins, listed in `activityList.ts`. The jobs are in `jobs/`                                                   |
| `src/quests/`      | Small stories that take the player through the club, listed in `questList.ts`                                                       |
| `src/treasure/`    | Digging, and the treasure maps that the game makes up                                                                               |
| `src/furniture/`   | The furniture catalogue, with a file for each item in `items/`. Shapes become cached sprites                                        |
| `src/avatar/`      | Avatars, animals, the vacuum and what avatars carry                                                                                 |
| `src/clothing/`    | Everything that avatars can wear, with a file for each slot                                                                         |
| `src/wires/`       | The wires between pieces of furniture, and the sparks that go along them                                                            |
| `src/magic/`       | The spells of the wand, the shapes that cast them, and what they do to furniture                                                    |
| `src/drawing/`     | Colours, pixel shapes, and the renderer that turns solid shapes into sprites                                                        |
| `src/rendering/`   | Draws the room: background, wall items, depth-sorted items and lighting                                                             |
| `src/chat/`        | The approved phrases, the search that suggests them, the chat box and speech bubbles                                                |
| `src/ui/`          | Mouse and keyboard, build mode, the panels and the status bar                                                                       |
| `src/debug.ts`     | Commands for developers, which aren't in the built game                                                                             |
| `src/editor/`      | The editor of the public rooms, which isn't in the built game either. `tools/placeFiles.js` saves the files                         |
| `src/brand/`       | The logo, the icon for the tab of the browser, and the tiles of the start screen                                                    |
| `src/themes.ts`    | Everything that parents can leave out. `src/themeChoices.ts` keeps what they chose                                                  |
| `src/songParts.ts` | The drums, basses, chords and tunes that players make a song out of                                                                 |
| `src/sound.ts`     | Sound effects and the jukebox song                                                                                                  |
| `src/unlocks.ts`   | The player's coins, and the furniture and clothing that they unlock                                                                 |
| `src/save.ts`      | Saves the player's own rooms, look and coins in the browser                                                                         |

The website around the game is in `site/`, and is at `/site/` while `npm run dev` runs. Its people and icons come from the code of the game. The pictures of places in `site/pictures/` are taken from the running game, without the menus, so take them again when a place looks different.

Tests are next to the file they test, as `*.test.ts`.

Read [CONVENTIONS.md](CONVENTIONS.md) for the code style and the rules on player safety and fair play.

## Not built yet

- The game and website online, for free on GitHub Pages. The website still needs an address to write to, and search engines can't find it until its `noindex` is removed.
- More for parents, in their window: how long a child can play, and what they did in the club. All of it stays on the device.
- Translations into a few common languages, including Dutch.
- A desktop version with Electron, for parents who don't want to open a browser for it.
