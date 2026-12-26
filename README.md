# DAWNWALKER: you carry the only sunrise across a night-locked continent — every town you reach wakes up. 24 towns, 288 landmarks, 144 quests, 5 dawn tools, 36 keepers, 27 feats.

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/competition/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/sholaah/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/competition/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/sholaah/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/competition/best-open-world-game-20261224-0000)

Noctara has been stuck in night for a hundred years. You are the Dawnwalker,
and the sun-orb on your staff is the only sunrise left: a circle of golden
morning travels with you across a 4800×3600 continent, and every town your
dawn touches rings its bell, lights its windows, and stays awake forever.
Behind you, warm lit towns with chimney smoke; ahead of you, frozen dark
towns under the stars. The terminator between them is the game.

## How to play

- **WASD / arrows** — walk the gold roads. **Shift** — sprint (stamina).
- **Click** — set a route waypoint (dashed gold route + paces). Hold **F** to follow it.
- **E** — bring dawn to a sleeping town (or just walk your sunrise into it).
- **Space** — mount the dawn-cart: a sail-sled that flies on roads and frozen lakes.
- **1–5** — dawn tools: Sun Staff (wide dawn, thirsty), Lantern (small, cheap),
  Dawn Bell (wakes towns faster), Bridge Kit (cross any river), Frost Cloak
  (slow drain in deep night).
- **M** — zoom out to the continent vista.

Your orb holds **dawn-minutes**: deep night drinks them, awakened hearths
refill them, and every town you wake widens your morning and pays a reward.
If the orb gutters out, you wake by the nearest hearth. Rivers block you
except at bridges (or with the bridge kit); frozen lakes are highways for
the sail-cart.

## The world (all counts computed from the data tables in code)

- **24 named towns**, each with a trade, a roof colour, a bell tower and a keeper.
- **288 landmarks** — 12 kinds (lighthouse, clocktower, windmill, observatory,
  frozen falls, standing stones, bell shrine, giant sundial, watchtower, hot
  spring, ruined arch, dawn tree) in every town's hinterland.
- **144 quests** — 6 errand kinds for each of the 24 towns, chained by distance.
- **5 dawn tools**, **36 named keepers** who speak when their town wakes,
  **27 feats**.
- Five biomes (pine forest, frozen north, ash desert, river delta, high
  passes), two rivers, three frozen lakes, a road network, and a minimap
  that matches the world: biome blobs, roads, gold awake towns, dark asleep
  towns, your dawn circle and the dashed route to the quest target.

## Source layout

- `game/index.html` — 1280×720 canvas, no network, loads the modules.
- `game/src/data.js` — towns, landmark/quest/tool/keeper/feat tables; counts computed here.
- `game/src/world.js` — seeded continent generation (roads, landmarks, scatter,
  bridges) and the deterministic `?shot=1..4` screenshot states.
- `game/src/render.js` — painterly oblique rendering: sky band, dawn terminator,
  extruded towns, landmark sprites, the hero and the carried sunrise.
- `game/src/hud.js` — dawn meter, quest banner, minimap, hotbar, footer counts.
- `game/src/audio.js` — tiny WebAudio bells and chimes, no audio files.
- `game/src/main.js` — input, movement, dawn economy, waking towns, feats.
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes
  `dossier.json` via the vendored make.fun kit in `vendor/makefun-game.ts`.

Open `game/index.html` in a browser to play. Add `?shot=1` … `?shot=4` for
the staged screenshot scenes.
