import { ReactNode, useState } from 'react';
import { AutoCfg, HistoryItem, fmt, money } from './game';

export function Dialog({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  return (
    <div className="overlay">
      <div className={wide ? 'dlg wide' : 'dlg'}>
        <div className="dlg-head"><span>{title}</span><button className="x" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

/** First-visit quick guide: three steps and one worked example. */
export function GuideDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="How to play" onClose={onClose}>
      <div className="guide">
        <p className="guide-lead">Two dice are rolled. You guess if they add up to <b>more</b> or <b>less</b> than your target number.</p>
        <div className="step">
          <span className="step-n">1</span>
          <div><h5>Pick a side and a target</h5><p>OVER wins on a higher total, UNDER on a lower one. Use the arrows to change the target.</p></div>
          <div className="step-art"><i className="mini-pill">▲ OVER</i><i className="mini-tile">8</i></div>
        </div>
        <div className="step">
          <span className="step-n">2</span>
          <div><h5>Choose your bet</h5><p>Tap 10, 20, 50 or 100, or type your own amount. The Pays box shows what you can win.</p></div>
          <div className="step-art"><i className="mini-chip">20</i><i className="mini-chip">50</i></div>
        </div>
        <div className="step">
          <span className="step-n">3</span>
          <div><h5>Press ROLL</h5><p>Watch the cup spill. The total appears on the table with WIN or LOSE.</p></div>
          <div className="step-art"><i className="mini-sum">5 + 4 = <b>9</b></i></div>
        </div>
        <p className="guide-eg"><b>Example:</b> OVER 8 and the dice show 5 + 4 = 9, so you win. A total of exactly 8 is a loss.</p>
        <button className="nav go guide-go" onClick={onClose}>Start playing</button>
      </div>
    </Dialog>
  );
}

const PAGES: { title: string; body: ReactNode }[] = [
  { title: 'Welcome to Lucky Cup', body: (<>
    <div className="banner"><b>Lucky <span>Cup</span></b></div>
    <p>Two dice, one cup. Guess whether the total of both dice lands over or under your target, press ROLL, and watch the cup spill.</p></>) },
  { title: 'Set your bet', body: (<p>Type an amount in the bet box or use the quick buttons: MIN, half, double and MAX.<br />Every round you play is saved in History, where you can open any round to see its details.</p>) },
  { title: 'Pick a side and a target', body: (<p>Choose a target total from 3 to 11, then pick Over or Under.<br />Riskier picks pay more: the payout and your win chance update as you change them.<br />Auto lets you queue several rounds at the same bet, with optional stop conditions.</p>) },
];

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  return (
    <Dialog title={PAGES[i].title} onClose={onClose}>
      <div className="help-body">{PAGES[i].body}</div>
      <div className="help-nav">
        {i > 0 ? <button className="nav" onClick={() => setI(i - 1)}>BACK</button> : <span />}
        <div className="dots">{PAGES.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
        {i < PAGES.length - 1 ? <button className="nav" onClick={() => setI(i + 1)}>NEXT</button> : <span />}
      </div>
    </Dialog>
  );
}

const PER_PAGE = 12;
export function HistoryDialog({ history, onClose }: { history: HistoryItem[]; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const [info, setInfo] = useState<HistoryItem | null>(null);
  const [tab, setTab] = useState<'rounds' | 'stats'>('rounds');
  const pages = Math.max(1, Math.ceil(history.length / PER_PAGE));
  const rows = history.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  if (info) {
    return (
      <Dialog title={`ROUND ${info.round}`} onClose={() => setInfo(null)}>
        <div className="help-body info">
          <p>Time: {info.time}<br />Roll: {info.dice[0]} + {info.dice[1]} = {info.dice[0] + info.dice[1]}<br />
            Bet: {money(info.bet)} &nbsp; {info.side.toUpperCase()} {info.target} &nbsp; x{info.mult}<br />Profit: {money(info.win - info.bet)}</p>
          <p>Hash:<br /><code>{info.hash}</code></p>
          <p>Validation string:<br /><code>{info.seed}</code></p>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog title="History" onClose={onClose} wide>
      <div className="tabs">
        <button className={tab === 'rounds' ? 'tab on' : 'tab'} onClick={() => setTab('rounds')}>Rounds</button>
        <button className={tab === 'stats' ? 'tab on' : 'tab'} onClick={() => setTab('stats')}>Statistics</button>
      </div>
      {tab === 'stats' ? <Stats history={history} /> : (<>
      <table className="hist">
        <thead><tr><th>BET</th><th>MULTIPLIER</th><th>GAME</th><th>ROLL</th><th>PROFIT</th></tr></thead>
      </table>
      <div className="pager">
        <button onClick={() => setPage((p) => Math.max(1, p - 1))}>&lt;</button><b>{page}</b>
        <button onClick={() => setPage((p) => Math.min(pages, p + 1))}>&gt;</button>
      </div>
      <table className="hist body"><tbody>
        {rows.map((h) => (
          <tr key={h.id} onClick={() => setInfo(h)}>
            <td>{money(h.bet)}</td><td>x{h.mult}</td><td>#{h.round}</td><td>{h.dice[0]} + {h.dice[1]}</td>
            <td className={h.win ? 'pos' : 'neg'}>{money(h.win - h.bet)}</td>
          </tr>
        ))}
      </tbody></table>
      </>)}
    </Dialog>
  );
}

function Stats({ history }: { history: HistoryItem[] }) {
  const rounds = history.length;
  const wins = history.filter((h) => h.win > 0).length;
  const wagered = history.reduce((n, h) => n + h.bet, 0);
  const net = history.reduce((n, h) => n + h.win - h.bet, 0);
  const biggest = history.reduce((n, h) => Math.max(n, h.win), 0);
  let best = 0, run = 0;
  for (const h of [...history].reverse()) { run = h.win > 0 ? run + 1 : 0; best = Math.max(best, run); }
  const cards: [string, string, string?][] = [
    ['Rounds played', fmt(rounds)],
    ['Win rate', rounds ? `${Math.round((wins / rounds) * 1000) / 10}%` : '–'],
    ['Biggest win', money(biggest)],
    ['Net profit', `${net > 0 ? '+' : ''}${money(net)}`, net > 0 ? 'pos' : net < 0 ? 'neg' : ''],
    ['Total wagered', money(wagered)],
    ['Best win streak', fmt(best)],
  ];
  return (
    <div className="stat-grid">
      {cards.map(([label, value, tone]) => <div key={label} className="stat-card"><small>{label}</small><b className={tone}>{value}</b></div>)}
      <p className="stat-note">Based on your last {fmt(rounds)} saved rounds (up to 100).</p>
    </div>
  );
}

const COUNTS = [10, 25, 50, 100, 500, 1000];
export function AutoDialog({ balance, bet, onStart, onClose }: { balance: number; bet: number; onStart: (c: AutoCfg) => void; onClose: () => void }) {
  const [count, setCount] = useState(10);
  const [stopOnWin, setStopOnWin] = useState(false);
  const [dec, setDec] = useState('');
  const [inc, setInc] = useState('');
  const digits = (v: string) => v.replace(/\D/g, '');
  const num = (v: string) => parseInt(v) || 0;
  return (
    <Dialog title="Auto play" onClose={onClose}>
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
    </Dialog>
  );
}
