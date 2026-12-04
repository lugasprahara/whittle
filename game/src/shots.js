// The screenshot scenes behind ?shot=start|play|end.
//
// Each scene plays the real game forward from a fixed set of logs: moves are
// made through the same snip / pick / check calls a player's clicks make, and
// the solver picks them, so a frame is a true state of the game and the same
// scene always gives the same frame. The start scene is simply the title and
// how-to-play screen a player first sees.

import { bankLog, benchTiles, checkTray, pickTile, snipTile, startRound } from './game.js';
import { bestShrink } from './solver.js';

/** The three logs every screenshot scene is played on. */
export const SHOT_STARTS = ['PLANETS', 'TRAINED', 'STRANGE'];

/** A word's letters, sorted — two strings match when one is an anagram of the other. */
function sortedLetters(word) {
  return word.split('').sort().join('');
}

/** Play one full move through the UI's own calls: snip the letter `target` does not need, place its letters, check. */
function playMove(game, target) {
  for (let index = 0; index < game.current.length; index += 1) {
    const rest = game.current.slice(0, index) + game.current.slice(index + 1);
    if (sortedLetters(rest) === sortedLetters(target)) {
      snipTile(game, game.tiles[index].id);
      break;
    }
  }
  for (const letter of target) {
    const tile = benchTiles(game).find((candidate) => candidate.letter === letter);
    if (tile) pickTile(game, tile.id);
  }
  return checkTray(game);
}

/** Whittle the current log with the solver's best shrink until it ends, sticks, or reaches a nub. */
function playLog(game) {
  const logIndex = game.logIndex;
  for (let moves = 0; moves < 12 && game.screen === 'play' && game.logIndex === logIndex; moves += 1) {
    const hint = bestShrink(game.current);
    if (hint === null) break;
    if (playMove(game, hint.word) !== 'accepted') break;
  }
  if (game.screen === 'play' && game.logIndex === logIndex) bankLog(game);
}

/** The play scene: two whittles banked on the first log, a third half built in the tray. */
function stagePlay(game) {
  startRound(game);
  playMove(game, 'PLANTS');
  playMove(game, 'PLANT');
  // A third move, stopped mid-build: the L is snipped and P, A, N are placed.
  snipTile(game, game.tiles[1].id);
  for (const letter of 'PAN') {
    const tile = benchTiles(game).find((candidate) => candidate.letter === letter);
    if (tile) pickTile(game, tile.id);
  }
}

/** The end scene: a whole round played out by the solver, good moves only, to the final score. */
function stageEnd(game) {
  startRound(game);
  for (let logs = 0; logs < 3 && game.screen === 'play'; logs += 1) playLog(game);
}

/** Set `game` to the named scene (start, play or end; any other name is start). */
export function stageShot(name, game) {
  if (name === 'play') stagePlay(game);
  else if (name === 'end') stageEnd(game);
}
