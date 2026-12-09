import {Component, computed, inject, OnInit, signal} from '@angular/core';
import {
  FINGER_STYLES,
  FingerId,
  FingerStyle,
  KeyMappingEntry,
  normalizeKeyboardMapping
} from '../../core/model/Keyboard';
import {SettingsService} from '../../core/service/settings-service';
import {UserService} from '../../core/service/user-service';
import {catchError, forkJoin, of, switchMap} from 'rxjs';
import {Keyboard} from '../../shared/keyboard/keyboard';
import {MatIcon} from '@angular/material/icon';

const LEFT_HAND_ORDER: FingerId[] = ['LLittle', 'LRing', 'LMiddle', 'LIndex', 'LThumb'];
const RIGHT_HAND_ORDER: FingerId[] = ['RLittle', 'RRing', 'RMiddle', 'RIndex', 'RThumb'];


@Component({
  selector: 'app-settings',
  imports: [
    Keyboard,
    MatIcon
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings implements OnInit {
  private readonly settingsService = inject(SettingsService);
  private readonly userService = inject(UserService);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);

  readonly textSize = signal(100);
  readonly isTimerOn = signal(false);

  readonly enabledFingers = signal<FingerId[]>([]);
  readonly selectedBrushFinger = signal<FingerId>('LIndex');
  readonly fullMapping = signal<Record<string, KeyMappingEntry>>({});
  readonly homes = signal<Record<string, string> | null>(null);
  readonly hasUnsavedKeyboard = signal(false);
  readonly isSavingKeyboard = signal(false);

  readonly leftHandFingers: FingerStyle[] = LEFT_HAND_ORDER.map((id) => FINGER_STYLES[id]);
  readonly rightHandFingers: FingerStyle[] = RIGHT_HAND_ORDER.map((id) => FINGER_STYLES[id]);

  readonly visualMapping = computed(() => normalizeKeyboardMapping(this.fullMapping()));

  readonly brushOptions = computed<FingerStyle[]>(() =>
    [...LEFT_HAND_ORDER, ...RIGHT_HAND_ORDER]
      .filter((id) => this.enabledFingers().includes(id))
      .map((id) => FINGER_STYLES[id])
  );

  private statusTimeout: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    const userId = this.userService.currentUserId();
    if (userId === null) {
      this.isLoading.set(false);
      this.errorMessage.set('Kein Benutzer angemeldet.');
      return;
    }

    forkJoin({
      textSize: this.settingsService.getTextSize(userId).pipe(catchError(() => of(100))),
      isTimer: this.settingsService.getIsTimer(userId).pipe(catchError(() => of(false))),
      fingers: this.settingsService.getFingers(userId),
      keyboard: this.settingsService.getKeyboard(userId),
    }).subscribe({
      next: ({ textSize, isTimer, fingers, keyboard }) => {
        this.textSize.set(textSize);
        this.isTimerOn.set(isTimer);
        this.enabledFingers.set(fingers);
        if (fingers.length > 0) {
          this.selectedBrushFinger.set(fingers[0]);
        }

        if (keyboard.isComplete) {
          this.fullMapping.set(keyboard.mapping);
          this.homes.set(keyboard.homes);
          this.isLoading.set(false);
        } else {
          this.loadSuggestionIntoState(userId, fingers, false);
        }
      },
      error: (err) => {
        console.error('Settings load error:', err);
        this.errorMessage.set('Einstellungen konnten nicht geladen werden.');
        this.isLoading.set(false);
      },
    });
  }

  onTextSizeInput(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.textSize.set(value);
  }

  onTextSizeCommit(event: Event): void {
    const userId = this.userService.currentUserId();
    if (userId === null) return;

    const value = Number((event.target as HTMLInputElement).value);
    this.textSize.set(value);
    this.settingsService.updateTextSize(userId, value).subscribe({
      next: () => this.showStatus('Schriftgröße gespeichert.'),
      error: (err) => console.error('TextSize update failed:', err),
    });
  }

  toggleTimer(): void {
    const userId = this.userService.currentUserId();
    if (userId === null) return;

    const nextVal = !this.isTimerOn();
    this.isTimerOn.set(nextVal);
    this.settingsService.toggleIsTimer(userId).subscribe({
      next: () => this.showStatus(`Timer ${nextVal ? 'aktiviert' : 'deaktiviert'}.`),
      error: (err) => {
        console.error('Timer toggle failed:', err);
        this.isTimerOn.set(!nextVal);
      },
    });
  }

  isFingerEnabled(fingerId: FingerId): boolean {
    return this.enabledFingers().includes(fingerId);
  }

  toggleFinger(fingerId: FingerId): void {
    const userId = this.userService.currentUserId();
    if (userId === null) return;

    const current = this.enabledFingers();
    const isCurrentlyOn = current.includes(fingerId);

    // Backend-ul cere minim 1 deget activ
    if (isCurrentlyOn && current.length <= 1) {
      this.showStatus('Mindestens ein Finger muss aktiviert bleiben.');
      return;
    }

    const updated = isCurrentlyOn
      ? current.filter((id) => id !== fingerId)
      : [...current, fingerId];

    this.enabledFingers.set(updated);

    if (!updated.includes(this.selectedBrushFinger())) {
      this.selectedBrushFinger.set(updated[0]);
    }

    this.settingsService
      .updateFingers(userId, updated)
      .pipe(
        switchMap(() =>
          this.settingsService.getSuggestion(userId, { fingers: updated, resetManual: false })
        )
      )
      .subscribe({
        next: (suggestion) => {
          this.applySuggestion(suggestion.mapping, suggestion.homes, false);
          this.hasUnsavedKeyboard.set(true);
          this.showStatus('Finger aktualisiert – bitte Tastaturbelegung speichern.');
        },
        error: (err) => console.error('Finger update failed:', err),
      });
  }

  selectBrushFinger(fingerId: FingerId): void {
    this.selectedBrushFinger.set(fingerId);
  }

  onKeyboardKeyClicked(keyId: string): void {
    const brush = this.selectedBrushFinger();
    if (!this.enabledFingers().includes(brush)) return;

    this.fullMapping.update((current) => ({
      ...current,
      [keyId]: { fingerId: brush, source: 'manual' },
    }));
    this.hasUnsavedKeyboard.set(true);
  }

  resetKeyboardSuggestion(): void {
    const userId = this.userService.currentUserId();
    if (userId === null) return;

    this.settingsService
      .getSuggestion(userId, { fingers: this.enabledFingers(), resetManual: true })
      .subscribe({
        next: (suggestion) => {
          this.applySuggestion(suggestion.mapping, suggestion.homes, true);
          this.saveKeyboard();
          this.showStatus('Vorschlag neu berechnet.');
        },
        error: (err) => console.error('Suggestion reset failed:', err),
      });
  }

  saveKeyboard(): void {
    const userId = this.userService.currentUserId();
    if (userId === null) return;

    this.isSavingKeyboard.set(true);
    this.settingsService.saveKeyboard(userId, this.fullMapping()).subscribe({
      next: () => {
        this.isSavingKeyboard.set(false);
        this.hasUnsavedKeyboard.set(false);
        this.showStatus('Tastaturbelegung erfolgreich gespeichert.');
      },
      error: (err) => {
        console.error('Keyboard save failed:', err);
        this.isSavingKeyboard.set(false);
        this.showStatus('Fehler beim Speichern der Tastaturbelegung.');
      },
    });
  }

  private loadSuggestionIntoState(
    userId: number,
    fingers: FingerId[],
    resetManual: boolean
  ): void {
    this.settingsService.getSuggestion(userId, { fingers, resetManual }).subscribe({
      next: (suggestion) => {
        this.applySuggestion(suggestion.mapping, suggestion.homes, resetManual);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Initial suggestion failed:', err);
        this.isLoading.set(false);
      },
    });
  }

  private applySuggestion(
    suggestedMap: Record<string, FingerId>,
    homes: Record<string, string>,
    resetManual: boolean
  ): void {
    const prev = this.fullMapping();
    const enabled = this.enabledFingers();
    const next: Record<string, KeyMappingEntry> = {};

    for (const [keyId, fingerId] of Object.entries(suggestedMap)) {
      const keepManual =
        !resetManual &&
        prev[keyId]?.source === 'manual' &&
        enabled.includes(prev[keyId].fingerId);

      next[keyId] = keepManual
        ? prev[keyId]
        : { fingerId, source: 'suggested' };
    }

    this.fullMapping.set(next);
    this.homes.set(homes);
  }

  private showStatus(msg: string): void {
    this.statusMessage.set(msg);
    if (this.statusTimeout) clearTimeout(this.statusTimeout);
    this.statusTimeout = setTimeout(() => this.statusMessage.set(null), 3000);
  }


}
