import { useCallback, useEffect, useRef, useState } from 'react';
import { useSound } from '../Hooks/useSound';
import { loadSettings, writeSettings, type Settings } from '../Utils/settings';
import { START_BALANCE, MAX_BET, MIN_BET, clock, isWin, money, multiplier, ways } from '../Utils/game';
import { diceFromSeed, randomSeed, sha256 } from '../Utils/fair';
import { loadSave, writeSave } from '../Utils/save';
import type { AutoCfg, DieThrow, HistoryItem, Session, Side } from '../Utils/type';
import AutoPopup from './AutoPopup';
import BetControls from './BetControls';
import HelpPopup from './HelpPopup';
import HowToPlay from './HowToPlay';
import InfoBar from './InfoBar';
import PayTable from './PayTable';
import ResultsDisplay from './ResultsDisplay';
import RoundHistory from './RoundHistory';
import SettingsPopup from './SettingsPopup';
import Stage from './Stage';
import SummaryBar from './SummaryBar';
import TopBar from './TopBar';

const saved = loadSave();
const GUIDE_KEY = 'lucky-cup-guide-v1';
const guideSeen = (() => { try { return !!localStorage.getItem(GUIDE_KEY); } catch { return true; } })();

const savedSettings = loadSettings();
// Normal roll: cup tips at ~1s, dice fly 1.3s. Quick roll: the same story in about a second.
const TIMING = { normal: { rollMs: 2600, delay: 1.05, gap: 0.07, flight: 1.3 }, quick: { rollMs: 1100, delay: 0.42, gap: 0.03, flight: 0.55 } };
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export default function Game() {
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
  const [dialog, setDialog] = useState<'history' | 'help' | 'auto' | 'guide' | 'settings' | 'paytable' | null>(guideSeen ? null : 'guide');
  const [history, setHistory] = useState<HistoryItem[]>(saved.history ?? []);
  const [session, setSession] = useState<Session>({ rounds: 0, wagered: 0, won: 0 });
  const [settings, setSettings] = useState<Settings>(savedSettings);
  const { sound, setSound, tick, win: playWin, lose: playLose, rattle, clack } = useSound(saved.sound ?? true, settings.volume);
  const T = settings.quick ? TIMING.quick : TIMING.normal;
  const balRef = useRef(balance);
  balRef.current = balance;

  const mult = multiplier(side, target);
  const chance = Math.round((ways(side, target) / 36) * 1000) / 10;
  const locked = rolling;
  const canRoll = !locked && bet >= MIN_BET && bet <= balance;
  const low = !rolling && !auto && balance < bet;

  useEffect(() => { sha256(seed).then(setHash); }, [seed]);
  useEffect(() => { writeSave({ balance, bet, side, target, sound, nonce, history }); }, [balance, bet, side, target, sound, nonce, history]);
  useEffect(() => { writeSettings(settings); }, [settings]);

  const roll = useCallback(async () => {
    if (locked || bet > balance || bet < MIN_BET) return;
    setRolling(true); setWinText(null); setWinLevel(0); setResult(null); setThrows(null);
    setBalance((b) => b - bet);
    const [a, b] = await diceFromSeed(seed, nonce);
    const place = (value: number, i: number): DieThrow => ({
      value, x: i ? rand(44, 54) : rand(34, 44), y: i ? rand(22, 32) : rand(38, 52), rot: rand(-60, 60), delay: T.delay + i * T.gap, flight: T.flight,
    });
    setThrows([place(a, 0), place(b, 1)]);
    setRollKey((k) => k + 1);
    rattle();
    window.setTimeout(() => {
      const win = isWin(side, target, a + b) ? Math.floor(bet * mult) : 0;
      setBalance((x) => x + win);
      setSession((s) => ({ rounds: s.rounds + 1, wagered: s.wagered + bet, won: s.won + win }));
      setWinText(win ? `You Win: ${money(win)}` : null);
      setWinLevel(win ? (mult >= 5 ? 2 : 1) : 0);
      if (win) playWin(mult >= 5 ? 2 : 1); else playLose();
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
    }, T.rollMs);
  }, [locked, bet, balance, seed, nonce, side, target, mult, hash, T, rattle, playWin, playLose]);

  // Autoplay: same bet every round until the count runs out, a stop condition hits or the balance is too low.
  useEffect(() => {
    if (!auto || locked) return;
    if (bet > balance) { setAuto(null); return; }
    const t = setTimeout(roll, 700);
    return () => clearTimeout(t);
  }, [auto, locked, bet, balance, roll]);

  const closeGuide = () => { try { localStorage.setItem(GUIDE_KEY, '1'); } catch { /* ignore */ } setDialog(null); };

  return (
    <div className="page" onClickCapture={(e) => { if ((e.target as HTMLElement).closest('button:not(:disabled)')) tick(); }}>
      <div className={`game${settings.quick ? ' quick' : ''}${settings.calm ? ' calm' : ''}`}>
        <TopBar side={side} target={target} mult={mult} chance={chance} locked={locked} onSide={setSide} onTarget={setTarget} onPayTable={() => setDialog('paytable')} />
        <ResultsDisplay history={history} />

        <div className="stage-area">
          <button className="history-tab" onClick={() => setDialog('history')}><span>HISTORY</span></button>
          <Stage throws={throws} rollKey={rollKey} rolling={rolling} winText={winText} winLevel={winLevel} result={result} hint={{ side, target }} onImpact={clack} />
        </div>

        <SummaryBar last={history[0]} session={session} />
        <InfoBar sound={sound} onHelp={() => setDialog('help')} onGuide={() => setDialog('guide')} onSound={() => setSound((v) => !v)} onSettings={() => setDialog('settings')} onPayTable={() => setDialog('paytable')} />
        {low && (
          <div className="low" role="alert">
            {balance >= MIN_BET
              ? <><span>Your balance is lower than this bet.</span><button onClick={() => setBet(Math.min(MAX_BET, balance))}>BET {money(Math.min(MAX_BET, balance))}</button></>
              : <><span>You are out of balance.</span><button onClick={() => setBalance(START_BALANCE)}>REFILL {money(START_BALANCE)}</button></>}
          </div>
        )}
        <BetControls bet={bet} balance={balance} locked={locked} rolling={rolling} canRoll={canRoll} auto={auto} setBet={setBet}
          onRoll={roll} onAuto={() => (auto ? setAuto(null) : setDialog('auto'))} />
        <div className="balance">Balance: <b>{money(balance)}</b></div>

        {dialog === 'guide' && <HowToPlay onClose={closeGuide} />}
        {dialog === 'paytable' && <PayTable bet={bet} side={side} target={target} locked={locked} onPick={(s, t) => { setSide(s); setTarget(t); }} onClose={() => setDialog(null)} />}
        {dialog === 'settings' &&<SettingsPopup settings={settings} sound={sound} onChange={setSettings} onPreview={tick} onClose={() => setDialog(null)} />}
        {dialog === 'help' &&<HelpPopup onClose={() => setDialog(null)} />}
        {dialog === 'history' && <RoundHistory history={history} onClose={() => setDialog(null)} />}
        {dialog === 'auto' && <AutoPopup balance={balance} bet={bet} onClose={() => setDialog(null)} onStart={(c) => { setDialog(null); setAuto(c); }} />}
      </div>
    </div>
  );
}
