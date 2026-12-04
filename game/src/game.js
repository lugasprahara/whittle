// The game of Whittle, as a state machine the screen merely draws.
//
// A round is three logs (seven-letter start words). For each log the player
// snips exactly one letter away, rearranges what is left into a shorter real
// word, and scores the new word's length squared. Whittling a log down to a
// nub of two letters or fewer pays a bonus and ends the log; so does banking
// it. A word that is not in the dictionary costs one of three hearts, and
// losing the last heart ends the round early.

import { START_WORDS } from './words.js';
import { bestShrink, canShrink, isWord, wordsFromLetters } from './solver.js';

export const LOGS_PER_ROUND = 3;
export const STARTING_HEARTS = 3;
export const HINT_COST = 30;
export const NUB_BONUS = 50;
export const NUB_LENGTH = 2;

/** Points for accepting a word: its length squared. */
export function pointsFor(word) {
  return word.length * word.length;
}

/** The craftsman's title a final score earns. */
export function ratingFor(score) {
  if (score >= 380) return 'Master Whittler';
  if (score >= 280) return 'Sharp Carver';
  if (score >= 180) return 'Keen Chipper';
  if (score >= 90) return 'Apprentice Whittler';
  return 'Sawdust Rookie';
}

let nextTileId = 1;

/** Fresh letter tiles for a word, each with its own id so twin letters stay distinct. */
function tilesFor(word) {
  return word.split('').map((letter) => ({ id: nextTileId++, letter }));
}

/** Three logs for a round: a shuffled draw from the start words. */
function drawStarts() {
  const pool = [...START_WORDS];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [pool[index], pool[swap]] = [pool[swap], pool[index]];
  }
  return pool.slice(0, LOGS_PER_ROUND);
}

/**
 * A new game. `fixedStarts` (three start words) replaces the shuffled draw;
 * the screenshot scenes and the play test use it so their frames never vary.
 */
export function createGame(fixedStarts = null) {
  const game = {
    screen: 'start', // 'start' | 'play' | 'over'
    starts: fixedStarts ?? drawStarts(),
    score: 0,
    hearts: STARTING_HEARTS,
    logIndex: 0,
    current: '',
    chain: [],
    tiles: [],
    snippedId: null,
    tray: [],
    message: { kind: 'info', text: '' },
    lastGain: 0,
    logsDone: [],
    logPoints: 0,
    hintsUsed: 0,
    finished: false,
  };
  return game;
}

/** Begin the round: open the first log. */
export function startRound(game) {
  game.screen = 'play';
  openLog(game, 0);
  game.message = {
    kind: 'info',
    text: `Log 1: ${game.current}. Click one letter to snip it away, then rebuild the rest into a shorter word.`,
  };
}

/** Set up log `index`: a fresh start word, an empty bench, a chain holding just the log itself. */
function openLog(game, index) {
  game.logIndex = index;
  game.current = game.starts[index];
  game.chain = [game.current];
  game.tiles = tilesFor(game.current);
  game.snippedId = null;
  game.tray = [];
  game.logPoints = 0;
}

/** The tile with this id, wherever it currently sits. */
function tileById(game, tileId) {
  return game.tiles.find((tile) => tile.id === tileId) ?? null;
}

/** The letters still on the bench (not snipped, not yet placed in the tray), in bench order. */
export function benchTiles(game) {
  return game.tiles.filter((tile) => tile.id !== game.snippedId && !game.tray.includes(tile.id));
}

/** The word the tray currently spells. */
export function trayWord(game) {
  return game.tray.map((tileId) => tileById(game, tileId).letter).join('');
}

/** Snip one letter away. Only one snip is allowed per move; it can be undone until the move is checked. */
export function snipTile(game, tileId) {
  if (game.screen !== 'play' || game.snippedId !== null) return;
  if (!benchTiles(game).some((tile) => tile.id === tileId)) return;
  game.snippedId = tileId;
  const letter = tileById(game, tileId).letter;
  const rest = game.tiles.filter((tile) => tile.id !== tileId).map((tile) => tile.letter).join('');
  game.message = wordsFromLetters(rest).length > 0
    ? { kind: 'info', text: `Snipped the ${letter}. Now arrange the letters left into a word, then press Whittle it.` }
    : { kind: 'warn', text: `Careful: no word hides in the letters that snipping the ${letter} leaves. Undo the snip and try another letter.` };
}

/** Take the snip back: the letter returns to the bench and the tray empties. */
export function undoSnip(game) {
  if (game.screen !== 'play') return;
  game.snippedId = null;
  game.tray = [];
  game.message = { kind: 'info', text: 'Snip undone. Click a letter to snip it away.' };
}

/** Place a bench tile at the end of the tray. */
export function pickTile(game, tileId) {
  if (game.screen !== 'play' || game.snippedId === null) return;
  if (!benchTiles(game).some((tile) => tile.id === tileId)) return;
  game.tray.push(tileId);
}

/** Send a tray tile back to the bench. */
export function unpickTile(game, tileId) {
  const at = game.tray.indexOf(tileId);
  if (at >= 0) game.tray.splice(at, 1);
}

/** Send the whole tray back to the bench. */
export function clearTray(game) {
  game.tray = [];
}

/** The move can be checked when a letter is snipped and every remaining tile is in the tray. */
export function canCheck(game) {
  return game.snippedId !== null && game.tray.length === game.tiles.length - 1;
}

/**
 * Judge the tray's word. A real word scores and becomes the new current word;
 * anything else costs a heart. Returns what happened: 'accepted' | 'rejected' | 'not-ready'.
 */
export function checkTray(game) {
  if (!canCheck(game)) return 'not-ready';
  const candidate = trayWord(game);
  if (candidate === game.current || !isWord(candidate)) {
    game.hearts -= 1;
    game.lastGain = 0;
    game.message = game.hearts > 0
      ? { kind: 'bad', text: `${candidate} is not in the word hoard. That costs a heart — rearrange the tray or clear it and think again.` }
      : { kind: 'bad', text: `${candidate} is not in the word hoard. The last heart is gone.` };
    if (game.hearts <= 0) endRound(game);
    return 'rejected';
  }
  const gain = pointsFor(candidate);
  game.score += gain;
  game.logPoints += gain;
  game.lastGain = gain;
  game.chain.push(candidate);
  game.current = candidate;
  game.tiles = tilesFor(candidate);
  game.snippedId = null;
  game.tray = [];
  if (candidate.length <= NUB_LENGTH) {
    game.score += NUB_BONUS;
    game.logPoints += NUB_BONUS;
    game.lastGain = gain + NUB_BONUS;
    game.message = {
      kind: 'good',
      text: `${candidate}! +${gain}, and a +${NUB_BONUS} nub bonus for whittling the log to almost nothing.`,
    };
    finishLog(game);
  } else if (!canShrink(candidate)) {
    game.message = {
      kind: 'good',
      text: `${candidate}! +${gain}. No smaller word hides in it, though — bank the log and take the next one.`,
    };
  } else {
    game.message = { kind: 'good', text: `${candidate}! +${gain}. ${candidate.length} letters left on the log — snip another.` };
  }
  return 'accepted';
}

/**
 * Buy a hint for HINT_COST points: the solver names the snip and the word it
 * makes, on a path that can still reach a nub. Free when the log is stuck.
 */
export function useHint(game) {
  if (game.screen !== 'play') return;
  const hint = bestShrink(game.current);
  if (hint === null) {
    game.message = { kind: 'info', text: `No word hides inside ${game.current}. Bank the log — it is fully whittled.` };
    return;
  }
  if (game.score < HINT_COST) {
    game.message = { kind: 'info', text: `A hint costs ${HINT_COST} points and you have ${game.score}. Trust your eye.` };
    return;
  }
  game.score -= HINT_COST;
  game.hintsUsed += 1;
  game.message = {
    kind: 'info',
    text: `Hint (−${HINT_COST}): snip the ${hint.snipLetter} and the rest spells ${hint.word}.`,
  };
}

/** End the current log where it stands and open the next, or end the round. */
export function bankLog(game) {
  if (game.screen !== 'play') return;
  game.message = { kind: 'info', text: `Banked ${game.chain.join(' → ')} for ${game.logPoints} points.` };
  finishLog(game);
}

/** Record the finished log and move on: next log, or the end screen after the last one. */
function finishLog(game) {
  game.logsDone.push({
    start: game.starts[game.logIndex],
    chain: [...game.chain],
    points: game.logPoints,
  });
  if (game.logIndex + 1 >= game.starts.length) {
    endRound(game);
    return;
  }
  const note = game.message;
  openLog(game, game.logIndex + 1);
  game.message = {
    kind: note.kind,
    text: `${note.text} Log ${game.logIndex + 1}: ${game.current}.`,
  };
}

/** The round is over, by the last log or by the last heart. */
function endRound(game) {
  game.screen = 'over';
  game.finished = game.hearts > 0;
}
