// test/levelGenerator.test.js
//
// Run:  node --test test/levelGenerator.test.js      (or: npm test)
//
// The generator uses Math.random. To get the same result on every run, Math.random is replaced
// by a seeded generator for the duration of the tests.

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { generateLevel } = require('../services/levelGenerator');
const { suggestLayout } = require('../services/layoutSuggester');
const { DE_QWERTZ_KEYS } = require('../data/keyboardLayout');

// ---------- Seeded random numbers (mulberry32) ----------

const realRandom = Math.random;

function seededRandom(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

before(() => { Math.random = seededRandom(12345); });
after(() => { Math.random = realRandom; });

// ---------- Test data ----------

const ALL_TEN = ['LLittle', 'LRing', 'LMiddle', 'LIndex', 'LThumb', 'RThumb', 'RIndex', 'RMiddle', 'RRing', 'RLittle'];
const EIGHT = ALL_TEN.filter(id => !id.endsWith('Thumb'));
const TWO_HANDS = ['LIndex', 'RIndex'];
const TWO_SAME_HAND = ['RIndex', 'RMiddle'];
const THREE = ['LIndex', 'RIndex', 'RMiddle'];
const ONE = ['RIndex'];
const ONE_PLUS_THUMB = ['LIndex', 'RThumb'];
const ONLY_THUMBS = ['LThumb', 'RThumb'];

const LETTERS = DE_QWERTZ_KEYS
  .filter(k => !k.isModifier && !k.isSpace && /^\p{L}$/u.test(k.label))
  .map(k => k.label.toLowerCase());

const RUNS = 100;

function layoutOf(ids) {
  return suggestLayout(ids).mapping;
}

// RUNS generated texts of one level
function sample(levelId, ids, runs = RUNS) {
  const mapping = layoutOf(ids);
  return Array.from({ length: runs }, () => generateLevel(levelId, mapping, ids));
}

// all different characters (without spaces) of several texts
function charsOf(texts) {
  return new Set(texts.join('').replaceAll(' ', ''));
}

const longestRun = text => Math.max(...(text.match(/(.)\1*/gsu) ?? ['']).map(r => r.length));

// ---------- Tests ----------

describe('general rules (all levels, all finger sets)', () => {
  const fingerSets = { ALL_TEN, EIGHT, TWO_HANDS, TWO_SAME_HAND, THREE, ONE, ONE_PLUS_THUMB, ONLY_THUMBS };

  for (const [name, ids] of Object.entries(fingerSets)) {
    for (const levelId of [1, 2, 3, 4]) {
      it(`${name}, level ${levelId}: text is valid`, () => {
        for (const text of sample(levelId, ids, 30)) {
          assert.ok(text.length > 0, 'text must not be empty');
          assert.equal(text, text.trim(), 'no space at the start or end');
          assert.ok(!text.includes('  '), 'no double spaces');
          assert.ok(text.length <= 500, 'text must not be too long');
          for (const c of text.replaceAll(' ', '')) {
            assert.ok(LETTERS.includes(c), `"${c}" is not a lowercase letter of the keyboard`);
          }
        }
      });
    }
  }

  it('throws for a level that is not dynamic', () => {
    assert.throws(() => generateLevel(5, layoutOf(ALL_TEN), ALL_TEN), /not dynamic/);
  });

  it('creates a different text every time', () => {
    const texts = sample(4, ALL_TEN, 10);
    assert.equal(new Set(texts).size, texts.length);
  });
});

describe('level 1 - home keys', () => {
  it('10 fingers: exactly asdf jklö, no spaces', () => {
    const texts = sample(1, ALL_TEN);
    assert.deepEqual([...charsOf(texts)].sort(), [...'asdfjklö'].sort());
    for (const t of texts) {
      assert.ok(!t.includes(' '));
      assert.ok(t.length <= 70);
    }
  });

  it('8 fingers (no thumbs): same home keys', () => {
    assert.deepEqual([...charsOf(sample(1, EIGHT))].sort(), [...'asdfjklö'].sort());
  });

  it('2 fingers: exactly 2 different characters', () => {
    for (const ids of [TWO_HANDS, TWO_SAME_HAND]) {
      assert.equal(charsOf(sample(1, ids)).size, 2, ids.join());
    }
  });

  it('1 finger: exactly 1 character', () => {
    assert.equal(charsOf(sample(1, ONE)).size, 1);
  });

  it('thumbs are not used for letters (1 finger + thumb = 1 character)', () => {
    assert.equal(charsOf(sample(1, ONE_PLUS_THUMB)).size, 1);
  });

  it('2 fingers: the text is not monotone (no endless runs of one key)', () => {
    for (const t of sample(1, TWO_HANDS)) {
      assert.ok(longestRun(t) <= 10, `too long run in "${t}"`);
    }
  });
});

describe('level 2 - home keys + space', () => {
  it('uses the same characters as level 1, plus spaces', () => {
    for (const ids of [ALL_TEN, THREE, TWO_HANDS]) {
      const level1 = charsOf(sample(1, ids));
      const level2 = charsOf(sample(2, ids));
      assert.deepEqual([...level2].sort(), [...level1].sort(), ids.join());
    }
  });

  it('contains spaces', () => {
    for (const ids of [ALL_TEN, TWO_HANDS, ONE]) {
      for (const t of sample(2, ids, 20)) assert.ok(t.includes(' '), `no space in "${t}" (${ids.join()})`);
    }
  });

  it('2 fingers: uses drill patterns (doubled, tripled and alternating keys)', () => {
    const joined = sample(2, TWO_HANDS).join(' ');
    assert.match(joined, /(.)\1\1/u, 'no tripled key found (random words never have them)');
    assert.match(joined, /(.)(.)\1\2/u, 'no alternating pattern found');
  });

  it('many fingers: random words, never the same key 3 times in a row', () => {
    for (const t of sample(3, ALL_TEN)) assert.doesNotMatch(t, /(.)\1\1/u);
  });
});

describe('level 3 - neighbour keys', () => {
  it('contains the home keys and more', () => {
    for (const ids of [ALL_TEN, EIGHT, THREE, TWO_HANDS, TWO_SAME_HAND]) {
      const home = charsOf(sample(1, ids));
      const near = charsOf(sample(3, ids));
      for (const c of home) assert.ok(near.has(c), `home key "${c}" is missing (${ids.join()})`);
      assert.ok(near.size > home.size, `no new keys (${ids.join()})`);
    }
  });

  it('10 fingers: no key 3 times in a row (random words)', () => {
    for (const t of sample(3, ALL_TEN)) assert.doesNotMatch(t, /(.)\1\1/u);
  });

  it('2 fingers: the step from level 1 is moderate (3 to 8 characters)', () => {
    for (const ids of [TWO_HANDS, TWO_SAME_HAND]) {
      const size = charsOf(sample(3, ids)).size;
      assert.ok(size >= 3 && size <= 8, `${size} characters (${ids.join()})`);
    }
  });

  it('every finger gets at least 3 keys if it has them (3 fingers)', () => {
    assert.ok(charsOf(sample(3, THREE)).size >= 6);
  });
});

describe('level 4 - all letters', () => {
  it('10 fingers: all 30 letters appear, and nothing else', () => {
    const chars = charsOf(sample(4, ALL_TEN));
    assert.deepEqual([...chars].sort(), [...LETTERS].sort());
  });

  it('2 fingers: all 30 letters are covered as well', () => {
    const chars = charsOf(sample(4, TWO_HANDS));
    assert.deepEqual([...chars].sort(), [...LETTERS].sort());
  });

  it('1 finger: that finger gets all letters', () => {
    const chars = charsOf(sample(4, ONE));
    assert.deepEqual([...chars].sort(), [...LETTERS].sort());
  });

  it('is longer than the other generated levels (finger blocks + mixed text)', () => {
    const avg = texts => texts.reduce((s, t) => s + t.length, 0) / texts.length;
    assert.ok(avg(sample(4, ALL_TEN, 20)) > avg(sample(3, ALL_TEN, 20)));
  });
});

describe('layout of the user is respected', () => {
  it('different layouts give different home keys', () => {
    const leftRight = charsOf(sample(1, TWO_HANDS));
    const rightOnly = charsOf(sample(1, TWO_SAME_HAND));
    assert.notDeepEqual([...leftRight].sort(), [...rightOnly].sort());
  });

  it('a manually locked key ends up in the text of its finger', () => {
    // KeyQ is locked to RIndex: the finger now owns Q, so level 4 (all letters of a finger) must contain q
    const ids = ['LIndex', 'RIndex'];
    const mapping = suggestLayout(ids, { KeyQ: 'RIndex' }).mapping;
    assert.equal(mapping.KeyQ, 'RIndex');
    const text = Array.from({ length: RUNS }, () => generateLevel(4, mapping, ids)).join(' ');
    assert.ok(text.includes('q'));
  });
});