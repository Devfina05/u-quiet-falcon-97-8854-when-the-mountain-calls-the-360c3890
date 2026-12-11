// The game's rules and state, with no drawing and no browser in it: a seeded
// mountain pass of nine regions, one @ adventurer, one quest per seed, gear that
// gates danger, foes that move on your turn, and a pass that changes behind you.
// step() advances one turn and returns what happened as bit flags, so the caller
// can react without the world knowing about screens or sound.
import { FOES, GEAR, MAP_COLS, MAP_ROWS, PLAYER, QUESTS, REGIONS } from './config.js';
import { createRandom, randomInt, randomPick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_QUEST = 8;
export const EVENT_ENCOUNTER = 16;

const WALL = '#';
const FLOOR = '.';
const SHRINE_FLOOR = ',';
const PINE = 'T';
const ICE = '~';
const CHASM = '=';
const ROCKFALL = '▓';

/** Region (r, c) rect, 1 cell of wall around each: 18 wide, 11 tall. */
function regionRect(index) {
  const r = Math.floor(index / 3);
  const c = index % 3;
  return { x0: 1 + c * 18, y0: 1 + r * 11, x1: 1 + c * 18 + 17, y1: 1 + r * 11 + 10 };
}

function regionCenter(index) {
  const rect = regionRect(index);
  return { x: rect.x0 + 9, y: rect.y0 + 5 };
}

/** Which region a tile is in, or -1 outside the nine. */
export function regionOf(x, y) {
  if (x < 1 || y < 1 || x > 54 || y > 33) return -1;
  const c = Math.floor((x - 1) / 18);
  const r = Math.floor((y - 1) / 11);
  return r * 3 + c;
}

const CLUES = {
  relic: 'THE SUN RELIC SLEEPS ON THE SUMMIT, PAST THE ICE. CRAMPONS WILL HOLD YOU ON THE ICEFALL.',
  curse: 'THE CURSE BREAKS AT THE OLD SHRINE ALTAR. CARRY A LANTERN THROUGH THE DARK HOLLOW.',
  beast: 'THE GREY BEAST DENS ON THE SUMMIT. ROPE CROSSES THE CRAG CHASM.',
};

export function createWorld(random, seed) {
  const questKind = ['relic', 'curse', 'beast'][seed % 3];
  const quest = QUESTS[questKind];
  const grid = new Array(MAP_COLS * MAP_ROWS).fill(WALL);
  const at = (x, y) => grid[y * MAP_COLS + x];
  const set = (x, y, ch) => { grid[y * MAP_COLS + x] = ch; };
  const inside = (x, y) => x >= 0 && y >= 0 && x < MAP_COLS && y < MAP_ROWS;

  const state = {
    seed,
    questKind,
    quest,
    clueText: CLUES[questKind],
    clueRead: false,
    player: { x: 0, y: 0, hp: PLAYER.hp },
    foes: [],
    items: [],
    gear: { rope: false, crampons: false, lantern: false },
    rations: PLAYER.rations,
    kills: 0,
    turns: 0,
    regionsVisited: [false, false, false, false, false, false, false, false, false],
    regionsChanged: [false, false, false, false, false, false, false, false, false],
    currentRegion: 0,
    log: [],
    outcome: null,
    outcomeText: '',
    encounter: null,
    changedFlash: -1,
    best: 0,
  };

  function log(message) {
    state.log.push(message);
    if (state.log.length > 4) state.log.shift();
  }

  function carveRegion(index) {
    const rect = regionRect(index);
    for (let y = rect.y0 + 1; y < rect.y1; y++) {
      for (let x = rect.x0 + 1; x < rect.x1; x++) set(x, y, FLOOR);
    }
  }

  function carveCorridor(a, b) {
    const ca = regionCenter(a);
    const cb = regionCenter(b);
    if (ca.y === cb.y) {
      for (let x = Math.min(ca.x, cb.x); x <= Math.max(ca.x, cb.x); x++) set(x, ca.y, FLOOR);
    } else {
      for (let y = Math.min(ca.y, cb.y); y <= Math.max(ca.y, cb.y); y++) set(ca.x, y, FLOOR);
    }
  }

  function randomFloorTile(index, avoid) {
    const rect = regionRect(index);
    for (let tries = 0; tries < 60; tries++) {
      const x = rect.x0 + 1 + randomInt(random, 16);
      const y = rect.y0 + 1 + randomInt(random, 9);
      if (at(x, y) !== FLOOR && at(x, y) !== SHRINE_FLOOR) continue;
      if (avoid && avoid.some((p) => p.x === x && p.y === y)) continue;
      if (state.items.some((it) => it.x === x && it.y === y)) continue;
      if (state.foes.some((f) => f.x === x && f.y === y)) continue;
      return { x, y };
    }
    return null;
  }

  function sprinkle(index, glyph, count) {
    for (let i = 0; i < count; i++) {
      const tile = randomFloorTile(index);
      if (tile) set(tile.x, tile.y, glyph);
    }
  }

  function build() {
    for (let i = 0; i < 9; i++) carveRegion(i);
    // Corridors between neighbours: the pass.
    for (let i = 0; i < 9; i++) {
      if (i % 3 < 2) carveCorridor(i, i + 1);
      if (i < 6) carveCorridor(i, i + 3);
    }
    // Region character.
    const shrine = regionRect(2);
    for (let y = shrine.y0 + 1; y < shrine.y1; y++) {
      for (let x = shrine.x0 + 1; x < shrine.x1; x++) set(x, y, SHRINE_FLOOR);
    }
    sprinkle(1, PINE, 14);
    sprinkle(3, ICE, 22);
    sprinkle(6, WALL, 10);
    sprinkle(7, ICE, 8);
    sprinkle(8, PINE, 4);
    // The Crag chasm: a band across region 7 that only rope crosses.
    const crag = regionRect(6);
    for (let x = crag.x0 + 1; x < crag.x1; x++) set(x, crag.y0 + 3, CHASM);

    // The tablet with the true clue, in the Pinewood.
    const tablet = randomFloorTile(1);
    if (tablet) state.items.push({ kind: 'tablet', x: tablet.x, y: tablet.y });
    // The Old Shrine altar, at the shrine's heart.
    const altarAt = regionCenter(2);
    state.items.push({ kind: 'altar', x: altarAt.x, y: altarAt.y });
    // The quest's heart.
    if (questKind === 'relic') {
      const summit = regionCenter(8);
      state.items.push({ kind: 'relic', x: summit.x, y: summit.y });
    }
    // Gear, each before the danger it opens.
    const gearSpots = [
      { kind: 'rope', region: 1 },
      { kind: 'crampons', region: 2 },
      { kind: 'lantern', region: 4 },
    ];
    for (const spot of gearSpots) {
      const tile = randomFloorTile(spot.region);
      if (tile) state.items.push({ kind: spot.kind, x: tile.x, y: tile.y });
    }
    // Herbs heal, rations feed a foe's patience.
    for (const region of [1, 4, 7]) {
      const tile = randomFloorTile(region);
      if (tile) state.items.push({ kind: 'herb', x: tile.x, y: tile.y });
    }
    for (const region of [0, 3, 6]) {
      const tile = randomFloorTile(region);
      if (tile) state.items.push({ kind: 'ration', x: tile.x, y: tile.y });
    }
    // Foes.
    const foeSpots = [
      { kind: 'wolf', region: 3 }, { kind: 'wolf', region: 4 },
      { kind: 'sprite', region: 3 }, { kind: 'bat', region: 5 },
      { kind: 'bat', region: 5 }, { kind: 'goat', region: 7 },
      { kind: 'goat', region: 7 }, { kind: 'wolf', region: 8 },
    ];
    if (questKind === 'beast') foeSpots.push({ kind: 'beast', region: 8 });
    for (const spot of foeSpots) {
      const tile = randomFloorTile(spot.region);
      if (!tile) continue;
      const def = FOES[spot.kind];
      state.foes.push({ kind: spot.kind, x: tile.x, y: tile.y, hp: def.hp });
    }
    // The adventurer starts in the Foothills.
    const start = regionCenter(0);
    state.player.x = start.x;
    state.player.y = start.y;
    state.currentRegion = 0;
    state.regionsVisited[0] = true;
    log('You stand in the Foothills. The mountain calls.');
    log('Find the tablet in the Pinewood — it holds the true clue.');
  }

  function walkable(x, y, forFoe) {
    if (!inside(x, y)) return false;
    const ch = at(x, y);
    if (ch === WALL || ch === ROCKFALL || ch === PINE) return false;
    if (ch === CHASM && !forFoe && !state.gear.rope) return false;
    return true;
  }

  function foeAt(x, y) {
    return state.foes.find((f) => f.x === x && f.y === y) ?? null;
  }

  function itemAt(x, y) {
    return state.items.find((it) => it.x === x && it.y === y) ?? null;
  }

  function endRun(outcome, text) {
    state.outcome = outcome;
    state.outcomeText = text;
    log(text);
  }

  function checkDeath() {
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      endRun('death', `You died in ${REGIONS[state.currentRegion].name} on turn ${state.turns}. The mountain keeps you.`);
      return true;
    }
    return false;
  }

  /** The pass changes behind you: rockfall seals the way you came, a detour opens. */
  function changePass(region, fromRegion) {
    if (state.regionsChanged[region]) return;
    state.regionsChanged[region] = true;
    state.changedFlash = region;
    const rect = regionRect(region);
    const from = regionRect(fromRegion);
    const horizontal = Math.floor(region / 3) === Math.floor(fromRegion / 3);
    if (horizontal) {
      const borderX = region > fromRegion ? rect.x0 - 1 : rect.x1 + 1;
      const corridorY = rect.y0 + 5;
      // Rockfall seals the corridor you came through.
      for (let dx = -1; dx <= 1; dx++) {
        const x = borderX + dx;
        if (inside(x, corridorY) && at(x, corridorY) !== WALL) set(x, corridorY, ROCKFALL);
      }
      // A detour winds around it, three rows off.
      const detourY = Math.min(rect.y1 - 1, Math.max(rect.y0 + 1, corridorY + (random() < 0.5 ? -3 : 3)));
      const step = region > fromRegion ? 1 : -1;
      for (let x = borderX; x !== borderX + step * 5; x += step) {
        if (inside(x, detourY)) set(x, detourY, FLOOR);
      }
      set(borderX, detourY, FLOOR);
      set(borderX + step, detourY, FLOOR);
    } else {
      const borderY = region > fromRegion ? rect.y0 - 1 : rect.y1 + 1;
      const corridorX = rect.x0 + 9;
      for (let dy = -1; dy <= 1; dy++) {
        const y = borderY + dy;
        if (inside(corridorX, y) && at(corridorX, y) !== WALL) set(corridorX, y, ROCKFALL);
      }
      const detourX = Math.min(rect.x1 - 1, Math.max(rect.x0 + 1, corridorX + (random() < 0.5 ? -5 : 5)));
      const step = region > fromRegion ? 1 : -1;
      for (let y = borderY; y !== borderY + step * 4; y += step) {
        if (inside(detourX, y)) set(detourX, y, FLOOR);
      }
      set(detourX, borderY, FLOOR);
      set(detourX, borderY + step, FLOOR);
    }
    // Something new has moved in while you were away.
    const tile = randomFloorTile(region);
    if (tile) {
      const kind = randomPick(random, ['wolf', 'sprite', 'bat']);
      state.foes.push({ kind, x: tile.x, y: tile.y, hp: FOES[kind].hp });
    }
    log(`Rockfall! The pass through ${REGIONS[region].name} has changed behind you.`);
  }

  function enterRegion(region, fromRegion) {
    if (region < 0 || region === fromRegion) return;
    if (state.regionsVisited[region]) changePass(region, fromRegion);
    else state.regionsVisited[region] = true;
    state.currentRegion = region;
    log(`You enter ${REGIONS[region].name} — ${REGIONS[region].blurb}`);
  }

  function pickUp(item) {
    state.items = state.items.filter((it) => it !== item);
    if (item.kind === 'rope' || item.kind === 'crampons' || item.kind === 'lantern') {
      state.gear[item.kind] = true;
      log(`You take the ${GEAR[item.kind].name}. It opens ${GEAR[item.kind].gate}.`);
      return EVENT_PICKUP;
    }
    if (item.kind === 'herb') {
      state.player.hp = Math.min(PLAYER.hp, state.player.hp + 6);
      log('You chew a mountain herb. +6 health.');
      return EVENT_PICKUP;
    }
    if (item.kind === 'ration') {
      state.rations += 1;
      log('You pocket a ration. A hungry foe may take it instead of you.');
      return EVENT_PICKUP;
    }
    if (item.kind === 'relic') {
      endRun('victory', `The Sun Relic is yours. You came down the mountain a legend — ${state.turns} turns, ${state.kills} foes faced.`);
      return EVENT_QUEST;
    }
    return EVENT_NONE;
  }

  function foeTurn() {
    for (const foe of [...state.foes]) {
      if (state.outcome) return;
      const def = FOES[foe.kind];
      const dx = state.player.x - foe.x;
      const dy = state.player.y - foe.y;
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      if (dist <= 1) {
        state.player.hp -= def.damage;
        log(`The ${def.name} hits you for ${def.damage}.`);
        if (checkDeath()) return;
        continue;
      }
      if (def.kind === 'flee') {
        if (dist > 4) continue;
        const stepX = dx === 0 ? 0 : -Math.sign(dx);
        const stepY = dy === 0 ? 0 : -Math.sign(dy);
        const nx = foe.x + stepX;
        const ny = foe.y + stepY;
        if (walkable(nx, ny, true) && !foeAt(nx, ny) && !(nx === state.player.x && ny === state.player.y)) {
          foe.x = nx;
          foe.y = ny;
        }
        continue;
      }
      if (dist > 7) continue;
      // Hunt: one step closer, preferring the axis with the gap.
      const options = [];
      if (Math.abs(dx) >= Math.abs(dy)) {
        options.push([Math.sign(dx), 0], [0, Math.sign(dy)]);
      } else {
        options.push([0, Math.sign(dy)], [Math.sign(dx), 0]);
      }
      for (const [sx, sy] of options) {
        const nx = foe.x + sx;
        const ny = foe.y + sy;
        if (!walkable(nx, ny, true) || foeAt(nx, ny)) continue;
        if (nx === state.player.x && ny === state.player.y) continue;
        foe.x = nx;
        foe.y = ny;
        break;
      }
    }
  }

  /**
   * One turn: move the adventurer by (dx, dy). Bumping a foe opens a choice
   * instead of moving; the choice itself is resolved by resolveEncounter.
   */
  function step(dx, dy) {
    if (state.outcome || state.encounter) return EVENT_NONE;
    const nx = state.player.x + dx;
    const ny = state.player.y + dy;
    const foe = foeAt(nx, ny);
    if (foe) {
      state.encounter = { foe };
      log(`A ${FOES[foe.kind].name} bars the way. What do you do?`);
      return EVENT_ENCOUNTER;
    }
    if (!inside(nx, ny)) return EVENT_NONE;
    const ch = at(nx, ny);
    if (ch === WALL || ch === ROCKFALL || ch === PINE) {
      log(ch === PINE ? 'A pine blocks the way.' : 'Solid rock. No way through.');
      return EVENT_NONE;
    }
    if (ch === CHASM && !state.gear.rope) {
      log('A chasm cuts the rock — you need rope to cross.');
      return EVENT_NONE;
    }
    if (ch === ICE && !state.gear.crampons && random() < 0.5) {
      log('You slip on the ice and stay put.');
      state.turns += 1;
      foeTurn();
      return checkDeath() ? EVENT_OVER : EVENT_NONE;
    }
    const fromRegion = state.currentRegion;
    state.player.x = nx;
    state.player.y = ny;
    state.turns += 1;
    let events = EVENT_NONE;
    const item = itemAt(nx, ny);
    if (item && item.kind !== 'tablet' && item.kind !== 'altar') events |= pickUp(item);
    if (state.outcome) return events | EVENT_OVER;
    const region = regionOf(nx, ny);
    if (region >= 0 && region !== fromRegion) enterRegion(region, fromRegion);
    foeTurn();
    if (state.outcome) events |= EVENT_OVER;
    return events;
  }

  /** The E key: read what is near, or work the shrine. */
  function act() {
    if (state.outcome || state.encounter) return EVENT_NONE;
    const near = (kind) => state.items.find((it) => it.kind === kind && Math.max(Math.abs(it.x - state.player.x), Math.abs(it.y - state.player.y)) <= 1);
    const tablet = near('tablet');
    if (tablet && !state.clueRead) {
      state.clueRead = true;
      log(`The tablet reads: ${state.clueText}`);
      return EVENT_PICKUP;
    }
    if (tablet) {
      log(`The tablet reads: ${state.clueText}`);
      return EVENT_NONE;
    }
    const altar = near('altar');
    if (altar && questKind === 'curse') {
      endRun('victory', `The curse breaks at the Old Shrine. The mountain breathes again — ${state.turns} turns, ${state.kills} foes faced.`);
      return EVENT_QUEST;
    }
    if (altar) {
      log('A cold altar. It waits for a curse to break — not yours, this climb.');
      return EVENT_NONE;
    }
    log('Nothing to do here.');
    return EVENT_NONE;
  }

  /** Resolve an open encounter: 1 strike, 2 offer a ration, 3 step back. */
  function resolveEncounter(choice) {
    const enc = state.encounter;
    if (!enc) return EVENT_NONE;
    const foe = enc.foe;
    const def = FOES[foe.kind];
    if (choice === 2) {
      if (foe.kind === 'beast') {
        log('The Grey Beast sniffs your ration and snarls. It wants you, not food.');
        return EVENT_NONE;
      }
      if (state.rations <= 0) {
        log('No rations left to offer.');
        return EVENT_NONE;
      }
      state.rations -= 1;
      state.foes = state.foes.filter((f) => f !== foe);
      state.encounter = null;
      state.turns += 1;
      log(`You toss a ration. The ${def.name} snatches it and lopes away.`);
      foeTurn();
      return checkDeath() ? EVENT_OVER : EVENT_NONE;
    }
    if (choice === 3) {
      const backX = state.player.x + Math.sign(state.player.x - foe.x);
      const backY = state.player.y + Math.sign(state.player.y - foe.y);
      state.encounter = null;
      state.turns += 1;
      let events = EVENT_NONE;
      if (walkable(backX, backY, false) && !foeAt(backX, backY)) {
        state.player.x = backX;
        state.player.y = backY;
        log('You step back from the fight.');
      } else {
        log('No room to step back.');
      }
      if (random() < 0.5) {
        state.player.hp -= 2;
        log(`The ${def.name} swipes as you turn — 2 damage.`);
        events |= EVENT_HIT;
        if (checkDeath()) return EVENT_OVER;
      }
      foeTurn();
      if (state.outcome) events |= EVENT_OVER;
      return events;
    }
    // 1: strike.
    const damage = PLAYER.damage + randomInt(random, PLAYER.damageJitter + 1);
    foe.hp -= damage;
    state.encounter = null;
    state.turns += 1;
    log(`You strike the ${def.name} for ${damage}.`);
    if (foe.hp <= 0) {
      state.foes = state.foes.filter((f) => f !== foe);
      state.kills += 1;
      log(`The ${def.name} falls.`);
      if (questKind === 'beast' && foe.kind === 'beast') {
        endRun('victory', `The Grey Beast is driven out. The pass is safe — ${state.turns} turns, ${state.kills} foes faced.`);
        return EVENT_QUEST;
      }
      foeTurn();
      return state.outcome ? EVENT_OVER : EVENT_NONE;
    }
    state.player.hp -= def.damage;
    log(`The ${def.name} answers for ${def.damage}.`);
    if (checkDeath()) return EVENT_OVER;
    foeTurn();
    return state.outcome ? EVENT_OVER : EVENT_HIT;
  }

  function reset() {
    const fresh = createWorld(createRandom(seed), seed);
    Object.assign(state, fresh.state);
    grid.splice(0, grid.length, ...fresh.grid);
  }

  // ---- staging helpers: only shots.js uses these, to frame real scenes ----
  function staging() {
    return {
      teleport(x, y) {
        state.player.x = x;
        state.player.y = y;
        state.currentRegion = regionOf(x, y);
        if (state.currentRegion >= 0) state.regionsVisited[state.currentRegion] = true;
      },
      markVisited(index) {
        state.regionsVisited[index] = true;
      },
      giveGear(kind) {
        state.gear[kind] = true;
      },
      readClue() {
        state.clueRead = true;
      },
      setTurns(n) {
        state.turns = n;
      },
      setKills(n) {
        state.kills = n;
      },
      setHp(n) {
        state.player.hp = n;
      },
      openEncounterAt(kind, x, y) {
        const foe = { kind, x, y, hp: FOES[kind].hp };
        state.foes.push(foe);
        state.encounter = { foe };
        log(`A ${FOES[kind].name} bars the way. What do you do?`);
      },
      forceChanged(region, fromRegion) {
        state.regionsVisited[region] = true;
        changePass(region, fromRegion);
      },
      win() {
        if (questKind === 'relic') {
          endRun('victory', `The Sun Relic is yours. You came down the mountain a legend — ${state.turns} turns, ${state.kills} foes faced.`);
        } else if (questKind === 'curse') {
          endRun('victory', `The curse breaks at the Old Shrine. The mountain breathes again — ${state.turns} turns, ${state.kills} foes faced.`);
        } else {
          endRun('victory', `The Grey Beast is driven out. The pass is safe — ${state.turns} turns, ${state.kills} foes faced.`);
        }
      },
      visitAllButSummit() {
        for (let i = 0; i < 8; i++) state.regionsVisited[i] = true;
      },
    };
  }

  build();
  return { state, grid, at, step, act, resolveEncounter, reset, regionOf, staging: staging() };
}
