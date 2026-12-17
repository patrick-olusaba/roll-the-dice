import { totalCounts } from '../Utils/game';
import type { HistoryItem } from '../Utils/type';

/** Hot/cold totals: how often each total 2-12 came up in the last 100 rounds (same bar style as the win-chance bars). */
export default function TotalsChart({ history }: { history: HistoryItem[] }) {
  const rounds = history.slice(0, 100);
  const counts = totalCounts(rounds);
  const max = Math.max(...counts), min = Math.min(...counts);
  const spread = max > min; // no hot/cold until the counts differ
  const list = (n: number) => counts.map((c, i) => (c === n ? i + 2 : 0)).filter(Boolean).join(', ');

  return (
    <div className="totals">
      <div className="totals-head"><b>Hot &amp; cold totals</b><small>last {rounds.length} round{rounds.length === 1 ? '' : 's'}</small></div>
      <div className="totals-bars">
        {counts.map((n, i) => (
          <div key={i} className={spread && n === max ? 'tb hot' : spread && n === min ? 'tb cold' : 'tb'} title={`${i + 2}: ${n} time${n === 1 ? '' : 's'}`}>
            <em>{n}</em><i style={{ height: `${6 + (max ? (n / max) * 40 : 0)}px` }} /><span>{i + 2}</span>
          </div>
        ))}
      </div>
      <p className="totals-note">
        {spread ? <><b className="hot">Hot</b> {list(max)} &nbsp;·&nbsp; <b className="cold">Cold</b> {list(min)}. </> : 'Play a few rounds to see hot and cold totals. '}
        Dice have no memory, so past rolls do not change the next one.
      </p>
    </div>
  );
}
