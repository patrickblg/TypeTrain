// services/levelGenerator.js
//
// Generates user-specific levels from a finger layout.

const { DE_QWERTZ_KEYS } = require('../data/keyboardLayout');
const { homesFor } = require('./layoutSuggester');

const LENGTH = 70;
const NEIGHBOR_RADIUS = 1.5;
const MIN_NEAR_PER_FINGER = 3;
const NEAR_TOTAL_TARGET = 8;  
const DRILL_LIMIT = 3;         


// ------ helpers --------------

const isLetter= key => !key.isModifier && !key.isSpace && /^\p{L}$/u.test(key.label);

function distance(key, home) {
  return Math.hypot(key.x - home.x, (key.y - home.y) * 1.3);
}

function keysByFinger(mapping) {
  const result = {};
  for (const key of DE_QWERTZ_KEYS) {
    const fingerId = mapping[key.keyId];
    if (!fingerId || !isLetter(key)) continue;
    (result[fingerId] ??= []).push(key);
  }
  return result;
}

function homeKeysOf(mapping, enabledIds) {
  const { homes } = homesFor(mapping, enabledIds);
  const byFinger = keysByFinger(mapping);
  const homeKeys = [];
  for (const [fingerId, keys] of Object.entries(byFinger)) {
    if (!homes[fingerId]) continue;
    const sorted = [...keys].sort((a, b) => distance(a, homes[fingerId]) - distance(b, homes[fingerId]));
    homeKeys.push(sorted[0]);
  }
  return { homeKeys, homes, byFinger };
}

const pick = list => list[Math.floor(Math.random() * list.length)];

function charSet(keys) {
  const map = new Map();
  for (const key of keys) map.set(key.label.toLowerCase(), Math.sqrt(key.freq));
  return [...map].map(([char, weight]) => ({ char, weight }));
}

function pickChar(list) {
  let r = Math.random() * list.reduce((sum, c) => sum + c.weight, 0);
  for (const c of list) {
    r -= c.weight;
    if (r <= 0) return c.char;
  }
  return list[list.length - 1].char;
}

// -------- Text building --------
function randomWord(list) {
  const wordLength = 2 + Math.floor(Math.random() * 3);
  let word = '';
  for (let i = 0; i < wordLength; i++) {
    let c = pickChar(list);
    while (list.length > 1 && word.length >= 2 && word.slice(-2) === c + c) c = pickChar(list);
    word += c;
  }
  return word;
}

function drillUnits(charList) {
  const list = charList.map(c => c.char);
  const units = [];
  for (const a of list) {
    units.push(a + a, a + a + a);
    for (const b of list) {
      if (a === b) continue;
      units.push(a + b, a + b + a + b, a + a + b, a + b + b);
    }
  }
  return units;
}

function pickDifferent(list, last) {
  let item = pick(list);
  for (let i = 0; i < 10 && list.length > 1 && item === last; i++) item = pick(list);
  return item;
}

function makeText(list, withSpace, length = LENGTH) {
  if (list.length === 0) return '';
  const units = list.length <= DRILL_LIMIT ? drillUnits(list) : null;
  const parts = [];
  let total = 0;
  let last = '';
  while (total < length) {
    const part = units ? pickDifferent(units, last) : randomWord(list);
    parts.push(part);
    last = part;
    total += part.length + (withSpace ? 1 : 0);
  }
  return parts.join(withSpace ? ' ' : '').slice(0, length).trim();
}

// --------- Levels --------------
// 1: only the home keys (no space)
// 2: home keys + space
// 3: home keys + keys close to them
// 4: all letters, finger by finger (one short block per finger), then everything mixed
function generateLevel(levelId, mapping, enabledIds) {
  const { homeKeys, homes, byFinger } = homeKeysOf(mapping, enabledIds);

  switch (levelId) {
    case 1:
      return makeText(charSet(homeKeys), false);

    case 2:
      return makeText(charSet(homeKeys), true);

    case 3: {
      const entries = Object.entries(byFinger);
      // few fingers -> more keys per finger, many fingers -> only the closest ones
      const maxPerFinger = Math.min(6, Math.max(MIN_NEAR_PER_FINGER, Math.round(NEAR_TOTAL_TARGET / entries.length)));
      const near = entries.flatMap(([fingerId, keys]) => {
        const sorted = [...keys].sort((a, b) => distance(a, homes[fingerId]) - distance(b, homes[fingerId]));
        const close = sorted.filter(k => distance(k, homes[fingerId]) <= NEIGHBOR_RADIUS);
        const count = Math.min(maxPerFinger, Math.max(MIN_NEAR_PER_FINGER, close.length));
        return sorted.slice(0, count);
      });
      return makeText(charSet(near), true);
    }

    case 4: {
      const fingerKeys = Object.values(byFinger);
      const blockLength = Math.min(16, Math.max(8, Math.floor(40 / fingerKeys.length)));
      const blocks = fingerKeys.map(keys => makeText(charSet(keys), true, blockLength));
      const mixed = makeText(charSet(fingerKeys.flat()), true);
      return [...blocks, mixed].join(' ');
    }

    default:
      throw new Error(`Level ${levelId} is not dynamic`);
  }
}

module.exports = { generateLevel };