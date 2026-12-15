# Twin Town — Spot the Difference

[![Make the best spot the difference game](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![Rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bigmaster959-new/spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![Reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bigmaster959-new/spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Somebody tiptoed through six paintings of one small town and changed a few
things in each. **Twin Town** shows every painting twice — BEFORE and
AFTER — and gives you a clock, three hints and your own sharp eyes to find
every change.

## The six paintings

1. **Bakery Street** (5 differences) — morning on Crumb Lane: a bread sign,
   a bicycle, a cat whose tail may or may not be up.
2. **Rain Garden** (6) — a rainbow, a mushroom house, a fountain, and a
   frog that may have hopped in.
3. **Lighthouse Bay** (7) — last light on the water: sail stripes, gulls,
   a crab with ambitions.
4. **Snowy Cabin Night** (8) — the town asleep under snow: a snowman's
   scarf, smoke rings, footprints that weren't there before.
5. **Star Observatory** (9) — a ringed planet, a rocket, an astronaut
   whose badge keeps changing.
6. **Magic Library** (10) — floating candles, an owl, a crystal, and a
   cat who may have woken up.

Every scene is painted procedurally on canvas — no image files — and both
panels come from the same painter with the same seeded decorations, so
the only differences on screen are the planted ones. Changes mix colour
swaps, things appearing and vanishing, things moving, and small details
(a mushroom's spots, a clock's hands) that reward a slow look.

## How it plays

- **Click a change on either picture.** It is ringed on both, with a tick
  badge, a burst of stars and a chime that climbs in pitch as your combo
  grows. The counter at the top always says how many are still hiding.
- **Chain finds** inside four seconds to raise the combo multiplier up to
  ×3. A wrong click costs 50 points, 3 seconds and the combo — and the
  screen shakes so you feel it.
- **Hints** (3 per level, 12-second cooldown, −150 points) draw a
  breathing dashed ring near a hidden change on both pictures; you still
  have to click the change itself.
- **Hover one picture** and a ghost ring mirrors your cursor on the other,
  so comparing the two is effortless. The last 15 seconds pulse red and
  tick.
- Clear a level for time bonus, flawless and unaided bonuses, and an
  S/A/B/C grade. Run out of time and the game lists the secrets that got
  away, so the retry is a grudge match.

Keyboard: arrows/WASD move a crosshair (shown on both pictures), Space
marks a spot, Tab switches sides, H hint, P pause, R restart, M mute.
All sound is synthesized with WebAudio — chimes, thuds, fanfares and a
quiet music-box loop — so the game is a handful of text files and plays
fully offline.

## Run

Serve `game/` with any static file server and open `index.html`, or hand
the entry in the way the grader does:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/src/scenes.js` — the six paintings and where each change lives
- `game/src/paint.js` — the shared painter's toolbox (shapes, cat, owl…)
- `game/src/main.js` — state machine, HUD, markers, particles, input
- `game/src/audio.js` — synthesized sound and the music-box loop
- `game/src/config.js` — palette, level table, scoring rules

## License

MIT. See [LICENSE](LICENSE).
