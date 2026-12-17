import { MAX_BET, MAX_TARGET, MIN_BET, MIN_TARGET } from './game';
import type { HistoryItem, Saved } from './type';

/** Local save so a refresh keeps balance, bet settings and history. */
const SAVE_KEY = 'lucky-cup-save-v1';
export function loadSave(): Partial<Saved> {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return {};
    const out: Partial<Saved> = {};
    const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined);
    out.balance = num(raw.balance, 0, 1e12);
    out.bet = num(raw.bet, MIN_BET, MAX_BET);
    out.target = num(raw.target, MIN_TARGET, MAX_TARGET);
    out.nonce = num(raw.nonce, 0, 1e9);
    if (raw.side === 'over' || raw.side === 'under') out.side = raw.side;
    if (typeof raw.sound === 'boolean') out.sound = raw.sound;
    if (Array.isArray(raw.history)) out.history = raw.history.filter((h: HistoryItem) => h && Array.isArray(h.dice) && typeof h.win === 'number').slice(0, 100);
    return out;
  } catch { return {}; }
}
export const writeSave = (s: Saved): void => {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, history: s.history.slice(0, 100) })); } catch { /* storage unavailable */ }
};
export const clearSave = (): void => { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } };
