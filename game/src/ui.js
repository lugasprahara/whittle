// The screen: draws the game state as letter tiles and wires up the mouse
// and keyboard. Every rule lives in game.js; this file only shows state and
// forwards clicks and keys to it, then draws again.

import {
  HINT_COST, LOGS_PER_ROUND, bankLog, canCheck, checkTray, clearTray,
  pickTile, ratingFor, snipTile, startRound, undoSnip, unpickTile, useHint,
} from './game.js';

/** Attach the UI to the page for `game`, draw it once, and return a handle with render(). */
export function mountUi(game) {
  const byId = (id) => document.getElementById(id);
  const nodes = {
    score: byId('stat-score'),
    hearts: byId('stat-hearts'),
    log: byId('stat-log'),
    start: byId('screen-start'),
    play: byId('screen-play'),
    over: byId('screen-over'),
    chain: byId('chain'),
    benchLabel: byId('bench-label'),
    bench: byId('bench'),
    snippedSlot: byId('snipped-slot'),
    unsnip: byId('btn-unsnip'),
    tray: byId('tray'),
    message: byId('message'),
    check: byId('btn-check'),
    pop: byId('gain-pop'),
    overTitle: byId('over-title'),
    finalScore: byId('final-score'),
    finalRating: byId('final-rating'),
    finalChains: byId('final-chains'),
  };

  function tileButton(tile, extraClass, onClick) {
    const button = document.createElement('button');
    button.className = `tile ${extraClass}`;
    button.textContent = tile.letter;
    button.addEventListener('click', (event) => {
      event.currentTarget.blur();
      onClick();
      render();
    });
    return button;
  }

  function showPop(gain) {
    nodes.pop.textContent = `+${gain}`;
    nodes.pop.hidden = false;
    nodes.pop.style.animation = 'none';
    void nodes.pop.offsetHeight; // restart the float-up animation
    nodes.pop.style.animation = '';
    setTimeout(() => { nodes.pop.hidden = true; }, 960);
  }

  function doCheck() {
    if (checkTray(game) === 'accepted') showPop(game.lastGain);
    render();
  }

  function render() {
    nodes.score.textContent = String(game.score);
    nodes.hearts.textContent = '♥'.repeat(game.hearts) + '♡'.repeat(Math.max(0, 3 - game.hearts));
    nodes.log.textContent = game.screen === 'start' ? `– / ${LOGS_PER_ROUND}` : `${game.logIndex + 1} / ${LOGS_PER_ROUND}`;
    nodes.start.hidden = game.screen !== 'start';
    nodes.play.hidden = game.screen !== 'play';
    nodes.over.hidden = game.screen !== 'over';
    if (game.screen === 'play') renderPlay();
    if (game.screen === 'over') renderOver();
  }

  function renderPlay() {
    nodes.chain.innerHTML = game.chain
      .map((word) => `<span class="chain-word">${word}</span>`)
      .join('<span class="chain-arrow">→</span>');
    nodes.benchLabel.textContent = game.snippedId === null
      ? 'The log — click a letter to snip it away'
      : 'The bench — click a letter to place it in your word';
    nodes.bench.replaceChildren(...game.tiles
      .filter((tile) => tile.id !== game.snippedId)
      .map((tile) => {
        const placed = game.tray.includes(tile.id);
        return tileButton(tile, placed ? 'placed' : '', () => {
          if (game.snippedId === null) snipTile(game, tile.id);
          else if (!placed) pickTile(game, tile.id);
        });
      }));
    const snipped = game.tiles.find((tile) => tile.id === game.snippedId) ?? null;
    nodes.snippedSlot.replaceChildren();
    if (snipped !== null) {
      const chip = document.createElement('span');
      chip.className = 'tile snipped-tile';
      chip.textContent = snipped.letter;
      nodes.snippedSlot.append(chip);
    } else {
      nodes.snippedSlot.textContent = '—';
    }
    nodes.unsnip.hidden = game.snippedId === null;
    const trayTiles = game.tray
      .map((tileId) => game.tiles.find((tile) => tile.id === tileId))
      .map((tile) => tileButton(tile, 'in-tray', () => unpickTile(game, tile.id)));
    const slots = [];
    const empty = game.tiles.length - 1 - game.tray.length;
    for (let index = 0; index < empty; index += 1) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slots.push(slot);
    }
    nodes.tray.replaceChildren(...trayTiles, ...slots);
    nodes.message.textContent = game.message.text;
    nodes.message.className = `message ${game.message.kind}`;
    nodes.check.disabled = !canCheck(game);
  }

  function renderOver() {
    nodes.overTitle.textContent = game.finished ? 'Every log whittled!' : 'Out of hearts';
    nodes.finalScore.textContent = String(game.score);
    const hints = game.hintsUsed > 0 ? ` · ${game.hintsUsed} hint${game.hintsUsed === 1 ? '' : 's'} bought` : '';
    const rating = ratingFor(game.score);
    const article = /^[AEIOU]/.test(rating) ? 'an' : 'a';
    nodes.finalRating.textContent = game.finished
      ? `You carved like ${article} ${rating}.${hints}`
      : `The hearts ran out mid-log — ${article} ${rating} this time.${hints}`;
    const rows = game.logsDone.map((log, index) => logRow(index, log.chain, log.points, ''));
    if (!game.finished && game.chain.length > 0) {
      rows.push(logRow(game.logIndex, game.chain, game.logPoints, ' (cut short)'));
    }
    nodes.finalChains.innerHTML = rows.join('');
  }

  function logRow(index, chain, points, note) {
    return `<div class="log-line"><b>Log ${index + 1}</b> · ${chain.join(' → ')}`
      + `<span class="log-points"> · ${points} pts</span>${note}</div>`;
  }

  byId('btn-start').addEventListener('click', (event) => {
    event.currentTarget.blur();
    startRound(game);
    render();
  });
  byId('btn-again').addEventListener('click', () => location.reload());
  nodes.check.addEventListener('click', (event) => { event.currentTarget.blur(); doCheck(); });
  byId('btn-clear').addEventListener('click', (event) => {
    event.currentTarget.blur();
    clearTray(game);
    render();
  });
  byId('btn-hint').addEventListener('click', (event) => {
    event.currentTarget.blur();
    useHint(game);
    render();
  });
  byId('btn-bank').addEventListener('click', (event) => {
    event.currentTarget.blur();
    bankLog(game);
    render();
  });
  nodes.unsnip.addEventListener('click', (event) => {
    event.currentTarget.blur();
    undoSnip(game);
    render();
  });
  byId('btn-hint').textContent = `Hint (−${HINT_COST})`;

  document.addEventListener('keydown', (event) => {
    if (game.screen !== 'play') return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (canCheck(game)) doCheck();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      if (game.tray.length > 0) unpickTile(game, game.tray[game.tray.length - 1]);
      else undoSnip(game);
      render();
    } else if (event.key === 'Escape') {
      clearTray(game);
      render();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      const letter = event.key.toUpperCase();
      if (game.snippedId === null) {
        const tile = game.tiles.find((candidate) => candidate.letter === letter);
        if (tile) snipTile(game, tile.id);
      } else {
        const tile = game.tiles.find((candidate) => candidate.letter === letter
          && candidate.id !== game.snippedId && !game.tray.includes(candidate.id));
        if (tile) pickTile(game, tile.id);
      }
      render();
    }
  });

  render();
  return { render };
}
