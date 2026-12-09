import {Component, computed, DestroyRef, inject, OnDestroy, OnInit, signal} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {LevelPlayService} from '../../core/service/level-play-service';
import {UserService} from '../../core/service/user-service';
import {FingerId} from '../../core/model/Keyboard';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {catchError, forkJoin, of} from 'rxjs';
import {resolveCharTarget} from '../../core/data/de-qwertz-layout';
import {Keyboard} from '../../shared/keyboard/keyboard';
import {MatIcon} from '@angular/material/icon';


const SPOKEN_CHAR_DE: Record<string, string> = {
  ' ': 'Leertaste',
  '.': 'Punkt',
  ',': 'Komma',
  '!': 'Ausrufezeichen',
  '?': 'Fragezeichen',
  ':': 'Doppelpunkt',
  ';': 'Semikolon',
  '-': 'Bindestrich',
  '_': 'Unterstrich',
  '+': 'Plus',
  '*': 'Stern',
  '/': 'Schrägstrich',
  '=': 'Gleich',
  '(': 'Klammer auf',
  ')': 'Klammer zu',
  '#': 'Raute',
  '&': 'Und',
  '"': 'Anführungszeichen',
  "'": 'Apostroph',
  'ß': 'Eszett',
};

const IGNORED_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'AltGraph',
  'Meta',
  'CapsLock',
  'Tab',
  'Escape',
  'Dead',
  'Backspace',
  'Enter',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
]);


@Component({
  selector: 'app-level-play',
  imports: [
    Keyboard,
    MatIcon
  ],
  templateUrl: './level-play.html',
  styleUrl: './level-play.css',
  host: {'(window:keydown)': 'onKeyDown($event)'},
})
export class LevelPlay implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly levelPlayService = inject(LevelPlayService);
  private readonly userService = inject(UserService);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly levelId = signal(0);
  readonly attemptId = signal<number | null>(null);
  readonly mode = signal<'snake' | 'text'>('snake');
  readonly levelString = signal('');

  readonly keyboardMapping = signal<Record<string, FingerId>>({});
  readonly keyboardHomes = signal<Record<string,string> | null>(null);

  readonly textSize = signal(100);
  readonly isAudioOn = signal(true);
  readonly showTimer = signal(false);

  readonly currentIndex = signal(0);
  readonly mistakes = signal(0);
  readonly errorKeyId = signal<string | null>(null);
  readonly hasErrorFlash = signal(false);
  readonly elapsedSeconds = signal(0);
  readonly isFinished = signal(false);
  private isAborted = false;

  readonly starSlots = [1, 2, 3];

  private errorTimeout: ReturnType<typeof setTimeout> | null = null;
  private timerInterval: ReturnType<typeof setInterval> | null = null;

  readonly activeChar = computed<string | null>(() => {
    if (this.isFinished()) return null;
    const text = this.levelString();
    const idx = this.currentIndex();
    return idx < text.length ? text[idx] : null;
  });

  readonly typedText = computed(() => this.levelString().slice(0, this.currentIndex()));
  readonly remainingText = computed(() => this.levelString().slice(this.currentIndex() + 1));

  readonly snakeLeft = computed<string[]>(() => {
    const text = this.levelString();
    const idx = this.currentIndex();
    const slots: string[] = [];
    for (let offset = 4; offset >= 1; offset--) {
      const pos = idx - offset;
      slots.push(pos >= 0 ? text[pos] : '');
    }
    return slots;
  });

  readonly snakeRight = computed<string[]>(() => {
    const text = this.levelString();
    const idx = this.currentIndex();
    const slots: string[] = [];
    for (let offset = 1; offset <= 9; offset++) {
      const pos = idx + offset;
      slots.push(pos < text.length ? text[pos] : '');
    }
    return slots;
  });

  readonly accuracyPercent = computed(() => {
    const total = this.levelString().length;
    if (total === 0) return 0;
    return Math.round(Math.max(0, (100 / total) * (total - this.mistakes())));
  });

  readonly earnedStars = computed(() => {
    const pct = this.accuracyPercent();
    if (pct >= 90) return 3;
    if (pct >= 80) return 2;
    if (pct >= 70) return 1;
    return 0;
  });

  readonly isPassed = computed(() => this.accuracyPercent() >= 70);

  readonly formattedTimer = computed(() => {
    const total = this.elapsedSeconds();
    const mins = Math.floor(total / 60);
    const secs = String(total % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  });

  ngOnInit(): void {
    // Reacționează inclusiv când treci direct de la /level/1 la /level/2 ("Nächstes Level")
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = Number(params.get('id'));
      if (!Number.isInteger(id) || id < 1) {
        this.errorMessage.set('Ungültige Level-ID.');
        this.isLoading.set(false);
        return;
      }
      this.cleanupActiveAttemptIfNeeded();
      this.startSession(id);
    });
  }

  ngOnDestroy(): void {
    this.stopTimer();
    this.clearErrorFlash();
    this.stopSpeech();
    this.cleanupActiveAttemptIfNeeded();
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.isLoading() || this.isFinished() || this.errorMessage()) return;
    if (IGNORED_KEYS.has(event.key)) return;

    // Ignoră scurtăturile de browser (Ctrl+R, Cmd+C etc.), dar permite AltGr pe Windows
    const isAltGraph = event.getModifierState('AltGraph');
    if ((event.ctrlKey || event.metaKey) && !isAltGraph) return;

    // Oprește scroll-ul pe Space și Quick Find pe ' sau /
    if (event.key === ' ' || event.key === "'" || event.key === '/') {
      event.preventDefault();
    }

    const expected = this.activeChar();
    if (expected === null) return;

    if (event.key === expected) {
      this.handleCorrectKey();
    } else {
      this.handleWrongKey(event);
    }
  }

  toggleAudio(): void {
    const userId = this.userService.currentUserId();
    const nextValue = !this.isAudioOn();
    this.isAudioOn.set(nextValue);

    if (nextValue) {
      this.speakChar(this.activeChar());
    } else {
      this.stopSpeech();
    }

    if (userId !== null) {
      this.levelPlayService.setIsAudio(userId, nextValue).subscribe({
        error: (err) => console.error('Failed to persist audio setting:', err),
      });
    }
  }

  abortLevel(): void {
    this.isAborted = true;
    this.stopTimer();
    this.stopSpeech();

    const id = this.attemptId();
    if (id !== null && !this.isFinished()) {
      this.attemptId.set(null);
      this.levelPlayService.abortAttempt(id).subscribe({
        next: () => this.router.navigate(['/levels']),
        error: () => this.router.navigate(['/levels']),
      });
    } else {
      this.router.navigate(['/levels']);
    }
  }

  restartLevel(): void {
    this.startSession(this.levelId());
  }

  goToNextLevel(): void {
    this.router.navigate(['/level', this.levelId() + 1]);
  }

  goToOverview(): void {
    this.router.navigate(['/levels']);
  }

  formatSnakeChar(ch: string): string {
    return ch === ' ' ? '␣' : ch;
  }

  private startSession(levelId: number): void {
    const userId = this.userService.currentUserId();
    if (userId === null) {
      this.errorMessage.set('Kein Benutzer angemeldet.');
      this.isLoading.set(false);
      return;
    }

    this.stopTimer();
    this.clearErrorFlash();
    this.stopSpeech();

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.levelId.set(levelId);
    this.attemptId.set(null);
    this.currentIndex.set(0);
    this.mistakes.set(0);
    this.elapsedSeconds.set(0);
    this.isFinished.set(false);
    this.isAborted = false;

    forkJoin({
      attempt: this.levelPlayService.startAttempt(levelId, userId),
      keyboard: this.levelPlayService.loadUserKeyboard(userId),
      textSize: this.levelPlayService.getTextSize(userId).pipe(catchError(() => of(100))),
      isAudio: this.levelPlayService.getIsAudio(userId).pipe(catchError(() => of(true))),
      isTimer: this.levelPlayService.getIsTimer(userId).pipe(catchError(() => of(false))),
    }).subscribe({
      next: ({ attempt, keyboard, textSize, isAudio, isTimer }) => {
        this.attemptId.set(attempt.newAttemptID);
        this.levelString.set(attempt.levelString ?? '');
        this.mode.set(attempt.mode === 'text' ? 'text' : 'snake');
        this.keyboardMapping.set(keyboard.mapping);
        this.keyboardHomes.set(keyboard.homes);
        this.textSize.set(textSize);
        this.isAudioOn.set(isAudio);
        this.showTimer.set(isTimer);
        this.isLoading.set(false);

        this.startTimer();
        if (isAudio) {
          this.speakChar(this.activeChar());
        }
      },
      error: (err) => {
        console.error('Level start error:', err);
        this.errorMessage.set('Die Lektion konnte nicht gestartet werden.');
        this.isLoading.set(false);
      },
    });
  }

  private handleCorrectKey(): void {
    this.clearErrorFlash();
    const nextIndex = this.currentIndex() + 1;
    this.currentIndex.set(nextIndex);

    if (nextIndex >= this.levelString().length) {
      this.completeAttempt();
      return;
    }

    if (this.isAudioOn()) {
      this.speakChar(this.activeChar());
    }
  }

  private handleWrongKey(event: KeyboardEvent): void {
    this.mistakes.update((m) => m + 1);

    // Mapează tasta apăsată după caracterul german (evită inversarea Y/Z din event.code)
    const pressedKeyId = resolveCharTarget(event.key)?.keyId ?? event.code;
    this.errorKeyId.set(pressedKeyId);
    this.hasErrorFlash.set(true);

    if (this.errorTimeout) clearTimeout(this.errorTimeout);
    this.errorTimeout = setTimeout(() => {
      this.errorKeyId.set(null);
      this.hasErrorFlash.set(false);
    }, 350);

    const id = this.attemptId();
    if (id !== null) {
      this.levelPlayService.addMistake(id).subscribe({
        error: (err) => console.error('Mistake patch failed:', err),
      });
    }
  }

  private completeAttempt(): void {
    this.stopTimer();
    this.stopSpeech();
    this.isFinished.set(true);

    const id = this.attemptId();
    if (id !== null) {
      this.levelPlayService.finishAttempt(id).subscribe({
        error: (err) => console.error('Finish attempt failed:', err),
      });
    }
  }

  private cleanupActiveAttemptIfNeeded(): void {
    const id = this.attemptId();
    if (id !== null && !this.isFinished() && !this.isAborted) {
      this.attemptId.set(null);
      this.levelPlayService.abortAttempt(id).subscribe({
        error: () => {},
      });
    }
  }

  private startTimer(): void {
    this.stopTimer();
    this.timerInterval = setInterval(() => {
      this.elapsedSeconds.update((s) => s + 1);
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private clearErrorFlash(): void {
    if (this.errorTimeout) {
      clearTimeout(this.errorTimeout);
      this.errorTimeout = null;
    }
    this.errorKeyId.set(null);
    this.hasErrorFlash.set(false);
  }

  private speakChar(char: string | null): void {
    if (!char || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const spokenText = this.getSpokenText(char);
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = 'de-DE';
    utterance.rate = 1.05;
    window.speechSynthesis.speak(utterance);
  }

  private getSpokenText(char: string): string {
    if (SPOKEN_CHAR_DE[char]) return SPOKEN_CHAR_DE[char];
    if (char.length === 1 && char === char.toUpperCase() && char !== char.toLowerCase()) {
      return `großes ${char.toLowerCase()}`;
    }
    return char;
  }

  private stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

}
