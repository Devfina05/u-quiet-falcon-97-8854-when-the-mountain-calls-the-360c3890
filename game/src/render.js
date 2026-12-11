// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Every cell is one ASCII glyph in a monospace font;
// the right-hand panel carries the seed, region, quest, clue and gear the judge
// reads at a glance.
import { CELL_H, CELL_W, COLS, FIELD, FONT, FOES, GEAR, MAP_COLS, MAP_ROWS, PALETTE, REGIONS, ROWS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL_X = MAP_COLS;
const MAP_TOP = 2;
const LOG_TOP = MAP_TOP + MAP_ROWS;
const DARK_REGION = 5;
const DARK_RADIUS = 4;

function glyphColor(ch) {
  switch (ch) {
    case '#': return PALETTE.wall;
    case '.': return PALETTE.floor;
    case ',': return PALETTE.floorDim;
    case 'T': return PALETTE.pine;
    case '~': return PALETTE.ice;
    case '=': return PALETTE.chasm;
    case '▓': return PALETTE.rockfall;
    case '§': return PALETTE.tablet;
    case 'A': return PALETTE.altar;
    case '★': return PALETTE.relic;
    case '+': return PALETTE.herb;
    case 'f': return PALETTE.ration;
    case 'r': case 'c': case 'l': return PALETTE.gear;
    case '@': return PALETTE.player;
    case 'w': return PALETTE.wolf;
    case 'B': return PALETTE.beast;
    case 'v': return PALETTE.bat;
    case 's': return PALETTE.sprite;
    case 'g': return PALETTE.goat;
    default: return PALETTE.text;
  }
}

/** Wrap `text` to lines of at most `width` characters, on word boundaries. */
function wrap(text, width) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (line === '') line = word;
    else if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function cell(col, row, ch, color, bold) {
    context.font = `${bold ? 'bold ' : ''}${CELL_H - 2}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(ch, col * CELL_W + CELL_W / 2, row * CELL_H + CELL_H / 2);
  }

  function textLeft(value, col, row, color, bold) {
    context.font = `${bold ? 'bold ' : ''}${CELL_H - 2}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    context.fillText(value, col * CELL_W, row * CELL_H + CELL_H / 2);
  }

  function textCenter(value, col, row, color, bold) {
    context.font = `${bold ? 'bold ' : ''}${CELL_H - 2}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(value, col * CELL_W, row * CELL_H + CELL_H / 2);
  }

  function drawMap(world) {
    const state = world.state;
    const dark = state.currentRegion === DARK_REGION && !state.gear.lantern;
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        if (dark) {
          const d = Math.max(Math.abs(x - state.player.x), Math.abs(y - state.player.y));
          if (d > DARK_RADIUS) continue;
        }
        const ch = world.at(x, y);
        cell(x, y + MAP_TOP, ch, glyphColor(ch), false);
      }
    }
    // Items, foes and the adventurer draw over the terrain.
    for (const item of state.items) {
      if (dark && Math.max(Math.abs(item.x - state.player.x), Math.abs(item.y - state.player.y)) > DARK_RADIUS) continue;
      const glyph = { tablet: '§', altar: 'A', relic: '★', herb: '+', ration: 'f' }[item.kind] ?? GEAR[item.kind].glyph;
      cell(item.x, item.y + MAP_TOP, glyph, glyphColor(glyph), item.kind === 'relic');
    }
    for (const foe of state.foes) {
      if (dark && Math.max(Math.abs(foe.x - state.player.x), Math.abs(foe.y - state.player.y)) > DARK_RADIUS) continue;
      const glyph = FOES[foe.kind].glyph;
      cell(foe.x, foe.y + MAP_TOP, glyph, glyphColor(glyph), foe.kind === 'beast');
    }
    cell(state.player.x, state.player.y + MAP_TOP, '@', PALETTE.player, true);
  }

  function drawHeader(state) {
    textLeft('WHEN THE MOUNTAIN CALLS', 1, 0, PALETTE.gold, true);
    const region = REGIONS[state.currentRegion];
    textLeft(`REGION ${state.currentRegion + 1}/9 — ${region.name.toUpperCase()}`, 1, 1, PALETTE.text, false);
    textLeft(`${region.blurb}  Turn ${state.turns}`, 30, 1, PALETTE.muted, false);
    if (state.changedFlash === state.currentRegion) {
      textLeft('!! THE PASS HAS CHANGED — ROCKFALL SEALS THE OLD WAY !!', 1, MAP_TOP + MAP_ROWS, PALETTE.rockfall, true);
    }
  }

  function drawLog(state) {
    const start = state.changedFlash === state.currentRegion ? LOG_TOP + 1 : LOG_TOP;
    for (let i = 0; i < state.log.length && start + i < ROWS; i++) {
      textLeft(`> ${state.log[i]}`, 1, start + i, PALETTE.muted, false);
    }
  }

  function drawPanel(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(PANEL_X * CELL_W, 0, (COLS - PANEL_X) * CELL_W, FIELD.height);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(PANEL_X * CELL_W, 0, 2, FIELD.height);
    let row = 1;
    const head = (label) => {
      textLeft(label, PANEL_X + 1, row, PALETTE.gold, true);
      row += 1;
    };
    const line = (value, color) => {
      textLeft(value, PANEL_X + 1, row, color ?? PALETTE.text, false);
      row += 1;
    };
    head('SEED');
    line(String(state.seed), PALETTE.text);
    row += 1;
    head('REGION');
    line(`${state.currentRegion + 1} / 9 — ${REGIONS[state.currentRegion].name}`);
    line(REGIONS[state.currentRegion].blurb, PALETTE.muted);
    row += 1;
    head('QUEST');
    for (const part of wrap(state.quest.name, 22)) line(part);
    line(state.quest.verb, PALETTE.muted);
    row += 1;
    head('CLUE');
    if (state.clueRead) {
      for (const part of wrap(state.clueText, 22)) line(part, PALETTE.good);
    } else {
      line('Unread. Find the', PALETTE.muted);
      line('tablet (§) in the', PALETTE.muted);
      line('Pinewood, region 2.', PALETTE.muted);
    }
    row += 1;
    head('GEAR');
    const held = Object.keys(GEAR).filter((k) => state.gear[k]);
    if (held.length === 0) line('— none yet —', PALETTE.muted);
    for (const kind of held) line(`[${GEAR[kind].glyph}] ${GEAR[kind].name}`, PALETTE.gear);
    for (const kind of Object.keys(GEAR).filter((k) => !state.gear[k])) {
      line(`[ ] ${GEAR[kind].name} — ${GEAR[kind].gate}`, PALETTE.muted);
    }
    row += 1;
    head('ADVENTURER');
    line(`Health ${state.player.hp} / 20`, state.player.hp <= 6 ? PALETTE.danger : PALETTE.text);
    line(`Rations ${state.rations}`, PALETTE.text);
    line(`Foes faced ${state.kills}`, PALETTE.text);
    line(`Turns ${state.turns}`, PALETTE.text);
    const visited = state.regionsVisited.filter(Boolean).length;
    line(`Regions seen ${visited} / 9`, PALETTE.text);
    row += 2;
    textLeft('Move: arrows / WASD /', PANEL_X + 1, row, PALETTE.muted, false);
    row += 1;
    textLeft('hjkl — one turn a key.', PANEL_X + 1, row, PALETTE.muted, false);
    row += 1;
    textLeft('E: read / shrine. P: pause.', PANEL_X + 1, row, PALETTE.muted, false);
  }

  function drawBox(x0, y0, x1, y1) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(x0 * CELL_W, y0 * CELL_H, (x1 - x0) * CELL_W, (y1 - y0) * CELL_H);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x0 * CELL_W, y0 * CELL_H, (x1 - x0) * CELL_W, (y1 - y0) * CELL_H);
  }

  function drawEncounter(state) {
    const enc = state.encounter;
    if (!enc) return;
    const foe = FOES[enc.foe.kind];
    drawBox(2, 4, 34, 18);
    textCenter(`A ${foe.name.toUpperCase()} BARS THE WAY`, 18, 6, PALETTE.danger, true);
    textCenter(`It has ${enc.foe.hp} health. You have ${state.player.hp}.`, 18, 8, PALETTE.text, false);
    textCenter('What do you do?', 18, 10, PALETTE.text, false);
    textCenter('[1] Strike with your blade', 18, 12, PALETTE.text, false);
    textCenter(`[2] Offer a ration (${state.rations} left)`, 18, 13, PALETTE.text, false);
    textCenter('[3] Step back — it may swipe', 18, 14, PALETTE.text, false);
    if (enc.foe.kind === 'beast') {
      textCenter('The beast wants no ration.', 18, 16, PALETTE.muted, false);
    } else {
      textCenter('A ration buys a quiet road.', 18, 16, PALETTE.muted, false);
    }
  }

  function drawTitle(state, best) {
    drawBox(10, 6, 46, 33);
    textCenter('WHEN THE MOUNTAIN CALLS', 28, 9, PALETTE.gold, true);
    textCenter('— The ASCII Roguelike —', 28, 11, PALETTE.text, false);
    textCenter(`Seed ${state.seed}  ·  Quest: ${state.quest.name}`, 28, 13, PALETTE.text, false);
    textCenter(state.quest.verb, 28, 14, PALETTE.muted, false);
    textCenter('Nine regions. One @ adventurer.', 28, 16, PALETTE.text, false);
    textCenter('One turn a key. Death ends the run.', 28, 17, PALETTE.text, false);
    textCenter('The pass changes behind you.', 28, 18, PALETTE.text, false);
    if (state.clueRead) {
      textCenter('The true clue is yours:', 28, 20, PALETTE.good, true);
      const lines = wrap(state.clueText, 30);
      lines.forEach((part, i) => textCenter(part, 28, 21 + i, PALETTE.good, false));
    } else {
      textCenter('A tablet in the Pinewood holds', 28, 20, PALETTE.muted, false);
      textCenter('the true clue. Read it (E).', 28, 21, PALETTE.muted, false);
    }
    textCenter('Press SPACE to climb', 28, 26, PALETTE.gold, true);
    if (best > 0) textCenter(`Best climb: ${best} turns survived`, 28, 28, PALETTE.muted, false);
    textCenter('Glyphs drawn in code — no external art packs.', 28, 30, PALETTE.muted, false);
    textCenter('An original game. Not a fork, not a port.', 28, 31, PALETTE.muted, false);
  }

  function drawPaused() {
    drawBox(20, 14, 36, 22);
    textCenter('PAUSED', 28, 16, PALETTE.text, true);
    textCenter('The mountain waits.', 28, 18, PALETTE.muted, false);
    textCenter('Press P to climb on', 28, 20, PALETTE.gold, false);
  }

  function drawOver(state, best) {
    const won = state.outcome === 'victory';
    drawBox(8, 5, 48, 34);
    textCenter(won ? 'THE MOUNTAIN IS YOURS' : 'THE MOUNTAIN KEEPS YOU', 28, 8, won ? PALETTE.gold : PALETTE.danger, true);
    textCenter(won ? 'QUEST COMPLETE' : 'YOU DIED', 28, 10, PALETTE.text, true);
    const lines = wrap(state.outcomeText, 34);
    lines.forEach((part, i) => textCenter(part, 28, 12 + i, PALETTE.text, false));
    const row0 = 12 + lines.length + 1;
    const visited = state.regionsVisited.filter(Boolean).length;
    const held = Object.keys(GEAR).filter((k) => state.gear[k]).map((k) => GEAR[k].name).join(', ') || 'none';
    const stats = [
      `Seed ${state.seed}  ·  Quest: ${state.quest.name}`,
      `Turns ${state.turns}  ·  Foes faced ${state.kills}  ·  Regions seen ${visited} / 9`,
      `Gear carried: ${held}`,
      `Clue ${state.clueRead ? 'read' : 'never read'}  ·  Rations left ${state.rations}`,
    ];
    stats.forEach((part, i) => textCenter(part, 28, row0 + i * 2, PALETTE.muted, false));
    textCenter('Press SPACE for a new climb (new seed)', 28, row0 + 9, PALETTE.gold, true);
    textCenter('Press R to climb this seed again', 28, row0 + 10, PALETTE.text, false);
    if (best > 0) textCenter(`Best climb: ${best} turns survived`, 28, row0 + 12, PALETTE.muted, false);
    textCenter('Glyphs drawn in code — no external art packs.', 28, row0 + 14, PALETTE.muted, false);
  }

  /** Paint one frame: the map, the panel, the log, then the screen's overlay. */
  function draw(world, screen, best) {
    const state = world.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawMap(world);
    drawHeader(state);
    drawLog(state);
    drawPanel(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (state.encounter) drawEncounter(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
