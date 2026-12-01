// Sprout & Season — world. One job: beds, crops, growth, water and soil,
// days and seasons, weeds, scoring, and every action the player takes.
import {
  BED_COLS, BED_GAP_X, BED_GAP_Y, BED_H, BED_ROWS, BED_W,
  BEST_KEY, CROPS, CROP_ORDER, DAY_SECONDS, DRY_GROWTH,
  GARDEN_X, GARDEN_Y, MARKET_DAYS, MOISTURE_PER_DAY,
  SEASON_DAYS, SEASON_NAME, START_COINS, WEATHER, WEED_CHANCE,
} from './config.js';
import { pick, range } from './random.js';

export function createWorld(rng) {
  const beds = [];
  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      beds.push({
        x: GARDEN_X + col * (BED_W + BED_GAP_X),
        y: GARDEN_Y + row * (BED_H + BED_GAP_Y),
        w: BED_W,
        h: BED_H,
        crop: null, // { kind, progress } — progress 0..1, ready at 1
        moisture: 40,
        weed: false,
        flash: 0, // white flash timer after an action
        wiggle: 0, // plant wiggle timer after watering
      });
    }
  }
  return {
    rng,
    state: 'title', // title | playing | summary | paused | seasonend
    prevState: 'playing',
    day: 1,
    season: SEASON_NAME,
    weather: [],
    dayTime: DAY_SECONDS,
    coins: START_COINS,
    earned: 0, // total coins earned from harvests — the score
    earnedToday: 0,
    harvestedToday: 0,
    weedsToday: 0,
    harvests: {}, // kind -> count this season
    selectedCrop: 'radish',
    tool: 'seed', // seed | water
    beds,
    particles: [],
    banner: '',
    bannerTime: 0,
    daySummary: null,
    seasonStats: null,
    best: 0,
    frozen: false,
    waterCooldown: 0,
    hoverBed: -1,
    stagedMouse: null, // screenshot presets put the watering can here
    notice: '', // one-line hint under the garden ("Not enough coins!")
    noticeTime: 0,
  };
}

export function loadBest(world) {
  try {
    world.best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    world.best = 0;
  }
}

export function saveBest(world) {
  if (world.earned > world.best) {
    world.best = world.earned;
    try {
      window.localStorage.setItem(BEST_KEY, String(world.best));
    } catch { /* storage unavailable: best just lives for the session */ }
  }
}

export function isMarketDay(world, day = world.day) {
  return MARKET_DAYS.includes(day);
}

export function weatherFor(world, day) {
  return world.weather[day - 1] || 'sunny';
}

export function weatherLabel(world, day) {
  return WEATHER[weatherFor(world, day)].label;
}

export function stageOf(crop) {
  if (!crop) return -1;
  if (crop.progress >= 1) return 4;
  return Math.min(3, Math.floor(crop.progress * 5));
}

export function isReady(crop) {
  return crop && crop.progress >= 1;
}

export function sellPrice(world, kind) {
  const base = CROPS[kind].sell;
  return kind === 'sunpetal' && isMarketDay(world) ? base * 2 : base;
}

function rollWeather(world) {
  world.weather = [];
  for (let d = 0; d < SEASON_DAYS; d++) {
    const r = world.rng();
    world.weather.push(r < 0.55 ? 'sunny' : r < 0.8 ? 'cloudy' : 'rainy');
  }
}

export function startRun(world) {
  for (const bed of world.beds) {
    bed.crop = null;
    bed.moisture = 40;
    bed.weed = false;
    bed.flash = 0;
    bed.wiggle = 0;
  }
  world.day = 1;
  world.dayTime = DAY_SECONDS;
  world.coins = START_COINS;
  world.earned = 0;
  world.earnedToday = 0;
  world.harvestedToday = 0;
  world.weedsToday = 0;
  world.harvests = {};
  world.selectedCrop = 'radish';
  world.tool = 'seed';
  world.particles = [];
  world.banner = `DAY 1 — ${SEASON_NAME}`;
  world.bannerTime = 2.5;
  world.daySummary = null;
  world.seasonStats = null;
  world.frozen = false;
  world.waterCooldown = 0;
  world.notice = '';
  world.noticeTime = 0;
  world.stagedMouse = null;
  rollWeather(world);
  if (weatherFor(world, 1) === 'rainy') {
    for (const bed of world.beds) bed.moisture = 100;
    world.banner = 'DAY 1 — RAIN! Beds watered free';
  }
  world.state = 'playing';
}

export function bedAt(world, x, y) {
  for (let i = 0; i < world.beds.length; i++) {
    const b = world.beds[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return i;
  }
  return -1;
}

function burst(world, x, y, color, n = 10, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: range(world.rng, 0.4, 0.9), maxLife: 0.9, color, size: range(world.rng, 2, 5),
    });
  }
}

function setNotice(world, text) {
  world.notice = text;
  world.noticeTime = 2.2;
}

export function plantBed(world, bed, audio) {
  const crop = CROPS[world.selectedCrop];
  if (bed.crop) { setNotice(world, 'That bed is already planted'); audio.deny(); return 'deny'; }
  if (world.coins < crop.cost) { setNotice(world, `Not enough coins — ${crop.name} seeds cost ${crop.cost}`); audio.deny(); return 'deny'; }
  world.coins -= crop.cost;
  bed.crop = { kind: world.selectedCrop, progress: 0 };
  bed.flash = 0.35;
  burst(world, bed.x + bed.w / 2, bed.y + bed.h / 2, '#8dff5a', 8, 60);
  audio.plant();
  return 'planted';
}

export function waterBed(world, bed, audio) {
  if (bed.moisture >= 100) { setNotice(world, 'That bed is already soaked'); audio.deny(); return 'deny'; }
  bed.moisture = 100;
  bed.flash = 0.35;
  bed.wiggle = 0.6;
  const cx = bed.x + bed.w / 2;
  const cy = bed.y + bed.h / 2;
  for (let i = 0; i < 12; i++) {
    world.particles.push({
      x: cx + range(world.rng, -40, 40), y: cy - 30,
      vx: range(world.rng, -15, 15), vy: range(world.rng, 120, 220),
      life: range(world.rng, 0.3, 0.55), maxLife: 0.55, color: '#7ec8f0', size: range(world.rng, 2, 4),
    });
  }
  audio.water();
  return 'watered';
}

export function harvestBed(world, bed, audio) {
  const crop = bed.crop;
  const price = sellPrice(world, crop.kind);
  world.coins += price;
  world.earned += price;
  world.earnedToday += price;
  world.harvestedToday += 1;
  world.harvests[crop.kind] = (world.harvests[crop.kind] || 0) + 1;
  burst(world, bed.x + bed.w / 2, bed.y + bed.h / 2, CROPS[crop.kind].fruit, 14, 110);
  bed.crop = null;
  bed.flash = 0.35;
  audio.harvest();
  if (isMarketDay(world) && crop.kind === 'sunpetal') audio.market();
  return 'harvested';
}

export function pullWeed(world, bed, audio) {
  bed.weed = false;
  world.weedsToday += 1;
  bed.flash = 0.35;
  burst(world, bed.x + bed.w / 2, bed.y + bed.h / 2, '#3d7a2e', 10, 80);
  audio.weed();
  return 'weeded';
}

// One click on a bed: weeds come first, then a ripe crop, then the tool.
export function applyBedClick(world, bedIndex, audio) {
  const bed = world.beds[bedIndex];
  if (!bed) return 'none';
  if (bed.weed) return pullWeed(world, bed, audio);
  if (isReady(bed.crop)) return harvestBed(world, bed, audio);
  if (world.tool === 'water') {
    if (world.waterCooldown > 0) return 'none';
    world.waterCooldown = 0.25;
    return waterBed(world, bed, audio);
  }
  return plantBed(world, bed, audio);
}

export function endDay(world, audio) {
  const summary = { day: world.day, earned: world.earnedToday, harvested: world.harvestedToday, weeds: world.weedsToday };
  world.daySummary = summary;
  world.earnedToday = 0;
  world.harvestedToday = 0;
  world.weedsToday = 0;

  // Overnight growth: watered beds grow a full day's worth, dry beds a little,
  // weedy beds not at all. Soil dries out; rain soaks it again.
  const weather = weatherFor(world, world.day + 1 <= SEASON_DAYS ? world.day + 1 : world.day);
  for (const bed of world.beds) {
    if (bed.crop && !isReady(bed.crop)) {
      if (bed.weed) {
        // choked: no growth
      } else if (bed.moisture > 0) {
        bed.crop.progress = Math.min(1, bed.crop.progress + 1 / CROPS[bed.crop.kind].days);
      } else {
        bed.crop.progress = Math.min(1, bed.crop.progress + DRY_GROWTH / CROPS[bed.crop.kind].days);
      }
    }
    bed.moisture = Math.max(0, bed.moisture - MOISTURE_PER_DAY);
    if (weather === 'rainy') bed.moisture = 100;
    else if (weather === 'cloudy') bed.moisture = Math.min(100, bed.moisture + WEATHER.cloudy.water);
    // Weeds sprout overnight.
    if (!bed.weed && world.rng() < WEED_CHANCE) bed.weed = true;
  }

  audio.dayEnd();
  if (world.day >= SEASON_DAYS) {
    const totalHarvests = Object.values(world.harvests).reduce((a, b) => a + b, 0);
    world.seasonStats = {
      earned: world.earned,
      coins: world.coins,
      harvests: totalHarvests,
      bestCrop: CROP_ORDER.reduce((best, k) => ((world.harvests[k] || 0) > (world.harvests[best] || 0) ? k : best), 'radish'),
    };
    saveBest(world);
    world.state = 'seasonend';
    world.banner = '';
    world.bannerTime = 0;
    return 'seasonend';
  }
  world.day += 1;
  world.dayTime = DAY_SECONDS;
  const w = weatherFor(world, world.day);
  world.banner = w === 'rainy'
    ? `DAY ${world.day} — RAIN! Beds watered free`
    : `DAY ${world.day} — ${WEATHER[w].label}${isMarketDay(world) ? ' · MARKET DAY: Sunpetals pay double!' : ''}`;
  world.bannerTime = 2.5;
  world.state = 'summary';
  return 'summary';
}

export function updateWorld(world, input, audio, dt) {
  if (world.state !== 'playing') return;
  world.dayTime -= dt;
  if (world.waterCooldown > 0) world.waterCooldown -= dt;
  if (world.bannerTime > 0) world.bannerTime -= dt;
  if (world.noticeTime > 0) world.noticeTime -= dt;
  for (const bed of world.beds) {
    if (bed.flash > 0) bed.flash -= dt;
    if (bed.wiggle > 0) bed.wiggle -= dt;
  }
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  // Hovered bed, for the tooltip.
  world.hoverBed = bedAt(world, input.mouse.x, input.mouse.y);
  if (world.dayTime <= 0) endDay(world, audio);
}
