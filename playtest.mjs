// Playwright play-test + screenshot tool for Kickoff Kings (repo root tooling,
// NOT part of the game). Starts serve.ts on port 8092, drives the real game
// with mouse + keyboard, asserts the full flow menu -> play -> pause -> full
// time, records console/page errors, and takes the 4 staged screenshots for
// screenshots/ (via ?shot=, waiting for window.__shotReady).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

const CHROME = `${homedir()}/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome`;
const PORT = 8092;
const BASE = `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { stdio: 'ignore' });
const errors = [];
let failCount = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failCount += 1;
}

try {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  // --- 1. Live play test ---
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await sleep(1200);
  await page.screenshot({ path: '/tmp/pw-menu.png' });
  check('menu renders', (await page.locator('#status').textContent()).includes('Choose your team'));
  await page.mouse.click(365, 543); // 1:00 Blitz
  await sleep(200);
  await page.mouse.click(640, 666); // KICK OFF
  await sleep(1500);
  const statusAfterKickoff = await page.locator('#status').textContent();
  check('click KICK OFF starts match', statusAfterKickoff.includes('Kick off!'), statusAfterKickoff);
  await page.screenshot({ path: '/tmp/pw-play-start.png' });
  // Move + shoot.
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('ArrowUp');
  await sleep(2000);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('Space');
  await sleep(1200);
  await page.screenshot({ path: '/tmp/pw-play-move.png' });
  // Pause / resume.
  await page.keyboard.press('KeyP');
  await sleep(400);
  const paused = await page.locator('#status').textContent();
  check('P pauses', paused.includes('Paused'), paused);
  await page.screenshot({ path: '/tmp/pw-paused.png' });
  await page.keyboard.press('KeyP');
  await sleep(400);
  // Wait out the 60 s match (about 55 s left).
  await page.waitForFunction(
    () => document.getElementById('status').textContent.includes('Full time'),
    undefined,
    { timeout: 90000 },
  );
  const finalStatus = await page.locator('#status').textContent();
  check('match reaches full time', finalStatus.includes('Full time'), finalStatus);
  await page.screenshot({ path: '/tmp/pw-fulltime.png' });
  // Restart from the full-time screen with Space.
  await page.keyboard.press('Space');
  await sleep(1200);
  const restartStatus = await page.locator('#status').textContent();
  check('Space restarts after full time', restartStatus.includes('Kick off!'), restartStatus);

  // --- 2. Staged screenshots for screenshots/ ---
  const shots = [
    ['menu', '1-menu.png', 7],
    ['play', '2-play.png', 7],
    ['goal', '3-goal.png', 7],
    ['end', '4-fulltime.png', 11],
  ];
  for (const [shot, file, seed] of shots) {
    await page.goto(`${BASE}/?shot=${shot}&seed=${seed}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, undefined, { timeout: 30000 });
    await page.screenshot({ path: `/tmp/pw-shot-${shot}.png` });
    console.log('shot ready:', shot);
  }
  await browser.close();
} finally {
  server.kill();
}
console.log('JS errors:', errors.length ? errors : 'none');
if (errors.length) failCount += 1;
console.log(failCount === 0 ? 'PLAYTEST ALL PASS' : `PLAYTEST FAILURES: ${failCount}`);
process.exitCode = failCount === 0 ? 0 : 1;
