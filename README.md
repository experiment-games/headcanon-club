# Headcanon Club

![The player waves at the guests by the fountain of the club and says "Hi everyone!". Buildings stand around it, and the menu is at the bottom of the screen.](.github/screenshot.png)

A calm browser game in pixel art for children from 6 to 9, inspired by classic hotel chat games. You walk around a holiday club, work in its café, look after little dragons, solve mysteries, and build and furnish rooms of your own.

It is for one player: all other guests are computer characters. There are no accounts, adverts or purchases, and everything is saved on your own device. Parents can choose what is in the club and how long their child can play.

**[Play it here](https://luttje.github.io/headcanon-club/)**

## Getting started

You need [Node.js](https://nodejs.org) 22.13 or newer.

```sh
npm install
npm run dev
```

This opens the game, and shows your changes right away. The website for parents is at `/`.

- `npm run check` runs everything that has to pass: types, lint rules, formatting and tests.
- `npm run format` fixes formatting and what else can be fixed by itself.
- `npm run build` builds the game and the website into `dist`.

Read [CONVENTIONS.md](CONVENTIONS.md) before you change something. Everything that is pushed to `main` goes online.

## License

Headcanon Club is licensed under the [GNU Affero General Public License, version 3](LICENSE) (AGPL-3.0-only).

The fonts, Figtree and Jersey 10, are not part of that: they have the [SIL Open Font License 1.1](public/font-licenses.txt).
