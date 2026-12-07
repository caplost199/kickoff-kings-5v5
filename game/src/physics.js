// Ball and player physics: movement with acceleration and stamina, ball
// friction and wall bounces, goal detection, dribbling (the ball rides just
// ahead of its owner), and the three ball actions — kick, pass, shoot.
// No drawing and no input here: callers pass a direction and an action.
import { BALL, FIELD, GOAL, PITCH, PLAYER } from './config.js';

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clampToPitch(p, r) {
  p.x = Math.min(PITCH.x + PITCH.w - r, Math.max(PITCH.x + r, p.x));
  p.y = Math.min(PITCH.y + PITCH.h - r, Math.max(PITCH.y + r, p.y));
}

/** Move one player toward `dir` (unit-ish x/y), sprinting if allowed. */
export function movePlayer(p, dir, sprint, dt) {
  const wantSprint = sprint && p.stamina > 1 && (dir.x !== 0 || dir.y !== 0);
  const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  const len = Math.hypot(dir.x, dir.y) || 1;
  const tx = (dir.x / len) * speed;
  const ty = (dir.y / len) * speed;
  p.vx += Math.max(-PLAYER.accel * dt, Math.min(PLAYER.accel * dt, tx - p.vx));
  p.vy += Math.max(-PLAYER.accel * dt, Math.min(PLAYER.accel * dt, ty - p.vy));
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p, PLAYER.radius);
  if (wantSprint) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
  if (p.boost > 0) p.boost = Math.max(0, p.boost - dt);
  p.facing = dir.x !== 0 || dir.y !== 0 ? Math.atan2(dir.y, dir.x) : p.facing;
}

/** Advance the ball one step. Returns 'home' | 'away' when a goal is scored. */
export function stepBall(ball, dt) {
  const damp = Math.exp(-BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Shot rise: a hard shot lifts; the shadow stays on the ground.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL.mouth / 2;
  // Left / right goal lines.
  if (ball.x - BALL.radius < PITCH.x) {
    if (inMouth && ball.z < 26) return 'away'; // ball in left goal: away team scores
    ball.x = PITCH.x + BALL.radius;
    ball.vx = Math.abs(ball.vx) * BALL.bounce;
  }
  if (ball.x + BALL.radius > PITCH.x + PITCH.w) {
    if (inMouth && ball.z < 26) return 'home';
    ball.x = PITCH.x + PITCH.w - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * BALL.bounce;
  }
  if (ball.y - BALL.radius < PITCH.y) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * BALL.bounce;
  }
  if (ball.y + BALL.radius > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * BALL.bounce;
  }
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > BALL.maxSpeed) {
    ball.vx = (ball.vx / sp) * BALL.maxSpeed;
    ball.vy = (ball.vy / sp) * BALL.maxSpeed;
  }
  return null;
}

/** Soft dribble: when the owner runs, the ball is nudged to ride ahead. */
export function dribbleBall(ball, owner) {
  const d = dist(ball.x, ball.y, owner.x, owner.y);
  if (d > PLAYER.controlRadius + 6) return;
  const ahead = 22;
  const tx = owner.x + Math.cos(owner.facing) * ahead;
  const ty = owner.y + Math.sin(owner.facing) * ahead;
  ball.x += (tx - ball.x) * 0.35;
  ball.y += (ty - ball.y) * 0.35;
  const bs = Math.hypot(ball.vx, ball.vy);
  if (bs > 260) { ball.vx *= 0.9; ball.vy *= 0.9; }
}

/** A short kick in the kicker's facing direction (tackle / clearance). */
export function kickBall(ball, from, power) {
  const a = from.facing;
  ball.vx = Math.cos(a) * power;
  ball.vy = Math.sin(a) * power;
  ball.vz = power * 0.12;
}

/** Pass to a teammate: lead the receiver a little. Returns the receiver. */
export function passBall(ball, from, mates) {
  let best = null;
  let bestScore = -Infinity;
  const fx = Math.cos(from.facing);
  const fy = Math.sin(from.facing);
  for (const m of mates) {
    if (m === from) continue;
    const dx = m.x - from.x;
    const dy = m.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const forward = (dx * fx + dy * fy) / d; // 1 = straight ahead
    const score = forward * 2 - d / 500;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (!best) return null;
  const dx = best.x + best.vx * 0.25 - ball.x;
  const dy = best.y + best.vy * 0.25 - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const power = Math.min(PLAYER.passPower + d * 0.55, 780);
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.vz = 40;
  return best;
}

/** Shoot at a goal. `attackRight` = this team attacks the right goal. */
export function shootBall(ball, from, attackRight, aimY) {
  const gx = attackRight ? PITCH.x + PITCH.w : PITCH.x;
  const cy = PITCH.y + PITCH.h / 2;
  const gy = aimY !== undefined ? aimY : cy + (from.y - cy) * 0.25;
  const dx = gx - ball.x;
  const dy = gy - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const power = Math.min(PLAYER.shootPower, 620 + d * 0.55);
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.vz = 150 + d * 0.12;
}
