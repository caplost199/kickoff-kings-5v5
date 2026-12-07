// Drawing only: pitch, stands, goals, players, ball, HUD, menus and banners.
// The 1280x720 playfield is scaled to fit the window and centred. All text
// is canvas text; all art is drawn shapes, so the game needs no image files.
import { BALL, FIELD, GOAL, MATCH_LABELS, MATCH_LENGTHS, PALETTE, PITCH, PLAYER } from './config.js';
import { DIFFICULTIES, WEATHERS } from './config.js';
import { TEAMS } from './teams.js';

export const SCREEN_MENU = 'menu';
export const SCREEN_SETUP = 'setup';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = size + (weight || '');
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`.trim());
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawStands(crowd, time, excite) {
    context.fillStyle = PALETTE.stand;
    context.fillRect(0, 64, FIELD.width, FIELD.height - 64);
    // Ad boards between stands and pitch.
    const ads = ['KICKOFF KINGS', 'FOX ENERGY', 'SHARK COLA', 'COMET SPORTS', 'TIGER BOOTS', 'GOAL! GOAL!'];
    context.font = 'bold 15px ' + FONT;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (let i = 0; i < 6; i += 1) {
      const x = 90 + i * 200;
      context.fillStyle = i % 2 ? '#f4f7ff' : '#ffd23f';
      context.fillRect(x, PITCH.y - 16, 180, 13);
      context.fillStyle = '#10182e';
      context.fillText(ads[i], x + 90, PITCH.y - 9);
      context.fillStyle = i % 2 ? '#ffd23f' : '#f4f7ff';
      context.fillRect(x, PITCH.y + PITCH.h + 3, 180, 13);
      context.fillStyle = '#10182e';
      context.fillText(ads[(i + 3) % 6], x + 90, PITCH.y + PITCH.h + 10);
    }
    // Fans: dots that bob; the bounce grows with excitement.
    for (const f of crowd.fans) {
      const bounce = excite > 0 ? Math.abs(Math.sin(time * f.speed + f.phase)) * 7 * excite : Math.abs(Math.sin(time * 1.2 + f.phase)) * 1.2;
      context.fillStyle = f.color;
      context.beginPath();
      context.arc(f.x, f.y - bounce, 3.1, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPitch() {
    // Mowed stripes.
    for (let i = 0; i < 8; i += 1) {
      context.fillStyle = i % 2 ? PALETTE.grassA : PALETTE.grassB;
      context.fillRect(PITCH.x + (i * PITCH.w) / 8, PITCH.y, PITCH.w / 8, PITCH.h);
    }
    context.strokeStyle = PALETTE.line;
    context.lineWidth = 3;
    context.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line + centre circle + spot.
    context.beginPath();
    context.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
    context.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
    context.stroke();
    context.beginPath();
    context.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 78, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.line;
    context.beginPath();
    context.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
    context.fill();
    // Penalty boxes, six-yard boxes, arcs, spots.
    for (const left of [true, false]) {
      const bx = left ? PITCH.x : PITCH.x + PITCH.w - 150;
      context.strokeRect(bx, PITCH.y + 130, 150, PITCH.h - 260);
      const sx = left ? PITCH.x : PITCH.x + PITCH.w - 62;
      context.strokeRect(sx, PITCH.y + 200, 62, PITCH.h - 400);
      context.beginPath();
      context.arc(left ? PITCH.x + 150 : PITCH.x + PITCH.w - 150, PITCH.y + PITCH.h / 2, 58, left ? -Math.PI / 3 : Math.PI * 2 / 3, left ? Math.PI / 3 : Math.PI * 4 / 3);
      context.stroke();
      context.beginPath();
      context.arc(left ? PITCH.x + 108 : PITCH.x + PITCH.w - 108, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
      context.fill();
      // Corner arcs.
      const cx = left ? PITCH.x : PITCH.x + PITCH.w;
      const cyTop = PITCH.y;
      const cyBot = PITCH.y + PITCH.h;
      context.beginPath();
      context.arc(cx, cyTop, 16, left ? 0 : Math.PI / 2, left ? Math.PI / 2 : Math.PI);
      context.stroke();
      context.beginPath();
      context.arc(cx, cyBot, 16, left ? -Math.PI / 2 : Math.PI, left ? 0 : Math.PI * 3 / 2);
      context.stroke();
    }
  }

  function drawGoals() {
    const cy = PITCH.y + PITCH.h / 2;
    for (const left of [true, false]) {
      const gx = left ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
      // Net: white mesh on dark.
      context.fillStyle = 'rgba(244,247,255,0.92)';
      context.fillRect(gx, cy - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
      context.strokeStyle = 'rgba(16,24,46,0.5)';
      context.lineWidth = 1;
      for (let i = 1; i < 6; i += 1) {
        context.beginPath();
        context.moveTo(gx + (i * GOAL.depth) / 6, cy - GOAL.mouth / 2);
        context.lineTo(gx + (i * GOAL.depth) / 6, cy + GOAL.mouth / 2);
        context.stroke();
      }
      for (let i = 1; i < 8; i += 1) {
        context.beginPath();
        context.moveTo(gx, cy - GOAL.mouth / 2 + (i * GOAL.mouth) / 8);
        context.lineTo(gx + GOAL.depth, cy - GOAL.mouth / 2 + (i * GOAL.mouth) / 8);
        context.stroke();
      }
      // Posts.
      context.fillStyle = '#ffffff';
      context.fillRect(left ? PITCH.x - 4 : PITCH.x + PITCH.w, cy - GOAL.mouth / 2 - 4, 5, 8);
      context.fillRect(left ? PITCH.x - 4 : PITCH.x + PITCH.w, cy + GOAL.mouth / 2 - 4, 5, 8);
    }
  }

  function drawPlayer(p, team, isActive, time) {
    const boost = p.boost > 0;
    // Shadow + ring for the controlled player.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.ellipse(p.x, p.y + PLAYER.radius - 2, 14, 5, 0, 0, Math.PI * 2);
    context.fill();
    if (isActive) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(p.x, p.y, PLAYER.radius + 6 + Math.sin(time * 6) * 1.5, 0, Math.PI * 2);
      context.stroke();
    }
    // Body: kit circle with trim ring, role-coloured.
    context.fillStyle = boost ? '#ffd23f' : team.color;
    context.beginPath();
    context.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = team.trim;
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(p.x, p.y, PLAYER.radius - 1.5, 0, Math.PI * 2);
    context.stroke();
    // Direction tick.
    context.strokeStyle = 'rgba(255,255,255,0.9)';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(p.x, p.y);
    context.lineTo(p.x + Math.cos(p.facing) * (PLAYER.radius + 4), p.y + Math.sin(p.facing) * (PLAYER.radius + 4));
    context.stroke();
    // Number.
    text(String(p.num), p.x, p.y + 5, 15, '#ffffff', 'center', 'bold');
    // Stamina bar under the controlled player.
    if (isActive) {
      context.fillStyle = 'rgba(0,0,0,0.5)';
      context.fillRect(p.x - 20, p.y + PLAYER.radius + 8, 40, 5);
      context.fillStyle = p.stamina > 30 ? '#7CFC66' : '#ff5a3c';
      context.fillRect(p.x - 20, p.y + PLAYER.radius + 8, 40 * (p.stamina / 100), 5);
    }
    // Name tag for forwards on the active side.
    if (isActive) text(p.name, p.x, p.y - PLAYER.radius - 10, 13, '#ffffff', 'center', 'bold');
  }

  function drawBall(ball) {
    // Shadow on the ground, then the ball above it by its height z.
    context.fillStyle = 'rgba(0,0,0,0.3)';
    context.beginPath();
    context.ellipse(ball.x, ball.y + 4, 9, 3.5, 0, 0, Math.PI * 2);
    context.fill();
    const by = ball.y - ball.z * 0.55;
    const r = BALL.radius + ball.z * 0.02;
    context.fillStyle = PALETTE.ball;
    context.beginPath();
    context.arc(ball.x, by, r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#10182e';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(ball.x, by, r, 0, Math.PI * 2);
    context.stroke();
    // Pentagon patch + motion trail.
    context.fillStyle = '#10182e';
    context.beginPath();
    context.arc(ball.x, by, 3.2, 0, Math.PI * 2);
    context.fill();
    const sp = Math.hypot(ball.vx, ball.vy);
    if (sp > 380) {
      context.strokeStyle = 'rgba(255,255,255,0.55)';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(ball.x - (ball.vx / sp) * 26, by - (ball.vy / sp) * 26);
      context.lineTo(ball.x - (ball.vx / sp) * 6, by - (ball.vy / sp) * 6);
      context.stroke();
    }
  }

  function drawPowerup(pu, time) {
    if (!pu) return;
    const bob = Math.sin(time * 5 + pu.x) * 4;
    const y = pu.y + bob;
    context.fillStyle = pu.kind === 'turbo' ? '#ffd23f' : '#7CFC66';
    context.beginPath();
    context.arc(pu.x, y, 13, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#10182e';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(pu.x, y, 13, 0, Math.PI * 2);
    context.stroke();
    text(pu.kind === 'turbo' ? '⚡' : '+', pu.x, y + 5, 14, '#10182e', 'center', 'bold');
  }

  function clockText(clock) {
    const total = Math.max(0, Math.ceil(clock));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function drawHud(world) {
    const s = world.state;
    // Top bar.
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, 64);
    context.fillStyle = PALETTE.hudEdge;
    context.fillRect(0, 64, FIELD.width, 3);
    // Home chip.
    context.fillStyle = s.homeTeam.color;
    roundRect(16, 10, 300, 44, 8);
    context.fill();
    text(s.homeTeam.short, 30, 40, 22, '#ffffff', 'left', 'bold');
    text(s.homeTeam.name, 92, 40, 17, '#ffffff', 'left');
    // Away chip.
    context.fillStyle = s.awayTeam.color;
    roundRect(FIELD.width - 316, 10, 300, 44, 8);
    context.fill();
    text(s.awayTeam.short, FIELD.width - 302, 40, 22, '#ffffff', 'left', 'bold');
    text(s.awayTeam.name, FIELD.width - 240, 40, 17, '#ffffff', 'left');
    // Score + clock in the middle.
    context.fillStyle = '#0b1020';
    roundRect(340, 8, 600, 48, 8);
    context.fill();
    context.strokeStyle = PALETTE.hudEdge;
    context.lineWidth = 2;
    roundRect(340, 8, 600, 48, 8);
    context.stroke();
    text(`${s.scoreHome}  -  ${s.scoreAway}`, 560, 44, 30, PALETTE.gold, 'center', 'bold');
    text(clockText(s.clock), 720, 44, 30, PALETTE.text, 'center', 'bold');
    const possTotal = s.possessionHome + s.possessionAway;
    const poss = possTotal > 0 ? Math.round((s.possessionHome / possTotal) * 100) : 50;
    text(`POS ${poss}%`, 850, 40, 16, PALETTE.muted, 'center');
    text(s.cup ? `CUP · ${s.cup.round}` : 'QUICK MATCH', 420, 40, 15, PALETTE.muted, 'center', 'bold');
  }

  function drawBanner(lines, sub, color) {
    context.fillStyle = 'rgba(11,16,32,0.72)';
    context.fillRect(0, 250, FIELD.width, 150);
    text(lines, FIELD.width / 2, 320, 64, color || PALETTE.gold, 'center', 'bold');
    if (sub) text(sub, FIELD.width / 2, 366, 24, PALETTE.text, 'center');
  }

  function button(x, y, w, h, label, active, small) {
    context.fillStyle = active ? PALETTE.gold : '#22304f';
    roundRect(x, y, w, h, 10);
    context.fill();
    context.strokeStyle = active ? '#ffffff' : PALETTE.hudEdge;
    context.lineWidth = 2;
    roundRect(x, y, w, h, 10);
    context.stroke();
    text(label, x + w / 2, y + h / 2 + (small ? 6 : 8), small ? 17 : 21, active ? '#10182e' : PALETTE.text, 'center', 'bold');
    return { x, y, w, h };
  }

  function drawMenu(setup) {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Mini pitch backdrop.
    context.save();
    context.globalAlpha = 0.25;
    drawPitch();
    context.restore();
    text('⚽ KICKOFF KINGS', FIELD.width / 2, 130, 64, PALETTE.gold, 'center', 'bold');
    text('Five-a-side street soccer — outplay, outrun, outscore.', FIELD.width / 2, 172, 22, PALETTE.text, 'center');
    text('Pick your side, pick a mode, and the crowd does the rest.', FIELD.width / 2, 202, 18, PALETTE.muted, 'center');
    // Team cards.
    setup.teamButtons = [];
    TEAMS.forEach((t, i) => {
      const x = 90 + i * 285;
      const active = setup.homeId === t.id;
      context.fillStyle = active ? t.color : '#1c2340';
      roundRect(x, 240, 260, 150, 12);
      context.fill();
      context.strokeStyle = active ? '#ffffff' : t.color;
      context.lineWidth = active ? 4 : 2;
      roundRect(x, 240, 260, 150, 12);
      context.stroke();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(x + 130, 292, 26, 0, Math.PI * 2);
      context.fill();
      text(t.short, x + 130, 300, 20, t.color, 'center', 'bold');
      text(t.name, x + 130, 342, 20, '#ffffff', 'center', 'bold');
      text(`"${t.motto}"`, x + 130, 370, 13, active ? '#ffffff' : PALETTE.muted, 'center');
    });
    // Mode / difficulty / length rows.
    const rows = [
      { label: 'MODE', key: 'mode', options: [['quick', 'Quick Match'], ['cup', 'Cup Run']] },
      { label: 'DIFFICULTY', key: 'difficulty', options: Object.entries(DIFFICULTIES).map(([k, v]) => [k, v.label]) },
      { label: 'MATCH LENGTH', key: 'length', options: MATCH_LENGTHS.map((l, i) => [String(l), MATCH_LABELS[i]]) },
      { label: 'WEATHER', key: 'weather', options: Object.entries(WEATHERS).map(([k, v]) => [k, v.label]) },
    ];
    setup.optionButtons = [];
    rows.forEach((row, ri) => {
      const y = 420 + ri * 52;
      text(row.label, 120, y + 22, 16, PALETTE.muted, 'left', 'bold');
      let x = 300;
      row.options.forEach(([val, label]) => {
        const cur = String(setup[row.key]);
        const active = cur === val;
        const w = 40 + label.length * 10;
        const b = button(x, y, w, 38, label, active, true);
        setup.optionButtons.push({ ...b, key: row.key, value: val });
        x += w + 12;
      });
    });
    setup.startButton = button(440, 640, 400, 52, setup.mode === 'cup' ? 'START CUP RUN  ▶' : 'KICK OFF  ▶', true);
    text('Move: WASD / Arrows · Sprint: Shift · Pass: X · Shoot: Space · Aim shot: mouse click · Switch: Q · Pause: P', FIELD.width / 2, 716 - 8, 15, PALETTE.muted, 'center');
  }

  function drawPaused(world) {
    drawBanner('PAUSED', 'Press P or click to resume · M mute · Q switch player');
  }

  function drawOver(world, best) {
    const s = world.state;
    const won = s.scoreHome > s.scoreAway;
    const draw = s.scoreHome === s.scoreAway;
    const result = won ? 'YOU WIN!' : draw ? 'DRAW' : 'YOU LOSE';
    const color = won ? PALETTE.gold : draw ? PALETTE.text : '#ff5a3c';
    context.fillStyle = 'rgba(11,16,32,0.78)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('FULL TIME', FIELD.width / 2, 150, 30, PALETTE.muted, 'center', 'bold');
    text(`${s.homeTeam.name}  ${s.scoreHome} — ${s.scoreAway}  ${s.awayTeam.name}`, FIELD.width / 2, 210, 36, PALETTE.text, 'center', 'bold');
    text(result, FIELD.width / 2, 290, 64, color, 'center', 'bold');
    if (s.cup) {
      const msg = won
        ? (s.cup.round === 'Final' ? '🏆 CUP CHAMPIONS! The crowd chants your name.' : `Through to the ${s.cup.nextRound}! Press Space for the next round.`)
        : 'Knocked out of the cup. Press Space to try again.';
      text(msg, FIELD.width / 2, 340, 22, PALETTE.text, 'center');
    }
    const st = s.stats;
    const possTotal = s.possessionHome + s.possessionAway;
    const poss = possTotal > 0 ? Math.round((s.possessionHome / possTotal) * 100) : 50;
    text(`Shots  ${st.shotsHome} — ${st.shotsAway}    Passes  ${st.passesHome} — ${st.passesAway}    Saves  ${st.saves}    Possession  ${poss}%`, FIELD.width / 2, 400, 20, PALETTE.muted, 'center');
    text(`Best goal difference this session: +${best}`, FIELD.width / 2, 440, 18, PALETTE.muted, 'center');
    text('Press Space or click to play again · P for menu', FIELD.width / 2, 500, 22, PALETTE.gold, 'center');
  }

  /** Paint one frame. `screen` is one of the SCREEN_* constants. */
  function draw(world, crowd, screen, setup, time, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const s = world ? world.state : null;

    if (screen === SCREEN_MENU || screen === SCREEN_SETUP) {
      drawMenu(setup);
      return;
    }
    if (!s || !s.homeTeam) return;
    drawStands(crowd, time, s.crowdExcite);
    drawPitch();
    drawGoals();
    drawPowerup(s.powerup, time);
    const active = s.active;
    for (const p of s.away) drawPlayer(p, s.awayTeam, false, time);
    for (const p of s.home) drawPlayer(p, s.homeTeam, p === active, time);
    drawBall(s.ball);
    // Confetti on top of the pitch.
    for (const c of crowd.confetti) {
      context.fillStyle = c.color;
      context.fillRect(c.x, c.y, c.size, c.size * 0.6);
    }
    // Rain streaks.
    if (s.weather === 'rain') {
      context.strokeStyle = 'rgba(180,210,255,0.35)';
      context.lineWidth = 1.5;
      for (const r of crowd.rain) {
        context.beginPath();
        context.moveTo(r.x, r.y);
        context.lineTo(r.x - 6, r.y + 14);
        context.stroke();
      }
    }
    if (WEATHERS[s.weather] && WEATHERS[s.weather].tint) {
      context.fillStyle = WEATHERS[s.weather].tint;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // Night floodlight glow.
    if (s.weather === 'night') {
      context.fillStyle = 'rgba(255,244,180,0.06)';
      context.beginPath();
      context.ellipse(320, 200, 420, 220, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(960, 200, 420, 220, 0, 0, Math.PI * 2);
      context.fill();
    }
    drawHud(world);
    if (s.phase === 'celebrate') {
      const scorer = s.scorer ? s.scorer.name : '';
      const teamName = s.lastGoal === 'home' ? s.homeTeam.name : s.awayTeam.name;
      drawBanner(s.ownGoal ? 'OWN GOAL!' : 'GOAL!',
        s.ownGoal ? `A deflection finds the net for ${teamName}  ·  ${s.scoreHome} — ${s.scoreAway}`
          : `${scorer ? scorer + ' scores for ' : ''}${teamName}  ·  ${s.scoreHome} — ${s.scoreAway}`);
    } else if (s.phase === 'kickoff' && s.scoreHome === 0 && s.scoreAway === 0 && s.clock === s.length) {
      drawBanner('KICK OFF!', `${s.homeTeam.name} vs ${s.awayTeam.name}`);
    }
    if (screen === SCREEN_PAUSED) drawPaused(world);
    else if (screen === SCREEN_OVER) drawOver(world, best);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, button };
}
