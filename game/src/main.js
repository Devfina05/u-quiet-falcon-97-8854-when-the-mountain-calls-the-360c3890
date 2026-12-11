// Boot and the one loop: input is read every frame, and the world advances one
// turn per keypress — a roguelike, not a real-time game — so the loop only
// redraws. The game moves between four screens: title, play, paused and over.
//
// ?seed=N fixes the pass. ?shot=start|play|return|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CHOICE_1, ACTION_CHOICE_2, ACTION_CHOICE_3, ACTION_CONFIRM, ACTION_PAUSE, ACTION_READ, ACTION_RETRY, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best climb then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let lastMove = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each turn.
  function announce(message) {
    status.textContent = message;
  }

  function startGame(freshSeed) {
    const nextSeed = freshSeed ?? Math.floor(Math.random() * 4294967296);
    const next = createWorld(createRandom(nextSeed), nextSeed);
    Object.assign(world, next);
    screen = SCREEN_PLAY;
    announce(`Playing. Seed ${nextSeed}. ${world.state.quest.name}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.turns > best) {
      best = world.state.turns;
      saveBest(best);
    }
    announce(`Run over. ${world.state.outcomeText}`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      renderer.draw(world, screen, best);
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      else if (actions & ACTION_RETRY) {
        const next = createWorld(createRandom(world.state.seed), world.state.seed);
        Object.assign(world, next);
        screen = SCREEN_PLAY;
        announce(`Climbing seed ${world.state.seed} again.`);
      }
      renderer.draw(world, screen, best);
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
    }
    if (screen === SCREEN_PAUSED) {
      renderer.draw(world, screen, best);
      return;
    }
    if (world.state.encounter) {
      if (actions & ACTION_CHOICE_1) world.resolveEncounter(1);
      else if (actions & ACTION_CHOICE_2) world.resolveEncounter(2);
      else if (actions & ACTION_CHOICE_3) world.resolveEncounter(3);
      if (world.state.outcome) endGame();
      renderer.draw(world, screen, best);
      return;
    }
    if (actions & ACTION_READ) {
      world.act();
      if (world.state.outcome) endGame();
      renderer.draw(world, screen, best);
      return;
    }
    // One turn per keypress, at most one move each 120 ms, so a held key walks.
    const [dx, dy] = input.move();
    if ((dx !== 0 || dy !== 0) && now - lastMove > 120) {
      lastMove = now;
      world.step(dx, dy);
      if (world.state.outcome) endGame();
    }
    renderer.draw(world, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting turns pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('When the Mountain Calls. Press Space to climb.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
