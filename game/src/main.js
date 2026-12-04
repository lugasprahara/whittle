// Whittle's entry point: build a game, mount the screen, and — when the URL
// asks for a screenshot scene (?shot=start|play|end) — stage that scene
// instead of waiting for a player.

import { createGame } from './game.js';
import { mountUi } from './ui.js';
import { SHOT_STARTS, stageShot } from './shots.js';

const shot = new URLSearchParams(location.search).get('shot');
const game = createGame(shot === null ? null : SHOT_STARTS);
const ui = mountUi(game);
if (shot !== null) {
  stageShot(shot, game);
  ui.render();
}

// A handle for the maker's own play test: the live game and a way to redraw it.
window.Whittle = { game, ui };
