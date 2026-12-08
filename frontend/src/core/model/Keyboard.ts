export type FingerId =
  | 'LLittle'
  | 'LRing'
  | 'LMiddle'
  | 'LIndex'
  | 'LThumb'
  | 'RThumb'
  | 'RIndex'
  | 'RMiddle'
  | 'RRing'
  | 'RLittle';

export interface KeyMappingEntry {
  fingerId: FingerId;
  source: 'suggested' | 'manual';
}

export interface KeyboardApiResponse {
  mapping: Record<string, KeyMappingEntry>;
  isComplete: boolean;
  homes: Partial<Record<string, FingerId>>;
  homeMode: string | null;
}

export interface KeyboardSuggestionResponse {
  mapping: Record<string, FingerId>;
  homes: Partial<Record<FingerId, string>>;
  homeMode: string;
}

export interface FingerStyle {
  id: FingerId;
  labelDe: string;
  side: 'L' | 'R';
  bgColor: string;
}

export const FINGER_STYLES: Record<FingerId, FingerStyle> = {
  LLittle: { id: 'LLittle', labelDe: 'Linker kleiner Finger', side: 'L', bgColor: '#6E73F5' },
  LRing:   { id: 'LRing',   labelDe: 'Linker Ringfinger',     side: 'L', bgColor: '#008ED6' },
  LMiddle: { id: 'LMiddle', labelDe: 'Linker Mittelfinger',   side: 'L', bgColor: '#0E9F96' },
  LIndex:  { id: 'LIndex',  labelDe: 'Linker Zeigefinger',    side: 'L', bgColor: '#E08600' },
  LThumb:  { id: 'LThumb',  labelDe: 'Linker Daumen',         side: 'L', bgColor: '#6B7A8F' },
  RThumb:  { id: 'RThumb',  labelDe: 'Rechter Daumen',        side: 'R', bgColor: '#6B7A8F' },
  RIndex:  { id: 'RIndex',  labelDe: 'Rechter Zeigefinger',   side: 'R', bgColor: '#EA580C' },
  RMiddle: { id: 'RMiddle', labelDe: 'Rechter Mittelfinger',  side: 'R', bgColor: '#18A558' },
  RRing:   { id: 'RRing',   labelDe: 'Rechter Ringfinger',    side: 'R', bgColor: '#2B6DF6' },
  RLittle: { id: 'RLittle', labelDe: 'Rechter kleiner Finger', side: 'R', bgColor: '#D63AF9' },
};

export function normalizeKeyboardMapping(
  raw: Record<string, FingerId | KeyMappingEntry>
): Record<string, FingerId> {
  const result: Record<string, FingerId> = {};
  for (const [keyId, val] of Object.entries(raw)) {
    result[keyId] = typeof val === 'string' ? val : val.fingerId;
  }
  return result;
}
