# LAST COURSE — 10×6 table, sweep eats 2 columns every 2 rounds, 4 vs 6, intent badges

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Junior-Coding-ID/last-course-tactics/rank.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Junior-Coding-ID/last-course-tactics/reward.svg)](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game on a banquet table that is being cleared
under your feet. Four pieces of cutlery — **TINE** the fork, **SPOON**,
**SALT** and **PIN** the rolling pin — fight six pests led by the **BARON**,
a crowned crumb. Every two rounds the sweep clears two more columns into
the void, so the whole fight races right-to-left: kill the Baron before
the round-8 final clear, or be swept off with the crumbs.

## How it plays

- **Grid & terrain (10×6):** plates give +1 ATK/+1 DEF, spills cost 2 to
  enter, glasses and the cake block movement, void is an instant KO.
- **Turns:** each diner moves once and acts once (STRIKE / SKILL / WAIT),
  then END TURN. The top strip shows speed order; red intent badges and
  dashed arrows telegraph exactly who each pest will bite, for how much.
- **Skills with cooldowns:** SKEWER pierces two tiles (6 then 5), SPLASH
  lobs a + blast, SNEEZE blasts and stuns the centre, ROLLOUT shoves an
  enemy 2 tiles — into the void for a FALLS OFF KO, into a blocker for
  +3 crash damage. The Baron cannot be pushed and calls crumb ants at
  half health.
- **Previews before you commit:** blue move tiles, red dashed strike
  reticles, and exact `-6 KO` / `FALLS OFF — KO` badges on hover.
- **Enemy AI:** deterministic BFS-greedy — kills first, then damage,
  fragile-caster and plate bonuses, and it flees the telegraphed sweep.
- **Controls:** mouse click everything; Tab / 1-4 select units, arrows
  move the cursor, Enter confirms, M/S/K/W pick orders, Space ends the
  turn, Esc cancels. WebAudio blips, no assets, no network.

## Run it

Serve `game/` with any static server and open `index.html`
(Canvas 2D, 1600×900 design, scales to the window).

Hand-in program (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node tests/rules.test.mjs   # 9 rules/AI checks against the shipped modules
```

## Layout

- `main.ts` — copies `game/` + `screenshots/` out, writes `dossier.json`
- `vendor/makefun-game.ts` — kit library, copied unchanged
- `game/src/data.js` — table, squads, sweep schedule
- `game/src/rules.js` — pure rules (damage, movement, push, cooldowns)
- `game/src/ai.js` — deterministic enemy planner + intent badges
- `game/src/render.js` — canvas renderer, silhouettes, HUD
- `game/src/main.js` — game flow, input, enemy phase, screenshot scenes
- `screenshots/` — 4 real renders (1280×720, the dossier cap)

MIT licensed. Original idea, art, names and sounds.
