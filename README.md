# INKBOUND ARCHIPELAGO: you draw the only roads, rivers and bridges — then walk and sail them. 18 islands, 216 landmarks, 144 quests, 6 ink tools, 36 cartographers, 27 feats.

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/sholaah/best-open-world-game-20261224-0000/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/sholaah/best-open-world-game-20261224-0000/reward.svg)

Entry for the make.fun competition [best-open-world-game-20261224-0000](https://make.fun/c/best-open-world-game-20261224-0000).

The archipelago is unfinished: between its 18 sunset islands there is only sea,
because nobody has drawn the crossings yet. That is your job. With a giant brush
and a limited pot of ink you paint gold bridges, blue rivers, pale roads, stairs
and wind lines onto the world — then you walk your bridges on foot and sail your
rivers in a paper boat, carrying quests from village to village. Every route in
the world exists because you chose to draw it there, and ink spent on a shortcut
is ink you cannot spend on the next island.

## How to play

- **WASD / arrow keys** — walk (step onto a river and your paper boat takes over, faster).
- **Mouse drag** on open sea or land — draw with the selected ink tool; longer strokes cost more ink.
- **1–6** — pick a tool: Bridge, River, Road, Stairs, Wind line, Erase (refunds half).
- Follow the dashed gold route and the beacon to deliver each village quest; rewards and island ink pots refill your ink.
- The minimap tracks your ink, the quest target and how many of the 18 islands you have connected.

## Content (counted from `game/src/data.js`)

- 18 named islands, each with a village, a keeper cartographer and ink pots
- 216 landmarks (18 islands × 12 kinds: lighthouse, clocktower, windmill, volcano, …)
- 144 quests (18 islands × 8 delivery kinds)
- 6 ink tools, 36 named cartographers, 27 feats

## Layout

- `game/index.html` — static entry, canvas 1280×720, no network, no build step
- `game/src/data.js` — names, tools, feats and the computed counts
- `game/src/world.js` — deterministic archipelago state, drawn ink, connectivity flood fill
- `game/src/render.js` — painterly pseudo-3D sunset renderer (sky, extruded islands, hero, giant brush)
- `game/src/hud.js` — ink meter, quest banner, minimap, tool hotbar, counts footer
- `game/src/audio.js` — tiny WebAudio ink sounds, no audio files
- `game/src/main.js` — input, movement on your own ink, drawing, quests, `?shot=1..4` screenshot states
- `main.ts` — copies `game/` and `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier builder, unchanged

Open `game/index.html` in a desktop browser to play. Add `?shot=1` … `?shot=4`
for the four deterministic screenshot states.
