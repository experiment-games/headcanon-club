# Headcanon Club

An isometric social game in pixel art, in the style of classic hotel chat games. Players walk around the grounds of a holiday club, meet and play in its buildings, and make and furnish rooms of their own in the guesthouse. It is a singleplayer prototype: the other guests are bots.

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

## Where everything is

| Folder or file   | Contents                                                                                                                            |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`     | The page, with all panels and buttons                                                                                               |
| `src/main.ts`    | Starts the game and runs every frame                                                                                                |
| `src/world/`     | The grounds, rooms and their shapes, doors, teleporters, characters, pathfinding and bots. `state.ts` holds everything that changes |
| `src/play/`      | Everything that earns coins, listed in `activityList.ts`. The jobs are in `jobs/`                                                   |
| `src/quests/`    | Small stories that take the player through the club, listed in `questList.ts`                                                       |
| `src/treasure/`  | Digging, and the treasure maps that the game makes up                                                                               |
| `src/furniture/` | The furniture catalogue, with a file for each item in `items/`. Shapes become cached sprites                                        |
| `src/avatar/`    | Avatars, animals, the vacuum and what avatars carry                                                                                 |
| `src/clothing/`  | Everything that avatars can wear, with a file for each slot                                                                         |
| `src/magic/`     | The spells of the wand, the shapes that cast them, and what they do to furniture                                                    |
| `src/drawing/`   | Colours, pixel shapes, and the renderer that turns solid shapes into sprites                                                        |
| `src/rendering/` | Draws the room: background, wall items, depth-sorted items and lighting                                                             |
| `src/chat/`      | The approved phrases, the search that suggests them, the chat box and speech bubbles                                                |
| `src/ui/`        | Mouse and keyboard, build mode, the panels and the status bar                                                                       |
| `src/debug.ts`   | Commands for developers, which aren't in the built game                                                                             |
| `src/brand/`     | The logo, and the icon for the tab of the browser                                                                                   |
| `src/sound.ts`   | Sound effects and the jukebox song                                                                                                  |
| `src/unlocks.ts` | The player's coins, and the furniture and clothing that they unlock                                                                 |
| `src/save.ts`    | Saves the player's own rooms, look and coins in the browser                                                                         |

The website around the game is in `site/`, and is at `/site/` while `npm run dev` runs. Its people, icons and chat come from the code of the game. The pictures of places in `site/pictures/` are taken from the running game, without the menus, so take them again when a place looks different.

Tests are next to the file they test, as `*.test.ts`.

Read [CONVENTIONS.md](CONVENTIONS.md) for the code style and the rules on player safety and fair business.

## Not built yet

Multiplayer, accounts, and running a business.

The website describes multiplayer, paying for it, parental controls and clubs for schools as if they exist. It is a mockup: its prices, promises and email address are examples. Don't publish it before they are true.
