import { useCallback, useEffect, useRef, useState } from 'react';
import Logo from './Logo';
import { sfx } from './sfx';
import Stage, { DieThrow } from './Stage';
import { AutoDialog, GuideDialog, HelpDialog, HistoryDialog } from './Dialogs';
import {
  AutoCfg, BET_STEPS, QUICK_BETS, HistoryItem, MAX_BET, MAX_TARGET, MIN_BET, MIN_TARGET, START_BALANCE, Side,
  clearSave, diceFromSeed, fmt, isWin, loadSave, money, multiplier, randomSeed, sha256, ways, writeSave,
} from './game';

const saved = loadSave();
const GUIDE_KEY = 'lucky-cup-guide-v1';
const guideSeen = (() => { try { return !!localStorage.getItem(GUIDE_KEY); } catch { return true; } })();

const ROLL_MS = 2600;
const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** One coloured result: blue = loss, gold = win, pink = big win (x5 or more). */
const Chip = ({ h }: { h: HistoryItem }) => (
  <span className={h.win <= 0 ? 'res' : h.mult >= 5 ? 'res big' : 'res win'} title={`Round ${h.round}: ${h.dice[0]} + ${h.dice[1]}`}>
    <b>{h.dice[0] + h.dice[1]}</b>{h.win > 0 && <small>x{h.mult}</small>}
  </span>
);

/** Small stroke icons for the stepper buttons. */
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const UP = 'M6 15l6-6 6 6', DOWN = 'M6 9l6 6 6-6', PLUS = 'M12 5v14M5 12h14', MINUS = 'M5 12h14';

export default function App() {
  const [balance, setBalance] = useState(saved.balance ?? START_BALANCE);
  const [bet, setBet] = useState(saved.bet ?? 1);
  const [side, setSide] = useState<Side>(saved.side ?? 'over');
  const [target, setTarget] = useState(saved.target ?? 3);
  const [seed, setSeed] = useState(randomSeed);
  const [hash, setHash] = useState('');
  const [nonce, setNonce] = useState(saved.nonce ?? 0);
  const [rolling, setRolling] = useState(false);
  const [rollKey, setRollKey] = useState(0);
  const [throws, setThrows] = useState<DieThrow[] | null>(null);
  const [winText, setWinText] = useState<string | null>(null);
  const [winLevel, setWinLevel] = useState(0); // 0 none, 1 win, 2 big win
  const [result, setResult] = useState<[number, number] | null>(null);
  const [auto, setAuto] = useState<AutoCfg | null>(null);
  const [sound, setSound] = useState(saved.sound ?? true);
  const [dialog, setDialog] = useState<'history' | 'help' | 'auto' | 'guide' | null>(guideSeen ? null : 'guide');
  const [showAll, setShowAll] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>(saved.history ?? []);
  const [time, setTime] = useState(clock);
  const audio = useRef<AudioContext | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const balRef = useRef(balance);
  balRef.current = balance;

  const mult = multiplier(side, target);
  const locked = rolling;

  useEffect(() => { const t = setInterval(() => setTime(clock()), 10000); return () => clearInterval(t); }, []);
  useEffect(() => { sha256(seed).then(setHash); }, [seed]);
  useEffect(() => { writeSave({ balance, bet, side, target, sound, nonce, history }); }, [balance, bet, side, target, sound, nonce, history]);

  const audioCtx = () => {
    const ctx = (audio.current ??= new AudioContext());
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  };

  const rattle = useCallback(() => {
    if (!sound) return;
    const ctx = (audio.current ??= new AudioContext());
    const len = ctx.sampleRate * 0.75;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * (i % 2200 < 300 ? 1 : 0.15);
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    gain.gain.value = 0.25;
    src.buffer = buf; src.connect(gain).connect(ctx.destination); src.start();
  }, [sound]);

  const clack = useCallback((k: number) => {
    if (!sound) return;
    const ctx = (audio.current ??= new AudioContext());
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
  }, [sound]);

  const roll = useCallback(async () => {
    if (locked || bet > balance || bet < MIN_BET) return;
    setRolling(true); setWinText(null); setWinLevel(0); setResult(null); setThrows(null);
    setBalance((b) => b - bet);
    const [a, b] = await diceFromSeed(seed, nonce);
    const place = (value: number, i: number): DieThrow => ({
      value, x: i ? rand(44, 54) : rand(34, 44), y: i ? rand(22, 32) : rand(38, 52), rot: rand(-60, 60), delay: 1.05 + i * 0.07,
    });
    setThrows([place(a, 0), place(b, 1)]);
    setRollKey((k) => k + 1);
    try { rattle(); } catch { /* sound is optional */ }
    window.setTimeout(() => {
      const win = isWin(side, target, a + b) ? Math.floor(bet * mult) : 0;
      setBalance((x) => x + win);
      setWinText(win ? `You Win: ${money(win)}` : null);
      setWinLevel(win ? (mult >= 5 ? 2 : 1) : 0);
      try { if (soundRef.current) { if (win) sfx.win(audioCtx(), mult >= 5 ? 2 : 1); else sfx.lose(audioCtx()); } } catch { /* sound is optional */ }
      setResult([a, b]);
      setHistory((h) => [{ id: Date.now(), round: nonce + 1, time: clock(), dice: [a, b] as [number, number], side, target, bet, mult, win, seed, hash }, ...h]);
      setSeed(randomSeed()); setNonce((n) => n + 1);
      setAuto((c) => {
        if (!c) return c;
        const nb = balRef.current + win, left = c.left - 1;
        const stop = left <= 0 || (c.stopOnWin && win > 0) || (c.decrease > 0 && c.start - nb >= c.decrease) || (c.increase > 0 && nb - c.start >= c.increase);
        return stop ? null : { ...c, left };
      });
      setRolling(false);
    }, ROLL_MS);
  }, [locked, bet, balance, seed, nonce, side, target, mult, hash, rattle]);

  // Autoplay: same bet every round until the count runs out, a stop condition hits or the balance is too low.
  useEffect(() => {
    if (!auto || locked) return;
    if (bet > balance) { setAuto(null); return; }
    const t = setTimeout(roll, 700);
    return () => clearTimeout(t);
  }, [auto, locked, bet, balance, roll]);

  const stepBet = (dir: 1 | -1) => {
    const idx = dir > 0 ? BET_STEPS.findIndex((s) => s > bet) : BET_STEPS.map((s) => s < bet).lastIndexOf(true);
    if (idx !== -1) setBet(BET_STEPS[idx]);
  };
  const clampBet = () => setBet((b) => Math.min(Math.max(b, MIN_BET), Math.min(MAX_BET, Math.max(MIN_BET, balance))));
  const canRoll = !locked && bet >= MIN_BET && bet <= balance;

  const chance = Math.round((ways(side, target) / 36) * 1000) / 10;

  return (
    <div className="page" onClickCapture={(e) => { if (soundRef.current && (e.target as HTMLElement).closest('button:not(:disabled)')) sfx.tick(audioCtx()); }}>
      <div className="game">
        <header className="top">
          <span className="title"><Logo /></span>
          <span className="clock">{time}</span>
          <div className="sides">
            <button className={side === 'over' ? 'side active' : 'side'} title={`Win if the two dice add up to more than ${target}`} onClick={() => !locked && setSide('over')}>
              <b><Icon d={UP} />OVER</b><span>higher than {target}</span>
            </button>
            <button className={side === 'under' ? 'side active' : 'side'} title={`Win if the two dice add up to less than ${target}`} onClick={() => !locked && setSide('under')}>
              <b><Icon d={DOWN} />UNDER</b><span>lower than {target}</span>
            </button>
          </div>
          <div className="target-box">
            <div className="target">{target}</div>
            <div className="arrows">
              <button disabled={locked} onClick={() => setTarget((t) => Math.min(MAX_TARGET, t + 1))} aria-label="Increase target"><Icon d={UP} /></button>
              <button disabled={locked} onClick={() => setTarget((t) => Math.max(MIN_TARGET, t - 1))} aria-label="Decrease target"><Icon d={DOWN} /></button>
            </div>
          </div>
          <div className="pays"><small>PAYS</small><strong>x{mult}</strong><em>{chance}% chance</em>
            <div className="odds" title="Chance of each total">
              {Array.from({ length: 11 }, (_, i) => i + 2).map((t) => (
                <i key={t} className={isWin(side, target, t) ? 'on' : t === target ? 'tg' : ''} style={{ height: `${(6 - Math.abs(7 - t)) * 4 + 6}px` }}><span>{t}</span></i>
              ))}
            </div>
          </div>
        </header>

        <div className="results">
          <div className="results-row">
            {history.length ? history.slice(0, 40).map((h) => <Chip key={h.id} h={h} />) : <span className="results-empty">Your results will appear here</span>}
          </div>
          <button className="more" onClick={() => setShowAll((v) => !v)} aria-label="Round history" aria-expanded={showAll}>•••</button>
          {showAll && (
            <div className="results-drop">
              <header>
                <span className="drop-title">Round History</span>
                <span className="legend"><i className="lg win" />{history.slice(0, 100).filter((h) => h.win > 0).length} wins<i className="lg" />{history.slice(0, 100).filter((h) => h.win <= 0).length} losses</span>
                <button onClick={() => setShowAll(false)} aria-label="Close">✕</button>
              </header>
              <div className="results-all">{history.slice(0, 100).map((h) => <Chip key={h.id} h={h} />)}</div>
            </div>
          )}
        </div>

        <div className="stage-area">
          <button className="history-tab" onClick={() => setDialog('history')}><span>HISTORY</span></button>
          <Stage throws={throws} rollKey={rollKey} rolling={rolling} winText={winText} winLevel={winLevel} result={result} hint={{ side, target }} onImpact={(k) => { try { clack(k); } catch { /* sound is optional */ } }} />
        </div>

        <div className="info-bar">
          <button onClick={() => setDialog('help')}>▪ HELP</button>
          <button onClick={() => setDialog('guide')}>? HOW TO PLAY</button>
          <button onClick={() => setSound((v) => !v)} title="Sound">{sound ? '🔊︎' : '🔇︎'}</button>
          <span className="maxbet">MAX BET: {money(MAX_BET)}</span>
          <button disabled={locked} onClick={() => { if (confirm('Reset your balance and history?')) { clearSave(); location.reload(); } }}>↺ RESET</button>
        </div>

        <footer className="controls">
          <div className="bet">
            <button className="mini" disabled={locked} onClick={() => setBet(MIN_BET)}>MIN</button>
            <button className="mini sq" disabled={locked} onClick={() => stepBet(-1)} aria-label="Decrease bet"><Icon d={MINUS} /></button>
            <div className="bet-val">
              <small>BET AMOUNT (KSh)</small>
              <input value={bet ? fmt(bet) : ''} disabled={locked} inputMode="numeric"
                onChange={(e) => setBet(Math.min(MAX_BET, parseInt(e.target.value.replace(/\D/g, '')) || 0))} onBlur={clampBet} />
            </div>
            <button className="mini sq" disabled={locked} onClick={() => stepBet(1)} aria-label="Increase bet"><Icon d={PLUS} /></button>
            <button className="mini" disabled={locked} onClick={() => setBet(Math.min(MAX_BET, Math.max(MIN_BET, balance)))}>MAX</button>
            <div className="quick">
              {QUICK_BETS.map((q) => (
                <button key={q} className={bet === q ? 'chip-bet on' : 'chip-bet'} disabled={locked || q > balance} onClick={() => setBet(q)}>{q}</button>
              ))}
            </div>
          </div>
          <div className="play">
          <div className="side-btns">
            <button className={auto ? 'auto on' : 'auto'} disabled={rolling && !auto} onClick={() => (auto ? setAuto(null) : setDialog('auto'))}>
              {auto ? `AUTO ${auto.left}` : 'AUTO PLAY'}
            </button>
          </div>
          <button className="roll" onClick={roll} disabled={!canRoll}>ROLL</button>
          </div>
        </footer>
        <div className="balance">Balance: <b>{money(balance)}</b></div>

        {dialog === 'guide' && <GuideDialog onClose={() => { try { localStorage.setItem(GUIDE_KEY, '1'); } catch { /* ignore */ } setDialog(null); }} />}
        {dialog === 'help' && <HelpDialog onClose={() => setDialog(null)} />}
        {dialog === 'history' && <HistoryDialog history={history} onClose={() => setDialog(null)} />}
        {dialog === 'auto' && <AutoDialog balance={balance} bet={bet} onClose={() => setDialog(null)} onStart={(c) => { setDialog(null); setAuto(c); }} />}
      </div>
    </div>
  );
}
