/** Provably fair dice: SHA-256 hashing, seeds and the dice derived from them. */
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
