import { useCallback, useRef, useState } from 'react';
import { sfx } from '../Utils/sfx';

/** All game sound: one shared AudioContext, an on/off switch, and effects that can never break the game. */
export function useSound(initial: boolean, volume = 1) {
  const [sound, setSound] = useState(initial);
  const audio = useRef<{ real: AudioContext; out: AudioContext; master: GainNode } | null>(null);
  const on = useRef(sound), vol = useRef(volume);
  on.current = sound; vol.current = volume;

  const play = useCallback((fn: (ctx: AudioContext) => void) => {
    if (!on.current) return;
    try {
      if (!audio.current) {
        // Every effect writes to ctx.destination; the proxy points that at a master volume node.
        const real = new AudioContext(), master = real.createGain();
        master.connect(real.destination);
        const out = new Proxy(real, {
          get: (t, p) => { if (p === 'destination') return master; const v = Reflect.get(t, p, t); return typeof v === 'function' ? v.bind(t) : v; },
        });
        audio.current = { real, out, master };
      }
      const { real, out, master } = audio.current;
      master.gain.value = vol.current;
      if (real.state === 'suspended') void real.resume();
      fn(out);
    } catch { /* sound is optional */ }
  }, []);

  const tick = useCallback(() => play((c) => sfx.tick(c)), [play]);
  const win = useCallback((level: number) => play((c) => sfx.win(c, level)), [play]);
  const lose = useCallback(() => play((c) => sfx.lose(c)), [play]);

  /** Cup rattle when a roll starts. */
  const rattle = useCallback(() => play((ctx) => {
    const len = ctx.sampleRate * 0.75;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * (i % 2200 < 300 ? 1 : 0.15);
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    gain.gain.value = 0.25;
    src.buffer = buf; src.connect(gain).connect(ctx.destination); src.start();
  }), [play]);

  /** Dice hitting the table; k = impact strength. */
  const clack = useCallback((k: number) => play((ctx) => {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.setValueAtTime(190, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.35 * k, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(g).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.15);
    const len = Math.floor(ctx.sampleRate * 0.04), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const n = ctx.createBufferSource(), ng = ctx.createGain();
    ng.gain.value = 0.3 * k; n.buffer = buf; n.connect(ng).connect(ctx.destination); n.start();
  }), [play]);

  return { sound, setSound, tick, win, lose, rattle, clack };
}
