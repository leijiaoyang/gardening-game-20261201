// Sprout & Season — render. One job: draw the garden, the HUD, the
// calendar, the seed and harvest panels, and every screen, on one canvas.
import {
  BED_COLS, BED_ROWS, COLORS, CROPS, CROP_ORDER, DAY_SECONDS,
  GAME_HEIGHT, GAME_WIDTH, GARDEN_X, GARDEN_Y, MARKET_DAYS,
  PANEL_W, SEASON_DAYS, SEASON_NAME, STAGE_NAMES, TOP_BAR_H, WEATHER,
} from './config.js';
import { isMarketDay, isReady, sellPrice, stageOf, weatherFor, weatherLabel } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerpColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One plant, drawn for its crop and growth stage. cx,cy is the soil centre.
function drawPlant(ctx, kind, cx, cy, scale, stage) {
  const c = CROPS[kind];
  const s = scale;
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    // Seeds: three dots in a row.
    ctx.fillStyle = '#e8d9a0';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(dx * s, 6 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    leaf(ctx, 0, 0, 16 * s, -0.5, c.leaf);
    leaf(ctx, 0, 0, 16 * s, 0.5, c.leaf);
    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 4 * s);
    ctx.lineTo(0, -8 * s);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const leafLen = stage === 2 ? 26 : stage === 3 ? 34 : 38;
  // Stems and leaves, fanning out.
  ctx.strokeStyle = c.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 6 * s);
  ctx.lineTo(0, -leafLen * 0.7 * s);
  ctx.stroke();
  for (const a of [-1.0, -0.5, 0, 0.5, 1.0]) leaf(ctx, 0, -leafLen * 0.5 * s, leafLen * s, a, c.leaf);
  if (kind === 'pumpkin' && stage >= 3) {
    // Big round pumpkin leaves.
    ctx.fillStyle = c.leaf;
    for (const [dx, dy] of [[-26, -6], [26, -6], [0, -18]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 15 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === 'carrot' && stage >= 2) {
    // Feathery carrot tops: thin strokes.
    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 2 * s;
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      ctx.beginPath();
      ctx.moveTo(0, -6 * s);
      ctx.lineTo(Math.sin(a) * 22 * s, -leafLen * s);
      ctx.stroke();
    }
  }
  if (stage >= 3) {
    // Fruit / flower, small at mature, full at ready.
    const r = stage === 4 ? 13 : 8;
    if (kind === 'sunpetal') {
      ctx.fillStyle = c.fruit;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * s, -leafLen * 0.9 * s + Math.sin(a) * r * s, 6 * s, 3.5 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#b06a00';
      ctx.beginPath();
      ctx.arc(0, -leafLen * 0.9 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'tomato') {
      ctx.fillStyle = c.fruit;
      for (const [dx, dy] of [[-12, -16], [10, -22], [0, -8]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'pumpkin') {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.arc(0, 2 * s, r * 1.15 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a10';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(0, 2 * s, r * 0.6 * s, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'carrot') {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 4 * s);
      ctx.lineTo(8 * s, 4 * s);
      ctx.lineTo(0, (4 + r * 1.4) * s);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'radish') {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.arc(0, 2 * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWeed(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#2f6b24';
  ctx.lineWidth = 3 * s;
  for (const a of [-1.1, -0.6, -0.2, 0.3, 0.8, 1.2]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.sin(a) * 10 * s, -14 * s, Math.sin(a) * 20 * s, -26 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#2f6b24';
  ctx.font = `bold ${Math.round(13 * s)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, -30 * s);
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Spout with droplets.
  ctx.strokeStyle = '#3f7fb8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-18, -6);
  ctx.lineTo(-34, -16);
  ctx.stroke();
  ctx.fillStyle = '#7ec8f0';
  for (const [dx, dy] of [[-38, -12], [-42, -4], [-34, -2]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = '#4a90c2';
  rr(ctx, -20, -14, 40, 28, 7);
  ctx.fill();
  ctx.strokeStyle = '#2f6b8f';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle.
  ctx.strokeStyle = '#2f6b8f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(20, 0, 10, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // Rose (sprinkler head).
  ctx.fillStyle = '#2f6b8f';
  ctx.beginPath();
  ctx.arc(-36, -17, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBed(ctx, world, bed, index) {
  const soil = lerpColor(COLORS.soilDry, COLORS.soilWet, bed.moisture / 100);
  ctx.fillStyle = COLORS.bedEdge;
  rr(ctx, bed.x - 4, bed.y - 4, bed.w + 8, bed.h + 8, 12);
  ctx.fill();
  ctx.fillStyle = soil;
  rr(ctx, bed.x, bed.y, bed.w, bed.h, 9);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const fy = bed.y + (bed.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(bed.x + 12, fy);
    ctx.lineTo(bed.x + bed.w - 12, fy);
    ctx.stroke();
  }
  if (bed.flash > 0) {
    ctx.fillStyle = `rgba(255,255,220,${Math.min(0.5, bed.flash)})`;
    rr(ctx, bed.x, bed.y, bed.w, bed.h, 9);
    ctx.fill();
  }
  const cx = bed.x + bed.w / 2;
  const cy = bed.y + bed.h / 2 + 18;
  const wiggle = bed.wiggle > 0 ? Math.sin(bed.wiggle * 30) * 2 : 0;
  if (bed.crop) {
    const stage = stageOf(bed.crop);
    drawPlant(ctx, bed.crop.kind, cx + wiggle, cy, 1.15, stage);
    if (isReady(bed.crop)) {
      // Ready glow + tag.
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy - 10, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd94a';
      rr(ctx, cx - 34, bed.y + 8, 68, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#5a3c00';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('READY!', cx, bed.y + 23);
    } else {
      ctx.fillStyle = 'rgba(255,253,244,0.92)';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(STAGE_NAMES[stage], cx, bed.y + 22);
    }
  }
  if (bed.weed) {
    drawWeed(ctx, bed.x + 34, bed.y + bed.h - 26, 1);
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WEED — click to pull!', bed.x + 52, bed.y + bed.h - 22);
  }
  // Moisture bar along the bed's foot.
  const bw = bed.w - 24;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, bed.x + 12, bed.y + bed.h - 14, bw, 7, 3);
  ctx.fill();
  ctx.fillStyle = bed.moisture > 50 ? '#5fb7e8' : bed.moisture > 20 ? '#e8c05f' : '#d64541';
  rr(ctx, bed.x + 12, bed.y + bed.h - 14, Math.max(7, bw * (bed.moisture / 100)), 7, 3);
  ctx.fill();
  // Hover outline.
  if (world.hoverBed === index && world.state === 'playing') {
    ctx.strokeStyle = '#fffdf4';
    ctx.lineWidth = 3;
    rr(ctx, bed.x - 2, bed.y - 2, bed.w + 4, bed.h + 4, 10);
    ctx.stroke();
  }
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, GAME_WIDTH, TOP_BAR_H);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, TOP_BAR_H - 3, GAME_WIDTH, 3);

  // Title + coins.
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Sprout & Season', 16, 30);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(30, 50, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a00';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', 30, 54);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`${world.coins} coins`, 44, 55);

  // Season calendar: 10 day cells, always on screen.
  const cellW = 52;
  const cellH = 40;
  const calX = 330;
  const calY = 12;
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${SEASON_NAME} — 10-day season`, calX, calY - 1 + 0);
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const x = calX + (d - 1) * (cellW + 4);
    const y = calY + 6;
    const isToday = d === world.day;
    const isPast = d < world.day;
    const w = weatherFor(world, d);
    ctx.fillStyle = isToday ? '#ffe9a8' : isPast ? '#e6dfc8' : '#ffffff';
    rr(ctx, x, y, cellW, cellH - 6, 6);
    ctx.fill();
    ctx.strokeStyle = isToday ? '#e8a91c' : COLORS.panelEdge;
    ctx.lineWidth = isToday ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = isPast ? '#9a937a' : COLORS.ink;
    ctx.font = `bold ${isToday ? 15 : 13}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cellW / 2, y + 16);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = WEATHER[w].color;
    ctx.fillText(WEATHER[w].icon, x + cellW / 2, y + 30);
    if (isMarketDay(world, d)) {
      ctx.fillStyle = '#e8a91c';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('★', x + cellW - 8, y + 10);
    }
  }

  // Score, best, day timer, End Day button.
  const rx = GAME_WIDTH - 300;
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Score ${world.earned}`, rx, 26);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px sans-serif';
  ctx.fillText(`Best ${world.best}`, rx, 46);
  const tx = GAME_WIDTH - 168;
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Day ${world.day} / ${SEASON_DAYS}`, tx, 22);
  // Day timer bar.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  rr(ctx, tx, 28, 140, 10, 5);
  ctx.fill();
  ctx.fillStyle = world.dayTime < 10 ? '#d64541' : '#5da854';
  rr(ctx, tx, 28, Math.max(4, 140 * (world.dayTime / DAY_SECONDS)), 10, 5);
  ctx.fill();
  ctx.fillStyle = COLORS.dim;
  ctx.font = '12px sans-serif';
  ctx.fillText(`${Math.ceil(world.dayTime)}s`, tx, 52);
}

function drawSeedCard(ctx, world, kind, y, w, selected) {
  const c = CROPS[kind];
  const x = 12;
  const h = 64;
  ctx.fillStyle = selected ? '#fff6cf' : '#ffffff';
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = selected ? '#e8a91c' : COLORS.panelEdge;
  ctx.lineWidth = selected ? 3 : 1;
  ctx.stroke();
  // Mini plant icon.
  drawPlant(ctx, kind, x + 30, y + 44, 0.55, 3);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`${c.key}. ${c.name}`, x + 56, y + 20);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '12px sans-serif';
  ctx.fillText(c.desc, x + 56, y + 37);
  ctx.fillStyle = '#8a5a00';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`🌱 ${c.cost}¢  →  💰 ${c.sell}¢ · ${c.days}d`, x + 56, y + 54);
}

function drawPanel(ctx, world, input) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, TOP_BAR_H, PANEL_W, GAME_HEIGHT - TOP_BAR_H);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(PANEL_W - 3, TOP_BAR_H, 3, GAME_HEIGHT - TOP_BAR_H);

  let y = TOP_BAR_H + 10;
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEED POUCH  (keys 1–5)', 12, y + 12);
  y += 26;
  const cardW = PANEL_W - 24;
  for (const kind of CROP_ORDER) {
    drawSeedCard(ctx, world, kind, y, cardW, world.selectedCrop === kind && world.tool === 'seed');
    y += 72;
  }

  // Tool row: plant vs watering can.
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('TOOL', 12, y + 14);
  y += 22;
  const toolW = (cardW - 8) / 2;
  const tools = [
    { id: 'seed', label: '🌱 Plant', hint: 'click bed' },
    { id: 'water', label: '💧 Water (W)', hint: 'click bed' },
  ];
  tools.forEach((t, i) => {
    const x = 12 + i * (toolW + 8);
    const active = world.tool === t.id;
    ctx.fillStyle = active ? '#d8ecff' : '#ffffff';
    rr(ctx, x, y, toolW, 44, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#3f7fd0' : COLORS.panelEdge;
    ctx.lineWidth = active ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.label, x + toolW / 2, y + 19);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '11px sans-serif';
    ctx.fillText(t.hint, x + toolW / 2, y + 35);
  });
  y += 56;

  // Harvest crate.
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST CRATE', 12, y + 12);
  y += 24;
  const total = Object.values(world.harvests).reduce((a, b) => a + b, 0);
  if (total === 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '13px sans-serif';
    ctx.fillText('Nothing harvested yet —', 12, y + 10);
    ctx.fillText('ripe crops pay in coins.', 12, y + 28);
    y += 40;
  } else {
    for (const kind of CROP_ORDER) {
      const n = world.harvests[kind] || 0;
      if (!n) continue;
      ctx.fillStyle = COLORS.ink;
      ctx.font = '13px sans-serif';
      ctx.fillText(`● ${CROPS[kind].name}`, 12, y + 10);
      ctx.textAlign = 'right';
      ctx.fillText(`× ${n}`, PANEL_W - 14, y + 10);
      ctx.textAlign = 'left';
      y += 20;
    }
    y += 8;
  }

  // Weather + market today.
  const w = weatherFor(world, world.day);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('TODAY', 12, y + 12);
  y += 26;
  ctx.font = '14px sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`Today: ${WEATHER[w].label}${w === 'rainy' ? ' — free watering!' : ''}`, 12, y + 8);
  y += 22;
  if (isMarketDay(world)) {
    ctx.fillStyle = '#8a5a00';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('★ MARKET DAY: Sunpetals ×2!', 12, y + 8);
    y += 26;
  }

  // Controls.
  ctx.fillStyle = COLORS.dim;
  ctx.font = '12px sans-serif';
  ctx.fillText('Click a bed to plant / water /', 12, GAME_HEIGHT - 56);
  ctx.fillText('harvest. N ends the day,', 12, GAME_HEIGHT - 40);
  ctx.fillText('P pauses, M mutes.', 12, GAME_HEIGHT - 24);
}

function drawBanner(ctx, world) {
  if (world.bannerTime <= 0 || !world.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerTime);
  ctx.fillStyle = 'rgba(46,61,36,0.88)';
  const w = ctx.measureText(world.banner).width + 48;
  rr(ctx, (GAME_WIDTH - w) / 2, 84, w, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#fffdf4';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.banner, GAME_WIDTH / 2, 110);
  ctx.restore();
}

function drawNotice(ctx, world) {
  if (world.noticeTime <= 0 || !world.notice) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.noticeTime);
  ctx.fillStyle = 'rgba(214,69,65,0.92)';
  const w = ctx.measureText(world.notice).width + 36;
  rr(ctx, (GAME_WIDTH - w) / 2, GAME_HEIGHT - 46, w, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.notice, GAME_WIDTH / 2, GAME_HEIGHT - 26);
  ctx.restore();
}

function drawTooltip(ctx, world) {
  if (world.state !== 'playing' || world.hoverBed < 0) return;
  const bed = world.beds[world.hoverBed];
  let line;
  if (bed.weed) line = 'Weed! Click to pull it — it chokes growth.';
  else if (isReady(bed.crop)) line = `${CROPS[bed.crop.kind].name} is READY — click to harvest for ${sellPrice(world, bed.crop.kind)}¢!`;
  else if (bed.crop) line = `${CROPS[bed.crop.kind].name} · ${STAGE_NAMES[stageOf(bed.crop)]} · soil ${Math.round(bed.moisture)}% — ${bed.moisture > 0 ? 'growing' : 'dry! water it'}`;
  else line = `Empty bed · soil ${Math.round(bed.moisture)}% — click to plant ${CROPS[world.selectedCrop].name}`;
  ctx.fillStyle = 'rgba(46,61,36,0.9)';
  const w = ctx.measureText(line).width + 28;
  const x = Math.min(GAME_WIDTH - w - 8, Math.max(8, bed.x + bed.w / 2 - w / 2));
  rr(ctx, x, bed.y - 34, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#fffdf4';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line, x + w / 2, bed.y - 16);
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGardenScene(ctx, world) {
  // Sky, lawn, fence.
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, TOP_BAR_H, GAME_WIDTH, GAME_HEIGHT - TOP_BAR_H);
  ctx.fillStyle = COLORS.grassDark;
  for (let i = 0; i < 40; i++) {
    const x = ((i * 137) % GAME_WIDTH) + 20;
    const y = TOP_BAR_H + 8 + ((i * 89) % (GAME_HEIGHT - TOP_BAR_H - 16));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 3, y - 7);
    ctx.lineTo(x + 6, y);
    ctx.fill();
  }
  // Picket fence along the top of the garden.
  ctx.fillStyle = '#f3ead2';
  for (let x = GARDEN_X; x < GAME_WIDTH - 10; x += 26) {
    ctx.fillRect(x, GARDEN_Y - 16, 16, 16);
    ctx.beginPath();
    ctx.moveTo(x, GARDEN_Y - 16);
    ctx.lineTo(x + 8, GARDEN_Y - 24);
    ctx.lineTo(x + 16, GARDEN_Y - 16);
    ctx.fill();
  }
  ctx.fillStyle = '#e0d3ae';
  ctx.fillRect(GARDEN_X, GARDEN_Y - 8, GAME_WIDTH - GARDEN_X - 10, 5);

  world.beds.forEach((bed, i) => drawBed(ctx, world, bed, i));
  drawParticles(ctx, world);
}

function drawEndDayButton(ctx, world) {
  // Bottom-right of the garden: a big friendly End Day button.
  const x = GAME_WIDTH - 190;
  const y = GAME_HEIGHT - 52;
  ctx.fillStyle = '#5da854';
  rr(ctx, x, y, 176, 40, 10);
  ctx.fill();
  ctx.strokeStyle = '#3d7a2e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day (N)', x + 88, y + 26);
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(20,30,16,${alpha})`;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = '#fffdf4';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#c9b98a';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTitle(ctx, world) {
  overlay(ctx, 0.45);
  panelBox(ctx, 340, 150, 600, 500);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('🌱 Sprout & Season', 640, 225);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Ten days of spring. One little garden. Make it bloom.', 640, 258);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = COLORS.ink;
  const lines = [
    'Plant seeds in the beds — radishes are quick, pumpkins pay big.',
    'Water the soil: dry beds barely grow. Rain waters for free.',
    'Pull weeds before they choke your crops. Harvest when READY.',
    'Market days (★ on the calendar) pay DOUBLE for Sunpetals.',
    'End each day (N) to grow the garden. Season ends after Day 10.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 310 + i * 28));
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = '#8a5a00';
  ctx.fillText(`Best season score: ${world.best}`, 640, 480);
  ctx.fillStyle = '#5da854';
  rr(ctx, 490, 510, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press ENTER — start Day 1', 640, 543);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px sans-serif';
  ctx.fillText('Mouse + keys 1–5, W, N, P, M · your best score is saved on this computer', 640, 600);
}

function drawSummary(ctx, world) {
  overlay(ctx, 0.45);
  const s = world.daySummary;
  panelBox(ctx, 420, 220, 440, 340);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(`Day ${s.day} done! 🌙`, 640, 280);
  ctx.font = '18px sans-serif';
  ctx.fillText(`Harvested: ${s.harvested} crop${s.harvested === 1 ? '' : 's'}`, 640, 330);
  ctx.fillText(`Earned today: ${s.earned} coins`, 640, 362);
  ctx.fillText(`Weeds pulled: ${s.weeds}`, 640, 394);
  ctx.fillText(`Coins in pocket: ${world.coins}`, 640, 426);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#5da854';
  ctx.fillText(`Tomorrow is Day ${world.day} — ${weatherLabel(world, world.day)}${isMarketDay(world) ? ' ★ MARKET DAY' : ''}`, 640, 470);
  ctx.fillStyle = '#5da854';
  rr(ctx, 500, 500, 280, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Press ENTER — next day', 640, 528);
}

function drawSeasonEnd(ctx, world) {
  overlay(ctx, 0.5);
  const s = world.seasonStats;
  panelBox(ctx, 380, 130, 520, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('🌻 Season complete!', 640, 200);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Ten days of spring, and the garden gave its best.', 640, 232);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`Final score: ${s.earned} coins earned`, 640, 300);
  ctx.font = '18px sans-serif';
  ctx.fillText(`Crops harvested: ${s.harvests}`, 640, 338);
  ctx.fillText(`Favourite crop: ${CROPS[s.bestCrop].name} (×${world.harvests[s.bestCrop] || 0})`, 640, 370);
  ctx.fillText(`Coins left in pocket: ${s.coins}`, 640, 402);
  ctx.font = 'bold 19px sans-serif';
  if (s.earned >= world.best && s.earned > 0) {
    ctx.fillStyle = '#8a5a00';
    ctx.fillText('★ New best season! ★', 640, 448);
  } else {
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(`Best season: ${world.best}`, 640, 448);
  }
  ctx.fillStyle = '#5da854';
  rr(ctx, 490, 490, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('Press R — plant again', 640, 523);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px sans-serif';
  ctx.fillText('Tip: pumpkins on Day 1, sunpetals before a market day.', 640, 590);
}

function drawPaused(ctx) {
  overlay(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fffdf4';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('Paused', 640, 380);
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to keep gardening', 640, 420);
}

export function renderGame(ctx, world, input) {
  drawGardenScene(ctx, world);
  drawTopBar(ctx, world);
  drawPanel(ctx, world, input);
  drawEndDayButton(ctx, world);
  drawTooltip(ctx, world);
  drawBanner(ctx, world);
  drawNotice(ctx, world);

  // The watering can rides with the mouse while the water tool is in hand.
  if (world.state === 'playing' && world.tool === 'water') {
    const m = world.stagedMouse || input.mouse;
    drawWateringCan(ctx, m.x, m.y - 8, 1.1);
  }

  if (world.state === 'title') drawTitle(ctx, world);
  else if (world.state === 'summary') drawSummary(ctx, world);
  else if (world.state === 'seasonend') drawSeasonEnd(ctx, world);
  else if (world.state === 'paused') drawPaused(ctx);
}
