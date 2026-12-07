// Kickoff Kings — tuning, pitch geometry, colours and match options.
// One place for every number the rest of the game reads, so balancing is
// editing this file and nothing else. Logical playfield is 1280x720; the
// renderer scales it to the window, so no rule depends on screen size.
export const FIELD = { width: 1280, height: 720 };
export const PITCH = { x: 56, y: 96, w: 1168, h: 560 };
export const GOAL = { mouth: 150, depth: 30 };
export const STEP = 1 / 60;
export const MATCH_LENGTHS = [60, 120, 180]; // real seconds per match
export const MATCH_LABELS = ['1:00 Blitz', '2:00 Classic', '3:00 Epic'];

export const PLAYER = {
  radius: 15,
  walkSpeed: 235,
  sprintSpeed: 335,
  accel: 2600,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 13,
  kickPower: 520,
  shootPower: 880,
  passPower: 470,
  controlRadius: 34,
};

export const BALL = {
  radius: 9,
  friction: 0.42, // per-second exponential damping
  bounce: 0.62,
  maxSpeed: 1150,
};

export const DIFFICULTIES = {
  amateur: { label: 'Amateur', aiSpeed: 0.82, aiReact: 0.55, aiShoot: 0.45, gkSkill: 0.55 },
  pro: { label: 'Pro', aiSpeed: 0.95, aiReact: 0.8, aiShoot: 0.7, gkSkill: 0.75 },
  legend: { label: 'Legend', aiSpeed: 1.08, aiReact: 1.0, aiShoot: 0.9, gkSkill: 0.92 },
};

export const WEATHERS = {
  sunny: { label: 'Sunny', rain: 0, night: false, tint: null },
  rain: { label: 'Rain', rain: 1, night: false, tint: 'rgba(40,70,110,0.10)' },
  night: { label: 'Night Lights', rain: 0, night: true, tint: 'rgba(8,12,40,0.22)' },
};

export const PALETTE = {
  backdrop: '#0b1020',
  grassA: '#2f9e44',
  grassB: '#2a8f3d',
  line: 'rgba(255,255,255,0.85)',
  stand: '#1c2340',
  hud: '#10182e',
  hudEdge: '#2b3a5e',
  text: '#f4f7ff',
  muted: '#aab6d3',
  gold: '#ffd23f',
  home: '#ff5a3c',
  away: '#2f7bff',
  ball: '#ffffff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'kickoff-kings.best';
