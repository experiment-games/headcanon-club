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
- Nothing may flash quickly, also not when a player touches it over and over, because that can make people ill.

### Playing with others

The game is for one player. These rules are for when others can join, and nothing may be built that makes them impossible.

What parents do:

- Assume that parents change nothing. The game has to be safe and fun like that, because what is too much work makes them choose whatever ends it.
- Whatever a parent has to do is a single step, such as sending a link. Everything else is optional, and waits under "More choices".
- From the start, children can talk to everyone in public rooms, because everyone can only use approved phrases. So the limit on repeated phrases, not seeing someone any more and reports have to work before anyone else can join.

Who can visit:

- A room only opens for approved friends of its owner, also if the owner can talk to everyone. Strangers never come in, also not if a parent would allow it, because that parent can't judge who walks in.
- Friends of the same owner can be in that room together, without being approved for each other. They can say the same to each other in public rooms. That doesn't make them friends: they can't visit each other.
- Visitors are only there while the owner is, so that two children who only know the same friend are never alone in a room. When the owner leaves, everyone goes back outside.
- Tell parents that their child can meet friends of friends in the room of a friend.
- Friends who met in the game can play together in public rooms.
- Never hide visitors from each other because they aren't friends, because the owner would seem to talk to nobody.
- When a friendship ends, so does a visit that is going on.

Who someone is:

- A name never tells who someone is. Others can have the same one and look the same, and even a name that nobody else has doesn't say whose child it is. So parents never approve a name, and a child that someone met in the game never shows up for approval.
- One parent sends a link to another outside the game, and the other says yes. A link is for one child, works once and only for a few days. So a friend is whoever the parent sent it to.
- The parent who sent the link hears who accepted it, and can remove them right away. Someone else can use a link that was passed on, which is only acceptable because friends can't say more than anyone else.
- What a parent calls a friend, such as "Emma from school", stays on their own device. It is the real name of someone else's child, so the server never gets it.
- In the game, friends have a sign next to their name that only the player sees. It follows the account, so nobody can pretend to be a friend by copying a name and a look.
- Wherever a player is picked or listed, such as in a report, show the look next to the name, and use the account.

In a room:

- Nobody can build while there are visitors, so that moving furniture never becomes a way to talk. The owner has a friendly way to end a visit, and phrases about building together don't fit with this.
- Furniture can form letters and symbols, and no software finds all of them. Never rely on it, and never tell parents that it does. If reports show a need, score a room for letters, digits and known symbols, together with the rooms that its teleporters lead to. Look for any longer text, because a name or a number isn't on a list of bad words. The score is about the room and never about the child, who often only writes their own name.
- Codes that players agreed on somewhere else, such as blinking lamps, can't be stopped.

Names, phrases and reports:

- A name is chosen once. Only someone who is being pestered can get another one. Several players can have the same name, so friends, reports and who someone doesn't want to see belong to the account.
- There is a limit to how often someone can repeat a phrase, because that is a way to pester others.
- Everyone can report a player or a room, and stops seeing it right away. A report keeps what the reporter saw.
- Software, also AI, can only sort reports and protect for the time being, by hiding a room or pausing visits. It never bans or accuses anyone. What it isn't sure about stays hidden until a person has looked, and a person decides about every report. What could be real danger goes to a person right away.
- The website promises that no AI judges children or gets what we know about them. Don't use AI for reports unless that page says so first.
- The server only accepts known ids and valid values, also for skin, hair and the state of furniture. It never trusts a saved game.

### Adding phrases

Phrases are in `src/chat/phrases.ts`. Ids are permanent, so don't rename or reuse them.

- Don't add phrases about age, location, school, being alone, feeling sad, secrets, bodies, contact details or other apps. Sadness is on this list because it shows who is vulnerable.
- Don't use digits or single letters. They can be used to spell out contact details.
- No match is better than a misleading match. Put risky search words in `src/chat/searchWords.ts`.
- Add a test to `src/chat/suggest.test.ts` for every search that should never find anything.
- A parrot says what the player said again, but only as a whole phrase, because a part of one can mean something else. It never repeats the topic `kind`: nobody who asks for space should be made fun of.

### Keeping topics up to date

Players can only talk about what has phrases, so a feature without them is one that nobody can share. Whatever players can do, visit, see or wear together needs phrases, and they are part of the feature itself.

- Cover what players want to say to each other: suggest it, ask how it works, react while it happens, and be kind about how it went. A few good phrases are enough. Give it a topic of its own only if the existing ones don't fit, because a long list of topics is hard to choose from.
- Give phrases `search` words for what else players may call it, such as "foosball" for table football.
- A new feature gives old words a new meaning. Try the searches that it makes possible, also as an insult, a flirt or a lure, such as "race", "pet" and "treat". Block those that find something.
- Invite others only to public rooms, never to a player's own room or to come along without saying where.
- Never mention coins, prices, what is unlocked or personal bests. Others shouldn't know them, and shouldn't be able to ask.
- Phrases about winning and losing are friendly to everyone. Don't add any that could mock someone, also not for the level or the help that they picked.
- Remove phrases about something that is no longer in the game.
- The tests check that the name of every activity and public room finds a phrase. They can't check whether there is enough to say, or anything about clothing and furniture.

### Adding names

Names are in `src/chat/names.ts`. Every first word can be combined with every second word, so a word has to be fine next to all others.

- No real people, such as footballers or other celebrities. They didn't agree to it, players could mock them, and a child could believe that they are talking to the real one.
- No characters that belong to someone, such as superheroes. Characters from old folk tales, myths and books are fine, and so are ordinary words such as "Joker".
- No ordinary first names, because they could be someone's own.
- The rules for phrases count here too. Also leave out words that insult or flirt, skin colours, nationalities, and roles that others would trust or obey, such as a teacher or a moderator.
- Names are in saved games, so don't rename or remove them in production.
- Keep the lists in alphabetical order, so that a name is easy to find.

## Fair business

The game only has to cover its costs. It must never push players to spend money or to gain wealth.

- No purchases, trading, gifts, loot boxes, rarity, limited offers or daily rewards, and nothing that is lost by staying away, such as a streak.
- All furniture without an `unlockPrice` is free, and so is most clothing. Furniture with `foundAt` is free too, and comes from the treasure hunt. In production, never put a price on something that is free.

### Coins

Coins give players something to save up for. They must never become a way to pressure someone, or to show off.

- Players earn one coin per finished task, in every activity. Coins can't be bought, given away, lost or exchanged.
- Tasks take about as long in every activity, so that nobody has to choose one that they like less.
- Coins unlock an item forever, after which it can be placed or worn as often as a player likes. There are no copies to own, so there is nothing to trade.
- Only the player sees their own coins. Never show them to others, also not as a level or a badge.
- Keep the price of each item low. The first one takes a few minutes at most, and it has to be possible to unlock everything.
- There is no limit to what everything costs together, so that who plays a lot still has something to save up for.
- Most furniture is free, with enough of every kind for a complete room. What costs coins is an extra, such as a fish tank. Workstations and whatever gives a thing, such as the wand rack, are always free.
- Everything that can be unlocked is always available, for the same price.

### Clothing

Others see what someone wears, so clothing must never show who has more coins or is better at something. Nobody should be laughed at for wearing what they started with.

- At least half of the clothing in every slot is free. Someone who never unlocks anything can look as complete and as different from others as anyone else.
- What costs coins is playful, such as a dinosaur hoodie. It never looks richer or more important than what is free. All of it has the same low price, `GARMENT_PRICE`.
- Body shapes, skin, hair and colours are always free. All clothing comes in the same colours.
- Never show others what something costs, or that it had to be unlocked. Guests wear free and unlockable clothing alike.
- Some free clothing hangs on a stand somewhere in the club, such as the robes in the crooked tower (`foundAt: 'stand'`). Everyone can walk up to it at any time and wear it from then on.
- Clothing that players collect by playing can look as cool as we can make it, also with gold or jewels. Everyone can get all of it, at every level, without coins, luck or a deadline. It never shows a rank, a score or which level someone played, so no medals. Guests wear it too.
- Pirate clothing is collected with the treasure hunt (`foundAt: 'treasure'`).
- Other clothing is collected with an activity (`foundAt: 'activity'` and its id in `collectedWith`). The player picks what to go for below the levels, and every `TASKS_PER_GARMENT` finished tasks earn it. See `src/play/collection.ts`.
- The clothing that everyone starts with has to look good too, with enough choice in every slot.

### Activities

The Play menu has everything that earns coins: work, sport, games and helping. Players try things out there, without anything to lose.

- Helping never has a time limit. Plants and animals wait as long as needed. Work, sport and games can be against the clock, because the player chooses those and their level. A player can stop anything at any time.
- No stock or other things to manage. It gets busier only because the player does more.
- Never comment on someone's body or fitness.
- Helping never makes anyone feel guilty. Nothing wilts, gets sad or suffers while the player is away. No real charities, and never ask for donations.
- Add an activity to `src/play/activityList.ts`, and a job to `src/play/jobs/jobList.ts`. Looking after animals that ask for something is made with `createCare`. Other code has to work for every activity, so extend `Activity` when one needs something special.
- What is too small to play in the room gets a close-up that covers it, with `getCloseUp`. It opens once the player is there, and leaves the chat and the Stop button free. It starts when the player wants to: `isWaiting` shows a start button until then, because otherwise it looks as if nothing works.
- On a phone, a close-up fills the screen. Its `focus` is what someone needs to see to play, and gets as large as possible. Draw the surroundings for the whole `view`, which can be much higher or wider than the picture. Keep the rules the same on every screen, so that a level is never harder on a phone.
- A small screen shows only a part of the room. Markers of what is elsewhere wait at the edge. Use `listSights` for anything else that someone has to see to play, such as the hoop or the track ahead.
- A finger can be anywhere on the screen, and only tells how far to move. Otherwise a hand would cover the game. Only where nothing moves can it pick what it touches, with `picksWhatIsTouched`.
- Never make someone turn their phone, only offer it, with `isBestSideways`. Some can't turn it, for example because it is in a holder.
- Call `completeTask()` for every finished task, and nothing else that gives coins. Only a step of a quest gives one as well. Work, sport and games also call `countMistake()` for everything that goes wrong.
- The home of an activity needs all furniture for it, in its file in `src/world/places/`. Jobs can also be done in a player's own room, where missing workstations are added. So can a game for one player, on a machine that is already there.

### Work

- Customers wait as long as needed at the easiest level, so that everyone can work at their own pace. At the others, they leave when their patience runs out.
- A bar shows how much patience someone has left, and they all have the same. Nobody leaves without a warning.
- A job with `hidesOrders` has the player remember what someone wants at the harder levels. They can always ask again, and with help they never have to.
- Customers who leave are never angry or sad, and don't say anything about the player. Someone else comes in right away.
- The rules for levels, help and personal bests under "Sport and games" count for work too.

### Quests

A quest is a small story in a few steps, in `src/quests/questList.ts`. A guest asks for help, and the steps take the player through the club.

- A step is something that the game notices by itself, and that anyone can do alone, for free and in their own time. Never ask for something that costs coins, or for another player.
- No deadlines, no daily quests, and no rewards that can't be had in another way. Each step earns the usual coin, once.
- The story is only for the player. Never show others which quests someone did.
- Players can always go straight to the next step, and nothing about a quest stays on the screen.
- The Play menu only has quests with something left to do. Those that are done are in Your stories, behind the button next to the heading.
- The end of a quest is a small party, so that nobody misses it.
- What a quest does to a room, such as a stray spell, is only there for that player.

### Treasure

Treasure maps are made up by the game in `src/treasure/treasureMap.ts`, from what really stands in a place. Nobody has to draw them. Each can be of any public place outside, and finding out which one is a part of the game. So the hunt goes on when the player travels.

- A map always leads to a spot where anyone can go, dig and be seen, and never fits two spots, also not in different places. Give every place outside a few things that stand nowhere else, because players recognise it by those.
- Easy maps have the icon of their place, and so do all maps with help.
- Treasure is never a gamble. The map shows what is buried, and everyone finds the same furniture in the same order. Nothing is random, rare or found twice.
- Nobody can bury anything for someone else, because that could be a gift or a message.
- Holes close by themselves, and what someone digs up without a map is only a joke.
- Pirates are friendly: no swords, guns, rum or skulls.

### Sport and games

Losing a game is a safe way to learn to deal with disappointment, and only a challenge that stays the same shows a player that they got better. So these can be hard, as long as that is the choice of the player and losing costs nothing.

- The player picks a level before the start, from `src/play/level.ts`. It never gets easier or harder without them knowing, also not to be kind. Steps that always get harder in the same way, such as longer dances, are part of a level.
- Every level can be won, and every level earns the same. Nobody should have to play at a level that they like less.
- After a few mistakes in a row, the player is offered help. They can ignore it, and turn it off again. Show what it does where that is possible, such as with a larger target. Never call it easy, or say that someone needs it.
- It can be a competition in which only the winner earns a coin. In a longer one, every goal is a task instead. Losing never takes away coins or anything else that the player has, and they can try again right away.
- The personal best is the most tasks in a row without a mistake, at each level. Only the player sees it. It goes on after a break, so that nobody has to keep playing, and what happens with help doesn't count for it.
- The places in a game can be shown to everyone who plays it, until the next one. No rankings that last longer or go beyond one game, because children compare themselves with others and those at the bottom lose heart. A goal that players reach together is fine, if it never shows who did how much.

## Furniture

Every item has its own file in `src/furniture/items/`, which is all it takes to add one: the catalogue finds it there. Items are TypeScript and not JSON, because they draw themselves and can have logic.

- The name of the file is the id of the item. Ids are in saved games, so don't rename them.
- End the file with `satisfies SolidDefinition`, `FlatDefinition` or `WallDefinition`. Their options are in `src/furniture/definition.ts`. Only with that does the type checker look at the item.
- Boxes go from a corner (x, y, z) to a corner (x, y, z). Here x and y are in tiles, and z is in pixels. Items look towards +x.
- See "Models" for how to make an item look like the others.
- Give an item `searchWords` for other names that players may look for, such as "couch" for a sofa.
- Categories are in `src/furniture/categories.ts`. Each needs a free item for its picture.
- Items in the category `scenery` are only for public rooms: buildings, gates, trees and anything else that players shouldn't have. They are never in the catalogue or the shop, and are removed from a player's own room when it is loaded. A future server should refuse them too.
- A solid item that is taller than others needs a `height`. Only scenery should, because the walls of a room are 76 pixels high.

### Models

Furniture, avatars and what they carry are made of the shapes in `src/drawing/solids.ts`. The renderer adds the outline, the lines between shapes, the light edges and the shadows.

- Call `startShape()` before every part that should have a line around it, such as each cushion. Parts that belong together, such as a cake and its icing, go in one shape.
- Give soft or finished edges a small `chamfer` and `bevel`, of 0.02 to 0.05 tiles.
- Use `addMark` for details of a few pixels, such as eyes and buttons. A small box would be 1 pixel wide from one side and 2 from another.
- Use `isGlowing` for what gives off light, such as a screen or a flame. Glass that glows is a beam of light, without an outline.
- Snow falls by itself on what faces up and has nothing above it. Use `catchesSnow` for something steep that holds snow, such as the branches of a pine, and `shakeOffSnow` for an animal. Use `hasSnow` in `getVariant` if an item has to be different in winter, such as a fountain that freezes.
- Give `startShape()` the side that a part is on, such as `left`, if people can be in the item. It is then drawn in front of them or behind them.
- Look at an item from all four sides, and at a seat or a teleporter with someone in it.

### Logic

- An item with an `interaction` does something when a player clicks it. Use `isAvailable` if it only works some of the time.
- Keep what changes in `furniture.state`, a number that is saved, and set `stateCount`. It can't be text, because players could use that to send messages.
- Logic belongs in the file of the item. Other code has to work for every item, so extend `definition.ts` instead of checking for an id.
- Don't import from `src/world/` in an item, because that depends on the catalogue. Use the context that the logic receives, and extend it when an item needs more.

## Magic

Players draw the shape of a spell with the wand, over a piece of furniture. Everything for it is in `src/magic/`, and the spells are in `spells.ts`.

- Only the id of a spell may ever reach others, like with phrases. What someone drew stays on their own screen, or players could draw words and pictures for each other.
- Spells go to things, never to another player. Nobody should have something done to them, also not as a joke. To do magic together, players step into a place for it by themselves.
- No spell hides someone, makes them smaller, or takes them somewhere that others can't see.
- Magic never comes from something that a character drinks, eats or breathes in.
- A spell only changes how a piece looks, and wears off. Never change the place or the state of the furniture, because nobody can change a public room. Don't save it.
- Spells are free and the same for everyone. The wand never shows what someone has done or unlocked.
- A spell works on every piece that stands on the floor, without code in the item. Only buildings, gates and teleporters stay as they are, because it feels wrong if a player can lift a whole house.
- Change only gives a piece another look, for which `src/magic/change.ts` has the rules. It's never something that costs coins, because that would be an advertisement. Something with a person on it always looks like a seat.
- Shapes have to be so different that a small child never gets the wrong one. A wave goes sideways, a bolt goes down, and a spiral goes around more often than a circle. Nothing depends on how neat they are. Use plain shapes, no letters, runes or symbols.
- Who can't draw picks the spell first, and then the piece. Every spell needs both ways.
- A game that is played with the wand uses `drawShape`. It never matters where the player draws, and a wrong shape is not a mistake. Extra help has a button for every shape, for who can't draw them.

### The wand shop

- All wands do the same, so none is better or rarer. Customers choose what they like the look of, and a wand never chooses them.

### The cauldron

- The cauldron casts its spell by itself. Nobody drinks, eats or breathes in anything.
- It only reaches who stands in the circle. Everyone can see how far that goes, steps in and out by themselves, and can turn back at any time.
- Ingredients are in `src/magic/ingredients.ts`, and each does one thing that works together with all others.
- Someone who looks like an animal is still a person: their name and hat stay, and nobody can pet them.

### Brooms

- Brooms are free, and work in every place outside. Flying is for fun and for the view, so nothing can only be reached or done from a broom.
- Whoever comes down always gets somewhere that they can walk away from. `land` and `landNow` take care of that.

## The night city

The city is on the roof of a tower, with the rest of the city far below. `road` and `pavement` are the kinds of ground for that. The railing around them comes by itself, and so does the bridge on which a road goes on where it reaches the edge.

The city is for everyone, so there is nothing in it that only suits one age: no nightclubs, no graffiti, and nobody is ever told that it is for older players.

- It is always evening there, and it never snows, so that the lights and the puddles always look the same.
- Nothing that glows may flash quickly, because that can make people ill.
- Skates are free, go under every kind of shoe, and work in every place outside. Like a broom, they are only for fun: nothing can only be reached with them. An item with `isRail` can be slid along.
- A case in the detective agency is always about a surprise, and never about anything that is really stolen. Only guests are suspects, never players. A clue is about clothing or hair colour, never about someone's body or skin.
- At the hardest level one clue is wrong, and the board shows that there is one.
- The rooms in the city are high up too. A `cityWindow` shows that, and furniture with neon or steel fits better than wood and wallpaper.
- A song that changes while it plays waits for the next bar, see `src/songSwitch.ts`. All parts follow the same chords, so they always fit together there.
- A song is made of ready-made parts in `src/songParts.ts`, and is only a few numbers. Players can't enter notes or words, because those could be a message.

## Wires

With the spool of wire, players connect things, so that one sets off another. Everything for it is in `src/wires/`.

- There is only one kind of signal: a spark. It does what a hand does, so whatever it reaches does what it also does when someone touches it, and then the spark goes on along the next wires. Anything with an `interaction` or with seats can have a wire, without code for it in the item.
- Every part that a machine needs is free, or a machine would show who has more coins. Only what a machine sets off can cost coins or have to be found, such as the toy train or the confetti cannon.
- Wires are only drawn while the player holds the spool, because they would be in the way otherwise.
- In a public room, only the player has their wires, and those are gone once they leave. The machines that are always there have their wires in the file of the room.
- Nothing may flash quickly, however many sparks arrive. A piece rests after each one, see `REST_SECONDS`, and what gives light also rests after a touch. Only give an item `isQuick` if nothing about it changes colour or gives light.
- A spark takes time, can't go on forever, and there is a limit to how many there are in a room. So a circle of wires never harms anyone's computer.
- A spark takes a beat of the music for four tiles, so that players can make a rhythm out of distances.
- What a part does is in `onSpark`, in the file of the item. A touch sets such a part, and sends no spark.
- A row of lamps could show letters. See "Playing with others" for who can see them.

## The inventors' yard

It is always late in the afternoon there, with golden light, and everything is made of brass, copper and bright paint. Nothing is ever dangerous, dirty or sad: what is broken is waiting for a good idea.

- The way in is a crane that lifts the player over the fence. An item with `liftSteps` does that.
- The odd machine uses the same parts as players do at home, and they do exactly the same. It teaches how to build a machine, so change both together.
- The little robots are cousins of Dusty. They never break down or switch off while the player is away, they only nap.
- All robots are for company. None is a weapon, a soldier or a guard.

## Body shapes

Everyone should be able to pick a body that they feel good about. The shapes are in `src/avatar/bodyShapes.ts`.

- Shapes have a number and no other name, not in the menus and not in the code. Nobody has to choose a gender or a weight.
- Every shape is free, moves the same, and can wear and do everything. Guests have all of them.
- All are equally tall, with the same head. A small avatar would look like a child, and nothing may show who is one.
- All are healthy, and none is sexualised or a joke. Shapes differ in their shoulders, waist, hips and legs, and have no bust.

## Clothing

Every slot has its own file in `src/clothing/`, such as `hats.ts`, with everything that can be worn there. Adding something to it is all it takes: the menus find it there.

- The key is the id. Ids are in saved games, so don't rename them. Furniture and clothing can't have the same id.
- Everything is for everyone. Don't sort or name clothing by gender or age, and make it fit every body shape, hair style and skin.
- Nothing revealing, such as swimwear or bare bellies.
- No text, brands, flags or symbols of a religion, party or sports club. No uniforms of people that others would trust or obey, such as the police, and no characters that belong to someone.
- Use the measurements that a garment receives, such as `front` and `hipWidth`, so that it fits every body shape.
- Use `firstTrim` for clothing with edges that get a colour of their own. Players can pick any two colours, so that no pair of them ever stands for a team or a house.
- Use `drapeCloth` for cloth that hangs around both legs, such as a skirt. It moves along with the legs, so that they never stick through it.
- Look at it on every body shape and from all sides, while walking and running, and on a seat. A hat needs a `hairLimit` if hair would stick through it.
- With the highest hat on, an avatar can be at most 50 pixels high, because its sprite has a fixed size.

## Menus

Players may not read well yet.

- Ask for one decision per screen.
- Show amounts and effects with icons. Use words only for names and buttons, never to explain how something works. If a menu needs an explanation, improve the menu.
- The screen only shows what a player can use right now. Don't give a feature a button that is always there.
- What players can use in many places, such as a wand, goes in `src/things.ts`. They pick it up somewhere, and then find it at the top of You, because they need it more often than anything else there. They hold one thing at a time, and only that has controls, in `#handBar`.
- What ends something that was done to a player, such as a spell, is always on the screen.
- Give icons and buttons a label, for tooltips and screen readers.
- Show what happens in the room itself, not in a panel.
- A finger can't point at something without touching it. What follows the mouse has to be visible without one too, and a finger drags it from where it is.
- If something is too long for a panel, only that list scrolls. What finds or filters it stays in place.
- Opening a panel never moves or resizes the room. A room that fits on the screen stays clear of the place where the panel opens, and in a larger one the player does.

## Text for players

Everything that players read or hear is part of the world, also hints, labels and what bots say. Write it as a friend would say it to a child of eight.

- Say what happens in the world, not how the controls or the game work: "have a look around", not "click any tile to walk". Some players use a mouse, and others a finger or keys.
- Never use words that only a developer or a manual would, such as tile, item, mode, marker, rotate, randomise, panel or button. Say spot, thing, turn or surprise me, or name the thing itself.
- Only explain what players can't see or find out by trying, such as when to throw a ball, in at most four words. Never explain what icons, markers or arrows show already.
- Keys are only for who has a keyboard, so they go in a tooltip, such as "Turn (R)".
- Bots don't give instructions: they invite, such as "all the doors are open".
- `src/playerText.test.ts` finds the most common of these words, and text that is too long. Add a word there when another one slips through, and add new places with text to it.

## Places

The grounds of a holiday club connect everything. Everyone is welcome there, so nothing is only for members or more exclusive than something else.

- Every public room has a building or gate outside, on the grounds or in an area behind one of their gates, such as the castle. Its door leads back to there. A room where it is always the same time of day has a `fixedHour`. The player's own rooms are all in the guesthouse.
- A theme such as magic gets an area of its own, with a gate on the grounds and several buildings to go into. High walls stand at the back of it and low ones at the front, so that they never hide anyone. The pirate cove is an island, so its gate is the rowing boat at the pier.
- The Map and the Play menu go everywhere right away. Never make walking the only way to get somewhere.
- The Map shows the place outside where the player is, or the one around the building that they are in. Its list has every place, wherever they are.
- The Map keeps the guesthouse, where players make rooms, apart from the places that everyone shares.
- What a room is for, such as a café, shows from what can be played with its furniture, never from text of a player. An activity tells this with `hasFurnitureFor`.
- Every place for players' rooms is free and as good as any other, so that a room never shows status.
- Nothing on the grounds shows whose room is where, or who is inside. Nobody should be able to follow someone home.
- A room of a player is where a stranger could be alone with a child. So only approved friends can ever visit, see "Playing with others".

### Winter

From December to February, snow covers everything outside. See `src/world/season.ts`. Only where a shape has `isAlwaysSummer`, such as the pirate cove, it never snows.

- It is winter for everyone at the same time, wherever they are. Asking for a location would be unsafe, and players in one place should see the same.
- A season only changes how the game looks. Never add anything that can only be earned, unlocked or played in one.
- Every kind of ground has a version with snow, in `src/drawing/snowyGround.ts`. Paths have to stand out from what is next to them.
- What a game needs, such as the lanes of a track or the water to fish in, stays free of snow and ice.

### Time of day

It is as late in the game as it is for the player, on the clock of their own device.

- Never share the time of a player or anything that shows it, such as how dark it is for them. It tells others in which part of the world they are.
- It only changes how the game looks, as a season does. Nothing can only be done at some hour, so that nobody stays up late for it.

### Ways through

Doors, buildings and teleporters all end in `travelTo()`. They only differ in how they find the destination.

- An item with an `entrance` is a building or gate. It leads to the public room that has it as its `building`, and inside that room it leads back out.
- An entrance with a `boardingTile` is a boat or a train. People step into it and out of the same one at the other end, so it stands in both places. The `door` of the place at the other end is the tile in front of it there.
- An item with `isTeleporter` leads to the next one in the same state, which is its colour. Players never have to connect them: a new one completes a pair, or starts the next. They are connected within one public room, and through all rooms of one player.
- Every kind of teleporter has the colours of `src/furniture/teleporterShape.ts`, and shows them from all sides together with their dots, so that any two can be a pair.
- People step into a teleporter and out of it at its front, the side towards +x. Leave that side open, and keep the tile in front of it free in a public room. One that is blocked is skipped, so that nobody gets stuck in it.
- A door always lets the player out, also when furniture is in the way.

## Rooms

- Every public room has a JSON file in `src/world/places/`, with its shape, furniture and where its guests start. What is in it is described in `src/world/places.ts`. Players can visit these rooms and play in them, but never change them.
- Edit the public rooms with the editor (F2 while `npm run dev` runs), and look at its list of problems before saving. Code and tests never use fixed places in a public room, because those can change at any time. They look for a piece of furniture or a kind of ground instead, such as with `findPlace`.
- The editor in `src/editor/` is only for developers, and isn't in the built game. Nothing in the game may depend on it.
- Places outside are public rooms without walls. Each letter of their `tiles` is a kind of ground, see `GROUND_LETTERS`.
- The land around a place outside continues what is at its edge, see `src/world/outskirts.ts`: grass becomes a meadow and then woods, water becomes a lake, and a path that reaches the edge goes on as a lane. Nobody can go there, and a row of stones shows where it starts.
- Walls of glass show the meadow and the woods around the club, so don't hang windows on them.
- Put tall things at the back of a place outside, or in front of something that nobody needs to see. A building hides about five tiles behind it.
- Players can only build in rooms of their own. Check `isOwnRoom()` before anything that changes a room.
- The shapes that players can choose for a room are in `src/world/roomShapes.json`. Only leave out floor at the back or the front of a room, because other walls would hide the floor behind them.
- The floor of a shape can have several heights, with `levels`. It only gets lower towards the front, so along x and along y, because a higher floor would hide who is behind it. That also means that steps always have a wall or a higher floor on their back side.
- People only get from one height to another over steps or a slope, and furniture never stands on those. Every height needs a way down, and the door has to be on level floor. Outside, grass and sand slope, and everything else gets steps.

## Room and drawing

- Everyone and everything is as large on a small screen as on a full HD one, so that it can be seen well. Never make a room smaller to fit it: it is cropped, and the view moves along with the player, see `src/rendering/camera.ts`.
- Keep positions that last longer than a frame in tiles, or from tile 0,0, because the view moves.
- A tile is 32 by 16 pixels. The canvas is drawn at low resolution and scaled up by a whole number, `view.scale`.
- From room to screen: `screenX = originX + (x - y) * 16` and `screenY = originY + (x + y) * 8 - z`. The camera looks from +x +y. For `toScreen`, z is the height above the floor there, and for everything on a wall, the height is from the `base` of that wall.
- Furniture `rotation` is 0-3, in steps of 90 degrees. Character `facing` is 0-7, in steps of 45 degrees. Someone seated gets `facing = rotation * 2`.
- A room can have several left walls, along the y axis, and right walls, along the x axis. Items on them have rotation 0 on a left wall and 1 on a right wall. They are drawn before everything in the room.
- Things are drawn in order of `x + y`. Furniture that covers several tiles has a sprite for each tile, because a single sprite can't be both behind and in front of someone.
- On the same tile, small offsets put avatars after furniture, and the front of a seat after avatars. The lower legs of someone who faces away from the camera go before the seat.

### On the way to another room

The first picture of a room takes long to make, so `src/ui/travelScreen.ts` covers the screen until it is ready. The first time that a player goes somewhere, they see themselves walk to its building.

- Whatever takes long for a new room goes in a `Step` of a few milliseconds, in `listBackgroundSteps` or `listSpriteSteps`. Otherwise the animation stands still.
- The player is in the other room right away, but the game waits until they can see it. Use `afterTrip` for what happens after a delay, such as a guest who says something.
- The game itself starts in the same way, behind the start screen with the logo. That one is only HTML and CSS, so that it is there before the code is. Animate nothing but `transform` and `opacity` in it, because only those go on while the code is busy.
- Only the first visit has a walk, so that nobody has to wait for an animation that they know already.
- Keep what moves over the whole screen calm, without bright flashes. Some people get ill from those.

### Movement

- The poses of avatars are in `src/avatar/posture.ts`, as angles of the limbs. Feet are placed on the floor, and the legs bend to reach them.
- `src/world/animation.ts` makes changes gradual, such as turning, sitting down and getting into a pose. It only changes how a character looks: game rules use the character itself, such as `facing` and `seat`.
- A step to a tile that is further than the next one is a leap, over everything in between.
- Every combination in a `Stance` is a sprite of its own, so keep the number of frames and steps low.

## Website

The pages in `site/` are for parents and for people who work with children, not for children.

- Load nothing from other companies, such as fonts or scripts, in the website or the game. They would see who opens it, and the privacy page says that they don't.
- Never ask children to buy something, or to ask their parents for it. The game has no prices and no links to what costs money.
- Say what can go wrong as clearly as what is safe. Never call the game completely safe, and don't promise results such as better social skills.
- Don't make up reviews, numbers of players or approval by others.
- Parents choose what is possible. They don't get to read what their child said, and the child can always see which rules there are.
- What a parent leaves out is gone for the child, without a lock or a message about what they are missing.
- Greetings, answers and kind phrases can't be turned off, because everyone has to be able to say no and to ask for help.
- What parents can leave out is in `site/themes.ts`. Add every new place there, and the topics about it.
