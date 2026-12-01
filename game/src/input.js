// Sprout & Season — input. One job: keyboard and mouse, with one-shot
// "consumed" actions so a key press fires exactly once.
import { GAME_HEIGHT, GAME_WIDTH } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2, down: false, clicked: false, clickX: 0, clickY: 0 };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (GAME_WIDTH / rect.width),
      y: (event.clientY - rect.top) * (GAME_HEIGHT / rect.height),
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    keys.add(key);
    pressed.add(key);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function consume(key) {
    if (pressed.has(key)) {
      pressed.delete(key);
      return true;
    }
    return false;
  }

  return {
    mouse,
    isDown(key) { return keys.has(key); },
    consumeStart() { return consume('enter') || consume(' '); },
    consumeRestart() { return consume('r') || consume('enter'); },
    consumePause() { return consume('p') || consume('escape'); },
    consumeMute() { return consume('m'); },
    consumeEndDay() { return consume('n'); },
    consumeWaterTool() { return consume('w'); },
    consumeSeedKey() {
      for (const k of ['1', '2', '3', '4', '5']) if (pressed.has(k)) { pressed.delete(k); return k; }
      return null;
    },
    consumeClick() {
      if (mouse.clicked) {
        mouse.clicked = false;
        return { x: mouse.clickX, y: mouse.clickY };
      }
      return null;
    },
    clearClick() { mouse.clicked = false; },
  };
}
