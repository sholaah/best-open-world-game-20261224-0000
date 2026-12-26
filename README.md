# WHALEBORNE: your whole town rides a living sky-whale — steer her between 36 floating islands, dock, trade and outrun the storm. 36 islands, 432 landmarks, 216 quests, 6 sky tools, 48 crew, 27 feats.

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/competitions/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/sholaah/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/competitions/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/sholaah/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/competitions/best-open-world-game-20261224-0000)

An open-world sky-sailing game in one static page. Your town — houses, bell tower,
lighthouse, gardens, 48 named townsfolk — lives on the back of a giant living sky-whale.
Steer her across a sea of cloud between 36 floating islands in 6 archipelagos, each with
12 landmarks (lighthouses, windmills, waterfall shrines, crystal arches…) and 6 quests.
Ride wind currents for free speed, dock at sky docks to trade cargo and ferry passengers,
feed her krill to restore whale-energy, and outrun — or drum away — the roaming storm cell.

## Play

Open `game/index.html` in a desktop browser (offline, no network, no dependencies),
or serve the folder: `npx serve game`.

- **WASD / arrows** — steer the whale (she has real momentum; a town turns slowly)
- **SHIFT** — tailwind boost (drains stamina)
- **Click** — set a waypoint route; click an island to take its quest
- **E** — dock at a nearby sky dock / cast off (trade, passengers, krill, quest rewards)
- **1–6** — sky tools: Sail Rig, Storm Drum, Anchor Cloud, Lantern Mast, Feed Basket, Grapple Dock
- **M** — vista sky-map of all 36 islands

## World (counts computed from the data tables in `game/src/data.js`)

- 36 named islands, 6 archipelagos, each with its own trade good and roof colour
- 432 landmarks (12 kinds × 36 islands), 216 quests (6 kinds × 36 islands)
- 6 sky tools, 48 named crew and townsfolk, 27 feats
- Wind currents that reward route choice; one storm cell that hunts the town
- Economy: whale-energy, cargo, passengers, coin, krill

## Structure

- `game/index.html` — canvas shell (1280×720)
- `game/src/data.js` — island/landmark/quest/tool/crew/feat tables; headline counts derive from these
- `game/src/world.js` — seeded world generation, wind currents, storm, staged `?shot=1..4` states
- `game/src/render.js` — painterly renderer: sky, cloud sea, floating islands, the town-whale
- `game/src/hud.js` — big numbers, quest banner, world-true minimap, tool hotbar, footer counts
- `game/src/audio.js` — tiny WebAudio whale bell / dock chime / storm drum (no audio files)
- `game/src/main.js` — input, steering physics, docking, economy, feats
- `main.ts` — hand-in: copies `game/` + `screenshots/` to output and writes `dossier.json`
- `screenshots/` — 1-cover (under sail), 2-dock, 3-vista, 4-storm

Deterministic: seeded RNG throughout; `game/index.html?shot=1` … `?shot=4` reproduce the
four screenshots exactly.

## License

MIT — see `LICENSE`.
