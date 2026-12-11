// Keyboard input. Held keys give a move direction; one-shot presses (start,
// pause, read, the encounter's choices) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_READ = 4;
export const ACTION_RETRY = 8;
export const ACTION_CHOICE_1 = 16;
export const ACTION_CHOICE_2 = 32;
export const ACTION_CHOICE_3 = 64;

const UP = new Set(['ArrowUp', 'KeyW', 'KeyK']);
const DOWN = new Set(['ArrowDown', 'KeyS', 'KeyJ']);
const LEFT = new Set(['ArrowLeft', 'KeyA', 'KeyH']);
const RIGHT = new Set(['ArrowRight', 'KeyD', 'KeyL']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const READ = new Set(['KeyE']);
const RETRY = new Set(['KeyR']);
const CHOICE_1 = new Set(['Digit1', 'Numpad1']);
const CHOICE_2 = new Set(['Digit2', 'Numpad2']);
const CHOICE_3 = new Set(['Digit3', 'Numpad3']);

export function createInput() {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (READ.has(event.code)) {
      if (!event.repeat) actions |= ACTION_READ;
    } else if (RETRY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RETRY;
    } else if (CHOICE_1.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CHOICE_1;
    } else if (CHOICE_2.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CHOICE_2;
    } else if (CHOICE_3.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CHOICE_3;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });

  return {
    /** The held move direction, [dx, dy] with at most one axis at a time. */
    move() {
      if (up) return [0, -1];
      if (down) return [0, 1];
      if (left) return [-1, 0];
      if (right) return [1, 0];
      return [0, 0];
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
