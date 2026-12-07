[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/caplost199/kickoff-kings-5v5/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/caplost199/kickoff-kings-5v5/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Kickoff Kings — Five-a-Side Street Soccer

**make.fun bounty:** `best-soccer-game-20261207-1600` — "Make the best soccer game" ($100, 50 paid places).

An original 5v5 browser soccer game in vanilla JS + canvas, zero network
requests, zero image/audio files (all art is drawn shapes, all sound is
synthesised with Web Audio). Pick one of 4 invented teams (Ember Foxes,
Azure Sharks, Comet Strikers, Golden Tigers), a mode (Quick Match or a
3-round Cup Run), difficulty (Amateur / Pro / Legend), match length
(1:00 / 2:00 / 3:00) and weather (Sunny / Rain / Night Lights) — then play.

## Controls

- **Move:** WASD / Arrow keys · **Sprint:** Shift (drains stamina)
- **Pass:** X · **Shoot:** Space · **Aim shot:** mouse click on the pitch
- **Switch player:** Q · **Pause:** P · **Mute:** M
- Auto-switching to the home player nearest the ball; goalkeeper AI,
  pressing defenders, formation play, power-ups (⚡ Turbo, + stamina),
  a bouncing crowd that erupts on goals, confetti, and a full-time
  screen with shots / passes / saves / possession stats.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Play-test + screenshots (needs the Playwright browser already cached):

```sh
node playtest.mjs        # live flow test + staged screenshots
```

## Hand-in

`main.ts` copies `game/` + `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via
`vendor/makefun-game.ts` (kit copy, unchanged). Screenshots are real
renders of the game's own code (`?shot=menu|play|goal|end&seed=N`).

## QC (7 Dec 2026, local)

- `node playtest.mjs`: **ALL PASS** — menu renders, mouse click KICK OFF
  starts a match, P pauses, a 60 s match reaches full time, Space restarts,
  4 staged screenshots render, **zero JS console/page errors**.
- `node /tmp/kk-logic-test.mjs`: full match in Node reaches full time,
  clock 0, score matches goal events.
- Screenshots: 4× PNG 1280×720, each ≤ 256 KiB (gate limits).

---

<sub>Entered on [make.fun](https://make.fun/?ref=vyrwjb3m&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
