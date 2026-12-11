# When the Mountain Calls — The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Devfina05/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Devfina05/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original browser ASCII roguelike for the make.fun bounty
`u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890` — $8, judge-ranked.

One `@` adventurer crosses a seeded mountain pass of nine connected regions,
one keyboard turn at a time. Each seed sets a single quest: recover the Sun
Relic, break the Mountain Curse, or drive out the Grey Beast. A true clue on a
tablet in the Pinewood points the way; gear found in the pass — rope, crampons,
lantern — opens the danger ahead; and the pass changes behind you, rockfall
sealing the way you came. Death ends the run, and the run reports its outcome.

## Play

- Move: arrow keys, WASD, or hjkl — one turn per key.
- `E`: read the tablet, work the shrine altar.
- Bump into a foe: choose — `[1]` strike, `[2]` offer a ration, `[3]` step back.
- `P`: pause. `Space`: start / new climb. `R`: climb this seed again.

## The pass

| Region | What waits there |
| --- | --- |
| 1 Foothills | The climb begins. |
| 2 Pinewood | The tablet with the true clue; rope. |
| 3 Old Shrine | The altar; crampons. |
| 4 Icefall | Slick ice — crampons hold you. |
| 5 Wind Gap | The lantern; wolves. |
| 6 Dark Hollow | Dark without a lantern. |
| 7 Crag | A chasm only rope crosses. |
| 8 High Pass | Goats, thin air. |
| 9 Summit | The quest's end. |

All glyphs are drawn in code — no external art packs, no network requests.
The game runs entirely offline from `game/` as static files.

## Build

```sh
node serve.ts            # play at http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand the entry in, writes out/dossier.json
```

## Screenshots

`?shot=start|play|return|end&seed=41` stages each scene from the same climb:
the title over the pass, an ordinary encounter with a real choice, the pass
changed on the way back, and the run's end with its outcome report.
