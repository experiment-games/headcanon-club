# Instructions for agents

Headcanon Club is a browser game in TypeScript: an isometric pixel graphics holiday club for children from 6 and up, who play on their own among computer characters. Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing code, and [DESIGN.md](DESIGN.md) before designing or changing anything that players notice. [README.md](README.md) only says what the game is and how to start it: it has no plans and no list of files.

## Commands

- `npm run dev` starts the game and reloads on changes.
- `npm run desktop` builds the game and opens it as a desktop app.
- `npm test` runs the tests once.
- `npm run format` fixes lint problems and formatting.
- `npm run check` runs the type checker, linter, formatting check and tests. It must pass before work is done.
- `npm run picture -- <scene>` takes a picture of an exact moment in the game. Use it instead of playing to the moment, and read what `debug.check()` says about the picture. See "Pictures" in CONTRIBUTING.md.

## Working here

- The game is for one player, free and without adverts. Don't add servers, accounts or networking.
- Every text for players is in the files of the languages in `src/languages/`, and never in the code. Read "Languages" in CONTRIBUTING.md before you add or change one. Don't build sentences out of separate parts, because other languages need another order.
- Check every feature against "Safety" and "Fair play" in DESIGN.md, and answer the questions in "Fair play". If a request conflicts with them, say so instead of quietly building it.
- When you add, change or remove something that players can do, visit, see or wear, update the chat phrases in the same change. See "Phrases" in DESIGN.md.
- Write everything that players can read in plain, friendly words, without terms such as "click" or "tile". See "Text for players" in DESIGN.md.
- Everything that is pushed to `main` goes online for everyone. Only push when you are asked to.
- Don't edit `.github/modernize`. A VS Code extension generates it.

## Writing code and docs

DESIGN.md only has rules for what the game is like, and CONTRIBUTING.md only has how to work on it. What explains one piece of code goes in a comment there, and not in either of them.

Write code and docs as if they have always been the way they are now. Git is the only place history lives.

- Do not mention past states, changes, refactors or migrations in comments or docs ("previously…", "now uses…", "changed from X to Y", "new:", "updated to…").
- Do not carry prompt or conversation context into the code base: no comments explaining why something was asked for, and no file-header notes summarizing a task.
- Only add to a README what can't be learned from the code, such as rationale, hidden constraints or non-obvious workflows. Don't describe individual changes or restate what the code does.
- Only write comments that help a future reader understand the code as it is: intent that isn't obvious, constraints, gotchas. Keep the comment density of the surrounding code.

## Writing texts for people

These tips are for every text in the game and on the website, in every language. "Text for players" in DESIGN.md says which words fit a child.

- A text has to make sense at face value. Read it without the rest of the page, as someone who has never seen the game. If they could ask "what do you mean?", rewrite it.
- Say literally what happens, and to what. Write "If you clear the data of this browser, your child loses their rooms", not "If you empty that, it is all gone".
- Name the thing itself instead of "it", "that", "there" or "the other one", unless it was named right before.
- Use the usual word for something instead of describing it. Write "How do I update the app?", not "How do I get a newer version?"
- Put the point in the title. Write "No links to other websites", not "Nothing leads away".
- Make a question complete, so that it is clear without its answer. Write "Is the saved game shared between the website and the app?", not "Do the rooms of my child come along?", which doesn't say from where to where.
- Keep it short, but never leave out the word that makes it clear.
- Call buttons and menus exactly what they are called in the game, in that language.
- Guests can be playful in what they say. Texts that explain, warn or ask for a choice are plain.
- Translate what a text means, not word by word. Then read only the translation, and check that it makes sense without the English text.

## Release stage: In Production

Children play the game, and nobody can repair what they lose. Their saves are in their browsers, in the desktop app, and in backup files that parents keep.

- Keep every old save and backup working, also the settings, the choices of parents and the playing time. A backup can be years old.
- Give every new field in a save a default for saves without it. `isComplete` in `src/save.ts` refuses a whole save when something is missing, and the player then starts over.
- Only raise the version number of a format when a default can't solve it. Then also convert every older version when it is read. A comment there may say which version the code is for.
- Never rename or reuse an id that is saved, such as that of furniture, clothing, a room shape, a place, an activity, a quest or a theme. Names that players see can change.
- Some choices are saved as a number: body shapes, hair styles, floors, walls, the states of furniture and the parts of a song. Only add new ones at the end, and never change their order or remove one.
- Never add, remove or move a step of an existing quest. A save only has how many steps are done, so a finished quest would be open again. Make a new quest instead.
- Never change the keys in `localStorage`, or the address and name of the desktop app. Players would start over.
- For every change to what is saved, add a test that loads a save from before it. Never update that old save to make a test pass.
- Ask before you make a change that takes away something that players have made, unlocked or chosen.

## Commits

- Keep commit messages short.
- Never add co-author trailers.
