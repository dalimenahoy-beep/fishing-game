# Golden Hour Angler

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dalimenahoy-beep/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dalimenahoy-beep/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One lake, one sunset, one quota to meet before dark. You are the angler on the
dock at golden hour: cast into water that deepens as the light fails, strike
when the bobber plunges, and fight each fish to the boards without snapping
the line. Sell the day's creel, upgrade your tackle, and come back tomorrow
when the quota asks more.

![Golden Hour Angler](screenshots/1-cover.jpg)

## How to play

- **Aim** with the mouse (or ←/→). The dotted arc previews your cast.
- **Hold** click or SPACE to charge power, **release** to cast. Farther water
  holds rarer, heavier fish — and costs you one bait per cast.
- **Watch the bobber.** A fish will circle and nibble first; striking at a
  nibble spooks it. When the bobber plunges and the **!** flashes, **strike**
  (click / SPACE) inside the window. Strike instantly for a *perfect hook*
  bonus.
- **Fight:** hold to reel the fish in, but tension climbs while you do — and
  when the fish **surges**, let go or the line snaps. Rest too long at zero
  tension and the hook shakes free.
- **Sell & upgrade:** every catch pays coins (consecutive catches build a
  combo multiplier). Press **B** for the tackle shop: longer rod, braided
  line, golden lure, more bait.
- **Beat the quota** before the sun sets or the season ends. Each new day
  raises the quota; the day log shows exactly what the day was worth.

Keys: **B** shop · **1–4** buy · **P** pause · **M** mute.

## The lake

Ten original species across five rarity tiers, from the humble Dusk Minnow to
the one-per-lake Gilded King — each with its own depth, temper, portrait and
price per kilo. Everything is drawn procedurally on canvas and every sound
(cast, splash, bite, reel, rarity jingles, lake ambience) is synthesized with
WebAudio: no assets, no network, no build step.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

The game is the static site under `game/` (`game/index.html` plus ES modules
in `game/src/`). `main.ts` is the make.fun hand-in program: it copies `game/`
and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes the
judge's `dossier.json` with the vendored library in `vendor/`.

## Layout

- `game/src/world.js` — rules and state: days, casts, bites, fights, shop
- `game/src/render.js` — HUD, catch card, shop, day log, title, game over
- `game/src/scene.js` — the lake at golden hour, dock, angler, rod and line
- `game/src/fish-art.js` — one procedural painter for every species
- `game/src/species.js` — the ten fish and the odds of meeting them
- `game/src/audio.js` — synthesized sound and ambience
- `game/src/input.js`, `game/src/shots.js`, `game/src/main.js` — controls,
  screenshot scenes, boot and fixed-step loop

---

Entered in [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200?ref=fgm20ny4) on make.fun.
