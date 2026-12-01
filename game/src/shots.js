// Sprout & Season — screenshot presets. One job: stage a named moment
// (?shot=…) through the game's own state, then freeze it so the frame is stable.
import { BED_COLS, BED_ROWS, CROPS, CROP_ORDER } from './config.js';
import { startRun } from './world.js';

function plant(world, bedIndex, kind, progress, moisture, weed = false) {
  const bed = world.beds[bedIndex];
  bed.crop = { kind, progress };
  bed.moisture = moisture;
  bed.weed = weed;
  bed.flash = 0;
  bed.wiggle = 0;
}

function stageGarden(world) {
  // A garden mid-season: every stage of growth on show at once.
  plant(world, 0, 'radish', 1, 30); // ready
  plant(world, 1, 'carrot', 0.55, 85); // growing
  plant(world, 2, 'tomato', 0.75, 60); // mature
  plant(world, 3, 'pumpkin', 0.2, 95); // sprout
  plant(world, 4, 'sunpetal', 0.95, 70); // nearly ready
  plant(world, 5, 'carrot', 1, 45, true); // ready, with a weed to pull
  plant(world, 6, 'tomato', 0.4, 20); // growing, dry soil
  plant(world, 7, 'radish', 0.1, 100); // sprout, just watered
  plant(world, 8, 'pumpkin', 0.85, 55); // mature
  plant(world, 9, 'sunpetal', 1, 80); // ready
  plant(world, 10, 'carrot', 0.3, 65); // growing
  plant(world, 11, 'tomato', 1, 40); // ready
}

function stageStart(world) {
  startRun(world);
  world.state = 'title';
  stageGarden(world);
  world.banner = '';
  world.bannerTime = 0;
}

function stagePlay(world) {
  startRun(world);
  world.day = 4;
  world.dayTime = 38;
  world.coins = 42;
  world.earned = 86;
  world.harvests = { radish: 3, carrot: 2 };
  world.selectedCrop = 'tomato';
  world.tool = 'water';
  stageGarden(world);
  // The watering can rides over a thirsty bed, mid-water.
  const bed = world.beds[6];
  world.stagedMouse = { x: bed.x + bed.w / 2, y: bed.y + bed.h / 2 - 20 };
  for (let i = 0; i < 10; i++) {
    world.particles.push({
      x: bed.x + bed.w / 2 - 30 + i * 6, y: bed.y + bed.h / 2 - 10 + (i % 3) * 8,
      vx: 0, vy: 60, life: 0.9, maxLife: 0.9, color: '#7ec8f0', size: 3,
    });
  }
  world.banner = '';
  world.bannerTime = 0;
}

function stageBloom(world) {
  startRun(world);
  world.day = 8;
  world.dayTime = 24;
  world.coins = 128;
  world.earned = 214;
  world.harvests = { radish: 6, carrot: 5, tomato: 3, sunpetal: 2 };
  world.selectedCrop = 'pumpkin';
  world.tool = 'seed';
  // A full, busy garden: most beds ripe or nearly so.
  plant(world, 0, 'radish', 1, 60);
  plant(world, 1, 'carrot', 1, 75);
  plant(world, 2, 'tomato', 1, 50);
  plant(world, 3, 'pumpkin', 0.9, 90);
  plant(world, 4, 'sunpetal', 1, 65);
  plant(world, 5, 'carrot', 0.95, 80);
  plant(world, 6, 'tomato', 1, 55);
  plant(world, 7, 'radish', 0.85, 95);
  plant(world, 8, 'pumpkin', 1, 70);
  plant(world, 9, 'sunpetal', 0.9, 60);
  plant(world, 10, 'carrot', 1, 85);
  plant(world, 11, 'tomato', 0.8, 45);
  world.banner = '';
  world.bannerTime = 0;
}

function stageEnd(world) {
  startRun(world);
  world.day = 10;
  world.dayTime = 0;
  world.coins = 96;
  world.earned = 342;
  world.harvests = { radish: 8, carrot: 6, tomato: 4, pumpkin: 2, sunpetal: 3 };
  world.best = 342;
  world.seasonStats = { earned: 342, coins: 96, harvests: 23, bestCrop: 'radish' };
  world.state = 'seasonend';
  stageGarden(world);
  world.banner = '';
  world.bannerTime = 0;
}

export function applyShot(world, audio, name) {
  if (!name) return false;
  if (name === 'start') stageStart(world);
  else if (name === 'play') stagePlay(world);
  else if (name === 'bloom') stageBloom(world);
  else if (name === 'end') stageEnd(world);
  else return false;
  world.frozen = true;
  return true;
}
