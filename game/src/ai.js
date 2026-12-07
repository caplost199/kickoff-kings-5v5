// Opponent and teammate brains. Pure decisions, no drawing: each call returns
// where a player should run and what it should do with the ball.
//  - chase: the closest outfielders press the ball carrier; the rest hold a
//    formation that slides toward the ball, so the team keeps its shape.
//  - goalkeeper: shuffles along the goal line tracking the ball, dives out
//    when it comes close, and clears it upfield.
//  - withBall: dribble toward the enemy goal, pass when pressed, shoot in range.
import { FIELD, GOAL, PITCH, PLAYER } from './config.js';
import { dist, kickBall, passBall, shootBall } from './physics.js';

function goalCentre(attackRight) {
  return { x: attackRight ? PITCH.x + PITCH.w : PITCH.x, y: PITCH.y + PITCH.h / 2 };
}

function nearestTo(players, x, y) {
  let best = null;
  let bd = Infinity;
  for (const p of players) {
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

/** Formation anchor for a player, shifted toward the ball. */
export function formationSpot(p, ball, attackRight, teamShift) {
  const hx = p.homeX;
  const hy = p.homeY;
  const ax = attackRight ? hx : 1 - hx;
  const baseX = PITCH.x + ax * PITCH.w;
  const baseY = PITCH.y + hy * PITCH.h;
  const pull = 0.22;
  return {
    x: baseX + (ball.x - baseX) * pull * teamShift,
    y: baseY + (ball.y - baseY) * pull * teamShift,
  };
}

/** Decide one AI player's movement target. Returns {x, y} to run toward. */
export function aiMoveTarget(p, mates, foes, ball, owner, diff, attackRight) {
  const goal = goalCentre(attackRight);
  if (p.role === 'GK') {
    // Shuffle on the line; rush out only when the ball is close and loose.
    const lineX = attackRight ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
    const cy = PITCH.y + PITCH.h / 2;
    const trackY = cy + (ball.y - cy) * 0.55;
    const ballNear = dist(ball.x, ball.y, lineX, trackY) < 190 && owner !== p;
    if (ballNear) return { x: ball.x, y: ball.y };
    return { x: lineX, y: trackY };
  }
  if (owner === p) {
    // With the ball: run at the goal, veering away from the nearest foe.
    const foe = nearestTo(foes, p.x, p.y);
    let tx = goal.x;
    let ty = goal.y + (p.y - goal.y) * 0.3;
    if (foe && dist(foe.x, foe.y, p.x, p.y) < 90) {
      const away = Math.atan2(p.y - foe.y, p.x - foe.x);
      tx = p.x + Math.cos(away) * 120;
      ty = p.y + Math.sin(away) * 120;
    }
    return { x: tx, y: ty };
  }
  const ballOwnerIsFoe = owner && owner.team !== p.team;
  const closest = nearestTo(mates.filter((m) => m.role !== 'GK'), ball.x, ball.y);
  if (ballOwnerIsFoe && closest === p) {
    return { x: ball.x, y: ball.y }; // press the carrier
  }
  if (!owner && closest === p) {
    return { x: ball.x, y: ball.y }; // loose ball: chase it
  }
  const spot = formationSpot(p, ball, attackRight, 1);
  return spot;
}

/** When an AI player owns the ball, decide pass / shoot / dribble. */
export function aiBallAction(p, mates, foes, ball, diff, attackRight, random) {
  const goal = goalCentre(attackRight);
  const dGoal = dist(p.x, p.y, goal.x, goal.y);
  const presser = nearestTo(foes, p.x, p.y);
  const pressed = presser && dist(presser.x, presser.y, p.x, p.y) < 64;
  if (p.role === 'GK') {
    // Clear upfield after a short hold.
    if (p.holdTime > 0.9) {
      const mate = mates.filter((m) => m.role !== 'GK')[Math.floor(random() * 4)];
      kickBall(ball, { facing: Math.atan2(mate.y - p.y, mate.x - p.x) }, 700);
      p.holdTime = 0;
      return 'clear';
    }
    return null;
  }
  if (dGoal < 250 && random() < diff.aiShoot) {
    const spread = (random() - 0.5) * GOAL.mouth * 0.7;
    shootBall(ball, p, attackRight, goal.y + spread);
    return 'shoot';
  }
  if (pressed && random() < 0.75) {
    const mate = passBall(ball, p, mates);
    return mate ? 'pass' : null;
  }
  if (dGoal < 380 && random() < diff.aiShoot * 0.35) {
    shootBall(ball, p, attackRight, goal.y + (random() - 0.5) * GOAL.mouth * 0.6);
    return 'shoot';
  }
  return null;
}

/** Reaction delay: higher difficulties decide more often. */
export function aiShouldThink(p, dt, diff, random) {
  p.think -= dt;
  if (p.think > 0) return false;
  p.think = 0.12 + (1 - diff.aiReact) * 0.25 + random() * 0.08;
  return true;
}
