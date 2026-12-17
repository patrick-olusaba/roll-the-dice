import { money } from '../Utils/game';
import type { HistoryItem, Session } from '../Utils/type';

/** One line for the last round, plus Wagered / Won / Profit for this session. */
export default function SummaryBar({ last, session }: { last: HistoryItem | undefined; session: Session }) {
  const profit = session.won - session.wagered;
  return (
    <div className="summary">
      <div className="last">
        {last ? (
          <>
            <b>Last round:</b> {last.side === 'over' ? 'Over' : 'Under'} {last.target} · rolled {last.dice[0]} + {last.dice[1]} = <b>{last.dice[0] + last.dice[1]}</b> ·{' '}
            {last.win > 0 ? <span className="up">won {money(last.win)}</span> : <span className="dn">lost {money(last.bet)}</span>}
          </>
        ) : 'Press ROLL to play. Your last round shows here.'}
      </div>
      <div className="session" title="Since you opened the game">
        <span>Wagered <b>{money(session.wagered)}</b></span>
        <span>Won <b>{money(session.won)}</b></span>
        <span>Profit <b className={profit > 0 ? 'up' : profit < 0 ? 'dn' : ''}>{profit > 0 ? '+' : ''}{money(profit)}</b></span>
      </div>
    </div>
  );
}
