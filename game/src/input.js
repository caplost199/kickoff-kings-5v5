// Keyboard + mouse input. Held keys give a steering direction; one-shot
// presses (shoot, pass, sprint is held, pause, confirm) are queued as bit
// flags and taken once by the loop, so a press between frames is never lost.
// Mouse clicks are reported in logical 1280x720 coordinates for menus and
// for aim-to-click shooting.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SHOOT = 4;
export const ACTION_PASS = 8;
export const ACTION_SWITCH = 16;
export const ACTION_MUTE = 32;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const PASS = new Set(['KeyX', 'KeyK']);
const SWITCH = new Set(['KeyQ', 'Tab']);
const MUTE = new Set(['KeyM']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(canvas) {
  const keys = { left: false, right: false, up: false, down: false, sprint: false };
  let actions = 0;
  let click = null; // {x, y} logical coords of the latest click, consumed once
  let mouse = { x: 640, y: 360 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) keys.left = true;
    else if (RIGHT.has(event.code)) keys.right = true;
    else if (UP.has(event.code)) keys.up = true;
    else if (DOWN.has(event.code)) keys.down = true;
    else if (SPRINT.has(event.code)) keys.sprint = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (PASS.has(event.code)) { if (!event.repeat) actions |= ACTION_PASS; }
    else if (SWITCH.has(event.code)) { if (!event.repeat) actions |= ACTION_SWITCH; }
    else if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) keys.left = false;
    else if (RIGHT.has(event.code)) keys.right = false;
    else if (UP.has(event.code)) keys.up = false;
    else if (DOWN.has(event.code)) keys.down = false;
    else if (SPRINT.has(event.code)) keys.sprint = false;
  });
  window.addEventListener('blur', () => {
    keys.left = keys.right = keys.up = keys.down = keys.sprint = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    click = p;
    mouse = p;
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', (event) => { mouse = toLogical(event); });

  return {
    direction() {
      return {
        x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
        y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0),
      };
    },
    sprinting() { return keys.sprint; },
    takeActions() { const t = actions; actions = 0; return t; },
    takeClick() { const c = click; click = null; return c; },
    mouse() { return mouse; },
  };
}
