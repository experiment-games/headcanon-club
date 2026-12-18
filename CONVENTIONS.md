# Conventions

## Code style

Readable beats compact.

- Use clear, complete names for variables, functions, types and files. Avoid abbreviations.
- Never use single-letter names, except common ones: `i` and `j` for indexes, and `x`, `y` and `z` for coordinates.
- Put an empty line after every code block, and before `return` and control statements.
- Always use braces, also for a body of one line.
- Prefer several small functions with a clear name over one long function with comments.
- Write comments for what the code can't say, such as why something is done.

`npm run format` applies the empty lines, braces and formatting. `npm run check` also reports names that are too short.

## Player safety

Assume that any player could be any age. Don't rely on age checks: the game has to be safe when nobody knows who is a child.

- Players can only say approved phrases. Typed text is a local search and never reaches anyone else.
- `playerSay` takes a phrase id, never text. A future server should only accept known ids.
- No free text that others could see: no typed names, room names, business names or descriptions. A player's rooms are numbered instead.
- No private messages, and no links or images from players.

### Adding phrases

Phrases are in `src/chat/phrases.ts`. Ids are permanent, so don't rename or reuse them.

- Don't add phrases about age, location, school, being alone, feeling sad, secrets, bodies, contact details or other apps. Sadness is on this list because it shows who is vulnerable.
- Don't use digits or single letters. They can be used to spell out contact details.
- No match is better than a misleading match. Put risky search words in `src/chat/searchWords.ts`.
- Add a test to `src/chat/suggest.test.ts` for every search that should never find anything.

## Fair business

The game only has to cover its costs. It must never push players to spend money or to gain wealth.

- No purchases, trading, gifts, loot boxes, rarity, limited offers, daily rewards, streaks or rankings.
- All clothing is free, and so is all furniture without an `unlockPrice`. Never put a price on something that was free, or on anything that others see on an avatar.

### Coins

Coins give players something to save up for. They must never become a way to pressure someone, or to show off.

- Players earn one coin per customer. Coins can't be bought, given away, lost or exchanged.
- Coins unlock an item forever, after which it can be placed as often as a player likes. There are no copies to own, so there is nothing to trade.
- Only the player sees their own coins. Never show them to others, also not as a level or a badge.
- Keep prices low. The first item takes a few minutes at most, and it has to be possible to unlock everything.
- Everything that can be unlocked is always available, for the same price.

### Jobs

Jobs let players try out different work, without anything to lose.

- Customers are bots. They wait as long as needed, and a player can stop at any time.
- No timers, stock or other things to manage. It gets busier only because the player serves more customers.
- Add a job to `src/jobs/jobList.ts`. Other code in `src/jobs/` has to work for every job, so extend `JobDefinition` when a job needs something special.
- Workstations are furniture. In a player's own room, missing ones are added when the job starts. The lobby needs all of them in `src/world/room.ts`.

## Menus

Players may not read well yet.

- Ask for one decision per screen.
- Show amounts and effects with icons. Use words for names and buttons, and at most one short sentence.
- Give icons and buttons a label, for tooltips and screen readers.
- Show what happens in the room itself, not in a panel.

## Rooms

- The lobby is public. Players can visit it and work in it, but never change it.
- Players can only build in rooms of their own. Check `isOwnRoom()` before anything that changes a room.
- Room shapes are in `src/world/roomShapes.ts`. Only leave out floor at the back or the front of a room, because other walls would hide the floor behind them.

## Room and drawing

- A tile is 32 by 16 pixels. The canvas is drawn at low resolution and scaled up by a whole number, `view.scale`.
- From room to screen: `screenX = originX + (x - y) * 16` and `screenY = originY + (x + y) * 8 - z`. The camera looks from +x +y.
- Furniture `rotation` is 0-3, in steps of 90 degrees. Character `facing` is 0-7, in steps of 45 degrees. Someone seated gets `facing = rotation * 2`.
- A room can have several left walls, along the y axis, and right walls, along the x axis. Items on them have rotation 0 on a left wall and 1 on a right wall. They are drawn before everything in the room.
- Things are drawn in order of `x + y`. Furniture that covers several tiles has a sprite for each tile, because a single sprite can't be both behind and in front of someone.
- On the same tile, small offsets put avatars after furniture, and the front of a seat after avatars. The lower legs of someone who faces away from the camera go before the seat.
