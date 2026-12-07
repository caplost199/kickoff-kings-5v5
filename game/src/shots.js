// Screenshot scenes behind ?shot=menu|play|goal|end (with &seed=N). Each one
// plays the real rules forward from a fresh world with a simple autopilot —
// chase the ball, shoot when in range — so the frame is what a real match
// looks like and the same seed always gives the same frame. Paints twice
// and sets window.__shotReady for the screenshot tool.
import { STEP } from './config.js';
import { EVENT_FULLTIME, EVENT_GOAL_HOME } from './world.js';
import { SCREEN_MENU, SCREEN_OVER, SCREEN_PLAY } from './render.js';
import { dist } from './physics.js';

const PLAY_SECONDS = 38;
const GOAL_SECONDS = 40;
const END_SECONDS = 130;

/** Steer the active player at the ball; shoot in range, pass when pressed. */
function autopilotUser(world) {
  const s = world.state;
  const me = s.active;
  const b = s.ball;
  if (!me) return { dir: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, switchPlayer: false, clickShoot: null };
  const d = dist(me.x, me.y, b.x, b.y);
  const owner = s.owner === me;
  const goalX = 1224;
  const goalY = 376;
  let dir = { x: 0, y: 0 };
  if (owner) {
    const gd = dist(me.x, me.y, goalX, goalY);
    dir = { x: (goalX - me.x) / (gd || 1), y: (goalY - me.y) / (gd || 1) };
    return { dir, sprint: gd > 200, shoot: gd < 240, pass: false, switchPlayer: false, clickShoot: null };
  }
  dir = { x: (b.x - me.x) / (d || 1), y: (b.y - me.y) / (d || 1) };
  return { dir, sprint: d > 160, shoot: false, pass: false, switchPlayer: false, clickShoot: null };
}

function runMatch(world, seconds, wantGoal) {
  let goalSeen = false;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, autopilotUser(world));
    if (events & EVENT_GOAL_HOME) goalSeen = true;
    if (events & EVENT_FULLTIME) break;
    if (wantGoal && goalSeen) return true;
  }
  return goalSeen;
}

export function stageShot(name, world, setup) {
  if (name === 'menu' || name === 'start') {
    return { screen: SCREEN_MENU, setup };
  }
  if (name === 'play') {
    world.setupMatch('foxes', 'sharks', world.state.difficulty || { label: 'Pro', aiSpeed: 0.95, aiReact: 0.8, aiShoot: 0.7, gkSkill: 0.75 }, 120, 'sunny', null);
    runMatch(world, PLAY_SECONDS, false);
    return { screen: SCREEN_PLAY, setup };
  }
  if (name === 'goal') {
    world.setupMatch('foxes', 'sharks', world.state.difficulty || { label: 'Pro', aiSpeed: 0.95, aiReact: 0.8, aiShoot: 0.7, gkSkill: 0.75 }, 180, 'sunny', null);
    // Try a few seeds' worth of play until a goal lands; else force one.
    let scored = runMatch(world, GOAL_SECONDS, true);
    if (!scored) {
      // Forced finish, placed where the keeper cannot reach it: tight to the
      // line, high in the mouth's top corner, at full pace.
      const s = world.state;
      s.ball.x = 1190; s.ball.y = 306; s.ball.vx = 1150; s.ball.vy = 0; s.ball.vz = 0; s.ball.z = 0;
      s.lastTouch = s.home[4];
      for (let i = 0; i < 1.2 / STEP; i += 1) {
        const ev = world.step(STEP, { dir: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, switchPlayer: false, clickShoot: null });
        if (ev & EVENT_GOAL_HOME) { scored = true; break; }
      }
    }
    return { screen: SCREEN_PLAY, setup };
  }
  // end: play a short match to full time.
  world.setupMatch('foxes', 'comets', world.state.difficulty || { label: 'Pro', aiSpeed: 0.95, aiReact: 0.8, aiShoot: 0.7, gkSkill: 0.75 }, 60, 'night', null);
  runMatch(world, END_SECONDS, false);
  return { screen: SCREEN_OVER, setup };
}
