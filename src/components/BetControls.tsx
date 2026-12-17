import { Dispatch, SetStateAction } from 'react';
import { BET_STEPS, MAX_BET, MIN_BET, QUICK_BETS, fmt } from '../Utils/game';
import type { AutoCfg } from '../Utils/type';
import { Icon, MINUS, PLUS } from './Icon';

interface Props {
  bet: number; balance: number; locked: boolean; rolling: boolean; canRoll: boolean; auto: AutoCfg | null;
  setBet: Dispatch<SetStateAction<number>>; onRoll: () => void; onAuto: () => void;
}

/** Bet amount (steppers, MIN/MAX, quick chips), Auto Play and ROLL. */
export default function BetControls({ bet, balance, locked, rolling, canRoll, auto, setBet, onRoll, onAuto }: Props) {
  const stepBet = (dir: 1 | -1) => {
    const idx = dir > 0 ? BET_STEPS.findIndex((s) => s > bet) : BET_STEPS.map((s) => s < bet).lastIndexOf(true);
    if (idx !== -1) setBet(BET_STEPS[idx]);
  };
  const clampBet = () => setBet((b) => Math.min(Math.max(b, MIN_BET), Math.min(MAX_BET, Math.max(MIN_BET, balance))));

  return (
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
          <button className={auto ? 'auto on' : 'auto'} disabled={rolling && !auto} onClick={onAuto}>
            {auto ? `AUTO ${auto.left}` : 'AUTO PLAY'}
          </button>
        </div>
        <button className="roll" onClick={onRoll} disabled={!canRoll}>ROLL</button>
      </div>
    </footer>
  );
}
