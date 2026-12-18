# Lofty pixel lobby

A single-file isometric social-room prototype. No build step and no dependencies: open `index.html` in a browser.
(Fonts load from Google Fonts; offline it falls back to system fonts.)

## How the code is laid out (all inside the `<script>` in index.html)

| Section comment | What it does |
|---|---|
| colour + pixel primitives | `poly` (crisp scanline polygon fill), `box` (axis-aligned isometric box), `outlineGroup` (one shared 1px outline for all layers of a sprite) |
| furniture catalogue (`DEF`) | Each item is a `build(B, Cu, state, frame)` function that emits boxes. `makeSprites` rotates, depth-sorts, draws and caches them. Seats use `tag` 'back' / 'armA' / 'armB' so those parts can draw in front of a seated avatar. |
| avatars | `avatarParts` emits boxes for a look + pose + frame; `rbox` draws a box rotated by any angle; `avatarSprite` caches per look/facing/pose/frame. Facing is 0-7 in 45 degree steps (0 = +x, 2 = +y, 4 = -x, 6 = -y). |
| room state | `room`, `START` layout, `solid` / `flatMap` occupancy grids, `canPlace` |
| entities | `mkEnt`, BFS `findPath` (8-way, no corner cutting), `walkTo`, `sitOn`, `stepEnt` |
| phrases | `TOPICS` (everything a player can say), `suggest` (matches typed text to approved phrases), `OFF_TOPIC`, and the name word lists |
| bots | `botThink` and the `LINES` chat tables |
| chat bubbles | HTML elements positioned over the canvas |
| sound | WebAudio step sequencer for the jukebox |
| time of day | `SKY` and `DARK` keyframes |
| static scene | `renderBg` paints walls and floor once per resize or restyle |
| frame | `buildList` (depth-sorted draw list, multi-tile furniture is sliced per tile), `render`, lighting overlay, `tick` |
| input / build mode / wardrobe / save | UI wiring; state saves to `localStorage` key `lofty.room.v1` |

## Conventions

- Tile is 32x16 px at 1x; the canvas renders at low resolution and is scaled up by an integer factor `S`.
- World to screen: `sx = OX + (x - y) * 16`, `sy = OY + (x + y) * 8 - z`. The camera looks from +x +y.
- Furniture rotation `rot` is 0-3 (90 degree steps); avatar `face` is 0-7. A seated avatar gets `face = rot * 2`.
- Depth key is `x + y` per tile; avatars add 0.01, front furniture layers add 0.02.

## Chat safety rules

Assume any player could be any age. Typed text is only a local search: players can say approved phrases and nothing else.

- `playerSay` takes a phrase id, never text. When there is a server, send it the id and reject unknown ids.
- Add a phrase as `id|text|extra search words` in `TOPICS`. Ids are permanent.
- Do not add phrases about age, location, school, being alone, feeling sad, secrets, bodies, contact details or other apps, and no digits or single letters.
- No match is better than a misleading match. Put risky search words in `OFF_TOPIC`.
- Names are picked from `NAME_A` and `NAME_B`. Avoid adding any other free-text field that other players could see.

## Not built yet

Multiplayer and a server, accounts, multiple rooms, economy or trading. Other guests are local bots.
The `window.claude.hot` lines at the bottom only matter when hosted as a Claude artifact and are harmless elsewhere.
