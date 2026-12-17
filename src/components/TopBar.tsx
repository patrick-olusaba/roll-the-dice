import { useEffect, useState } from 'react';
import { MAX_TARGET, MIN_TARGET, clock, isWin } from '../Utils/game';
import type { Side } from '../Utils/type';
import { DOWN, Icon, UP } from './Icon';
import Logo from './Logo';

interface Props { side: Side; target: number; mult: number; chance: number; locked: boolean; onSide: (s: Side) => void; onTarget: (fn: (t: number) => number) => void; onPayTable: () => void }

/** Logo, Over/Under choice, target number and the payout box with the win-chance bars. */
export default function TopBar({ side, target, mult, chance, locked, onSide, onTarget, onPayTable }: Props) {
  const [time, setTime] = useState(clock);
  useEffect(() => { const t = setInterval(() => setTime(clock()), 10000); return () => clearInterval(t); }, []);

  return (
    <header className="top">
      <span className="title"><Logo /></span>
      <span className="clock">{time}</span>
      <div className="sides">
        <button className={side === 'over' ? 'side active' : 'side'} title={`Win if the two dice add up to more than ${target}`} onClick={() => !locked && onSide('over')}>
          <b><Icon d={UP} />OVER</b><span>higher than {target}</span>
        </button>
        <button className={side === 'under' ? 'side active' : 'side'} title={`Win if the two dice add up to less than ${target}`} onClick={() => !locked && onSide('under')}>
          <b><Icon d={DOWN} />UNDER</b><span>lower than {target}</span>
        </button>
      </div>
      <div className="target-box">
        <div className="target">{target}</div>
        <div className="arrows">
          <button disabled={locked} onClick={() => onTarget((t) => Math.min(MAX_TARGET, t + 1))} aria-label="Increase target"><Icon d={UP} /></button>
          <button disabled={locked} onClick={() => onTarget((t) => Math.max(MIN_TARGET, t - 1))} aria-label="Decrease target"><Icon d={DOWN} /></button>
        </div>
      </div>
      <div className="pays" role="button" tabIndex={0} title="See the full pay table" onClick={onPayTable}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onPayTable(); }}><small>PAYS ▸ TABLE</small><strong>x{mult}</strong><em>{chance}% chance</em>
        <div className="odds" title="Chance of each total">
          {Array.from({ length: 11 }, (_, i) => i + 2).map((t) => (
            <i key={t} className={isWin(side, target, t) ? 'on' : t === target ? 'tg' : ''} style={{ height: `${(6 - Math.abs(7 - t)) * 4 + 6}px` }}><span>{t}</span></i>
          ))}
        </div>
      </div>
    </header>
  );
}
