// Kickoff Kings — boot and the one loop. The game moves between screens:
// menu (team + mode setup), play, paused and full time. Input is read once
// per frame into a pending-actions slot, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. ?shot=menu|play|goal|end
// stages a screenshot scene instead of running the loop. ?seed=N fixes it.
import { BEST_KEY, DIFFICULTIES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FULLTIME, EVENT_GOAL_AWAY, EVENT_GOAL_HOME, EVENT_KICK, EVENT_PASS, EVENT_POWERUP, EVENT_SAVE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PASS, ACTION_PAUSE, ACTION_SWITCH, createInput } from './input.js';
import { createRenderer, SCREEN_MENU, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY } from './render.js';
import { createCrowd } from './crowd.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { TEAMS } from './teams.js';

const MAX_FRAME = 0.25;

window.addEventListener('error', (e) => { document.title = 'ERR:' + e.message; });

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(random);
const crowd = createCrowd(random);
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

const setup = {
  homeId: 'foxes',
  mode: 'quick',
  difficulty: 'pro',
  length: 120,
  weather: 'sunny',
  teamButtons: [],
  optionButtons: [],
  startButton: null,
};

// Cup ladder: beat each side in turn; the final is the last round.
const CUP_LADDER = [
  { round: 'Quarter-final', nextRound: 'Semi-final', awayId: 'tigers' },
  { round: 'Semi-final', nextRound: 'Final', awayId: 'comets' },
  { round: 'Final', nextRound: null, awayId: 'sharks' },
];

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private mode */ }
}

function startMatch() {
  audio.unlock();
  const cup = setup.mode === 'cup'
    ? { round: CUP_LADDER[0].round, nextRound: CUP_LADDER[0].nextRound, index: 0 }
    : null;
  const awayId = cup ? CUP_LADDER[0].awayId : pickOpponent();
  world.setupMatch(setup.homeId, awayId, DIFFICULTIES[setup.difficulty], setup.length, setup.weather, cup);
  audio.crowdBed(true);
  audio.whistle(false);
}

function pickOpponent() {
  const others = TEAMS.filter((t) => t.id !== setup.homeId);
  return others[Math.floor(random() * others.length)].id;
}

function startNextCupRound() {
  const s = world.state;
  const idx = s.cup.index + 1;
  const leg = CUP_LADDER[idx];
  if (!leg) return false;
  world.setupMatch(setup.homeId, leg.awayId, DIFFICULTIES[setup.difficulty], setup.length, setup.weather,
    { round: leg.round, nextRound: leg.nextRound, index: idx });
  audio.whistle(false);
  return true;
}

function runShot(name) {
  const scene = stageShot(name, world, setup);
  if (name === 'goal' && world.state.phase === 'celebrate') crowd.burst(1080, 300);
  window.__shotScore = `${world.state.scoreHome}-${world.state.scoreAway}`;
  window.__shotPhase = world.state.phase;
  let painted = 0;
  function paint() {
    renderer.draw(world, crowd, scene.screen, setup, performance.now() / 1000, 3);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_MENU;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  // One-shot combat presses, set by handleActions, consumed by the next step.
  let pending = { shoot: false, pass: false, switchPlayer: false, clickShoot: null };

  function announce(message) { status.textContent = message; }

  function goalDiff() { return world.state.scoreHome - world.state.scoreAway; }

  function endMatch() {
    screen = SCREEN_OVER;
    audio.whistle(true);
    audio.crowdBed(false);
    if (goalDiff() > best) { best = goalDiff(); saveBest(best); }
    announce(`Full time. ${world.state.homeTeam.name} ${world.state.scoreHome}, ${world.state.awayTeam.name} ${world.state.scoreAway}.`);
  }

  function handleMenuClick(click) {
    if (!click) return false;
    for (let i = 0; i < TEAMS.length; i += 1) {
      const x = 90 + i * 285;
      if (click.x >= x && click.x <= x + 260 && click.y >= 240 && click.y <= 390) {
        setup.homeId = TEAMS[i].id;
        audio.click();
        return true;
      }
    }
    for (const b of setup.optionButtons || []) {
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        if (b.key === 'length') setup.length = Number(b.value);
        else setup[b.key] = b.value;
        audio.click();
        return true;
      }
    }
    const sb = setup.startButton;
    if (sb && click.x >= sb.x && click.x <= sb.x + sb.w && click.y >= sb.y && click.y <= sb.y + sb.h) {
      startMatch();
      screen = SCREEN_PLAY;
      announce(`Kick off! ${world.state.homeTeam.name} versus ${world.state.awayTeam.name}.`);
      return true;
    }
    return false;
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_MUTE) {
      announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_MENU) {
      if (click) handleMenuClick(click);
      else if (actions & ACTION_CONFIRM) {
        startMatch();
        screen = SCREEN_PLAY;
        announce(`Kick off! ${world.state.homeTeam.name} versus ${world.state.awayTeam.name}.`);
      }
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) {
        const s = world.state;
        if (s.cup && s.scoreHome > s.scoreAway && s.cup.nextRound) {
          if (startNextCupRound()) {
            screen = SCREEN_PLAY;
            announce(`Kick off! Next round: ${world.state.cup.round}.`);
            return;
          }
        }
        startMatch();
        screen = SCREEN_PLAY;
        announce(`Kick off! ${world.state.homeTeam.name} versus ${world.state.awayTeam.name}.`);
      } else if (actions & ACTION_PAUSE) {
        screen = SCREEN_MENU;
        audio.crowdBed(false);
      }
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    // SCREEN_PLAY:
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_CONFIRM) pending.shoot = true;
    if (actions & ACTION_PASS) pending.pass = true;
    if (actions & ACTION_SWITCH) pending.switchPlayer = true;
    if (click) pending.clickShoot = { x: click.x, y: click.y };
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const user = {
      dir: input.direction(),
      sprint: input.sprinting(),
      shoot: pending.shoot,
      pass: pending.pass,
      switchPlayer: pending.switchPlayer,
      clickShoot: pending.clickShoot,
    };
    pending = { shoot: false, pass: false, switchPlayer: false, clickShoot: null };
    const events = world.step(STEP, user);
    if (events & EVENT_FULLTIME) endMatch();
    else if (events & (EVENT_GOAL_HOME | EVENT_GOAL_AWAY)) {
      audio.goalCheer();
      crowd.burst(world.state.lastGoal === 'home' ? 1080 : 200, 300);
      announce(`Goal! ${world.state.scoreHome} - ${world.state.scoreAway}.`);
    } else if (events & EVENT_KICK) audio.kick(0.8);
    else if (events & EVENT_PASS) audio.pass();
    else if (events & EVENT_POWERUP) audio.powerup();
    else if (events & EVENT_SAVE) audio.kick(0.4);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    handleActions();
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
      if (screen !== SCREEN_PLAY) accumulator = 0;
      crowd.step(dt, world.state.crowdExcite);
    } else {
      accumulator = 0;
      if (screen === SCREEN_MENU) crowd.step(dt, 0);
    }
    renderer.draw(world, crowd, screen, setup, time, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Kickoff Kings. Choose your team and press Kick Off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
