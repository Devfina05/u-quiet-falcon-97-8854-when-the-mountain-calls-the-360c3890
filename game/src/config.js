// Every tuning number, name and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. The map is a 56x34 grid of ASCII cells on the left;
// a 24-cell panel on the right carries the seed, region, quest, clue and gear.

export const CELL_W = 16;
export const CELL_H = 18;
export const MAP_COLS = 56;
export const MAP_ROWS = 34;
export const PANEL_COLS = 24;
export const COLS = MAP_COLS + PANEL_COLS;
export const ROWS = 40;
export const FIELD = { width: COLS * CELL_W, height: ROWS * CELL_H };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The nine regions, in reading order across a 3x3 pass. */
export const REGIONS = [
  { name: 'Foothills',   blurb: 'The climb begins.' },
  { name: 'Pinewood',    blurb: 'Old pines, old words.' },
  { name: 'Old Shrine',  blurb: 'A cold altar waits.' },
  { name: 'Icefall',     blurb: 'Blue ice, slick stone.' },
  { name: 'Wind Gap',    blurb: 'The wind never rests.' },
  { name: 'Dark Hollow', blurb: 'Light dies here.' },
  { name: 'Crag',        blurb: 'A chasm cuts the rock.' },
  { name: 'High Pass',   blurb: 'Thin air, thin trail.' },
  { name: 'Summit',      blurb: 'The mountain listens.' },
];

/** The three quests, one per seed. */
export const QUESTS = {
  relic: { name: 'Recover the Sun Relic', target: 9, verb: 'Take the relic on the Summit.' },
  curse: { name: 'Break the Mountain Curse', target: 3, verb: 'Stand at the Old Shrine altar.' },
  beast: { name: 'Drive Out the Grey Beast', target: 9, verb: 'Slay the beast on the Summit.' },
};

/** The gear that gates the pass. `gate` names what it opens. */
export const GEAR = {
  rope:     { name: 'Rope',     glyph: 'r', gate: 'the Crag chasm' },
  crampons: { name: 'Crampons', glyph: 'c', gate: 'the Icefall ice' },
  lantern:  { name: 'Lantern',  glyph: 'l', gate: 'the Dark Hollow dark' },
};

export const PLAYER = { hp: 20, damage: 4, damageJitter: 3, rations: 3 };

/** Foes: hit points, damage, and how they behave on their turn. */
export const FOES = {
  wolf:   { glyph: 'w', hp: 8,  damage: 3, name: 'wolf',       kind: 'hunt' },
  sprite: { glyph: 's', hp: 5,  damage: 2, name: 'snow sprite', kind: 'hunt' },
  bat:    { glyph: 'v', hp: 4,  damage: 2, name: 'cave bat',   kind: 'hunt' },
  goat:   { glyph: 'g', hp: 6,  damage: 1, name: 'mountain goat', kind: 'flee' },
  beast:  { glyph: 'B', hp: 18, damage: 5, name: 'Grey Beast', kind: 'hunt' },
};

export const PALETTE = {
  backdrop: '#0b0e14',
  panel: '#12161f',
  panelEdge: '#2a3242',
  floor: '#5a6474',
  floorDim: '#39414f',
  wall: '#8a93a3',
  pine: '#4f9d5d',
  ice: '#7fd4e6',
  chasm: '#3a5a8c',
  rockfall: '#a8763e',
  tablet: '#c678dd',
  altar: '#e5c07b',
  relic: '#ffd54a',
  herb: '#7ee081',
  ration: '#e8912d',
  gear: '#56c8d8',
  player: '#ffd54a',
  wolf: '#e06c75',
  beast: '#ff5555',
  bat: '#b48ce8',
  sprite: '#7fd4e6',
  goat: '#d8b98a',
  text: '#e6e9ef',
  muted: '#8b93a3',
  gold: '#ffd54a',
  danger: '#ff6b6b',
  good: '#7ee081',
};

export const FONT = '"DejaVu Sans Mono", "Courier New", monospace';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'when-the-mountain-calls.best';
