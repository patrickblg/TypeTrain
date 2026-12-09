import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {map, Observable} from 'rxjs';
import {FingerId, KeyboardApiResponse, KeyboardSuggestionResponse, KeyMappingEntry} from '../model/Keyboard';

@Injectable({
  providedIn: 'root',
})
export class SettingsService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api';

  getTextSize(userId: number): Observable<number> {
    return this.http
      .get<{ textSize: { textSize: number }[] | number }>(`${this.apiUrl}/textSize/${userId}`)
      .pipe(
        map((res) =>
          Array.isArray(res.textSize)
            ? (res.textSize[0]?.textSize ?? 100)
            : (res.textSize ?? 100)
        )
      );
  }

  updateTextSize(userId: number, textSize: number): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/textSize/${userId}`, {textSize});
  }

  getIsTimer(userId: number): Observable<boolean> {
    return this.http
      .get<{ isTimer: number }>(`${this.apiUrl}/isTimer/${userId}`)
      .pipe(map((res) => res.isTimer === 1));
  }

  toggleIsTimer(userId: number): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/isTimer/${userId}`, {});
  }

  getFingers(userId: number): Observable<FingerId[]> {
    return this.http
      .get<{ fingers: FingerId[]; enabledIds: FingerId[] }>(`${this.apiUrl}/finger/${userId}`)
      .pipe(map((res) => res.enabledIds ?? res.fingers ?? []));
  }

  updateFingers(
    userId: number,
    fingers: FingerId[]
  ): Observable<{ enabledIds: FingerId[]; needsNewSuggestion: boolean }> {
    return this.http.put<{ enabledIds: FingerId[]; needsNewSuggestion: boolean }>(
      `${this.apiUrl}/finger/${userId}`,
      {fingers}
    );
  }

  getKeyboard(userId: number): Observable<KeyboardApiResponse> {
    return this.http.get<KeyboardApiResponse>(`${this.apiUrl}/keyboard/${userId}`);
  }

  getSuggestion(
    userId: number,
    options: { fingers?: FingerId[]; resetManual?: boolean } = {}
  ): Observable<KeyboardSuggestionResponse> {
    return this.http.post<KeyboardSuggestionResponse>(
      `${this.apiUrl}/keyboard/${userId}/suggestion`,
      options
    );
  }

  saveKeyboard(
    userId: number,
    mapping: Record<string, KeyMappingEntry>
  ): Observable<{ saved: number }> {
    return this.http.put<{ saved: number }>(`${this.apiUrl}/keyboard/${userId}`, {mapping});
  }

}
