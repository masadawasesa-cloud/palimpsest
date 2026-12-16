# PALIMPSEST — The Museum of Missing Moments

[![Competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![Rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/masadawasesa-cloud/palimpsest/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![Reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/masadawasesa-cloud/palimpsest/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Four memories. Eight seams in each. Restore the archive before it fades.

You are the curator of a museum that keeps moments instead of objects.
Every memory was recorded twice — and the second record disagrees with
the first in eight quiet ways. A moon is missing. A lantern has forgotten
its flame. A lighthouse beam points the other way. A candle has gone
cold. Circle every seam on either record: red-pencil loops with numbered
tags appear on both panels, the ledger fills with what you found, and the
counter always tells you how many remain.

## The four memories

- **01 · The City That Forgot Its Moon** — a floating clocktower town
  under a vanished moon. 1:45 on the clock.
- **02 · The Orchard of Borrowed Shadows** — fruit, pond, gate and moth,
  rewritten in small ways. 1:40.
- **03 · The Lighthouse Beneath the Sea** — a drowned beacon, dark
  portholes, a starfish of the wrong colour. 1:35.
- **04 · The Clockmaker's Last Dawn** — moved hands, a backwards gear,
  a bird gone from the sill. 1:30.

## How it plays

- Click either record where it differs from its twin. A find loops the
  seam in red pencil on **both** panels, writes it into the ledger, and
  returns two seconds. A miss costs four.
- **Call the Echo** (`H`): two hints per memory; one rings a remaining
  seam on both panels for eight seconds of your time.
- Keyboard: arrows move the reticle, `A`/`D` switch records, `Enter`
  marks, `P` pauses, `M` toggles the synthesized chimes.
- Progress and best times are kept locally. No network, no libraries,
  no build step — the dioramas and the code are the whole game.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Node 22.18+. The hand-in program is `main.ts`
(`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`).
