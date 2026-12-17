import { useState } from 'react';
import { fmt, money } from '../Utils/game';
import type { HistoryItem } from '../Utils/type';
import { Popup } from './Popup';
import TotalsChart from './TotalsChart';


const PER_PAGE = 12;
export default function RoundHistory({ history, onClose }: { history: HistoryItem[]; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const [info, setInfo] = useState<HistoryItem | null>(null);
  const [tab, setTab] = useState<'rounds' | 'stats'>('rounds');
  const pages = Math.max(1, Math.ceil(history.length / PER_PAGE));
  const rows = history.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  if (info) {
    return (
      <Popup title={`ROUND ${info.round}`} onClose={() => setInfo(null)}>
        <div className="help-body info">
          <p>Time: {info.time}<br />Roll: {info.dice[0]} + {info.dice[1]} = {info.dice[0] + info.dice[1]}<br />
            Bet: {money(info.bet)} &nbsp; {info.side.toUpperCase()} {info.target} &nbsp; x{info.mult}<br />Profit: {money(info.win - info.bet)}</p>
          <p>Hash:<br /><code>{info.hash}</code></p>
          <p>Validation string:<br /><code>{info.seed}</code></p>
        </div>
      </Popup>
    );
  }
  return (
    <Popup title="History" onClose={onClose} wide>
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
    </Popup>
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
      <div className="stat-wide"><TotalsChart history={history} /></div>
      <p className="stat-note">Based on your last {fmt(rounds)} saved rounds (up to 100).</p>
    </div>
  );
}
