// The solver: Whittle's dictionary brain.
//
// It indexes every known word by its letter signature (its letters sorted),
// so the two questions the game asks are cheap:
//   - is this tray of letters a real word?
//   - which words hide inside this word with exactly one letter removed?
// A shrink is legal when the letters left after one snip rearrange into a
// dictionary word, so possibleShrinks tries every snip and looks the rest up.

import { WORD_LIST } from './words.js';

/** The letters of a word, sorted: two words share a signature iff one is an anagram of the other. */
export function letterSignature(word) {
  return word.split('').sort().join('');
}

const WORD_SET = new Set(WORD_LIST);
const WORDS_BY_SIGNATURE = new Map();
for (const word of WORD_SET) {
  const signature = letterSignature(word);
  if (!WORDS_BY_SIGNATURE.has(signature)) WORDS_BY_SIGNATURE.set(signature, []);
  WORDS_BY_SIGNATURE.get(signature).push(word);
}
for (const words of WORDS_BY_SIGNATURE.values()) words.sort();

/** True when the game knows this word. */
export function isWord(word) {
  return WORD_SET.has(word.toUpperCase());
}

/** Every word that can be made from exactly these letters (an empty array when none can). */
export function wordsFromLetters(letters) {
  return WORDS_BY_SIGNATURE.get(letterSignature(letters)) ?? [];
}

/**
 * Every legal shrink of `word`: one entry per snip that leaves a real word,
 * as { snipIndex, snipLetter, word }, sorted by word so play is deterministic.
 */
export function possibleShrinks(word) {
  const found = new Map();
  for (let index = 0; index < word.length; index += 1) {
    const rest = word.slice(0, index) + word.slice(index + 1);
    for (const candidate of wordsFromLetters(rest)) {
      if (!found.has(candidate)) {
        found.set(candidate, { snipIndex: index, snipLetter: word[index], word: candidate });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.word.localeCompare(b.word));
}

/** True when at least one legal shrink of `word` exists. */
export function canShrink(word) {
  return possibleShrinks(word).length > 0;
}

/**
 * The shrink to hint at: the one whose word can itself shrink furthest,
 * measured by the shortest chain from it down to a nub of two letters or
 * fewer (Infinity when no such chain exists). Ties break alphabetically.
 */
export function bestShrink(word) {
  const options = possibleShrinks(word);
  if (options.length === 0) return null;
  let best = null;
  let bestDepth = Infinity;
  for (const option of options) {
    const depth = chainDepth(option.word, new Map());
    if (depth < bestDepth) {
      bestDepth = depth;
      best = option;
    }
  }
  return best;
}

/** Steps from `word` down to a nub of two letters or fewer, following best shrinks; Infinity when unreachable. */
function chainDepth(word, memo) {
  if (word.length <= 2) return 0;
  if (memo.has(word)) return memo.get(word);
  memo.set(word, Infinity); // a word still being measured counts as a dead end, so cycles cannot loop
  let depth = Infinity;
  for (const option of possibleShrinks(word)) {
    const below = chainDepth(option.word, memo);
    if (below + 1 < depth) depth = below + 1;
  }
  memo.set(word, depth);
  return depth;
}
