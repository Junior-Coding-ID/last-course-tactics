# LAST COURSE — KO the Baron before the final clear (10×6 tactics, 4 vs 6)

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Junior-Coding-ID/last-course-tactics/rank.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Junior-Coding-ID/last-course-tactics/reward.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)

Turn-based tactics on a banquet table being cleared under your feet.
Four cutlery heroes — **TINE**, **SPOON**, **SALT**, **PIN** — fight six
pests led by the **BARON**, a crowned crumb with 32 HP. The sweep clears
cols 7-8 (end R2), 5-6 (end R4), 3-4 (end R6) and everything left in the
R8 final clear. **Win:** Baron HP 0 by hero strikes. **Lose:** the sweep
takes the Baron (never a win), your crew falls, or the Baron still
stands after R8.

## How it plays

- **SPD activation:** units act one at a time in speed order; the top
  strip shows all ten with a gold outline on the active unit. A hero may
  MOVE then STRIKE, or END UNIT.
- **Dual highlight:** cyan fill = legal move tiles, crimson dashed
  reticles = enemies in strike range, shown at the same time. Amber
  border + corner hatch = columns the next sweep clears. Hovering a
  target previews exact damage.
- **Rules:** 10×6 square tiles; plates +1 ATK/+1 DEF, spills cost 2,
  glasses/cake block, void is KO. Orthogonal Dijkstra, units block,
  Manhattan range, damage `max(1, ATK + plate − DEF − plate)`.
- **One intent badge:** purple badge + arrow = the next enemy strike
  from the real AI plan. AI escapes the sweep first (the Baron never
  suicides into it), then strikes the lowest-HP hero reachable.
  Deterministic: same board, same plan.
- **Controls:** mouse; M/S orders, arrows + Enter, Space ends unit,
  R resets. WebAudio blips, no assets, no network.

## Run it

Serve `game/` statically and open `index.html` (Canvas 2D, 1600×900).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node tests/rules.test.mjs   # 10 rules/AI checks on the shipped modules
```

## Layout

- `main.ts` — copies `game/` + `screenshots/` out, writes `dossier.json`
- `vendor/makefun-game.ts` — kit library, copied unchanged
- `game/src/{data,rules,ai,render,main}.js` — data, pure rules,
  deterministic AI + intent, renderer, activation flow/input/scenes
- `screenshots/` — 4 real renders, 1280×720 (dossier cap)

MIT licensed. Original idea, art, names and sounds.
