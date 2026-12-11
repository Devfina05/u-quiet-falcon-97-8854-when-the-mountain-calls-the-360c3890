// The screenshot scenes behind ?shot=start|play|return|end. Each one frames a
// real moment of one climb (seed 41: the beast quest) using the world's own
// staging helpers, so the frame is what the game really looks like at that
// moment and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene (start, play, return or end; any other name is
 * start) and return the screen to draw over it and the best climb to show.
 */
export function stageShot(name, world) {
  const s = world.staging;
  if (name === 'play') {
    // Mid-climb in the Wind Gap: rope and crampons carried, the true clue
    // read, and a wolf barring the way with a real choice to make.
    s.giveGear('rope');
    s.giveGear('crampons');
    s.readClue();
    s.markVisited(1);
    s.markVisited(2);
    s.markVisited(3);
    s.setTurns(34);
    s.setKills(2);
    s.teleport(28, 17);
    s.openEncounterAt('wolf', 29, 17);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'return') {
    // Back through the Wind Gap after the Icefall: rockfall has sealed the
    // corridor the adventurer came through, and a detour winds around it.
    s.giveGear('rope');
    s.giveGear('crampons');
    s.readClue();
    s.markVisited(1);
    s.markVisited(3);
    s.setTurns(57);
    s.setKills(3);
    s.forceChanged(4, 3);
    s.teleport(21, 17);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // The climb's end, told whole: the beast driven out on the Summit, every
    // region seen, every piece of gear carried, the clue read.
    s.giveGear('rope');
    s.giveGear('crampons');
    s.giveGear('lantern');
    s.readClue();
    s.visitAllButSummit();
    s.setTurns(148);
    s.setKills(6);
    s.setHp(11);
    s.teleport(46, 28);
    s.win();
    return { screen: SCREEN_OVER, best: 148 };
  }
  // start: the climb about to begin — the tablet's true clue already read,
  // rope in hand, the pass ahead.
  s.giveGear('rope');
  s.readClue();
  return { screen: SCREEN_TITLE, best: 0 };
}
