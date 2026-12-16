export type Side = 'over' | 'under';
export const MIN_TARGET = 3;
export const MAX_TARGET = 11;
export const MIN_BET = 1;
export const MAX_BET = 500;
export const START_BALANCE = 100000;
export const RTP = 0.96;
export const BET_STEPS = [1, 5, 10, 20, 50, 100, 250, 500];
export const QUICK_BETS = [10, 20, 50, 100];

/** Number of the 36 two-dice outcomes that win. Over = sum > target, Under = sum < target. */
export const ways = (side: Side, target: number): number => {
  let n = 0;
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++) {
      const s = a + b;
      if (side === 'over' ? s > target : s < target) n++;
    }
  return n;
};

export const multiplier = (side: Side, target: number): number => {
  const w = ways(side, target);
  return w ? Number(((RTP * 36) / w).toFixed(2)) : 0;
};

export const isWin = (side: Side, target: number, sum: number): boolean =>
  side === 'over' ? sum > target : sum < target;

export const fmt = (n: number): string => n.toLocaleString('en-US');
/** Kenyan shillings, e.g. KSh 1,200 (negative: -KSh 20). */
export const money = (n: number): string => `${n < 0 ? '-' : ''}KSh ${fmt(Math.abs(n))}`;

const toHex = (buf: ArrayBuffer): string =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Plain-JS SHA-256: crypto.subtle only exists on https/localhost, so phones on http://192.168.x.x need this. */
export function sha256Fallback(text: string): string {
  const K: number[] = [], h: number[] = [];
  for (let n = 2, i = 0; i < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (prime) { if (i < 8) h[i] = ((Math.sqrt(n) % 1) * 2 ** 32) | 0; K[i++] = ((Math.cbrt(n) % 1) * 2 ** 32) | 0; }
  }
  const bytes = new TextEncoder().encode(text), len = bytes.length, total = ((len + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(total); buf.set(bytes); buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor((len * 8) / 2 ** 32)); dv.setUint32(total - 4, (len * 8) >>> 0);
  const w = new Array<number>(64), rr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

export async function sha256(text: string): Promise<string> {
  if (!globalThis.crypto?.subtle) return sha256Fallback(text);
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

export const randomSeed = (): string =>
  toHex(crypto.getRandomValues(new Uint8Array(32)).buffer);

/** Provably fair: both dice are derived from sha256(seed:nonce) with rejection sampling (no modulo bias). */
export async function diceFromSeed(seed: string, nonce: number): Promise<[number, number]> {
  const hex = await sha256(`${seed}:${nonce}`);
  const out: number[] = [];
  for (let i = 0; i < hex.length && out.length < 2; i += 2) {
    const byte = parseInt(hex.slice(i, i + 2), 16);
    if (byte < 252) out.push((byte % 6) + 1);
  }
  while (out.length < 2) out.push(Math.floor(Math.random() * 6) + 1);
  return [out[0], out[1]];
}

export interface HistoryItem {
  id: number; round: number; time: string; dice: [number, number]; side: Side;
  target: number; bet: number; mult: number; win: number; seed: string; hash: string;
}
export interface AutoCfg { left: number; stopOnWin: boolean; decrease: number; increase: number; start: number }

/** Local save so a refresh keeps balance, bet settings and history. */
const SAVE_KEY = 'lucky-cup-save-v1';
export interface Saved { balance: number; bet: number; side: Side; target: number; sound: boolean; nonce: number; history: HistoryItem[] }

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
