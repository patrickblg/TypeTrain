import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, of, switchMap } from 'rxjs';
import {
  FingerId,
  KeyboardApiResponse,
  KeyboardSuggestionResponse,
  normalizeKeyboardMapping,
} from '../model/Keyboard';

export interface StartAttemptResponse {
  newAttemptID: number;
  levelString: string;
  mode: 'snake' | 'text';
}

export interface ResolvedKeyboard {
  mapping: Record<string, FingerId>;
  homes: Partial<Record<FingerId, string>> | null;
}

@Injectable({
  providedIn: 'root',
})
export class LevelPlayService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api';

  startAttempt(levelID: number, userID: number): Observable<StartAttemptResponse> {
    return this.http.post<StartAttemptResponse>(`${this.apiUrl}/attempt`, {
      levelID,
      userID,
    });
  }

  addMistake(attemptID: number): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/mistake/${attemptID}`, {});
  }

  finishAttempt(attemptID: number): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/finished/${attemptID}`, {});
  }

  abortAttempt(attemptID: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/attempt/${attemptID}`);
  }

  // Încarcă tastatura salvată; dacă nu e completă, cere automat o sugestie din backend
  loadUserKeyboard(userId: number): Observable<ResolvedKeyboard> {
    return this.http.get<KeyboardApiResponse>(`${this.apiUrl}/keyboard/${userId}`).pipe(
      switchMap((res) => {
        if (res.isComplete) {
          return of({
            mapping: normalizeKeyboardMapping(res.mapping),
            homes: res.homes,
          });
        }
        return this.http
          .post<KeyboardSuggestionResponse>(`${this.apiUrl}/keyboard/${userId}/suggestion`, {})
          .pipe(
            map((suggestion) => ({
              mapping: normalizeKeyboardMapping(suggestion.mapping),
              homes: suggestion.homes,
            }))
          );
      })
    );
  }
}
