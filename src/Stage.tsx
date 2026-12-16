import { CSSProperties, useMemo, useRef, useState } from 'react';
import Dice3D from './Dice3D';

export interface DieThrow { value: number; x: number; y: number; rot: number; delay: number }
interface Props { throws: DieThrow[] | null; rollKey: number; rolling: boolean; winText: string | null; winLevel: number; result: [number, number] | null; hint: { side: 'over' | 'under'; target: number }; onImpact: (k: number) => void }

function Mug() {
  return (
    <svg viewBox="0 0 100 110" className="mug-svg">
      <defs>
        <linearGradient id="leather" x1="0" x2="1">
          <stop offset="0" stopColor="#2a1509" /><stop offset=".3" stopColor="#7a4a26" />
          <stop offset=".55" stopColor="#5a3319" /><stop offset="1" stopColor="#1f0f06" />
        </linearGradient>
        <linearGradient id="gold" x1="0" x2="1">
          <stop offset="0" stopColor="#7a5a14" /><stop offset=".35" stopColor="#f0d36a" />
          <stop offset=".7" stopColor="#b8901f" /><stop offset="1" stopColor="#6b4d10" />
        </linearGradient>
        <radialGradient id="inside" cx=".5" cy=".3" r=".8">
          <stop offset="0" stopColor="#1a0d05" /><stop offset="1" stopColor="#000" />
        </radialGradient>
      </defs>
      {/* tapered leather body */}
      <path d="M10 20 H90 L80 94 Q79 104 50 104 Q21 104 20 94 Z" fill="url(#leather)" />
      {/* gold bands */}
      <path d="M12 34 H88 L87 41 H13 Z" fill="url(#gold)" />
      <path d="M19 88 H81 L80.4 94 H19.6 Z" fill="url(#gold)" />
      {/* stitching */}
      <path d="M14 50 H86 M16 62 H84" stroke="#d9b36a" strokeWidth="1" strokeDasharray="3 2.5" opacity=".55" fill="none" />
      {/* rim and dark inside */}
      <ellipse cx="50" cy="20" rx="40" ry="12" fill="url(#gold)" />
      <ellipse cx="50" cy="21" rx="36" ry="9.5" fill="url(#inside)" />
      {/* gloss */}
      <path d="M28 44 Q26 70 32 88" stroke="#fff" strokeOpacity=".18" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Emblem() {
  return <div className="emblem"><img src="/lucky-cup-logo.png" alt="" draggable={false} /></div>;
}

const BIT_COLORS = ['#ffc21a', '#ffe08a', '#ffffff', '#b98cff', '#ff8a3d'];
/** Confetti and stars thrown up from the landing area; more and wider on a big win. */
function Burst({ level }: { level: number }) {
  const bits = useMemo(() => Array.from({ length: level > 1 ? 90 : 42 }, (_, i) => {
    const a = Math.random() * Math.PI * 2, d = 110 + Math.random() * (level > 1 ? 420 : 260);
    return { star: i % 4 === 0, c: BIT_COLORS[i % BIT_COLORS.length], x: Math.cos(a) * d, y: Math.sin(a) * d * 0.6 - 90, r: Math.random() * 720 - 360, s: 0.7 + Math.random() * 0.9, t: 1.4 + Math.random() * 1.3, dl: Math.random() * 0.2 };
  }), [level]);
  return (
    <div className="burst" aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} className={b.star ? 'bit star' : 'bit'}
          style={{ '--c': b.c, '--x': `${b.x}px`, '--y': `${b.y}px`, '--r': `${b.r}deg`, '--s': b.s, '--t': `${b.t}s`, '--dl': `${b.dl}s` } as CSSProperties}>{b.star ? '★' : ''}</i>
      ))}
    </div>
  );
}

interface PuffT { id: number; x: number; y: number }

export default function Stage({ throws, rollKey, rolling, winText, winLevel, result, hint, onImpact }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mouth = useRef<HTMLElement>(null);
  const [puffs, setPuffs] = useState<PuffT[]>([]);
  const [shake, setShake] = useState(false);
  const won = !rolling && !!winText?.startsWith('You Win');

  const puff = (x: number, y: number) => {
    const id = Math.random();
    setPuffs((p) => [...p, { id, x, y }]);
    window.setTimeout(() => setPuffs((p) => p.filter((q) => q.id !== id)), 650);
  };
  const impact = (k: number) => {
    onImpact(k);
    if (k === 1) { setShake(true); window.setTimeout(() => setShake(false), 220); }
  };

  return (
    <div ref={ref} className={shake ? 'stage shake' : 'stage'}>
      <div className="spot" /><Emblem />
      {!rolling && !winText && (
        <div className="hint">
          <span>Win if the two dice add up to <b>{hint.side === 'over' ? 'MORE' : 'LESS'} than {hint.target}</b></span>
          <small>Exactly {hint.target} is a loss</small>
        </div>
      )}
      {winText && <div key={winText} className={winLevel > 1 ? 'win-text big' : 'win-text'}>{winText}</div>}
      {!rolling && winLevel > 0 && <Burst key={`burst-${rollKey}`} level={winLevel} />}
      {!rolling && result && (
        <div key={`result-${rollKey}`} className={winLevel > 0 ? "result win" : "result"}>
          {result[0]} + {result[1]} = <b>{result[0] + result[1]}</b><em>{winLevel > 0 ? 'WIN' : 'LOSE'}</em>
        </div>
      )}
      <div className={won ? 'dice-layer won' : 'dice-layer'}>
        <Dice3D mouth={mouth} throws={throws} onImpact={impact} onPuff={puff} />
      </div>
      {puffs.map((p) => <div key={p.id} className="puff" style={{ left: p.x, top: p.y }} />)}
      <div key={`mug-${rollKey}`} className={rolling ? 'mug rolling' : 'mug'}>
        <Mug />
        <i ref={mouth} className="mug-mouth" />
      </div>
    </div>
  );
}
