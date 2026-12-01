// Sprout & Season — entry point. One job: own the loop, the state machine,
// clicks on the panel and beds, and the public handle the playtest drives
// (window.sprout).
import {
  CROP_ORDER, GAME_HEIGHT, GAME_WIDTH, PANEL_W, SEASON_DAYS, TOP_BAR_H,
} from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { makeRng } from './random.js';
import { renderGame } from './render.js';
import { applyShot } from './shots.js';
import {
  applyBedClick, bedAt, createWorld, endDay, loadBest, startRun, updateWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  canvas.style.width = `${Math.floor(GAME_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(GAME_HEIGHT * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);
const rng = makeRng(seed);

const world = createWorld(rng);
loadBest(world);
const input = createInput(canvas);
const audio = createAudio();

// Title screen starts over a staged garden.
startRun(world);
world.state = 'title';

const shotName = params.get('shot');
if (shotName) applyShot(world, audio, shotName);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

// Clickable regions of the left panel, in canvas coordinates.
function panelHit(x, y) {
  if (x < 0 || x > PANEL_W || y < TOP_BAR_H) return null;
  // Seed cards: first card top at TOP_BAR_H + 36, each 72 tall.
  const cardTop = TOP_BAR_H + 36;
  if (x >= 12 && x <= PANEL_W - 12 && y >= cardTop && y < cardTop + 5 * 72) {
    const i = Math.floor((y - cardTop) / 72);
    if (i >= 0 && i < 5) return { type: 'seed', crop: CROP_ORDER[i] };
  }
  // Tool buttons: row under the seed cards.
  const toolY = cardTop + 5 * 72 + 22;
  if (y >= toolY && y < toolY + 44 && x >= 12 && x <= PANEL_W - 12) {
    const toolW = (PANEL_W - 24 - 8) / 2;
    if (x < 12 + toolW) return { type: 'tool', tool: 'seed' };
    if (x > 12 + toolW + 8) return { type: 'tool', tool: 'water' };
  }
  return null;
}

function endDayHit(x, y) {
  return x >= GAME_WIDTH - 190 && x <= GAME_WIDTH - 14
    && y >= GAME_HEIGHT - 52 && y <= GAME_HEIGHT - 12;
}

function handleClick(x, y) {
  if (world.state === 'title') {
    audio.unlock();
    audio.startMusic();
    startRun(world);
    announce('Day 1 of Spring. Plant seeds, water the beds, harvest when ready.');
    return;
  }
  if (world.state === 'summary') {
    world.state = 'playing';
    announce(`Day ${world.day}. Keep gardening!`);
    return;
  }
  if (world.state !== 'playing') return;
  if (endDayHit(x, y)) {
    endDay(world, audio);
    announce(`Day ${world.daySummary ? world.daySummary.day : world.day} done.`);
    return;
  }
  const hit = panelHit(x, y);
  if (hit) {
    if (hit.type === 'seed') {
      world.selectedCrop = hit.crop;
      world.tool = 'seed';
      audio.plant();
    } else {
      world.tool = hit.tool;
      audio.plant();
    }
    return;
  }
  const bedIndex = bedAt(world, x, y);
  if (bedIndex >= 0) {
    const action = applyBedClick(world, bedIndex, audio);
    if (action === 'planted') announce('Seed planted. Water it so it grows.');
    else if (action === 'watered') announce('Bed watered.');
    else if (action === 'harvested') announce(`Harvested! ${world.coins} coins in pocket.`);
    else if (action === 'weeded') announce('Weed pulled.');
  }
}

function handleInput() {
  if (input.consumeMute()) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound muted' : 'Sound on');
  }
  const seedKey = input.consumeSeedKey();
  if (seedKey && world.state === 'playing') {
    world.selectedCrop = CROP_ORDER[Number(seedKey) - 1];
    world.tool = 'seed';
  }
  if (input.consumeWaterTool() && world.state === 'playing') {
    world.tool = 'water';
  }
  if (world.state === 'title') {
    if (input.consumeStart() || input.consumeClick()) {
      audio.unlock();
      audio.startMusic();
      startRun(world);
      announce('Day 1 of Spring. Plant seeds, water the beds, harvest when ready.');
    }
    return;
  }
  if (world.state === 'summary') {
    if (input.consumeStart() || input.consumeClick()) {
      world.state = 'playing';
      announce(`Day ${world.day}. Keep gardening!`);
    }
    return;
  }
  if (world.state === 'seasonend') {
    input.clearClick();
    if (input.consumeRestart()) {
      audio.unlock();
      audio.startMusic();
      startRun(world);
      announce('A new season begins. Plant seeds, water the beds.');
    }
    return;
  }
  if (input.consumePause()) {
    if (world.state === 'playing') {
      world.prevState = 'playing';
      world.state = 'paused';
      announce('Paused');
    } else if (world.state === 'paused') {
      world.state = 'playing';
      announce('Resumed');
    }
    return;
  }
  if (world.state !== 'playing') return;
  if (input.consumeEndDay()) {
    endDay(world, audio);
    return;
  }
  const click = input.consumeClick();
  if (click) handleClick(click.x, click.y);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleInput();
  if (!world.frozen) updateWorld(world, input, audio, dt);
  renderGame(ctx, world, input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Public handle for playtesting: state, economy and staging helpers.
window.sprout = {
  world,
  input,
  audio,
  startGame: () => { startRun(world); },
  endDay: () => endDay(world, audio),
  get state() { return world.state; },
  get coins() { return world.coins; },
  get earned() { return world.earned; },
  get day() { return world.day; },
  get tool() { return world.tool; },
  get selectedCrop() { return world.selectedCrop; },
  get harvests() { return { ...world.harvests }; },
  get beds() {
    return world.beds.map((b) => ({
      crop: b.crop ? b.crop.kind : null,
      progress: b.crop ? +b.crop.progress.toFixed(3) : null,
      moisture: Math.round(b.moisture),
      weed: b.weed,
    }));
  },
  get best() { return world.best; },
  get daySummary() { return world.daySummary; },
  get seasonStats() { return world.seasonStats; },
};
