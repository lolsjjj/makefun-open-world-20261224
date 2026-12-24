# Lanternfall Vale — carry the last living light: villagers gather to your lantern and gloom-beasts flee it, across 9 regions, 18 quests, 24 villagers, 14 landmarks, 110 collectibles and 8 shrines

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/lolsjjj/makefun-open-world-20261224/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/lolsjjj/makefun-open-world-20261224/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An open-world RPG in the browser. Nine years ago the Crownspire Beacon went
dark and the gloom grew bold. You carry the last living light in a lantern —
and the light is the mechanic: **after dark, villagers step into your lantern's
glow and gather round it, while gloom-beasts flee its radius.** Brighter gear
and skills widen that radius, so your light literally reshapes who stands near
you and what dares approach. Wake the eight sleeping shrines with living
flame, help the vale's 24 villagers, and carry dawn back to the beacon.

## The world

- **9 themed regions** in one continuous vale (192×144 tiles, no loading):
  Frostpeak Pass, Crownspire Heights, Ashen Dunes, Emberwood, Sunspill
  Fields, Thornwild, Glowfen Marsh, Mistmere Lake and Saltwind Coast — each
  with its own terrain, palette, trees, weather moods and beasts.
- **8 settlements**, each with houses, a shrine and a windcart: Hearthollow,
  Sunspill Farmstead, Frostgate, Crownspire Citadel, Dunewatch, Thornwatch,
  Glowfen Stilts and Saltwind Port. A road-and-bridge network links them all.
- **14 named landmarks** to discover: the Crownspire Beacon, the Elder Oak,
  Frostpeak Watch-Stones, the Glass Flower Garden, the Buried Road, Windmill
  Row, the Sunflower Sea, the Old Toll Tower, the Heart of the Hedge, the Fen
  Lantern Field, the Drowned Chapel, Mirror Pier, the Gull Cliffs and the
  Salt Pans.
- **Cross it on foot or by vehicle**: walk/run the roads (marsh slows you,
  roads speed you), or drive a sail-rigged **windcart** — faster, with a
  headlight lantern that scares beasts twice as far. Lit shrines unlock
  **fast travel** along the shrine-road from the full map.
- **A map, a route, a task, always in frame**: full parchment map (M) with
  regions, landmarks, shrine states and the golden dotted quest route;
  minimap with route and objective marker; quest tracker in the HUD; the
  route itself drawn across the world to your objective.

## People, quests, growth

- **24 named villagers** with roles, daily schedules (home → market → work →
  home), 72 dialogue lines plus a special line for when your lantern-light
  reaches them after dark, shops, and quest offers marked with "!".
- **18 quests**: a 6-chapter main chain (gather motes, wake the fen shrine,
  thin the gloom, carry the flame north, relight the beacon) plus 12 side
  errands — deliveries, hunts, gathering, crafting — across three factions
  (Hearthkeepers, Beacon Wardens, Tidebound) whose standing you raise.
- **110 collectibles**: 24 lantern motes, 12 vale relics, 12 moonmint,
  12 lore-stones (each with its own carved text), fen-glass shards, copper
  ore, glass blooms, pink salt, glow eels and loaves.
- **Growth**: levels and skill points, 9 skills in three trees (Lantern /
  Blade / Road), 18 items, equippable gear (mote charm, dawnblade, hearth
  cloak, tidebound boots, beacon lens), 10 crafting recipes, shops with
  buy/sell, and 16 achievements tracked in the journal.
- **6 gloom-beast types** (gloom-hound, thorn-sprite, snow-wraith,
  dune-stalker, fen-lurker, gloom-knight) that hunt at night and flee your
  light; melee combat with knockback, floating damage and loot.
- **Day/night cycle and weather**: dawn/dusk ramps, stars, lit windows,
  fireflies, and clear / breeze / rain / lake mist / gloom storm / snowfall.
- **Synthesized WebAudio** music that darkens at night, plus footsteps,
  chimes, combat, shrine and beacon sounds. No audio files.
- **Autosave** to localStorage; continue or start a new journey from the
  title screen.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move (Shift to run) |
| E | Talk, light/rest at shrines, relight the beacon, drive/step down from a windcart |
| Space / mouse click | Swing |
| M | Vale map (click a lit shrine to fast-travel) |
| I / K / J / C | Bag & gear / Skills / Journal / Crafting |
| Q | Cycle tracked quest · F eat food · H help · P mute |

## Run it

Static files, no build step, no network. Either open `game/index.html`, or:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in program (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged deterministically with `?shot=cover|map|quest|growth`.

## Source layout

- `game/src/data.js` — all authored content: regions, settlements, landmarks,
  villagers, quests, items, recipes, skills, beasts, factions, achievements.
- `game/src/world.js` — deterministic world generation (terrain, water, roads,
  bridges, houses, 3,200+ trees, collectible placement), collision, A* routes.
- `game/src/state.js` — rules: quest engine, inventory, crafting, skills,
  shrines/fast travel, achievements, day/night + weather, save/load.
- `game/src/render.js` — terrain, characters, landmarks, lantern lighting,
  weather, minimap and the parchment map.
- `game/src/ui.js` — HUD, dialogue, bag, skills, journal, crafting, shops,
  title and ending screens.
- `game/src/main.js` — simulation: schedules, lantern-gathering villagers,
  light-fleeing beasts, combat, windcarts, quest routing, screenshot staging.
- `game/src/audio.js` — synthesized music and sound effects.

MIT licensed. Built for the make.fun best-open-world-game competition.
