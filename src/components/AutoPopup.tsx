import { useState } from 'react';
import { money } from '../Utils/game';
import type { AutoCfg } from '../Utils/type';
import { Popup } from './Popup';

const COUNTS = [10, 25, 50, 100, 500, 1000];
export default function AutoPopup({ balance, bet, onStart, onClose }: { balance: number; bet: number; onStart: (c: AutoCfg) => void; onClose: () => void }) {
  const [count, setCount] = useState(10);
  const [stopOnWin, setStopOnWin] = useState(false);
  const [dec, setDec] = useState('');
  const [inc, setInc] = useState('');
  const digits = (v: string) => v.replace(/\D/g, '');
  const num = (v: string) => parseInt(v) || 0;
  return (
    <Popup title="Auto play" onClose={onClose}>
      <div className="auto-body">
        <section>
          <h4>Number of rounds</h4>
          <div className="chips">
            {COUNTS.map((c) => <button key={c} className={c === count ? 'chip on' : 'chip'} onClick={() => setCount(c)}>{c}</button>)}
          </div>
        </section>
        <section>
          <h4>Stop conditions</h4>
          <label className="row">
            <span>Stop on any win</span>
            <span className="switch"><input type="checkbox" checked={stopOnWin} onChange={(e) => setStopOnWin(e.target.checked)} /><i /></span>
          </label>
          <label className="row">
            <span>Balance drops by</span>
            <input inputMode="numeric" value={dec} onChange={(e) => setDec(digits(e.target.value))} placeholder="off" />
          </label>
          <label className="row">
            <span>Balance rises by</span>
            <input inputMode="numeric" value={inc} onChange={(e) => setInc(digits(e.target.value))} placeholder="off" />
          </label>
        </section>
        <p className="auto-sum">{count} rounds × {money(bet)} = <b>{money(count * bet)}</b> wagered at most</p>
      </div>
      <div className="auto-actions">
        <button className="nav" onClick={onClose}>CANCEL</button>
        <button className="nav go" onClick={() => onStart({ left: count, stopOnWin, decrease: num(dec), increase: num(inc), start: balance })}>START</button>
      </div>
    </Popup>
  );
}
