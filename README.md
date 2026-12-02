# MOONHARVEST — a day-and-night garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/RieryBuild/makefun-best-gardening-game-20261201-2200-r4/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/RieryBuild/makefun-best-gardening-game-20261201-2200-r4/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A gardening game under two skies. Sixteen beds on a hillside, and every day
has two halves: by day the sun crops grow, by night the moon crops glow and
grow. Four day crops (sunflower, tomato, corn, pumpkin) and four night crops
(moonflower, starberry, glowcap, nightshade) share the same sixteen beds, so
every planting is a choice — a bed sown by day cannot hold a moon crop
tonight, and the Night Market pays a premium for moon crops sold after dark.
Four seasons, 28 days, one year goal: 2200c.

## Play

- **Click a seed, then a bed** — plant it (2 energy)
- **Click a bed** — select it; Water (2 energy), Harvest a ripe crop
  (3 energy), Compost tired soil (2 energy, eats one harvested crop)
- **1–8** — select a seed; click a seed cell to select it, and buy one if
  the basket is empty
- **Click a harvest stack** — sell it at today's price (night crops sell
  at +30% during the night phase)
- **S** — sleep: the phase changes, the growing crop gains, the weather
  rolls for a new day
- **P** — pause

## Systems

- **Day / night**: each day is a day phase (60 energy, day crops grow) and
  a night phase (40 energy, night crops grow). The energy budget is split
  by the player, and a bed can only hold one crop at a time — so day and
  night plantings compete for the same sixteen beds.
- **8 crops on different schedules** (2–5 phases): day crops grow only by
  day, night crops only by moonlight. Night crops are worth more, and the
  Night Market pays +30% for them after dark.
- **Seasons**: each crop peaks in one season (grows at double speed) and
  is slow in the opposite season (half speed). Spring favours moon crops,
  Summer favours sun crops, Autumn favours corn and pumpkin, Winter
  favours glowcap and nightshade.
- **Weather**: rolled each morning — Rain waters every bed free, Sunny
  dries beds out, Frost stalls day crops for the day, Cloudy is calm.
- **Soil that carries**: moisture 0–3 and fertility 0–3 per bed. A growing
  crop drinks 1 moisture a phase; a dry or spent bed stalls its crop.
  Watering restores moisture; compost (one harvested crop) restores
  fertility.
- **Market**: each crop's price wanders daily (mean-reverting random walk,
  0.85x–1.2x); the Night Market pays +30% for night crops at night.
- **Year goal**: 2200c in 28 days, graded S–E. A sensible autopilot earns
  2465c (112%, grade S) on seed 7.

## Run it

```sh
node serve.ts
```

Then open http://127.0.0.1:8080.

## Build

- `game/` — plain static files, no build step, no network. `node serve.ts`
  then open http://127.0.0.1:8080.
- `main.ts` (Node 22 stdlib only) copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- Screenshots are deterministic `?shot=` scenes, re-renders byte-identical
  from the fixed seed.

---

<sub>Entered on [make.fun](https://make.fun/?ref=wa8s3t3t&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
