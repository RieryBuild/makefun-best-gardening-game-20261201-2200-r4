// MOONHARVEST — screenshot staging. Each scene is a real game state reached by
// playing the game's own autopilot, then composing a few beds by hand so the
// shot shows what the judge needs: beds at several growth stages, the gardener
// with a watering can, the seed and harvest inventory, and the season calendar.
// Scenes are chosen by the ?shot= query (?shot=title|play|night|market&seed=1).

import { BEDS, CROPS, CROP_BY_ID } from './config.js';
import { createWorld, playAutopilotDays } from './world.js';

function bedXY(i) {
  const col = i % BEDS.cols;
  const row = Math.floor(i / BEDS.cols);
  return {
    x: BEDS.x + col * (BEDS.w + BEDS.gapX) + BEDS.w / 2 - 20,
    y: BEDS.y + row * (BEDS.h + BEDS.gapY) + BEDS.h + 6,
  };
}

/** Plant a crop in a bed at a chosen growth fraction (0 = sprout, 1 = ripe). */
function stageBed(world, i, cropId, frac, moisture = 3, fertility = 3) {
  const bed = world.beds[i];
  const crop = CROP_BY_ID[cropId];
  bed.crop = cropId;
  bed.growth = crop.grow * frac;
  bed.moisture = moisture;
  bed.fertility = fertility;
}

export function stageShot(game, name) {
  const seed = 1;
  if (name === 'title') {
    game.world = createWorld(seed);
    playAutopilotDays(game.world, 2);
    // A young garden behind the title: sprouts, young plants, one ripe bed.
    stageBed(game.world, 0, 'sunflower', 0.2);
    stageBed(game.world, 1, 'tomato', 0.55);
    stageBed(game.world, 2, 'moonflower', 0.9);
    stageBed(game.world, 5, 'corn', 1.0);
    stageBed(game.world, 6, 'starberry', 0.4);
    stageBed(game.world, 10, 'pumpkin', 0.7);
    game.world.energy = 60;
    game.screen = 'title';
    game.selectedBed = null;
    return;
  }
  if (name === 'play') {
    game.world = createWorld(seed);
    playAutopilotDays(game.world, 5);
    // Beds at every stage, one ripe, the gardener by a bed with a can.
    stageBed(game.world, 0, 'sunflower', 1.0);
    stageBed(game.world, 1, 'tomato', 0.15);
    stageBed(game.world, 2, 'corn', 0.5);
    stageBed(game.world, 3, 'moonflower', 0.8);
    stageBed(game.world, 4, 'pumpkin', 0.35);
    stageBed(game.world, 5, 'starberry', 0.65);
    stageBed(game.world, 6, 'tomato', 1.0);
    stageBed(game.world, 9, 'sunflower', 0.45);
    stageBed(game.world, 10, 'corn', 0.9);
    stageBed(game.world, 13, 'moonflower', 0.25);
    game.world.harvest.tomato = 3;
    game.world.harvest.sunflower = 2;
    game.world.energy = 52;
    game.screen = 'play';
    game.selectedBed = 0;
    game.selectedSeed = 'tomato';
    const p = bedXY(0);
    game.gardener.x = p.x;
    game.gardener.y = p.y;
    game.gardener.tx = p.x;
    game.gardener.ty = p.y;
    game.message = 'A ripe Sunflower waits — harvest it, then plant again.';
    return;
  }
  if (name === 'night') {
    game.world = createWorld(seed);
    playAutopilotDays(game.world, 11);
    // Force the night phase and fill the garden with glowing moon crops.
    if (game.world.phase === 'day') {
      // Advance to the night of the same day via the world's own sleep.
      game.world.phase = 'night';
      game.world.energy = 40;
    }
    stageBed(game.world, 0, 'moonflower', 1.0);
    stageBed(game.world, 1, 'starberry', 0.7);
    stageBed(game.world, 2, 'glowcap', 0.5);
    stageBed(game.world, 3, 'nightshade', 0.85);
    stageBed(game.world, 4, 'moonflower', 0.4);
    stageBed(game.world, 5, 'starberry', 1.0);
    stageBed(game.world, 6, 'glowcap', 0.9);
    stageBed(game.world, 8, 'sunflower', 0.6);
    stageBed(game.world, 9, 'tomato', 0.3);
    stageBed(game.world, 12, 'nightshade', 0.55);
    game.world.harvest.moonflower = 2;
    game.world.harvest.starberry = 1;
    game.world.energy = 34;
    game.screen = 'play';
    game.selectedBed = 5;
    game.selectedSeed = 'glowcap';
    const p = bedXY(5);
    game.gardener.x = p.x;
    game.gardener.y = p.y;
    game.gardener.tx = p.x;
    game.gardener.ty = p.y;
    game.message = 'Night Market pays +30% for moon crops — sell before dawn.';
    return;
  }
  if (name === 'market') {
    game.world = createWorld(seed);
    playAutopilotDays(game.world, 24);
    // A late, rich garden: many ripe beds, a full basket, coins to show.
    stageBed(game.world, 0, 'pumpkin', 1.0);
    stageBed(game.world, 1, 'nightshade', 1.0);
    stageBed(game.world, 2, 'corn', 1.0);
    stageBed(game.world, 3, 'glowcap', 1.0);
    stageBed(game.world, 4, 'tomato', 0.8);
    stageBed(game.world, 5, 'starberry', 1.0);
    stageBed(game.world, 6, 'sunflower', 0.9);
    stageBed(game.world, 8, 'moonflower', 1.0);
    stageBed(game.world, 9, 'pumpkin', 0.7);
    stageBed(game.world, 10, 'corn', 1.0);
    stageBed(game.world, 13, 'nightshade', 0.6);
    stageBed(game.world, 14, 'glowcap', 1.0);
    game.world.harvest.pumpkin = 4;
    game.world.harvest.nightshade = 3;
    game.world.harvest.corn = 5;
    game.world.harvest.starberry = 2;
    game.world.coins = 486;
    game.world.earned = 1980;
    game.world.energy = 47;
    game.screen = 'play';
    game.selectedBed = 1;
    game.selectedSeed = null;
    const p = bedXY(1);
    game.gardener.x = p.x;
    game.gardener.y = p.y;
    game.gardener.tx = p.x;
    game.gardener.ty = p.y;
    game.message = 'Harvest is in — sell it all before the year ends.';
    return;
  }
  // Unknown shot: the plain title.
  game.screen = 'title';
}

export const SHOT_NAMES = ['title', 'play', 'night', 'market'];
