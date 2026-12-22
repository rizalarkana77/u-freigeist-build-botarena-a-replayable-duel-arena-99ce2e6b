# BotArena — a replayable duel arena for autonomous bots

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/rizalarkana77/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/rizalarkana77/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Entry for the make.fun competition
[Build BotArena: a replayable duel arena for autonomous bots](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b).

A complete browser app where autonomous bot strategies compete in
replayable sealed-bid duels. Watch a duel order by order, replay a loss
move by move with the reason for every result, run a round-robin league,
and compare two versions of your bot against the same opponents on the
same seeds. **Same seed + same two bots = exactly the same duel log,
every time** — the seed and a short hash of the log are shown on the
Arena and Replay screens.

## How to open

Open `game/index.html` in desktop Chrome. That is all: static files, no
build step, no network requests, no dependencies. Deep links work too,
e.g. `game/index.html?screen=replay&seed=42&step=42&a=Taktik&b=Sprint`.

## The discipline: sealed-bid delivery orders

- A duel has exactly **30 delivery orders**. Each needs 1–5 capacity
  units and pays at most 8–28 points (its price ceiling).
- Each bot starts every leg with **24 capacity units**.
- On every order both bots see the order size, the ceiling and their own
  remaining capacity, then submit one hidden integer bid, or pass.
- A bid is valid only if it is **above the bot's cost** (3 points per
  capacity unit), **not above the ceiling**, and the bot has enough
  capacity left.
- The **lowest valid bid wins**; equal bids go to the fixed seat-priority
  bot. The winner spends the capacity and earns **bid − cost**.
- Every order sequence is **played twice with the seats swapped**
  (60 sealed bids). Higher total wins; equal totals are a draw.

## Built-in bots (all deterministic)

| Bot | Behaviour |
|---|---|
| **Sprint** | Bids the minimum valid price to win volume; thin but constant profit. |
| **Marge** | Bids for margin: asks the ceiling, only when the profit is fat. |
| **Taktik** | Adapts to remaining capacity and orders left: cheap when roomy, dear when scarce. |
| **Taktik v2** | Taktik retuned — spends earlier, defends the last five orders. Built for the comparison screen. |
| **Sparer** | Hoards capacity for high-ceiling orders, then takes them. |
| **Zufall-fix** | Seeded pseudo-random bids across the valid range; same seed, same chaos. |

## Screens

1. **Arena / live duel** — pick bot A, bot B and a seed; play, pause,
   step forward and back (or scrub) through all 60 orders with both
   bids, the winner, capacity left, running score, the order queue and
   a "why this order was won or lost" line after every step.
2. **Replay** — reopen any finished duel from its seed alone and step
   through every order; seed and duel-log hash are readable on screen.
3. **Leaderboard** — round-robin of all built-in bots, each pair in both
   seat orders, with wins/draws/losses, league points (3/1/0) and
   average score.
4. **Version comparison** — run version X and version Y against the same
   three opponents (Sprint, Marge, Zufall-fix) on the same seeds; see the
   point difference and every order where the result changed.
5. **Developer** — the bot interface, how to add a bot, and JSON export /
   import of a full duel log. Import re-runs the duel from its seed and
   verifies the hash before loading it into Replay, so a tampered log is
   rejected rather than displayed.

## The bot interface

A bot is a JavaScript function. It receives only the visible state and
returns one hidden integer bid, or `null` to pass:

```js
// state = { size, ceiling, cost, capacity, ordersLeft, leg, index, random }
//   size        capacity units this order needs (1..5)
//   ceiling     highest allowed bid (8..28)
//   cost        3 * size — a valid bid must be above this
//   capacity    your remaining capacity this leg (starts at 24)
//   ordersLeft  orders remaining in this leg, including this one
//   random()    deterministic [0,1) stream for this duel + bot
function myBot(state) {
  if (state.size > state.capacity) return null;   // cannot carry it
  if (state.ceiling <= state.cost) return null;   // no profitable bid
  const scarce = state.capacity / Math.max(1, state.ordersLeft);
  const margin = scarce < 1 ? 4 : 1;
  return Math.min(state.ceiling, state.cost + margin);
}
```

**To add a bot:** add an entry with a name, a one-line style note and a
`bid(state)` function to the `BOTS` table in `game/index.html`. It
immediately appears in every picker. Keep it deterministic — use
`state.random()`, never `Math.random()` — or its duels will not replay.

## Build / dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) stages `game/` and
`screenshots/` into the output folder and writes `dossier.json` via the
vendored make.fun library in `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
