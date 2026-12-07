// The crowd and the weather: a stands-full of tiny fans who bounce when
// their team scores, confetti that bursts on a goal, and rain streaks.
// State lives here so the renderer only paints what this module tracks.
import { PITCH } from './config.js';

const CROWD_COLORS = ['#ff5a3c', '#2f7bff', '#ffd23f', '#f4f7ff', '#8b5cf6', '#f59e0b', '#7fe7ff'];

export function createCrowd(random) {
  const fans = [];
  // Fans fill the stands on all four sides, outside the pitch.
  for (let i = 0; i < 520; i += 1) {
    const side = Math.floor(random() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) { x = 20 + random() * (PITCH.x - 40); y = 100 + random() * 540; }
    else if (side === 1) { x = PITCH.x + PITCH.w + 20 + random() * (PITCH.x - 40); y = 100 + random() * 540; }
    else if (side === 2) { x = 60 + random() * 1160; y = 67 + random() * 10; }
    else { x = 60 + random() * 1160; y = PITCH.y + PITCH.h + 20 + random() * 12; }
    fans.push({
      x, y,
      color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
      phase: random() * Math.PI * 2,
      speed: 4 + random() * 4,
    });
  }
  const confetti = [];
  const rain = [];
  for (let i = 0; i < 130; i += 1) {
    rain.push({ x: random() * 1280, y: random() * 720, s: 500 + random() * 300 });
  }
  return {
    fans,
    confetti,
    rain,
    burst(x, y) {
      for (let i = 0; i < 160; i += 1) {
        confetti.push({
          x, y,
          vx: (random() - 0.5) * 420,
          vy: -120 - random() * 320,
          color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
          life: 1.6 + random() * 0.9,
          size: 3 + random() * 4,
        });
      }
    },
    step(dt, excite) {
      for (let i = confetti.length - 1; i >= 0; i -= 1) {
        const c = confetti[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 520 * dt;
        c.life -= dt;
        if (c.life <= 0 || c.y > 720) confetti.splice(i, 1);
      }
      for (const r of rain) {
        r.y += r.s * dt;
        r.x -= r.s * 0.18 * dt;
        if (r.y > 720) { r.y = -10; r.x = random() * 1400; }
      }
    },
  };
}
