# Contributing

How to work on the code. Read [DESIGN.md](DESIGN.md) first if a change is something that players notice: it says what the game has to be like. When the answer to a question in its "Fair play" isn't obviously yes, explain in the pull request why it is.

## Commands

- `npm run dev` starts the game, and shows your changes right away. The website for parents is at `/`.
- `npm run check` runs everything that has to pass: types, lint rules, formatting and tests.
- `npm run format` fixes formatting and what else can be fixed by itself.
- `npm run language nl` starts the file of a language, or gives it the same keys as the English one. See "Languages".
- `npm run build` builds the game and the website into `dist`.
- `npm run desktop` builds the game and opens it as a desktop app.
- `npm run desktop:build` makes the file that people download for the system that you are on, in `dist-desktop`.
- `npm run picture -- tools/pictures/welcome.js` takes a picture of a scene, in `screenshots`. See "Pictures".

Everything that is pushed to `main` goes online, once the checks pass. The same checks run on every pull request.

## Code style

Readable beats compact.

- Use clear, complete names for variables, functions, types and files. Avoid abbreviations.
- Prefer several small functions with a clear name over one long function with comments.
- Write comments for what the code can't say, such as why something is done.
- Code that is for every item, activity or piece of clothing never checks for the id of one. Extend its definition instead.

## Tests

The tests get the same random numbers in every run, from [src/testSetup.ts](src/testSetup.ts), so a test fails on every computer or on none. A test that plays the game can still pass only because of the numbers it happens to get, and then fail after an unrelated change. Run a new test like that with other numbers too, such as `TEST_SEED=2 npm test` (in PowerShell: `$env:TEST_SEED = 2; npm test`). When it fails with some of them, fix the game or the test, and not the numbers.

## Tools for developers

These only work with `npm run dev`, and aren't in the built game.

### In the console of the browser

- `debug.setHour(21)` stops the clock at an hour, and `debug.pauseTime()` at the time that it is. `debug.resumeTime()` goes back to the local time.
- `debug.showIds()` shows the id of what the mouse is on while you hold Control, until `debug.hideIds()`.
- `debug.edit()` opens the editor, like F2.

### Pictures

A scene in `tools/pictures/` sets up a moment exactly, and `npm run picture` takes a picture of it. The game starts in a new browser with nothing of yours, with held frames, the same chances every time and a fixed date. So a scene always gives the same picture. The first time, run `npx playwright install chromium`.

- A scene runs the commands of `src/debugScene.ts`, such as `debug.go('castle')`, `debug.put('Poppy', 18, 41, 2)`, `debug.sit('Mika', 'sofa')`, `debug.say(...)` and `debug.step(0.5)`. The options of a scene are at the top of `tools/picture.js`.
- `--run "await debug.go('castle'); debug.step(1)"` takes a picture without a file for it. `--room --trim` takes only the room, with each of its pixels as one pixel, like the pictures of the website.
- `--url http://localhost:5173/` uses the game of `npm run dev`, which is faster.
- After each picture, `debug.check()` says who is out of view or mostly behind something, and what stands between people who are close together. `debug.who()` lists everyone with where they are and what covers them.
- The same commands work in the console of the browser, with `debug.hold()` and `debug.release()` for the frames.

### The editor of the public rooms

Press F2 to change the furniture, guests, ground, heights, steps and door of a public room. The number keys pick a tool.

- Drag with the right mouse button or use the arrow keys to look around, and the wheel to zoom.
- The floor can only get lower towards the front, so raising a spot also raises what is behind it, and lowering it lowers what is in front. Everything that is going to change lights up before you let go.
- Paint right next to a place to make it larger, or paint its edge with Nothing to make it smaller.
- You can save a room with problems in its list, but the tests fail until that is empty.
- Save writes all changed rooms to `src/world/places/`. Until then, changes are only in that tab of the browser.

## Furniture and clothing

A new file in `src/furniture/items/` is all it takes to add furniture, and a new entry in `src/clothing/` to add clothing. The menus find it there. Its name goes in the files of the languages.

- End a furniture file with `satisfies SolidDefinition`, `FlatDefinition` or `WallDefinition`. Only with that does the type checker look at the item.
- Give every part that should have a line around it a `startShape()`, such as each cushion. Parts that belong together, such as a cake and its icing, go in one shape.
- Give soft or finished edges a small `chamfer` and `bevel`, of 0.02 to 0.05 tiles.
- What lies on the floor or hangs on a wall is only drawn again when something about it changes. Put the part that moves or twinkles in `drawMoving`, which runs every frame, and keep that small.
- Use `addMark` for details of a few pixels, such as eyes and buttons. A small box would be 1 pixel wide from one side and 2 from another.
- Look at furniture from all four sides, also with someone in it and in the snow. Look at clothing on every body shape and from all sides, while walking and running, and on a seat.
- With the highest hat on, an avatar can be at most 50 pixels high, because its sprite has a fixed size.

## Saves

- `src/oldSaves/` has what earlier versions saved, and the tests load it. Never change those files to make a test pass.
- `src/oldSaves/savedIds.json` has every id and order that saves need. Add the id of anything new that can be saved, such as furniture, clothing, an activity or a quest, before it goes online. Only then do the tests protect it.

## Languages

Every text for players is in `src/languages/`, with a file for each language. `en.json` is the English one. The others have the same keys, and are named after the code of their language, such as `nl.json`.

- In code, a text is `texts.menus.start`. The type checker knows every key of `en.json`.
- Use `fillIn` for a text with values, and put the whole sentence in the file: `fillIn(texts.menus.unlockFor, { name, price })`.
- In the page of the game, an element has a key of `menus` instead of a text: `data-text`, `data-title`, `data-label` or `data-placeholder`.
- The texts of furniture, clothing, phrases, places and shapes of rooms have the id of the thing as their key.
- When the meaning of an English text changes, change it in the other languages too, because no test can see that. Use another key for another meaning, also if the English word is the same.
- Compare and look things up by id, and never by what is shown.
- Keep the lines of guests in the same order in every language. The English ones tell which lines are about something that a parent left out, and so do the English phrases.
- The names of guests are the same in every language, because the code finds them by name.
- The language is chosen before the rest of the game loads, and the game starts again after a change. So lists can have texts in them.

To add a language, run `npm run language` with its code, and write a translation for every empty text. The game then offers it in the settings. Run it again when `en.json` has other keys: it keeps what is translated, and adds what is missing. The game shows an empty text in English, but the tests fail until there are none.

- `chat` has the words that the search in the chat needs. They are about how children type in that language, so don't translate the English ones one by one. The comments at `ChatWords` in `src/languages/texts.ts` explain them.
- `search` and `searchWords` are other words for the same thing. Write what a child would call it, and not a translation of each word.
- Every first name in `names` goes with every last one, also in grammar. In a language where the adjective comes last, the first names are the animals. See "Names" in DESIGN.md.
- Look at the menus on a phone, because words can be longer than in English. Put a `|` in the name of a thing or place where a long word may go on at the next line, such as `Reparatur|laden`. A hyphen shows up there, but only when it is needed.

The website has its own files in `site/languages/`, for the same languages. `npm run language` fills those in too.

- `index.html` and `parents.html` have keys instead of texts, such as `{{ front.title }}`. A key that starts with `game.` is a text of the game, so that places have the same name in both.
- Every language gets pages of its own out of them, such as `/nl/parents.html`. Link to the English address, and the link leads to the page in the right language by itself.

The editor is only in English.

## Places

- A new public room needs a JSON file in `src/world/places/` and its id in `src/world/places.ts`. The type checker then says what else is missing.
- Code and tests never use fixed spots in a public room, because the editor can change those at any time. They look for a piece of furniture or a kind of ground instead, such as with `findPlace`.
- An activity can make rooms of its own, such as the scrapyard maze. Those are neither public nor the player's own, so never take a room that isn't the player's own for a public one.
- Parents can leave out parts of the club. Use `listOpenRooms`, `listActivities`, `listQuests`, `listPhrases` and `pickBotLine` for what players see, and not the complete lists behind them.
- Put tall things at the back of a place outside, or in front of something that nobody needs to see. A building hides about five tiles behind it.
- Walls of glass show the land around the club, so don't hang windows on them.
- Paths have to stand out from what is next to them, also under snow.

## Drawing

- Sprites of avatars are kept for every combination in a `Stance`, so keep the number of frames and steps low.
- Keep positions that last longer than a frame in tiles, or in pixels from tile 0,0, because the view moves.
- Check `isCalm()` before anything flies over the screen, slides or grows. Some players ask for less movement.
- The game has to run well on an old tablet or a cheap laptop, so do as little as possible in every frame. Keep a picture of what stays the same, such as with `createStillLayer`, and only write to the page when something is different, such as with `setText`.
- Pictures in a menu that scrolls wait until the player can see them, with `drawWhenSeen`.
- Whatever takes long for a new room goes in a `Step` of a few milliseconds, in `listBackgroundSteps` or `listSpriteSteps`. Otherwise the animation on the way there stands still.
- The player is in the other room before they can see it. Use `afterTrip` for what happens after a delay, such as a guest who says something.

## Desktop version

- It shows the same build as the website, so write nothing in the game that is only true in a browser.
- It never goes online, also not to look for a newer version.
- To release one, raise the version in `package.json` and push a tag with the same number, such as `v1.0.0`. GitHub then runs the checks, and refuses a tag with another number. After that, it makes the files for Windows, Mac and Linux, and a draft of a release. Try the files before you publish it.
- The website links to the files of the newest release by their names, so a release needs all three. GitHub skips drafts and pre-releases there, and visitors can only download from a public repository.

## Website

- Take the pictures in `site/pictures/` again when a place looks different. They are from the running game, without the menus. Those of houses only show the house itself.
- `src/brand/logo.svg` has the same pixels as `src/brand/logo.png`, for the header of the website and the README. Change both when the logo changes. Every file with the logo is listed under "Name and logo" in README.md, because those files are not under the AGPL.
- The front page shows every public room, so give a new one a picture and a text there.
- The front page also shows every maze, with a few pictures of it. Give a new one a heading of its own there, below the scrapyard maze.
