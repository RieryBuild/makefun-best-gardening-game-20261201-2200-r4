// MOONHARVEST — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Beds: 4 columns x 4 rows, the planting grid. */
export const BEDS = { cols: 4, rows: 4, count: 16, x: 96, y: 150, w: 148, h: 96, gapX: 18, gapY: 16 };

/** Energy: refilled at dawn (day phase) and at dusk (night phase). */
export const ENERGY = { day: 60, night: 40, max: 100 };

/** Action costs, in energy. */
export const COST = { plant: 2, water: 2, harvest: 3, compost: 2 };

/** A year is 4 seasons of 7 days. */
export const YEAR = { days: 28, seasonDays: 7, goal: 2200 };
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** Weather rolled each morning: weights sum to 100. */
export const WEATHER = [
  { name: 'Sunny', weight: 40 },
  { name: 'Rain', weight: 25 },
  { name: 'Cloudy', weight: 25 },
  { name: 'Frost', weight: 10 },
];

/**
 * The 8 crops. `kind` is 'day' (grows only in the day phase) or 'night' (grows
 * only in the night phase, worth about twice as much). `grow` is the number of
 * its phases needed at normal speed. `peak` is the season it grows at double
 * speed; out of season it grows at half speed. `price` is the base sell price.
 */
export const CROPS = [
  { id: 'sunflower', name: 'Sunflower', kind: 'day', grow: 2, seed: 4, price: 14, peak: 'Summer', color: '#f2c94c', petal: '#f7d774' },
  { id: 'tomato', name: 'Tomato', kind: 'day', grow: 3, seed: 6, price: 20, peak: 'Summer', color: '#e5534b', petal: '#ef7a6a' },
  { id: 'corn', name: 'Corn', kind: 'day', grow: 4, seed: 8, price: 28, peak: 'Autumn', color: '#f2b13c', petal: '#f7c65c' },
  { id: 'pumpkin', name: 'Pumpkin', kind: 'day', grow: 5, seed: 10, price: 40, peak: 'Autumn', color: '#e8823a', petal: '#f09a52' },
  { id: 'moonflower', name: 'Moonflower', kind: 'night', grow: 2, seed: 8, price: 20, peak: 'Spring', color: '#b9a7ff', petal: '#d5c9ff' },
  { id: 'starberry', name: 'Starberry', kind: 'night', grow: 3, seed: 12, price: 28, peak: 'Spring', color: '#8fb7ff', petal: '#aecbff' },
  { id: 'glowcap', name: 'Glowcap', kind: 'night', grow: 4, seed: 16, price: 38, peak: 'Winter', color: '#7be0a3', petal: '#9fe8bb' },
  { id: 'nightshade', name: 'Nightshade', kind: 'night', grow: 5, seed: 20, price: 48, peak: 'Winter', color: '#c77dff', petal: '#d79dff' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Soil: moisture 0-3, fertility 0-3. */
export const SOIL = { moistureMax: 3, fertilityMax: 3, waterGain: 2, compostGain: 2, startMoisture: 2, startFertility: 3 };

/** Market: daily price multiplier per crop, a mean-reverting random walk. */
export const MARKET = { minMult: 0.85, maxMult: 1.2, nightPremium: 1.3 };

/** Grades for the year goal (coins earned by day 28). */
export const GRADES = [
  { min: 2200, grade: 'S' },
  { min: 1750, grade: 'A' },
  { min: 1300, grade: 'B' },
  { min: 850, grade: 'C' },
  { min: 400, grade: 'D' },
  { min: 0, grade: 'E' },
];

export const PALETTE = {
  daySkyTop: '#7ec8f2', daySkyBottom: '#cfeefb', dayGround: '#5d8a4a', daySoil: '#6b4a2f', daySoilWet: '#4e3421',
  nightSkyTop: '#141a3a', nightSkyBottom: '#2c3a6e', nightGround: '#2e4a2e', nightSoil: '#3a2a1e', nightSoilWet: '#2a1e14',
  panel: '#20242e', panelEdge: '#3a4152', text: '#f2f0e6', muted: '#9aa3b2',
  bed: '#7a5230', bedWet: '#5a3a20', bedEdge: '#4a2f1a',
  energy: '#f2c94c', coin: '#f2c94c', moon: '#f4ecd8', sun: '#ffd94a',
  title: '#f2c94c', accent: '#8fb7ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'moonharvest.best';
