import { MAX_TARGET, MIN_TARGET, money, multiplier, ways } from '../Utils/game';
import type { Side } from '../Utils/type';
import { Popup } from './Popup';

interface Props { bet: number; side: Side; target: number; locked: boolean; onPick: (s: Side, t: number) => void; onClose: () => void }

const TARGETS = Array.from({ length: MAX_TARGET - MIN_TARGET + 1 }, (_, i) => MIN_TARGET + i);
const chance = (s: Side, t: number) => Math.round((ways(s, t) / 36) * 1000) / 10;

/** Every target with its multiplier, win chance and what the current bet would win. Tap a cell to pick it. */
export default function PayTable({ bet, side, target, locked, onPick, onClose }: Props) {
  const cell = (s: Side, t: number) => {
    const m = multiplier(s, t);
    const on = s === side && t === target;
    return (
      <button className={on ? 'pt-cell on' : 'pt-cell'} disabled={locked} onClick={() => { onPick(s, t); onClose(); }}>
        <b>x{m}</b>
        <small>{chance(s, t)}% <em>· {money(Math.floor(bet * m))}</em></small>
      </button>
    );
  };
  return (
    <Popup title="Pay table" onClose={onClose}>
      <div className="pt">
        <div className="pt-row pt-head"><span>TARGET</span><span>OVER</span><span>UNDER</span></div>
        {TARGETS.map((t) => (
          <div key={t} className={t === target ? 'pt-row cur' : 'pt-row'}>
            <span className="pt-t">{t}</span>{cell('over', t)}{cell('under', t)}
          </div>
        ))}
      </div>
      <p className="pt-note">
        Each cell shows the payout multiplier, your win chance, and what your current bet of <b>{money(bet)}</b> would win.
        Over wins above the target, Under wins below it, and exactly the target is a loss. Tap a cell to pick it.
      </p>
    </Popup>
  );
}
