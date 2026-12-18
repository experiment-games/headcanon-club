# Lofty pixel lobby

An isometric social game in pixel art, in the style of classic hotel chat games. Players meet in a public lobby, and make and furnish rooms of their own. It is a singleplayer prototype: the other guests are bots.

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

## Where everything is

| Folder or file   | Contents                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| `index.html`     | The page, with all panels and buttons                                                                  |
| `src/main.ts`    | Starts the game and runs every frame                                                                   |
| `src/world/`     | The rooms and their shapes, characters, pathfinding and bots. `state.ts` holds everything that changes |
| `src/jobs/`      | Jobs that the player can do, listed in `jobList.ts`. The rest works for all of them                    |
| `src/furniture/` | The furniture catalogue. Each item is built from isometric shapes, which become cached sprites         |
| `src/avatar/`    | Avatars and the vacuum, built from boxes for every facing                                              |
| `src/drawing/`   | Colours and basic pixel shapes                                                                         |
| `src/rendering/` | Draws the room: background, wall items, depth-sorted items and lighting                                |
| `src/chat/`      | The approved phrases, the search that suggests them, the chat box and speech bubbles                   |
| `src/ui/`        | Mouse and keyboard, build mode, rooms, wardrobe and the status bar                                     |
| `src/sound.ts`   | Sound effects and the jukebox song                                                                     |
| `src/unlocks.ts` | The player's coins, and the furniture that they unlock                                                 |
| `src/save.ts`    | Saves the player's own rooms, look and coins in the browser                                            |

Tests are next to the file they test, as `*.test.ts`.

Read [CONVENTIONS.md](CONVENTIONS.md) for the code style and the rules on player safety and fair business.

## Not built yet

Multiplayer, accounts, and running a business.
