// services/layoutSuggester.js
//
// Suggests which finger should press which key (only calculation).
// The main keyboard and the numpad are suggested together in one call:
//   - main keys are assigned with fixed or floating homes (existing behaviour)
//   - the numpad is operated by the hand with more fingers and gets its own
//     homes (4 5 6 +) or floating homes, using the same cost model
//   - both parts are merged into a single mapping

const { DE_QWERTZ_KEYS, FINGER_META, HOME_KEYS } = require('../data/keyboardLayout');

const ROW_WEIGHT = 1.3;    // moving up/down a row is harder than moving sideways
const LOAD_WEIGHT = 0.1;   // how strongly we avoid giving one finger too many keys
const REACH_PENALTY = 1;   // extra cost for keys beyond a finger's comfortable reach

const REACH = { Little: 1.5, Ring: 1.8, Middle: 2.2, Index: 2.2, Thumb: 3 };
const HAND_SPLIT_X = [7.0, 6.5, 6.75, 7.25];

const FINGER_ORDER = {
  L: ['LLittle', 'LRing', 'LMiddle', 'LIndex'],
  R: ['RIndex', 'RMiddle', 'RRing', 'RLittle']
};

// ---------- Keys ----------

const MAIN_KEYS = DE_QWERTZ_KEYS.filter(key => key.zone === 'main');
const NUMPAD_KEYS = DE_QWERTZ_KEYS.filter(key => key.zone === 'numpad');

const TOTAL_FREQ = MAIN_KEYS.reduce((sum, key) => sum + key.freq, 0);
const NUMPAD_TOTAL_FREQ = NUMPAD_KEYS.reduce((sum, key) => sum + key.freq, 0);

const NUMPAD_FIXED_FROM = 3;       // numpad hand with >= 3 fingers -> fixed numpad homes
const NUMPAD_MIDDLE_ROW_Y = 2;     // floating numpad homes start on the row of 4 5 6
const NUMPAD_CENTER_X = 17.5;
const NUMPAD_ZERO = 'Numpad0';     // thumb key
const NUMPAD_OUTER_KEYS = ['NumpadAdd', 'NumpadEnter']; // outer column keys

// fixed numpad homes: right hand index 4, middle 5, ring 6, little +;
// the left hand is mirrored (little on 4, index on +)
const NUMPAD_HOME_KEYS = {
  R: { Index: 'Numpad4', Middle: 'Numpad5', Ring: 'Numpad6', Little: 'NumpadAdd' },
  L: { Little: 'Numpad4', Ring: 'Numpad5', Middle: 'Numpad6', Index: 'NumpadAdd' }
};

// ---------- Helpers ----------

// fixed homes when both hands have at least 3 non-thumb fingers
function useFixedHomes(fingers) {
  const countLeft = fingers.filter(f => !f.isThumb && f.side === 'L').length;
  const countRight = fingers.filter(f => !f.isThumb && f.side === 'R').length;
  return countLeft >= 3 && countRight >= 3;
}

// Position (x, y) of the home key of every finger (main keyboard)
function startHomes(fingers) {
  const homes = {};
  for (const finger of fingers) {
    const homeKey = DE_QWERTZ_KEYS.find(k => k.keyId === HOME_KEYS[finger.id]);
    homes[finger.id] = { x: homeKey.x, y: homeKey.y };
  }
  return homes;
}

// Keep only locked keys that exist and belong to an enabled finger
function cleanLocked(locked, enabledIds) {
  const valid = {};
  const ignored = [];
  for (const [keyId, fingerId] of Object.entries(locked)) {
    const keyExists = DE_QWERTZ_KEYS.some(k => k.keyId === keyId);
    if (keyExists && enabledIds.includes(fingerId)) valid[keyId] = fingerId;
    else ignored.push(keyId);
  }
  return { valid, ignored };
}

// Enabled fingers that can press the key at all (main keyboard only)
function allowedFingers(key, fingers, fixed) {
  const nonThumbs = fingers.filter(f => !f.isThumb);
  const pool = nonThumbs.length > 0 ? nonThumbs : fingers;

  if (fixed) {
    const owner = pool.find(f => HOME_KEYS[f.id] === key.keyId);
    if (owner) return [owner];
  }

  if (key.isSpace) {
    const thumbs = fingers.filter(f => f.isThumb);
    return thumbs.length > 0 ? thumbs : pool;
  }

  // Modifiers (Shift, Enter, ...)
  if (key.isModifier) {
    const sameSide = pool.filter(f => f.side === key.sideHint);
    if (sameSide.length === 0) return pool;
    const little = sameSide.find(f => f.id.endsWith('Little'));
    return little ? [little] : sameSide;
  }

  // If both hands are in use, each hand only gets its own half of the keyboard
  const leftHand = pool.filter(f => f.side === 'L');
  const rightHand = pool.filter(f => f.side === 'R');
  if (leftHand.length > 0 && rightHand.length > 0) {
    const splitX = HAND_SPLIT_X[Math.round(key.y)] ?? 7.0;
    return key.x < splitX ? leftHand : rightHand;
  }
  return pool;
}

// ---------- Cost ----------

// How hard is it for this finger to reach this key? (frequent keys count more)
function reachCost(key, finger, home, totalFreq = TOTAL_FREQ) {
  const dx = key.isSpace ? 0 : key.x - home.x;
  const dy = (key.y - home.y) * ROW_WEIGHT;
  const distance = Math.hypot(dx, dy);

  const maxReach = REACH[finger.id.slice(1)];
  const tooFar = Math.max(0, distance - maxReach);

  const share = key.freq / totalFreq;
  return share * (distance + REACH_PENALTY * tooFar) / finger.agility;
}

// Penalty for giving one finger too many keys.
function loadCost(finger, share, capacity) {
  if (finger.isThumb) return 0;
  return LOAD_WEIGHT * (share / capacity) ** 2;
}

// ---------- Assigning main keys to fingers ----------

function assignKeys(fingers, homes, locked, fixed) {
  const mapping = { ...locked };

  const handlers = fingers.filter(f => !f.isThumb);
  const agilitySum = (handlers.length > 0 ? handlers : fingers).reduce((sum, f) => sum + f.agility, 0);
  const capacity = {};
  const share = {};
  for (const finger of fingers) {
    capacity[finger.id] = finger.agility / agilitySum;
    share[finger.id] = 0;
  }

  const loadOf = key => (key.isModifier ? 0 : key.freq / TOTAL_FREQ);

  for (const key of MAIN_KEYS) {
    if (mapping[key.keyId]) share[mapping[key.keyId]] += loadOf(key);
  }

  // Most frequent keys first, so they get the best spots
  const todo = MAIN_KEYS
    .filter(key => !(key.keyId in locked))
    .sort((a, b) => b.freq - a.freq);

  for (const key of todo) {
    let bestFinger = null;
    let bestCost = Infinity;

    for (const finger of allowedFingers(key, fingers, fixed)) {
      const before = share[finger.id];
      const after = before + loadOf(key);
      const cost = reachCost(key, finger, homes[finger.id])
        + loadCost(finger, after, capacity[finger.id])
        - loadCost(finger, before, capacity[finger.id]);

      if (cost < bestCost) {
        bestCost = cost;
        bestFinger = finger;
      }
    }

    mapping[key.keyId] = bestFinger.id;
    share[bestFinger.id] += loadOf(key);
  }

  return mapping;
}

// ---------- Floating homes (main keyboard) ----------

// New home of every finger = average position of its keys (weighted by frequency)
function averageHomes(mapping, fingers, oldHomes) {
  const sums = {};
  for (const finger of fingers) sums[finger.id] = { weight: 0, x: 0, y: 0 };

  for (const key of MAIN_KEYS) {
    if (key.isModifier || key.isSpace) continue;
    const sum = sums[mapping[key.keyId]];
    sum.weight += key.freq;
    sum.x += key.freq * key.x;
    sum.y += key.freq * key.y;
  }

  const homes = {};
  for (const finger of fingers) {
    const sum = sums[finger.id];
    const hasKeys = sum.weight > 0 && !finger.isThumb;
    homes[finger.id] = hasKeys
      ? { x: sum.x / sum.weight, y: sum.y / sum.weight }
      : oldHomes[finger.id];
  }

  // Keep the fingers of one hand in their natural order (little finger on the outside)
  for (const side of ['L', 'R']) {
    const ids = FINGER_ORDER[side].filter(id => homes[id]);
    const positions = ids.map(id => homes[id]).sort((a, b) => a.x - b.x);
    ids.forEach((id, i) => { homes[id] = positions[i]; });
  }
  return homes;
}

function roundHomes(homes) {
  const result = {};
  for (const [id, home] of Object.entries(homes)) {
    result[id] = { x: Math.round(home.x * 100) / 100, y: Math.round(home.y * 100) / 100 };
  }
  return result;
}

// ---------- Numpad ----------

// Which hand operates the numpad and with which fingers.
// The hand with more non-thumb fingers takes it; at a tie the right hand.
// handlers: fingers of this hand without thumb, from left to right on the numpad
// thumb: the thumb of this hand (presses 0), if enabled
// fixed: 3 or more fingers -> fixed homes (4 5 6 +), otherwise floating homes
function numpadSetup(fingers) {
  const count = side => fingers.filter(f => !f.isThumb && f.side === side).length;
  const side = count('L') > count('R') ? 'L' : 'R';
  const handlers = FINGER_ORDER[side].map(id => fingers.find(f => f.id === id)).filter(Boolean);
  const thumb = fingers.find(f => f.isThumb && f.side === side) ?? null;
  return { side, handlers, thumb, fixed: handlers.length >= NUMPAD_FIXED_FROM };
}

function numpadKeyPosition(keyId) {
  const key = NUMPAD_KEYS.find(k => k.keyId === keyId);
  return { x: key.x, y: key.y };
}

// Start positions: fixed homes (4 5 6 +) or, with 1-2 fingers, evenly spread over the numpad
function startNumpadHomes(setup) {
  const homes = {};
  const { side, handlers, thumb } = setup;

  if (handlers.length > 0) {
    if (setup.fixed) {
      for (const finger of handlers) {
        homes[finger.id] = numpadKeyPosition(NUMPAD_HOME_KEYS[side][finger.id.slice(1)]);
      }
    } else {
      const xs = handlers.length === 1 ? [NUMPAD_CENTER_X] : [16.75, 18.25];
      handlers.forEach((finger, i) => { homes[finger.id] = { x: xs[i], y: NUMPAD_MIDDLE_ROW_Y }; });
    }
  }
  if (thumb) homes[thumb.id] = numpadKeyPosition(NUMPAD_ZERO);
  return homes;
}

// Floating numpad homes: average position of the numpad keys of every finger (weighted by frequency)
function averageNumpadHomes(mapping, setup, oldHomes) {
  const sums = {};
  for (const finger of setup.handlers) sums[finger.id] = { weight: 0, x: 0, y: 0 };

  for (const key of NUMPAD_KEYS) {
    const sum = sums[mapping[key.keyId]];
    if (!sum) continue;
    sum.weight += key.freq;
    sum.x += key.freq * key.x;
    sum.y += key.freq * key.y;
  }

  const homes = { ...oldHomes };
  for (const finger of setup.handlers) {
    const sum = sums[finger.id];
    if (sum.weight > 0) homes[finger.id] = { x: sum.x / sum.weight, y: sum.y / sum.weight };
  }

  // keep the natural order of the fingers (left to right)
  const positions = setup.handlers.map(f => homes[f.id]).sort((a, b) => a.x - b.x);
  setup.handlers.forEach((finger, i) => { homes[finger.id] = positions[i]; });
  return homes;
}

function assignNumpad(setup, homes, locked) {
  const mapping = {};
  const { handlers, thumb } = setup;
  const free = NUMPAD_KEYS.filter(key => !(key.keyId in locked));

  // only thumbs enabled: they press everything
  if (handlers.length === 0) {
    const owner = setup.thumbs ? (setup.thumbs.find(f => f.side === 'R') ?? setup.thumbs[0]) : null;
    for (const key of free) {
      mapping[key.keyId] = owner ? owner.id : null;
    }
    return mapping;
  }

  const agilitySum = handlers.reduce((sum, f) => sum + f.agility, 0);
  const capacity = {};
  const share = {};
  for (const finger of handlers) {
    capacity[finger.id] = finger.agility / agilitySum;
    share[finger.id] = 0;
  }
  const loadOf = key => key.freq / NUMPAD_TOTAL_FREQ;

  // fixed homes: the finger on the outer column (little right / index left) presses + and Enter
  const outerX = numpadKeyPosition('NumpadAdd').x;
  const outer = setup.fixed ? handlers.find(f => homes[f.id] && homes[f.id].x === outerX) : null;

  for (const key of NUMPAD_KEYS) {
    if (key.keyId in locked && locked[key.keyId] in share) share[locked[key.keyId]] += loadOf(key);
  }

  for (const key of [...free].sort((a, b) => b.freq - a.freq)) {
    if (thumb && key.keyId === NUMPAD_ZERO) {
      mapping[key.keyId] = thumb.id;
      continue;
    }
    if (outer && NUMPAD_OUTER_KEYS.includes(key.keyId)) {
      mapping[key.keyId] = outer.id;
      share[outer.id] += loadOf(key);
      continue;
    }

    let bestFinger = null;
    let bestCost = Infinity;
    for (const finger of handlers) {
      const before = share[finger.id];
      const after = before + loadOf(key);
      const cost = reachCost(key, finger, homes[finger.id], NUMPAD_TOTAL_FREQ)
        + loadCost(finger, after, capacity[finger.id])
        - loadCost(finger, before, capacity[finger.id]);
      if (cost < bestCost) {
        bestCost = cost;
        bestFinger = finger;
      }
    }
    mapping[key.keyId] = bestFinger.id;
    share[bestFinger.id] += loadOf(key);
  }
  return mapping;
}

// Suggests the numpad part: { mapping, homes, homeMode, hand }
function suggestNumpad(fingers, locked) {
  const setup = numpadSetup(fingers);
  // expose thumbs for the only-thumbs fallback
  setup.thumbs = fingers.filter(f => f.isThumb);
  let homes = startNumpadHomes(setup);
  let mapping = assignNumpad(setup, homes, locked);

  if (!setup.fixed && setup.handlers.length > 0) {
    for (let round = 0; round < 10; round++) {
      const newHomes = averageNumpadHomes(mapping, setup, homes);
      const newMapping = assignNumpad(setup, newHomes, locked);
      const unchanged = Object.keys(mapping).every(id => mapping[id] === newMapping[id]);
      homes = newHomes;
      mapping = newMapping;
      if (unchanged) break;
    }
    homes = averageNumpadHomes(mapping, setup, homes);
  }

  return {
    mapping,
    homes: roundHomes(homes),
    homeMode: setup.fixed ? 'fixed' : 'floating',
    hand: setup.side
  };
}

// ---------- Main functions ----------

// Suggests a layout for the given fingers. Main keyboard and numpad are suggested together.
function suggestLayout(enabledIds, locked = {}) {
  const fingers = FINGER_META.filter(f => enabledIds.includes(f.id));
  if (fingers.length === 0) throw new Error('At least one finger must be enabled');

  const fixed = useFixedHomes(fingers);
  const { valid, ignored } = cleanLocked(locked, enabledIds);

  let homes = startHomes(fingers);
  let mapping = assignKeys(fingers, homes, valid, fixed);

  if (!fixed) {
    for (let round = 0; round < 10; round++) {
      const newHomes = averageHomes(mapping, fingers, homes);
      const newMapping = assignKeys(fingers, newHomes, valid, fixed);
      const unchanged = Object.keys(mapping).every(id => mapping[id] === newMapping[id]);
      homes = newHomes;
      mapping = newMapping;
      if (unchanged) break;
    }
    homes = averageHomes(mapping, fingers, homes);
  }

  const numpad = suggestNumpad(fingers, valid);

  return {
    mapping: { ...mapping, ...numpad.mapping },
    homes: roundHomes(homes),
    homeMode: fixed ? 'fixed' : 'floating',
    numpadHomes: numpad.homes,
    numpadHomeMode: numpad.homeMode,
    numpadHand: numpad.hand,
    ignoredLocked: ignored
  };
}

// Home positions for a layout that is already saved
function homesFor(mapping, enabledIds) {
  const fingers = FINGER_META.filter(f => enabledIds.includes(f.id));
  const fixed = useFixedHomes(fingers);
  const start = startHomes(fingers);
  const homes = fixed ? start : averageHomes(mapping, fingers, start);

  const setup = numpadSetup(fingers);
  setup.thumbs = fingers.filter(f => f.isThumb);
  const numpadStart = startNumpadHomes(setup);
  const numpadHomes = (setup.fixed || setup.handlers.length === 0)
    ? numpadStart
    : averageNumpadHomes(mapping, setup, numpadStart);

  return {
    homes: roundHomes(homes),
    homeMode: fixed ? 'fixed' : 'floating',
    numpadHomes: roundHomes(numpadHomes),
    numpadHomeMode: setup.fixed ? 'fixed' : 'floating',
    numpadHand: setup.side
  };
}

module.exports = { suggestLayout, homesFor };
