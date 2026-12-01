// Sprout & Season — tuning constants. One job: every number the game balances on.
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 800;

// Layout: top bar, left seed panel, garden grid.
export const TOP_BAR_H = 64;
export const PANEL_W = 248;
export const GARDEN_X = PANEL_W + 10;
export const GARDEN_Y = TOP_BAR_H + 12;
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_W = 240;
export const BED_H = 216;
export const BED_GAP_X = 18;
export const BED_GAP_Y = 18;

export const SEASON_DAYS = 10;
export const SEASON_NAME = 'Spring';
export const DAY_SECONDS = 60;
export const START_COINS = 30;
export const MARKET_DAYS = [5, 10]; // market days pay double for sunpetals
export const WEED_CHANCE = 0.18; // per bed, at each day end
export const MOISTURE_PER_DAY = 45; // moisture lost overnight
export const DRY_GROWTH = 0.25; // growth fraction on a dry day

// Crops: cost to plant, coins on harvest, days of watered growth to ripen.
export const CROPS = {
  radish:   { name: 'Radish',   key: '1', cost: 2, sell: 5,  days: 2, leaf: '#3fae5a', fruit: '#e84a5f', desc: 'Fast & cheap' },
  carrot:   { name: 'Carrot',   key: '2', cost: 3, sell: 8,  days: 3, leaf: '#57b25e', fruit: '#f08c2e', desc: 'Steady earner' },
  tomato:   { name: 'Tomato',   key: '3', cost: 5, sell: 14, days: 4, leaf: '#2f8f46', fruit: '#e23b2e', desc: 'Heavy clusters' },
  pumpkin:  { name: 'Pumpkin',  key: '4', cost: 8, sell: 25, days: 6, leaf: '#3d9950', fruit: '#f28c1e', desc: 'Slow, big payoff' },
  sunpetal: { name: 'Sunpetal', key: '5', cost: 6, sell: 18, days: 5, leaf: '#4da34f', fruit: '#ffd94a', desc: 'Double on market days' },
};
export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'pumpkin', 'sunpetal'];
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature', 'Ready!'];

// Weather per day: sunny, cloudy, rainy. Rain waters every bed for free.
// Icons are single letters: the headless font has no weather glyphs.
export const WEATHER = {
  sunny:  { label: 'Sunny',  icon: 'S', color: '#e8a91c', water: 0 },
  cloudy: { label: 'Cloudy', icon: 'C', color: '#6d7a5e', water: 15 },
  rainy:  { label: 'Rainy',  icon: 'R', color: '#3f7fd0', water: 100 },
};

export const COLORS = {
  sky: '#bfe8d8',
  grass: '#7cc46a',
  grassDark: '#5da854',
  soilDry: '#a97e4f',
  soilWet: '#6b4a2c',
  soilDark: '#4a3421',
  bedEdge: '#7a5a34',
  wood: '#8a6a42',
  panel: '#f7f3e3',
  panelEdge: '#c9b98a',
  ink: '#2e3d24',
  dim: '#6d7a5e',
  gold: '#e8a91c',
  white: '#fffdf4',
  red: '#d64541',
  blue: '#3f7fd0',
  can: '#4a90c2',
};

export const BEST_KEY = 'sprout-and-season-best';
