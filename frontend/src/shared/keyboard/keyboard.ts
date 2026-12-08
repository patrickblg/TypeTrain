import {Component, computed, input, output} from '@angular/core';
import {FINGER_STYLES, FingerId} from '../../core/model/Keyboard';
import {MAIN_KEYBOARD_ROWS, NUMPAD_KEYS, resolveCharTarget} from '../../core/data/de-qwertz-layout';


const NEUTRAL_MODIFIERS = new Set(['AltLeft',
  'AltRight',
  'MetaRight',
  'ContextMenu',
  'ControlRight',]);
@Component({
  selector: 'app-keyboard',
  imports: [],
  templateUrl: './keyboard.html',
  styleUrl: './keyboard.css',
})
export class Keyboard {
  readonly mapping = input<Record<string, FingerId>>({});
  readonly homes =input<Partial<Record<FingerId, string>> | null>(null);
  readonly activeChar = input<string | null>(null);
  readonly errorKeyId = input<string | null>(null);
  readonly showHintBanner = input<boolean>(true);
  readonly interactive = input<boolean>(false);
  readonly keyClicked = output<string>();
  readonly mainRows = MAIN_KEYBOARD_ROWS;
  readonly numpadKeys = NUMPAD_KEYS;

  readonly target = computed(()=> resolveCharTarget(this.activeChar()));

  readonly targetFinger = computed(()=>{
    const t = this.target();
    if(!t) return null;
    const fingerId = this.mapping()[t.keyId];
    return fingerId ? FINGER_STYLES[fingerId] : null;

  });
  readonly requiredShiftKeyId = computed<string | null>(() => {
    const t = this.target();
    if (!t?.needsShift) return null;

    const finger = this.targetFinger();
    if (finger?.side === 'L') return 'ShiftRight';
    return 'ShiftLeft';
  });
  readonly homeKeySet = computed<Set<string>>(() => {
    const h = this.homes();
    if (!h) return new Set(['KeyF', 'KeyJ']);

    const keys = new Set<string>();
    if (h.LIndex) keys.add(h.LIndex);
    if (h.RIndex) keys.add(h.RIndex);
    return keys.size > 0 ? keys : new Set(['KeyF', 'KeyJ']);
  });
  getKeyBgColor(keyId: string): string {
    if (this.errorKeyId() === keyId) {
      return '#DC2626';
    }
    if (NEUTRAL_MODIFIERS.has(keyId)) {
      return '#E5E8F5';
    }
    const fingerId = this.mapping()[keyId];
    if (fingerId && FINGER_STYLES[fingerId]) {
      return FINGER_STYLES[fingerId].bgColor;
    }
    return '#E5E8F5';
  }
  isKeyActive(keyId: string): boolean {
    return this.target()?.keyId === keyId || this.requiredShiftKeyId() === keyId;
  }

  isHomeKey(keyId: string): boolean {
    return this.homeKeySet().has(keyId);
  }

  onKeyClick(keyId: string): void {
    if (this.interactive()) {
      this.keyClicked.emit(keyId);
    }
  }
}
