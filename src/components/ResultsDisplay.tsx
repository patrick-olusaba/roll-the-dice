import { useState } from 'react';
import type { HistoryItem } from '../Utils/type';
import TotalsChart from './TotalsChart';

/** One result: red = loss, green = win, brighter green = big win (x5 or more). */
const Chip = ({ h }: { h: HistoryItem }) => (
  <span className={h.win <= 0 ? 'res' : h.mult >= 5 ? 'res big' : 'res win'} title={`Round ${h.round}: ${h.dice[0]} + ${h.dice[1]}`}>
    <b>{h.dice[0] + h.dice[1]}</b>{h.win > 0 && <small>x{h.mult}</small>}
  </span>
);

/** Row of recent results plus a "•••" dropdown with the last 100 rounds. */
export default function ResultsDisplay({ history }: { history: HistoryItem[] }) {
  const [showAll, setShowAll] = useState(false);
  const last = history.slice(0, 100);
  return (
    <div className="results">
      <div className="results-row">
        {history.length ? history.slice(0, 40).map((h) => <Chip key={h.id} h={h} />) : <span className="results-empty">Your results will appear here</span>}
      </div>
      <button className="more" onClick={() => setShowAll((v) => !v)} aria-label="Round history" aria-expanded={showAll}>•••</button>
      {showAll && (
        <div className="results-drop">
          <header>
            <span className="drop-title">Round History</span>
            <span className="legend"><i className="lg win" />{last.filter((h) => h.win > 0).length} wins<i className="lg" />{last.filter((h) => h.win <= 0).length} losses</span>
            <button onClick={() => setShowAll(false)} aria-label="Close">✕</button>
          </header>
          <TotalsChart history={history} />
          <div className="results-all">{last.map((h) => <Chip key={h.id} h={h} />)}</div>
        </div>
      )}
    </div>
  );
}
