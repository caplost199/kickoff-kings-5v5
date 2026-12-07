// The match itself: teams, players, ball, score, clock, power-ups and the
// flow kickoff -> play -> goal celebration -> kickoff -> full time. No
// drawing and no input: step() advances one fixed step and returns events
// as bit flags so the caller can play sounds and announce them.
import { BALL, FIELD, MATCH_LENGTHS, PITCH, PLAYER, STEP } from './config.js';
import { teamById } from './teams.js';
import { aiBallAction, aiMoveTarget, aiShouldThink, formationSpot } from './ai.js';
import { dist, dribbleBall, kickBall, movePlayer, passBall, shootBall, stepBall } from './physics.js';

export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_FULLTIME = 4;
export const EVENT_KICK = 8;
export const EVENT_PASS = 16;
export const EVENT_POWERUP = 32;
export const EVENT_SAVE = 64;

function makePlayer(def, anchor, team, attackRight, index) {
  const ax = attackRight ? anchor.x : 1 - anchor.x;
  return {
    num: def.num, name: def.name, role: def.role, team,
    x: PITCH.x + ax * PITCH.w, y: PITCH.y + anchor.y * PITCH.h,
    homeX: anchor.x, homeY: anchor.y,
    vx: 0, vy: 0, facing: attackRight ? 0 : Math.PI,
    stamina: PLAYER.staminaMax, boost: 0, think: 0, holdTime: 0,
    target: null, controlled: false,
  };
}

export function createWorld(random) {
  const state = {
    phase: 'kickoff', // kickoff | play | celebrate | fulltime
    phaseTime: 0,
    homeTeam: null, awayTeam: null,
    home: [], away: [],
    ball: { x: 640, y: 376, vx: 0, vy: 0, vz: 0, z: 0 },
    scoreHome: 0, scoreAway: 0,
    clock: MATCH_LENGTHS[1], length: MATCH_LENGTHS[1],
    owner: null, lastTouch: null,
    active: null, // the user-controlled player
    stats: { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, saves: 0 },
    possessionHome: 0, possessionAway: 0,
    powerup: null, powerTimer: 8,
    goalFlash: 0, scorer: null, ownGoal: false, lastGoal: null,
    difficulty: null, weather: 'sunny', saveCooldown: 0,
    cup: null, // { round, wins } when in cup mode
    crowdExcite: 0,
  };

  function setupMatch(homeId, awayId, difficulty, length, weather, cup) {
    state.homeTeam = teamById(homeId);
    state.awayTeam = teamById(awayId);
    state.difficulty = difficulty;
    state.length = length;
    state.clock = length;
    state.weather = weather;
    state.cup = cup || null;
    state.home = state.homeTeam.players.map((d, i) =>
      makePlayer(d, state.homeTeam.home[i], 'home', true, i));
    state.away = state.awayTeam.players.map((d, i) =>
      makePlayer(d, state.awayTeam.home[i], 'away', false, i));
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.stats = { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, saves: 0 };
    state.possessionHome = 0;
    state.possessionAway = 0;
    state.goalFlash = 0;
    state.lastGoal = null;
    state.scorer = null;
    state.crowdExcite = 0;
    state.powerup = null;
    state.powerTimer = 6 + random() * 6;
    kickoff(true);
  }

  function kickoff(homePossession) {
    const all = [...state.home, ...state.away];
    for (const p of all) {
      const ax = p.team === 'home' ? p.homeX : 1 - p.homeX;
      p.x = PITCH.x + ax * PITCH.w;
      p.y = PITCH.y + p.homeY * PITCH.h;
      p.vx = 0; p.vy = 0; p.holdTime = 0;
      p.facing = p.team === 'home' ? 0 : Math.PI;
    }
    // Forwards stand either side of the centre spot for the kickoff.
    const hf = state.home[3];
    const hf2 = state.home[4];
    const af = state.away[3];
    hf.x = 640 - 26; hf.y = 376 - 14;
    hf2.x = 640 - 26; hf2.y = 376 + 40;
    af.x = 640 + 60; af.y = 376 - 20;
    state.ball.x = 640; state.ball.y = 376;
    state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0; state.ball.z = 0;
    state.owner = homePossession ? hf : af;
    state.active = homePossession ? hf : state.home[3];
    state.active.controlled = true;
    state.phase = 'kickoff';
    state.phaseTime = 0.9;
  }

  function nearestPlayer(team, x, y) {
    const list = team === 'home' ? state.home : state.away;
    let best = null;
    let bd = Infinity;
    for (const p of list) {
      const d = dist(p.x, p.y, x, y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function updateOwner() {
    const b = state.ball;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 300) { state.owner = null; return; }
    const all = [...state.home, ...state.away];
    let best = null;
    let bd = PLAYER.controlRadius;
    for (const p of all) {
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < bd) { bd = d; best = p; }
    }
    state.owner = best;
  }

  function switchActive() {
    const cand = nearestPlayer('home', state.ball.x, state.ball.y);
    if (cand && cand.role !== 'GK' && cand !== state.active) {
      if (state.active) state.active.controlled = false;
      state.active = cand;
      cand.controlled = true;
    }
  }

  function spawnPowerup() {
    state.powerup = {
      x: PITCH.x + 120 + random() * (PITCH.w - 240),
      y: PITCH.y + 80 + random() * (PITCH.h - 160),
      kind: random() < 0.5 ? 'turbo' : 'stamina',
      t: 0,
    };
  }

  function step(dt, user) {
    // user: { dir:{x,y}, sprint, shoot, pass, switchPlayer, clickShoot:{x,y}|null }
    let events = 0;
    state.goalFlash = Math.max(0, state.goalFlash - dt);
    state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.25);

    if (state.phase === 'celebrate') {
      state.phaseTime -= dt;
      const g = stepBall(state.ball, dt);
      if (g) { /* ball already in the net, let it settle */ }
      if (state.phaseTime <= 0) kickoff(state.lastGoal === 'away');
      return events;
    }
    if (state.phase === 'fulltime') return events;
    if (state.phase === 'kickoff') {
      state.phaseTime -= dt;
      if (state.phaseTime <= 0) state.phase = 'play';
      return events;
    }

    // --- play phase ---
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'fulltime';
      return events | EVENT_FULLTIME;
    }

    const b = state.ball;
    // Power-up spawn + pickup.
    state.powerTimer -= dt;
    if (!state.powerup && state.powerTimer <= 0) spawnPowerup();
    if (state.powerup) {
      state.powerup.t += dt;
      const all = [...state.home, ...state.away];
      for (const p of all) {
        if (dist(p.x, p.y, state.powerup.x, state.powerup.y) < 30) {
          if (state.powerup.kind === 'turbo') p.boost = 4;
          else p.stamina = PLAYER.staminaMax;
          state.powerup = null;
          state.powerTimer = 9 + random() * 8;
          events |= EVENT_POWERUP;
          break;
        }
      }
      if (state.powerup && state.powerup.t > 12) {
        state.powerup = null;
        state.powerTimer = 8 + random() * 6;
      }
    }

    // Possession tracking.
    if (state.owner) {
      if (state.owner.team === 'home') state.possessionHome += dt;
      else state.possessionAway += dt;
    }

    // User-controlled player.
    const me = state.active;
    if (me) {
      const sp = me.boost > 0 ? 1.25 : 1;
      const dir = { x: user.dir.x * sp, y: user.dir.y * sp };
      movePlayer(me, dir, user.sprint, dt);
      if (state.owner === me) {
        if (user.shoot) {
          shootBall(b, me, true, user.clickShoot ? user.clickShoot.y : undefined);
          state.stats.shotsHome += 1;
          state.owner = null;
          state.lastTouch = me;
          events |= EVENT_KICK;
        } else if (user.pass) {
          const mate = passBall(b, me, state.home);
          if (mate) {
            state.stats.passesHome += 1;
            state.owner = null;
            state.lastTouch = me;
            events |= EVENT_PASS;
          }
        } else if (user.clickShoot) {
          const dx = user.clickShoot.x - b.x;
          const dy = user.clickShoot.y - b.y;
          const d = Math.hypot(dx, dy) || 1;
          b.vx = (dx / d) * 760;
          b.vy = (dy / d) * 760;
          b.vz = 120;
          state.stats.shotsHome += 1;
          state.owner = null;
          events |= EVENT_KICK;
        }
      } else if (user.shoot || user.clickShoot) {
        // Tackle: a short lunge-kick when close to the ball.
        if (dist(me.x, me.y, b.x, b.y) < 46) {
          me.facing = Math.atan2(b.y - me.y, b.x - me.x);
          kickBall(b, me, PLAYER.kickPower);
          state.owner = null;
          events |= EVENT_KICK;
        }
      }
      if (user.switchPlayer) switchActive();
    }

    // AI teammates (home, not controlled) and opponents (away).
    const diff = state.difficulty;
    for (const p of state.home) {
      if (p === me || p.role === 'GK' && state.owner !== p) {
        if (p.role === 'GK') {
          const t = aiMoveTarget(p, state.home, state.away, b, state.owner, diff, true);
          movePlayer(p, { x: (t.x - p.x) / 60, y: (t.y - p.y) / 60 }, false, dt);
        }
        continue;
      }
      aiStepPlayer(p, state.home, state.away, true, dt, diff);
    }
    for (const p of state.away) aiStepPlayer(p, state.away, state.home, false, dt, diff);

    // GK ball hold / save: if a GK owns the ball, hold then clear.
    for (const gk of [state.home[0], state.away[0]]) {
      if (state.owner === gk) {
        gk.holdTime += dt;
        if (gk.holdTime > 0.9) {
          const mates = gk.team === 'home' ? state.home : state.away;
          const mate = mates[1 + Math.floor(random() * 4)];
          kickBall(b, { facing: Math.atan2(mate.y - gk.y, mate.x - gk.x) }, 720);
          state.owner = null;
          gk.holdTime = 0;
          events |= EVENT_KICK;
        }
      }
    }

    // Dribble + ball step + goal.
    if (state.owner) dribbleBall(b, state.owner);
    const goal = stepBall(b, dt);
    if (goal) {
      if (goal === 'home') { state.scoreHome += 1; state.lastGoal = 'home'; events |= EVENT_GOAL_HOME; }
      else { state.scoreAway += 1; state.lastGoal = 'away'; events |= EVENT_GOAL_AWAY; }
      // Credit the scorer only when the last touch came from the scoring
      // side; otherwise it was a deflection or an own goal.
      state.scorer = state.lastTouch && state.lastTouch.team === goal ? state.lastTouch : null;
      state.ownGoal = !state.scorer;
      state.phase = 'celebrate';
      state.phaseTime = 2.2;
      state.goalFlash = 2.2;
      state.crowdExcite = 1;
      state.owner = null;
      return events;
    }

    // GK save: ball fast toward goal but stopped by the keeper's body.
    // (Handled by collision below.)
    const all = [...state.home, ...state.away];
    state.saveCooldown = Math.max(0, state.saveCooldown - dt);
    for (const p of all) {
      if (p.role !== 'GK') continue;
      const bs = Math.hypot(b.vx, b.vy);
      // Only a ball actually travelling toward this keeper's goal counts.
      const towardGoal = p.team === 'home' ? b.vx < -80 : b.vx > 80;
      if (state.saveCooldown <= 0 && towardGoal && bs > 420 && dist(p.x, p.y, b.x, b.y) < PLAYER.radius + BALL.radius + 4) {
        b.vx = -b.vx * 0.45 + (random() - 0.5) * 200;
        b.vy = -b.vy * 0.45 + (random() - 0.5) * 200;
        b.vz = 120;
        state.stats.saves += 1;
        state.saveCooldown = 0.8;
        events |= EVENT_SAVE;
      }
    }

    updateOwner();
    // Auto-switch control to the home player nearest the ball when defending.
    if (!state.owner || state.owner.team === 'away') {
      const cand = nearestPlayer('home', b.x, b.y);
      if (cand && cand.role !== 'GK' && cand !== me) {
        if (me) me.controlled = false;
        state.active = cand;
        cand.controlled = true;
      }
    }
    return events;
  }

  function aiStepPlayer(p, mates, foes, attackRight, dt, diff) {
    const b = state.ball;
    if (state.owner === p) {
      p.holdTime += dt;
      if (aiShouldThink(p, dt, diff, random)) {
        const act = aiBallAction(p, mates, foes, b, diff, attackRight, random);
        if (act === 'shoot') {
          if (p.team === 'away') state.stats.shotsAway += 1;
          else state.stats.shotsHome += 1;
          state.lastTouch = p;
        } else if (act === 'pass') {
          if (p.team === 'away') state.stats.passesAway += 1;
          else state.stats.passesHome += 1;
          state.lastTouch = p;
        }
      }
      const t = aiMoveTarget(p, mates, foes, b, state.owner, diff, attackRight);
      movePlayer(p, { x: (t.x - p.x) / 80, y: (t.y - p.y) / 80 }, false, dt);
      return;
    }
    if (aiShouldThink(p, dt, diff, random) || !p.target) {
      p.target = aiMoveTarget(p, mates, foes, b, state.owner, diff, attackRight);
    }
    const t = p.target || formationSpot(p, b, attackRight, 1);
    const dx = t.x - p.x;
    const dy = t.y - p.y;
    const d = Math.hypot(dx, dy);
    const speedScale = p.role === 'GK' ? 0.8 : diff.aiSpeed;
    if (d > 6) {
      movePlayer(p, { x: (dx / d) * speedScale, y: (dy / d) * speedScale }, false, dt);
    } else {
      movePlayer(p, { x: 0, y: 0 }, false, dt);
    }
  }

  return { state, setupMatch, step, kickoff, switchActive };
}
