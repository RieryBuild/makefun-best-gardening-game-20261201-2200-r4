// MOONHARVEST — the simulation. Pure logic, no DOM and no canvas, so the same
// file runs in the browser and in Node (logic tests + the practice autopilot).
// A day has a DAY phase (day crops grow) and a NIGHT phase (night crops grow).
// Energy is refilled at dawn (60) and at dusk (40): the player must budget
// across both phases, which is the game's central decision.

import { BEDS, COST, CROPS, CROP_BY_ID, ENERGY, GRADES, MARKET, SEASONS, SOIL, WEATHER, YEAR } from './config.js';
import { createRandom, pickWeighted } from './random.js';

export function seasonForDay(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / YEAR.seasonDays))];
}

function seasonIndex(name) {
  return SEASONS.indexOf(name);
}

/** 2x in the crop's peak season, 1x in adjacent seasons, 0.5x opposite. */
export function seasonFactor(crop, season) {
  const d = Math.abs(seasonIndex(crop.peak) - seasonIndex(season));
  const dist = Math.min(d, 4 - d);
  if (dist === 0) return 2;
  if (dist === 1) return 1;
  return 0.5;
}

export function createWorld(seed = 7) {
  const rng = createRandom(seed);
  const beds = [];
  for (let i = 0; i < BEDS.count; i++) {
    beds.push({ crop: null, growth: 0, moisture: SOIL.startMoisture, fertility: SOIL.startFertility });
  }
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) {
    seeds[c.id] = c.kind === 'day' ? 2 : 1;
    harvest[c.id] = 0;
  }
  const prices = {};
  for (const c of CROPS) prices[c.id] = 1;
  const state = {
    seed,
    rng,
    day: 1,
    phase: 'day',
    weather: pickWeighted(rng, WEATHER),
    energy: ENERGY.day,
    coins: 60,
    seeds,
    harvest,
    prices,
    beds,
    earned: 0,
    spent: 0,
    planted: 0,
    harvested: 0,
    watered: 0,
    composted: 0,
    log: [],
    over: false,
    won: false,
  };
  state.log.push(`Day 1, ${seasonForDay(1)} — ${state.weather}. The garden wakes.`);
  return state;
}

function note(state, text) {
  state.log.push(text);
  if (state.log.length > 60) state.log.shift();
}

export function bedReady(bed) {
  if (!bed.crop) return false;
  return bed.growth >= CROP_BY_ID[bed.crop].grow;
}

export function priceFor(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  let mult = state.prices[cropId];
  if (crop.kind === 'night' && state.phase === 'night') mult *= MARKET.nightPremium;
  return Math.max(1, Math.round(crop.price * mult));
}

function seasonNow(state) {
  return seasonForDay(state.day);
}

/** Grow the crops of the phase that just ended, then advance the phase. */
export function sleep(state) {
  if (state.over) return false;
  if (state.phase === 'day') {
    // Day-phase growth: day crops only; Frost stalls them.
    for (const bed of state.beds) {
      if (!bed.crop) continue;
      const crop = CROP_BY_ID[bed.crop];
      if (crop.kind !== 'day') continue;
      if (bed.moisture < 1 || bed.fertility < 1) continue;
      if (state.weather === 'Frost') continue;
      bed.growth += seasonFactor(crop, seasonNow(state));
      bed.moisture = Math.max(0, bed.moisture - 1);
    }
    if (state.weather === 'Sunny') {
      for (const bed of state.beds) bed.moisture = Math.max(0, bed.moisture - 1);
    }
    state.phase = 'night';
    state.energy = ENERGY.night;
    note(state, `Dusk on day ${state.day} — the moon rises. Night crops stir.`);
    return true;
  }
  // Night-phase growth: night crops only; moonlight is never frosted.
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    const crop = CROP_BY_ID[bed.crop];
    if (crop.kind !== 'night') continue;
    if (bed.moisture < 1 || bed.fertility < 1) continue;
    bed.growth += seasonFactor(crop, seasonNow(state));
    bed.moisture = Math.max(0, bed.moisture - 1);
  }
  state.day += 1;
  if (state.day > YEAR.days) {
    state.over = true;
    state.won = state.earned >= YEAR.goal;
    note(state, `The year ends. ${state.earned}c earned — ${state.won ? 'the garden thrives!' : 'short of the ' + YEAR.goal + 'c goal.'}`);
    return true;
  }
  state.weather = pickWeighted(state.rng, WEATHER);
  if (state.weather === 'Rain') {
    for (const bed of state.beds) bed.moisture = SOIL.moistureMax;
  }
  // Daily prices: a mean-reverting random walk per crop (pulls back to 1.0,
  // so no crop drifts to a permanent premium and seeds stay comparable).
  for (const c of CROPS) {
    const step = (state.rng() - 0.5) * 0.1;
    const pull = (1 - state.prices[c.id]) * 0.15;
    state.prices[c.id] = Math.min(MARKET.maxMult, Math.max(MARKET.minMult, state.prices[c.id] + step + pull));
  }
  state.phase = 'day';
  state.energy = ENERGY.day;
  note(state, `Day ${state.day}, ${seasonNow(state)} — ${state.weather}.`);
  return true;
}

export function plant(state, bedIndex, cropId) {
  const bed = state.beds[bedIndex];
  const crop = CROP_BY_ID[cropId];
  if (!bed || bed.crop || !crop) return false;
  if (state.energy < COST.plant) return false;
  if ((state.seeds[cropId] || 0) < 1) return false;
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.growth = 0;
  state.energy -= COST.plant;
  state.planted += 1;
  return true;
}

export function water(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.crop) return false;
  if (state.energy < COST.water) return false;
  if (bed.moisture >= SOIL.moistureMax) return false;
  bed.moisture = Math.min(SOIL.moistureMax, bed.moisture + SOIL.waterGain);
  state.energy -= COST.water;
  state.watered += 1;
  return true;
}

export function harvest(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bedReady(bed)) return false;
  if (state.energy < COST.harvest) return false;
  const cropId = bed.crop;
  state.harvest[cropId] = (state.harvest[cropId] || 0) + 1;
  bed.crop = null;
  bed.growth = 0;
  bed.fertility = Math.max(0, bed.fertility - 1);
  state.energy -= COST.harvest;
  state.harvested += 1;
  return true;
}

export function compost(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (state.energy < COST.compost) return false;
  if (bed.fertility >= SOIL.fertilityMax) return false;
  // Compost eats the most abundant harvested crop.
  let best = null;
  let bestCount = 0;
  for (const c of CROPS) {
    if ((state.harvest[c.id] || 0) > bestCount) {
      best = c.id;
      bestCount = state.harvest[c.id];
    }
  }
  if (!best) return false;
  state.harvest[best] -= 1;
  bed.fertility = Math.min(SOIL.fertilityMax, bed.fertility + SOIL.compostGain);
  state.energy -= COST.compost;
  state.composted += 1;
  return true;
}

export function buySeed(state, cropId, qty = 1) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return false;
  const cost = crop.seed * qty;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.spent += cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + qty;
  return true;
}

export function sell(state, cropId, qty = 1) {
  const have = state.harvest[cropId] || 0;
  if (have < qty) return 0;
  const amount = priceFor(state, cropId) * qty;
  state.harvest[cropId] -= qty;
  state.coins += amount;
  state.earned += amount;
  return amount;
}

export function sellAll(state, cropId) {
  return sell(state, cropId, state.harvest[cropId] || 0);
}

export function gradeFor(earned) {
  for (const g of GRADES) {
    if (earned >= g.min) return g.grade;
  }
  return 'E';
}

/** Expected coins per phase for a crop right now (value density for the autopilot).
 * `withPremium` values a night crop at its night-market price (used when the
 * autopilot compares a day planting against leaving the bed for the night). */
function valueDensity(state, crop, withPremium = false) {
  const f = seasonFactor(crop, seasonNow(state));
  let price = crop.price * state.prices[crop.id];
  if (withPremium && crop.kind === 'night') price *= MARKET.nightPremium;
  const net = price - crop.seed;
  return (net * f) / crop.grow;
}

function bestCropFor(state, kind) {
  let best = null;
  let bestVal = -Infinity;
  for (const c of CROPS) {
    if (c.kind !== kind) continue;
    const v = valueDensity(state, c);
    if (v > bestVal) {
      bestVal = v;
      best = c;
    }
  }
  return best;
}

/** The best night crop, valued at its night-market price, with its density. */
function bestCropForNight(state) {
  let best = null;
  let bestVal = -Infinity;
  for (const c of CROPS) {
    if (c.kind !== 'night') continue;
    const v = valueDensity(state, c, true);
    if (v > bestVal) {
      bestVal = v;
      best = c;
    }
  }
  return best ? { crop: best, value: bestVal } : null;
}

/** One phase of sensible play: harvest ready crops, plant the best crop for the
 * phase, water thirsty beds, compost tired soil, sell the harvest. */
function autopilotPhase(state) {
  const kind = state.phase;
  // Harvest everything ready first (frees beds and energy is precious).
  for (let i = 0; i < state.beds.length; i++) {
    if (bedReady(state.beds[i])) harvest(state, i);
  }
  // Compost tired soil BEFORE selling: compost eats a harvested crop, so the
  // basket must still hold some. A bed at fertility 0 stalls its crop.
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    if (bed.fertility <= 1) compost(state, i);
  }
  // Sell the harvest: night crops at the night premium, day crops by day.
  for (const c of CROPS) {
    if (c.kind === kind && (state.harvest[c.id] || 0) > 0) sellAll(state, c.id);
  }
  // Plant the best crop for this phase in every empty bed. In the day phase,
  // a bed planted with a day crop cannot host a night crop tonight, so the
  // autopilot leaves a bed empty when the best night crop (at its premium) is
  // clearly better than the best day crop — that is the day/night choice.
  const best = bestCropFor(state, kind);
  let skipPlanting = false;
  if (kind === 'day') {
    const nightBest = bestCropForNight(state);
    const dayValue = valueDensity(state, best);
    if (nightBest && nightBest.value > dayValue * 1.15) skipPlanting = true;
  }
  if (!skipPlanting) {
    for (let i = 0; i < state.beds.length; i++) {
      const bed = state.beds[i];
      if (bed.crop) continue;
      if ((state.seeds[best.id] || 0) < 1) {
        if (state.coins >= best.seed * 2) buySeed(state, best.id, 2);
        else break;
      }
      plant(state, i, best.id);
    }
  }
  // Water beds whose crop is thirsty.
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    if (!bed.crop) continue;
    if (bed.moisture < 2) water(state, i);
  }
  // Sell anything left that is ready to go (day crops in the day phase).
  for (const c of CROPS) {
    if ((state.harvest[c.id] || 0) > 0) sellAll(state, c.id);
  }
}

/** Advance a world by N full days of autopilot play (day phase + night phase
 * each). Used to stage screenshot scenes at a realistic mid-game state. */
export function playAutopilotDays(state, n) {
  for (let i = 0; i < n && !state.over; i++) {
    autopilotPhase(state);
    sleep(state);
    if (state.over) break;
    autopilotPhase(state);
    sleep(state);
  }
  return state;
}

/** Play a full 28-day year with the autopilot. Returns the practice grade. */
export function runAutopilot(seed = 7) {
  const state = createWorld(seed);
  const perDay = [];
  while (!state.over) {
    autopilotPhase(state);
    sleep(state);
    if (state.phase === 'day') {
      perDay.push({ day: state.day, earned: state.earned, coins: state.coins });
    }
  }
  // Final sell of anything still in the basket.
  for (const c of CROPS) {
    if ((state.harvest[c.id] || 0) > 0) sellAll(state, c.id);
  }
  return {
    seed,
    earned: state.earned,
    coins: state.coins,
    goal: YEAR.goal,
    pct: Math.round((state.earned / YEAR.goal) * 100),
    grade: gradeFor(state.earned),
    planted: state.planted,
    harvested: state.harvested,
    watered: state.watered,
    composted: state.composted,
    perDay,
    log: state.log,
  };
}
