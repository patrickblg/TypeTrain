export interface VisualKey {
  keyId: string;
  label: string;
  shiftLabel?: string;
  span: number;
  isEnterTop?: boolean;
}

export interface NumpadKey {
  keyId: string;
  label: string;
  colSpan?: number;
  rowSpan?: number;
  bgColor: string;
}

export interface CharTarget {
  keyId: string;
  needsShift: boolean;
  displayLabel: string;
}

export const MAIN_KEYBOARD_ROWS: VisualKey[][] = [
  // Row 0 (total = 60)
  [
    { keyId: 'Backquote', label: '^', shiftLabel: '°', span: 4 },
    { keyId: 'Digit1', label: '1', shiftLabel: '!', span: 4 },
    { keyId: 'Digit2', label: '2', shiftLabel: '"', span: 4 },
    { keyId: 'Digit3', label: '3', shiftLabel: '§', span: 4 },
    { keyId: 'Digit4', label: '4', shiftLabel: '$', span: 4 },
    { keyId: 'Digit5', label: '5', shiftLabel: '%', span: 4 },
    { keyId: 'Digit6', label: '6', shiftLabel: '&', span: 4 },
    { keyId: 'Digit7', label: '7', shiftLabel: '/', span: 4 },
    { keyId: 'Digit8', label: '8', shiftLabel: '(', span: 4 },
    { keyId: 'Digit9', label: '9', shiftLabel: ')', span: 4 },
    { keyId: 'Digit0', label: '0', shiftLabel: '=', span: 4 },
    { keyId: 'Keyß', label: 'ß', shiftLabel: '?', span: 4 },
    { keyId: 'Quote', label: '´', shiftLabel: '`', span: 4 },
    { keyId: 'Backspace', label: '⌫', span: 8 },
  ],
  // Row 1 (total = 60)
  [
    { keyId: 'Tab', label: 'Tab', span: 6 },
    { keyId: 'KeyQ', label: 'Q', span: 4 },
    { keyId: 'KeyW', label: 'W', span: 4 },
    { keyId: 'KeyE', label: 'E', span: 4 },
    { keyId: 'KeyR', label: 'R', span: 4 },
    { keyId: 'KeyT', label: 'T', span: 4 },
    { keyId: 'KeyZ', label: 'Z', span: 4 },
    { keyId: 'KeyU', label: 'U', span: 4 },
    { keyId: 'KeyI', label: 'I', span: 4 },
    { keyId: 'KeyO', label: 'O', span: 4 },
    { keyId: 'KeyP', label: 'P', span: 4 },
    { keyId: 'KeyÜ', label: 'Ü', span: 4 },
    { keyId: 'Plus', label: '+', shiftLabel: '*', span: 4 },
    { keyId: 'Enter', label: '', span: 6, isEnterTop: true },
  ],
  // Row 2 (total = 60)
  [
    { keyId: 'CapsLock', label: 'Fest', span: 7 },
    { keyId: 'KeyA', label: 'A', span: 4 },
    { keyId: 'KeyS', label: 'S', span: 4 },
    { keyId: 'KeyD', label: 'D', span: 4 },
    { keyId: 'KeyF', label: 'F', span: 4 },
    { keyId: 'KeyG', label: 'G', span: 4 },
    { keyId: 'KeyH', label: 'H', span: 4 },
    { keyId: 'KeyJ', label: 'J', span: 4 },
    { keyId: 'KeyK', label: 'K', span: 4 },
    { keyId: 'KeyL', label: 'L', span: 4 },
    { keyId: 'KeyÖ', label: 'Ö', span: 4 },
    { keyId: 'KeyÄ', label: 'Ä', span: 4 },
    { keyId: 'Key#', label: '#', shiftLabel: "'", span: 4 },
    { keyId: 'Enter', label: '↵', span: 5 },
  ],
  // Row 3 (total = 60)
  [
    { keyId: 'ShiftLeft', label: 'Shift', span: 5 },
    { keyId: 'IntlBackslash', label: '<', shiftLabel: '>', span: 4 },
    { keyId: 'KeyY', label: 'Y', span: 4 },
    { keyId: 'KeyX', label: 'X', span: 4 },
    { keyId: 'KeyC', label: 'C', span: 4 },
    { keyId: 'KeyV', label: 'V', span: 4 },
    { keyId: 'KeyB', label: 'B', span: 4 },
    { keyId: 'KeyN', label: 'N', span: 4 },
    { keyId: 'KeyM', label: 'M', span: 4 },
    { keyId: 'Comma', label: ',', shiftLabel: ';', span: 4 },
    { keyId: 'Period', label: '.', shiftLabel: ':', span: 4 },
    { keyId: 'Slash', label: '-', shiftLabel: '_', span: 4 },
    { keyId: 'ShiftRight', label: 'Shift', span: 11 },
  ],
  // Row 4 (total = 60)
  [
    { keyId: 'ControlLeft', label: 'Strg', span: 5 },
    { keyId: 'Fn', label: 'Fn', span: 5 },
    { keyId: 'MetaLeft', label: 'Win', span: 5 },
    { keyId: 'AltLeft', label: 'Alt', span: 5 },
    { keyId: 'Space', label: 'Leertaste', span: 20 },
    { keyId: 'AltRight', label: 'Alt Gr', span: 5 },
    { keyId: 'MetaRight', label: 'Win', span: 5 },
    { keyId: 'ContextMenu', label: 'Menü', span: 5 },
    { keyId: 'ControlRight', label: 'Strg', span: 5 },
  ],
];
export const NUMPAD_KEYS: NumpadKey[] = [
  { keyId: 'NumLock',        label: 'Num',   bgColor: '#ECEBF5' },
  { keyId: 'NumpadDivide',   label: '÷',     bgColor: '#ECEBF5' },
  { keyId: 'NumpadMultiply', label: '×',     bgColor: '#ECEBF5' },
  { keyId: 'NumpadSubtract', label: '-',     bgColor: '#ECEBF5' },

  { keyId: 'Numpad7',   label: '7',     bgColor: '#E08600' },
  { keyId: 'Numpad8',   label: '8',     bgColor: '#18A558' },
  { keyId: 'Numpad9',   label: '9',     bgColor: '#008ED6' },
  { keyId: 'NumpadAdd', label: '+',     rowSpan: 2, bgColor: '#ECEBF5' },

  { keyId: 'Numpad4', label: '4', bgColor: '#E08600' },
  { keyId: 'Numpad5', label: '5', bgColor: '#18A558' },
  { keyId: 'Numpad6', label: '6', bgColor: '#008ED6' },

  { keyId: 'Numpad1',     label: '1',     bgColor: '#E08600' },
  { keyId: 'Numpad2',     label: '2',     bgColor: '#18A558' },
  { keyId: 'Numpad3',     label: '3',     bgColor: '#008ED6' },
  { keyId: 'NumpadEnter', label: 'Enter', rowSpan: 2, bgColor: '#ECEBF5' },

  { keyId: 'Numpad0',       label: '0', colSpan: 2, bgColor: '#E5EAF5' },
  { keyId: 'NumpadDecimal', label: ',', bgColor: '#008ED6' },
];

const CHAR_TO_TARGET = new Map<string, CharTarget>();

for (const row of MAIN_KEYBOARD_ROWS) {
  for (const key of row) {
    if (key.isEnterTop) continue;

    if (key.keyId === 'Space') {
      CHAR_TO_TARGET.set(' ', { keyId: 'Space', needsShift: false, displayLabel: 'Leertaste' });
      continue;
    }

    if (key.label.length === 1) {
      const lower = key.label.toLowerCase();
      const upper = key.label.toUpperCase();

      // Litere (inclusiv ä, ö, ü) — excepție ß care nu are majusculă cu Shift pe DE-QWERTZ
      if (lower !== upper && key.keyId !== 'Keyß') {
        CHAR_TO_TARGET.set(lower, { keyId: key.keyId, needsShift: false, displayLabel: lower });
        CHAR_TO_TARGET.set(upper, { keyId: key.keyId, needsShift: true, displayLabel: upper });
      } else {
        CHAR_TO_TARGET.set(key.label, { keyId: key.keyId, needsShift: false, displayLabel: key.label });
      }
    }

    if (key.shiftLabel && key.shiftLabel.length === 1) {
      CHAR_TO_TARGET.set(key.shiftLabel, {
        keyId: key.keyId,
        needsShift: true,
        displayLabel: key.shiftLabel,
      });
    }
  }
}

// Caz special pentru caractere accent/Unicode care apar în nivelul 19 ("Café")
CHAR_TO_TARGET.set('é', { keyId: 'KeyE', needsShift: false, displayLabel: 'é' });

export function resolveCharTarget(char: string | null | undefined): CharTarget | null {
  if (!char) return null;
  return CHAR_TO_TARGET.get(char) ?? null;
}
