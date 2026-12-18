# Instructions for agents

Lofty is a browser game in TypeScript: an isometric pixel-art room where players hang out, akin to Habbo Hotel but safe for anyone. Read [CONVENTIONS.md](CONVENTIONS.md) before changing code or designing features. [README.md](README.md) shows where everything is.

## Commands

- `npm run dev` starts the game and reloads on changes.
- `npm test` runs the tests once.
- `npm run format` fixes lint problems and formatting.
- `npm run check` runs the type checker, linter, formatting check and tests. It must pass before work is done.

## Working here

- The game stays entirely singleplayer until it is fun. Don't add servers, accounts or networking yet, but don't make choices that would be unsafe in multiplayer either.
- Check every feature against the safety and business rules in CONVENTIONS.md. If a request conflicts with them, say so instead of quietly building it.
- Keep old saves working. They are in players' browsers.
- Don't edit `.github/modernize`. A VS Code extension generates it.

## Commits

- Keep commit messages short.
- Never add co-author trailers.
