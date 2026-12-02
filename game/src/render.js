// MOONHARVEST — the renderer. Canvas 2D, one fixed 1280x720 logical field.
// Day is warm sun and blue sky; night is indigo, a moon, stars, fireflies and
// glowing moon crops. Every crop has its own colour and silhouette at each of
// its 4 growth stages, so the beds read at a glance.

import { BEDS, CROPS, CROP_BY_ID, ENERGY, FIELD, FONT, PALETTE, SEASONS, YEAR } from './config.js';
import { bedReady, priceFor, seasonForDay } from './world.js';

function bedRect(i) {
  const col = i % BEDS.cols;
  const row = Math.floor(i / BEDS.cols);
  return {
    x: BEDS.x + col * (BEDS.w + BEDS.gapX),
    y: BEDS.y + row * (BEDS.h + BEDS.gapY),
    w: BEDS.w,
    h: BEDS.h,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

/** Growth stage 0-3 from progress 0..1. */
function stageOf(bed) {
  if (!bed.crop) return -1;
  const p = Math.min(1, bed.growth / CROP_BY_ID[bed.crop].grow);
  if (p < 0.25) return 0;
  if (p < 0.5) return 1;
  if (p < 0.85) return 2;
  return 3;
}

function drawCrop(ctx, crop, stage, cx, baseY, scale, night, ready, t) {
  const s = scale;
  ctx.save();
  ctx.translate(cx, baseY);
  if (ready) {
    // A ripe crop glows: a soft gold ring so the player can spot it.
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.strokeStyle = `rgba(242, 201, 76, ${0.5 + 0.4 * pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -26 * s, 30 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (crop.id === 'glowcap' && night) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2 + cx);
    ctx.fillStyle = `rgba(123, 224, 163, ${0.12 + 0.15 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, -24 * s, 34 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (crop.id === 'moonflower' && night) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + cx * 0.7);
    ctx.fillStyle = `rgba(185, 167, 255, ${0.12 + 0.16 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, -26 * s, 32 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stem.
  const stemH = [10, 20, 32, 40][stage] * s;
  ctx.strokeStyle = '#3f7a34';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -stemH);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = '#4c8a3f';
  ctx.beginPath();
  ctx.ellipse(-8 * s, -stemH * 0.45, 9 * s, 4.5 * s, -0.5, 0, Math.PI * 2);
  ctx.ellipse(8 * s, -stemH * 0.6, 9 * s, 4.5 * s, 0.5, 0, Math.PI * 2);
  ctx.fill();
  const top = -stemH;
  if (stage === 0) {
    ctx.fillStyle = '#7fc46a';
    ctx.beginPath();
    ctx.ellipse(-4 * s, top - 2 * s, 6 * s, 3 * s, -0.4, 0, Math.PI * 2);
    ctx.ellipse(4 * s, top - 2 * s, 6 * s, 3 * s, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(0, top - 4 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    ctx.fillStyle = crop.petal;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 8 * s, top - 6 * s + Math.sin(a) * 8 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(0, top - 6 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ripe: the crop itself, big and unmistakable.
    if (crop.id === 'sunflower') {
      ctx.fillStyle = '#f7d774';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 12 * s, top - 8 * s + Math.sin(a) * 12 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a1a';
      ctx.beginPath();
      ctx.arc(0, top - 8 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'tomato') {
      ctx.fillStyle = crop.color;
      for (const [dx, dy] of [[-9, -4], [9, -8], [0, -14]]) {
        ctx.beginPath();
        ctx.arc(dx * s, (top + dy) * s * 0 + top + dy * s, 7 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.id === 'corn') {
      ctx.fillStyle = '#e8b23a';
      ctx.beginPath();
      ctx.ellipse(-6 * s, top - 10 * s, 5 * s, 11 * s, -0.15, 0, Math.PI * 2);
      ctx.ellipse(6 * s, top - 10 * s, 5 * s, 11 * s, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fc46a';
      ctx.beginPath();
      ctx.ellipse(-6 * s, top - 4 * s, 5 * s, 7 * s, -0.3, 0, Math.PI * 2);
      ctx.ellipse(6 * s, top - 4 * s, 5 * s, 7 * s, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'pumpkin') {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(0, top - 4 * s, 15 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c25e1e';
      ctx.lineWidth = 1.5 * s;
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.ellipse(dx * s, top - 4 * s, 4 * s, 10 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (crop.id === 'moonflower') {
      ctx.fillStyle = night ? '#e8e0ff' : crop.petal;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 10 * s, top - 8 * s + Math.sin(a) * 10 * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff6c9';
      ctx.beginPath();
      ctx.arc(0, top - 8 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'starberry') {
      ctx.fillStyle = crop.color;
      for (const [dx, dy] of [[-10, -6], [10, -10], [0, -16], [-4, -2]]) {
        ctx.beginPath();
        ctx.arc(dx * s, top + dy * s, 5.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, top - 10 * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'glowcap') {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(0, top - 8 * s, 11 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8fff2';
      for (const [dx, dy] of [[-5, -10], [4, -13], [0, -6]]) {
        ctx.beginPath();
        ctx.arc(dx * s, (top + dy) * s * 0 + top + dy * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(-2.5 * s, top - 8 * s, 5 * s, 9 * s);
    } else if (crop.id === 'nightshade') {
      ctx.fillStyle = crop.color;
      for (const [dx, dy] of [[-10, -8], [10, -8], [0, -16]]) {
        ctx.beginPath();
        ctx.moveTo(dx * s - 5 * s, top + dy * s);
        ctx.lineTo(dx * s + 5 * s, top + dy * s);
        ctx.lineTo(dx * s, top + (dy + 10) * s);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawGardener(ctx, game) {
  const g = game.gardener;
  const night = game.world.phase === 'night';
  const bob = Math.sin(game.time * 2) * 1.5;
  ctx.save();
  ctx.translate(g.x, g.y + bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs + apron.
  ctx.fillStyle = '#3a5a8a';
  ctx.fillRect(-9, 6, 8, 18);
  ctx.fillRect(2, 6, 8, 18);
  ctx.fillStyle = '#4a6fa5';
  ctx.beginPath();
  ctx.moveTo(-11, -6);
  ctx.lineTo(11, -6);
  ctx.lineTo(13, 12);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  // Arms + watering can in hand.
  ctx.strokeStyle = '#e8c9a0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-10, -2);
  ctx.lineTo(-20, 8);
  ctx.moveTo(10, -2);
  ctx.lineTo(20, 6);
  ctx.stroke();
  ctx.fillStyle = '#8a94a6';
  ctx.fillRect(14, 2, 16, 10);
  ctx.fillStyle = '#6a7486';
  ctx.beginPath();
  ctx.moveTo(30, 4);
  ctx.lineTo(38, -2);
  ctx.lineTo(38, 2);
  ctx.lineTo(30, 8);
  ctx.closePath();
  ctx.fill();
  // Water drops from the can when it is day and the gardener is by a bed.
  if (!night && game.selectedBed !== null) {
    ctx.fillStyle = 'rgba(140, 200, 255, 0.8)';
    for (let i = 0; i < 3; i++) {
      const dy = ((game.time * 40 + i * 9) % 26);
      ctx.beginPath();
      ctx.arc(38 + i * 2, 2 + dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Head + straw hat.
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath();
  ctx.arc(0, -14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(0, -20, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d4af37';
  ctx.beginPath();
  ctx.arc(0, -21, 8, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, game) {
  const w = game.world;
  const night = w.phase === 'night';
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  if (night) {
    grad.addColorStop(0, PALETTE.nightSkyTop);
    grad.addColorStop(0.7, PALETTE.nightSkyBottom);
    grad.addColorStop(1, '#1a2440');
  } else {
    grad.addColorStop(0, PALETTE.daySkyTop);
    grad.addColorStop(0.7, PALETTE.daySkyBottom);
    grad.addColorStop(1, '#a8d8a0');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (night) {
    // Stars.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      const x = (i * 173 + 41) % 1280;
      const y = (i * 97 + 13) % 300;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(game.time * 1.5 + i));
      ctx.globalAlpha = tw * 0.9;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon.
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(1140, 86, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8cfae';
    ctx.beginPath();
    ctx.arc(1128, 78, 7, 0, Math.PI * 2);
    ctx.arc(1152, 96, 5, 0, Math.PI * 2);
    ctx.fill();
    // Fireflies drifting over the garden.
    for (let i = 0; i < 14; i++) {
      const fx = 120 + ((i * 211 + game.time * (12 + i * 2)) % 620);
      const fy = 180 + ((i * 131) % 380) + Math.sin(game.time + i) * 8;
      const glow = 0.35 + 0.4 * Math.abs(Math.sin(game.time * 2 + i * 1.7));
      ctx.fillStyle = `rgba(220, 255, 150, ${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1140, 86, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(1140 + Math.cos(a) * 38, 86 + Math.sin(a) * 38);
      ctx.lineTo(1140 + Math.cos(a) * 48, 86 + Math.sin(a) * 48);
      ctx.stroke();
    }
    // Clouds drifting.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 430 + game.time * 8) % 1400) - 60;
      const cy = 60 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy + 4, 34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Ground.
  ctx.fillStyle = night ? PALETTE.nightGround : PALETTE.dayGround;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = night ? '#24401f' : '#4e7a3e';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  // A low hill behind the beds.
  ctx.fillStyle = night ? '#2a4a28' : '#55854a';
  ctx.beginPath();
  ctx.ellipse(640, FIELD.groundY + 4, 560, 42, 0, Math.PI, 0);
  ctx.fill();
}

function drawGarden(ctx, game) {
  const w = game.world;
  const night = w.phase === 'night';
  for (let i = 0; i < w.beds.length; i++) {
    const bed = w.beds[i];
    const r = bedRect(i);
    const selected = game.selectedBed === i;
    // Bed soil.
    const wet = bed.moisture >= 2;
    ctx.fillStyle = night
      ? (wet ? PALETTE.nightSoilWet : PALETTE.nightSoil)
      : (wet ? PALETTE.daySoilWet : PALETTE.daySoil);
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f2c94c' : PALETTE.bedEdge;
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.stroke();
    // Soil moisture dots.
    ctx.fillStyle = 'rgba(140, 200, 255, 0.9)';
    for (let m = 0; m < bed.moisture; m++) {
      ctx.beginPath();
      ctx.arc(r.x + 16 + m * 12, r.y + r.h - 12, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fertility hearts (tiny): full = green, spent = hollow.
    for (let f = 0; f < 3; f++) {
      ctx.fillStyle = f < bed.fertility ? '#7be0a3' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 16 - f * 12, r.y + r.h - 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (bed.crop) {
      const crop = CROP_BY_ID[bed.crop];
      const stage = stageOf(bed);
      const ready = bedReady(bed);
      drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 14, 1.0, night, ready, game.time);
      // Crop name + growth bar.
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      roundRect(ctx, r.x + 8, r.y + 8, 96, 18, 9);
      ctx.fill();
      text(ctx, crop.name, r.x + 14, r.y + 17, 11, '#ffffff');
      const p = Math.min(1, bed.growth / crop.grow);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, r.x + 8, r.y + 30, 96, 6, 3);
      ctx.fill();
      ctx.fillStyle = ready ? '#f2c94c' : '#7be0a3';
      roundRect(ctx, r.x + 8, r.y + 30, 96 * p, 6, 3);
      ctx.fill();
      // Day/night marker on the crop: a tiny sun or moon.
      text(ctx, crop.kind === 'day' ? '☀' : '☾', r.x + r.w - 16, r.y + 18, 13, crop.kind === 'day' ? '#ffd94a' : '#b9a7ff', 'center');
    } else {
      text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(255,255,255,0.45)', 'center');
    }
    if (selected) {
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawHUD(ctx, game) {
  const w = game.world;
  const night = w.phase === 'night';
  ctx.fillStyle = night ? 'rgba(16, 20, 44, 0.92)' : 'rgba(32, 36, 46, 0.92)';
  ctx.fillRect(0, 0, FIELD.width, 56);
  const season = seasonForDay(w.day);
  text(ctx, `Day ${w.day}/28`, 20, 20, 17, '#ffffff');
  text(ctx, `${season}  •  ${w.weather}`, 20, 42, 12, PALETTE.muted);
  text(ctx, night ? '☾ NIGHT — moon crops grow' : '☀ DAY — day crops grow', 240, 28, 15, night ? '#b9a7ff' : '#ffd94a');
  // Energy bar.
  text(ctx, `Energy ${w.energy}/${ENERGY.max}`, 560, 20, 13, PALETTE.muted);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 560, 30, 180, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.energy;
  roundRect(ctx, 560, 30, 180 * (w.energy / ENERGY.max), 12, 6);
  ctx.fill();
  // Coins + goal.
  text(ctx, `${w.coins}c`, 800, 28, 20, PALETTE.coin, 'left', '700');
  text(ctx, `earned ${w.earned}c / ${YEAR.goal}c`, 880, 28, 13, '#ffffff');
  const gp = Math.min(1, w.earned / YEAR.goal);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 880, 40, 180, 8, 4);
  ctx.fill();
  ctx.fillStyle = gp >= 1 ? '#7be0a3' : '#8fb7ff';
  roundRect(ctx, 880, 40, 180 * gp, 8, 4);
  ctx.fill();
  // Season calendar: 28 cells, one per day, coloured by season.
  const cellW = 15;
  const cellH = 15;
  const calX = 1090;
  const calY = 12;
  text(ctx, 'YEAR', calX - 8, calY + 7, 9, PALETTE.muted, 'right');
  for (let d = 1; d <= 28; d++) {
    const s = seasonForDay(d);
    const si = SEASONS.indexOf(s);
    const colors = ['#7fc46a', '#f2c94c', '#e8823a', '#8fb7ff'];
    const cx = calX + ((d - 1) % 14) * (cellW + 2);
    const cy = calY + Math.floor((d - 1) / 14) * (cellH + 2);
    ctx.fillStyle = colors[si];
    ctx.globalAlpha = d === w.day ? 1 : 0.55;
    ctx.fillRect(cx, cy, cellW, cellH);
    ctx.globalAlpha = 1;
    if (d === w.day) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 1, cy - 1, cellW + 2, cellH + 2);
    }
  }
}

function drawPanel(ctx, game) {
  const w = game.world;
  const night = w.phase === 'night';
  // Right panel background.
  ctx.fillStyle = night ? 'rgba(16, 20, 44, 0.85)' : 'rgba(32, 36, 46, 0.85)';
  roundRect(ctx, 772, 100, 468, 604, 14);
  ctx.fill();
  text(ctx, 'SEED SHOP  —  click a seed, then a bed', 792, 122, 12, PALETTE.muted);
  // Seed buttons.
  for (const b of game.buttons) {
    if (!b.id.startsWith('seed:')) continue;
    const cropId = b.id.slice(5);
    const crop = CROP_BY_ID[cropId];
    const selected = game.selectedSeed === cropId;
    ctx.fillStyle = selected ? '#3a4a6e' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f2c94c' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(b.x + 16, b.y + b.h / 2, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name} ${crop.kind === 'day' ? '☀' : '☾'}`, b.x + 30, b.y + 18, 13, '#ffffff');
    text(ctx, `seed ${crop.seed}c · sell ${priceFor(w, cropId)}c · ${crop.grow}${crop.kind === 'day' ? 'd' : 'n'}`, b.x + 30, b.y + 38, 11, PALETTE.muted);
    text(ctx, `have ${(w.seeds[cropId] || 0)}`, b.x + b.w - 10, b.y + 18, 11, PALETTE.muted, 'right');
  }
  // Basket.
  text(ctx, 'BASKET  —  click to sell', 792, 414, 12, PALETTE.muted);
  let anyHarvest = false;
  for (const b of game.buttons) {
    if (!b.id.startsWith('sell:')) continue;
    anyHarvest = true;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 7);
    ctx.fill();
    text(ctx, b.label, b.x + 10, b.y + b.h / 2, 12, '#ffffff');
  }
  if (!anyHarvest) {
    text(ctx, 'Basket empty — harvest a ripe crop.', 792, 441, 12, PALETTE.muted);
  }
  // Selected bed: one line, clear of the action buttons below it.
  if (game.selectedBed !== null) {
    const bed = w.beds[game.selectedBed];
    const crop = bed.crop ? CROP_BY_ID[bed.crop] : null;
    text(ctx, `BED ${game.selectedBed + 1} — ${crop ? `${crop.name} (${crop.kind})` : 'empty'}  ·  soil ${bed.moisture}/3 · fert ${bed.fertility}/3`, 792, 566, 12, '#ffffff');
  } else {
    text(ctx, 'Click a bed to tend it.', 792, 566, 12, PALETTE.muted);
  }
  // Action + sleep + pause buttons.
  for (const b of game.buttons) {
    if (b.id.startsWith('seed:') || b.id.startsWith('sell:')) continue;
    if (b.disabled) continue;
    const isSleep = b.id === 'sleep';
    ctx.fillStyle = isSleep ? '#2f6b3a' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fill();
    ctx.strokeStyle = isSleep ? '#7be0a3' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 12, '#ffffff', 'center');
  }
  // Message / log line under the garden.
  if (game.message) {
    text(ctx, game.message, 96, 664, 13, '#ffffff');
  }
  const lastLog = w.log[w.log.length - 1];
  if (lastLog) text(ctx, lastLog, 96, 690, 12, PALETTE.muted);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(10, 14, 30, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'MOONHARVEST', 640, 200, 64, PALETTE.title, 'center', '800');
  text(ctx, 'a day-and-night garden', 640, 252, 22, '#ffffff', 'center');
  text(ctx, 'Plant day crops by day. Plant moon crops by night.', 640, 300, 16, '#d8dce6', 'center');
  text(ctx, 'Rain waters for free. Frost stalls the day. Compost keeps the soil alive.', 640, 328, 16, '#d8dce6', 'center');
  text(ctx, `Earn ${YEAR.goal}c in 28 days — 4 seasons, 8 crops, one garden under two skies.`, 640, 356, 16, '#d8dce6', 'center');
  text(ctx, 'Click a seed, then a bed to plant. Water, harvest, sell. Sleep to change the sky.', 640, 392, 14, PALETTE.muted, 'center');
  if (game.best) {
    text(ctx, `Best year so far: ${game.best.earned}c — grade ${game.best.grade}`, 640, 430, 14, '#7be0a3', 'center');
  }
  for (const b of game.buttons) {
    ctx.fillStyle = '#2f6b3a';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#7be0a3';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 16, '#ffffff', 'center');
  }
  text(ctx, 'Keys: 1–8 seeds · W water · H harvest · C compost · S sleep · P pause', 640, 620, 12, PALETTE.muted, 'center');
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(10, 14, 30, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'Paused', 640, 360, 44, '#ffffff', 'center', '700');
  for (const b of game.buttons) {
    if (b.id !== 'resume') continue;
    ctx.fillStyle = '#2f6b3a';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 16, '#ffffff', 'center');
  }
}

function drawEnd(ctx, game) {
  const w = game.world;
  const grade = w.earned >= YEAR.goal ? 'S' : (w.earned >= 1750 ? 'A' : w.earned >= 1300 ? 'B' : w.earned >= 850 ? 'C' : w.earned >= 400 ? 'D' : 'E');
  ctx.fillStyle = 'rgba(10, 14, 30, 0.65)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'The year is done', 640, 220, 40, '#ffffff', 'center', '700');
  text(ctx, `Grade ${grade} — ${w.earned}c earned of the ${YEAR.goal}c goal`, 640, 280, 22, grade === 'S' ? '#7be0a3' : '#f2c94c', 'center');
  text(ctx, `Planted ${w.planted} · harvested ${w.harvested} · watered ${w.watered} · composted ${w.composted}`, 640, 330, 15, '#d8dce6', 'center');
  text(ctx, w.earned >= YEAR.goal ? 'The garden thrives under two skies.' : 'A good year — the moon will rise again.', 640, 370, 15, PALETTE.muted, 'center');
  for (const b of game.buttons) {
    if (b.id !== 'again') continue;
    ctx.fillStyle = '#2f6b3a';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 16, '#ffffff', 'center');
  }
}

export function render(ctx, game) {
  const canvas = ctx.canvas;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, game);
  drawGarden(ctx, game);
  drawGardener(ctx, game);
  drawHUD(ctx, game);
  if (game.screen === 'play' || game.screen === 'pause') drawPanel(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.screen === 'pause') drawPause(ctx, game);
  if (game.screen === 'end') drawEnd(ctx, game);
}
