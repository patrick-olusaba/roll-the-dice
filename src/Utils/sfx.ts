/** Tiny synthesized sound effects (Web Audio, no asset files). */
function tone(ctx: AudioContext, freq: number, at: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

const NOTES = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568]; // C5 E5 G5 C6 E6 G6

export const sfx = {
  /** Soft click for any button. */
  tick(ctx: AudioContext) { tone(ctx, 1200, 0, 0.04, 'triangle', 0.06, 700); },
  /** Rising arpeggio; longer and sparklier for a big win. */
  win(ctx: AudioContext, level: number) {
    const n = level > 1 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      tone(ctx, NOTES[i], i * 0.085, 0.45, 'triangle', 0.14);
      tone(ctx, NOTES[i] * 2, i * 0.085, 0.3, 'sine', 0.05);
    }
    if (level > 1) for (let i = 0; i < 6; i++) tone(ctx, 2000 + Math.random() * 2500, 0.5 + i * 0.07, 0.12, 'sine', 0.04);
  },
  /** Gentle falling tone for a loss. */
  lose(ctx: AudioContext) {
    tone(ctx, 330, 0, 0.28, 'sawtooth', 0.05, 220);
    tone(ctx, 247, 0.16, 0.4, 'sawtooth', 0.05, 150);
  },
};
