// MOONHARVEST — the browser shell: screens, the game loop, and every click and
// key. The simulation lives in world.js; this file only drives it and hands
// the state to render.js. Screens: title, play, pause, end.

import { BEDS, CROPS, CROP_BY_ID, ENERGY, FIELD, SEASONS, YEAR } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import {
  bedReady, buySeed, compost, createWorld, gradeFor, harvest, plant, priceFor,
  runAutopilot, sell, sellAll, sleep, water,
} from './world.js';

export const SCREENS = { TITLE: 'title', PLAY: 'play', PAUSE: 'pause', END: 'end' };

export function createGame(canvas, opts = {}) {
  const input = createInput(canvas);
  const seed = opts.seed ?? 7;
  const game = {
    canvas,
    input,
    world: createWorld(seed),
    screen: SCREENS.TITLE,
    selectedBed: null,
    selectedSeed: null,
    gardener: { x: 420, y: 600, tx: 420, ty: 600 },
    time: 0,
    best: null,
    message: '',
    buttons: [],
    frozen: false,
  };
  try {
    const raw = localStorage.getItem('moonharvest.best');
    game.best = raw ? JSON.parse(raw) : null;
  } catch {
    game.best = null;
  }
  return game;
}

/** Boot the game from the page: create it, stage a screenshot scene if the URL
 * asks for one (?shot=title|play|night|market&seed=1), and start the loop.
 * A staged shot freezes time so two renders are byte-identical. */
export function boot(canvas) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 7);
  const game = createGame(canvas, { seed });
  window.__game = game;
  window.__moonharvest = game;
  if (shot) {
    // Lazy import keeps the normal boot free of the staging code.
    import('./shots.js').then(({ stageShot }) => {
      stageShot(game, shot);
      game.frozen = true;
      game.time = 1.0;
      game.buttons = layoutButtons(game);
      render(canvas.getContext('2d'), game);
      window.__ready = true;
    });
    return game;
  }
  startLoop(game);
  window.__ready = true;
  return game;
}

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

function inside(rect, p) {
  return p && p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
}

/** The clickable regions for the current screen (rebuilt every frame). */
export function layoutButtons(game) {
  const w = game.world;
  const buttons = [];
  if (game.screen === SCREENS.TITLE) {
    buttons.push({ id: 'start', x: 490, y: 520, w: 300, h: 56, label: 'Start the year  (Space)' });
    return buttons;
  }
  if (game.screen === SCREENS.END) {
    buttons.push({ id: 'again', x: 490, y: 560, w: 300, h: 56, label: 'Plant again  (Space)' });
    return buttons;
  }
  if (game.screen !== SCREENS.PLAY) return buttons;
  // Seed shop: 8 crops, 2 columns x 4 rows, right panel.
  CROPS.forEach((crop, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    buttons.push({
      id: `seed:${crop.id}`, x: 792 + col * 224, y: 150 + row * 62, w: 214, h: 54,
      label: `${crop.name} ${crop.seed}c`,
    });
  });
  // Harvest inventory: sell buttons, one per crop with stock (max 4 shown;
  // selling one reveals the next, so the basket never overflows the panel).
  let hy = 428;
  let shown = 0;
  for (const crop of CROPS) {
    if (shown >= 4) break;
    if ((w.harvest[crop.id] || 0) > 0) {
      buttons.push({
        id: `sell:${crop.id}`, x: 792, y: hy, w: 214, h: 26,
        label: `Sell ${crop.name} x${w.harvest[crop.id]} — ${priceFor(w, crop.id)}c`,
      });
      hy += 30;
      shown += 1;
    }
  }
  if (shown === 0) {
    buttons.push({ id: 'sell:none', x: 792, y: 428, w: 214, h: 26, label: 'Basket empty — harvest first', disabled: true });
  }
  // Selected bed actions.
  if (game.selectedBed !== null) {
    const bed = w.beds[game.selectedBed];
    const bx = 792;
    let by = 584;
    if (!bed.crop && game.selectedSeed) {
      buttons.push({ id: 'act:plant', x: bx, y: by, w: 104, h: 36, label: `Plant ${CROP_BY_ID[game.selectedSeed].name}` });
    }
    if (bed.crop) {
      buttons.push({ id: 'act:water', x: bx, y: by, w: 104, h: 36, label: 'Water (2e)' });
      if (bedReady(bed)) buttons.push({ id: 'act:harvest', x: bx + 114, y: by, w: 104, h: 36, label: 'Harvest (3e)' });
      if (bed.fertility < 3) buttons.push({ id: 'act:compost', x: bx, y: by + 44, w: 104, h: 36, label: 'Compost (2e)' });
    }
    buttons.push({ id: 'act:clear', x: bx + 114, y: by + 44, w: 104, h: 36, label: 'Deselect' });
  }
  // Sleep (advance the phase) + pause.
  buttons.push({ id: 'sleep', x: 792, y: 668, w: 214, h: 36, label: w.phase === 'day' ? 'Sleep — to night  (S)' : 'Sleep — to morning  (S)' });
  buttons.push({ id: 'pause', x: 1020, y: 668, w: 100, h: 36, label: 'Pause  (P)' });
  if (game.screen === SCREENS.PAUSE) {
    buttons.push({ id: 'resume', x: 490, y: 400, w: 300, h: 56, label: 'Resume  (P)' });
  }
  return buttons;
}

function doButton(game, id) {
  const w = game.world;
  if (id === 'start') {
    game.screen = SCREENS.PLAY;
    game.message = 'Plant day crops by day, night crops by night.';
    return;
  }
  if (id === 'again') {
    game.world = createWorld(w.seed);
    game.screen = SCREENS.TITLE;
    game.selectedBed = null;
    game.selectedSeed = null;
    return;
  }
  if (id === 'sleep') {
    sleep(w);
    if (w.over) {
      game.screen = SCREENS.END;
      const grade = gradeFor(w.earned);
      if (!game.best || w.earned > game.best.earned) {
        game.best = { earned: w.earned, grade, when: Date.now() };
        try { localStorage.setItem('moonharvest.best', JSON.stringify(game.best)); } catch { /* private mode */ }
      }
    }
    return;
  }
  if (id === 'pause') { game.screen = SCREENS.PAUSE; return; }
  if (id === 'resume') { game.screen = SCREENS.PLAY; return; }
  if (id.startsWith('seed:')) {
    const cropId = id.slice(5);
    game.selectedSeed = cropId;
    if ((w.seeds[cropId] || 0) < 1) {
      if (buySeed(w, cropId, 1)) game.message = `Bought a ${CROP_BY_ID[cropId].name} seed.`;
      else game.message = 'Not enough coins for that seed.';
    }
    return;
  }
  if (id.startsWith('sell:')) {
    const cropId = id.slice(5);
    const got = sellAll(w, cropId);
    if (got > 0) game.message = `Sold ${CROP_BY_ID[cropId].name} for ${got}c.`;
    return;
  }
  if (id === 'act:plant' && game.selectedBed !== null && game.selectedSeed) {
    if (plant(w, game.selectedBed, game.selectedSeed)) {
      game.message = `Planted ${CROP_BY_ID[game.selectedSeed].name}.`;
    } else {
      game.message = 'Cannot plant there — need a seed and 2 energy.';
    }
    return;
  }
  if (id === 'act:water' && game.selectedBed !== null) {
    if (water(w, game.selectedBed)) game.message = 'Watered the bed.';
    else game.message = 'That bed is soaked already, or no energy.';
    return;
  }
  if (id === 'act:harvest' && game.selectedBed !== null) {
    if (harvest(w, game.selectedBed)) game.message = 'Harvested! It is in the basket.';
    else game.message = 'Nothing ripe there yet.';
    return;
  }
  if (id === 'act:compost' && game.selectedBed !== null) {
    if (compost(w, game.selectedBed)) game.message = 'Composted — the soil is rich again.';
    else game.message = 'Need a harvested crop to compost with.';
    return;
  }
  if (id === 'act:clear') {
    game.selectedBed = null;
    return;
  }
}

function handleClick(game) {
  const click = game.input.takeClick();
  if (!click) return;
  // Beds first (play screen).
  if (game.screen === SCREENS.PLAY) {
    for (let i = 0; i < game.world.beds.length; i++) {
      if (inside(bedRect(i), click)) {
        game.selectedBed = i;
        const r = bedRect(i);
        game.gardener.tx = r.x + r.w / 2 - 20;
        game.gardener.ty = r.y + r.h + 6;
        // Quick plant: a selected seed + a click on an empty bed plants it.
        const bed = game.world.beds[i];
        if (!bed.crop && game.selectedSeed) doButton(game, 'act:plant');
        return;
      }
    }
  }
  for (const b of game.buttons) {
    if (!b.disabled && inside(b, click)) {
      doButton(game, b.id);
      return;
    }
  }
}

function handleKeys(game) {
  const pressed = game.input.takePressed();
  if (!pressed || Object.keys(pressed).length === 0) return;
  if (game.screen === SCREENS.TITLE && (pressed[' '] || pressed.enter)) {
    doButton(game, 'start');
    return;
  }
  if (game.screen === SCREENS.END && (pressed[' '] || pressed.enter)) {
    doButton(game, 'again');
    return;
  }
  if (game.screen === SCREENS.PLAY) {
    if (pressed.s) { doButton(game, 'sleep'); return; }
    if (pressed.p) { doButton(game, 'pause'); return; }
    if (pressed.w && game.selectedBed !== null) { doButton(game, 'act:water'); return; }
    if (pressed.h && game.selectedBed !== null) { doButton(game, 'act:harvest'); return; }
    if (pressed.c && game.selectedBed !== null) { doButton(game, 'act:compost'); return; }
    const num = ['1', '2', '3', '4', '5', '6', '7', '8'].find((k) => pressed[k]);
    if (num) {
      const crop = CROPS[Number(num) - 1];
      if (crop) doButton(game, `seed:${crop.id}`);
    }
  } else if (game.screen === SCREENS.PAUSE && pressed.p) {
    doButton(game, 'resume');
  }
}

export function update(game, dt) {
  if (game.frozen) {
    // A staged screenshot: time is fixed, no input, just the layout.
    game.buttons = layoutButtons(game);
    return;
  }
  game.time += dt;
  // The gardener walks toward the selected bed.
  const g = game.gardener;
  const dx = g.tx - g.x;
  const dy = g.ty - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 2) {
    const speed = 260 * dt;
    g.x += (dx / dist) * Math.min(speed, dist);
    g.y += (dy / dist) * Math.min(speed, dist);
  }
  game.buttons = layoutButtons(game);
  handleClick(game);
  handleKeys(game);
}

export function startLoop(game) {
  const ctx = game.canvas.getContext('2d');
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    const step = 1 / 60;
    while (acc >= step) {
      update(game, step);
      acc -= step;
    }
    render(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// The page entry point: size the canvas to the logical field and boot.
if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  if (canvas) {
    canvas.width = 1280;
    canvas.height = 720;
    const game = boot(canvas);
    window.__moonharvest = game;
  }
}

/** Practice grade, measured by the deterministic autopilot (seed 7). */
export function practiceGrade(seed = 7) {
  return runAutopilot(seed);
}
