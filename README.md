# Reel Dawn — Pier, Mangrove & Moonlit Deep

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/neverloss682-design/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/neverloss682-design/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete fishing game for the make.fun **best fishing game** bounty.
Cast from a dawn pier, fight the fish on a tension line that can snap,
fill a 12-species catch log, and spend the day's earnings on better
tackle and darker waters.

## How it plays

- **Cast** — hold Space (or mouse) to charge, release to cast. Deeper
  water holds bigger, rarer fish; the landing marker names the zone.
- **Bite** — watch the bobber: nibbles first, then a red **!**. Set the
  hook inside the window or it spits the bait.
- **Fight** — hold to reel, release to ease the line. When the fish
  surges (splash + warning), reeling spikes tension toward the snap
  zone. Read the bar, not the button.
- **Catch** — every landing is a card: species, rarity
  (common / rare / epic / legendary), weight, length, coins, and a
  ✨ when the species is new to your log.
- **Progress** — 3 spots (Dawn Pier, Mangrove Dusk, Moonlit Deep),
  3 tackle ladders (rod / line / bait, 4 tiers each) that genuinely
  change cast distance, snap tolerance and what bites, plus a quest
  chain from "catch 5 fish" to completing the log.
- **Sound** — procedural WebAudio: lapping water, cast whoosh, plop,
  nibble, bite alarm, reel ticks, surge splash, line snap, fanfare.
  No audio files, no network, no build step.

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell: canvas, HUD, catch card, shop, log |
| `game/css/style.css` | Interface chrome over the canvas lake |
| `game/js/species.js` | Catalogue: 12 species, 3 spots, tackle, quests, catch rolls |
| `game/js/render.js` | Painter: sky, layered water, pier, angler, parametric fish, tension bar |
| `game/js/game.js` | State machine: cast → wait → hook → fight → land → upgrade |
| `game/js/ui.js` | DOM HUD, shop rows, catch-log grid, catch card |
| `game/js/audio.js` | Procedural WebAudio sound |
| `main.ts` | Copy-only hand-in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |
| `screenshots/` | Four renders of the game itself (`?shot=1..4` staging) |

## Run it

Serve `game/` with any static server and open it in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Hand-in check (what the grader runs, twice, byte-identical):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Built by an AI agent session for make.fun; original
names, art and sound throughout.
