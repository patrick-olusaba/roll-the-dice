import { Popup } from './Popup';

/** First-visit quick guide: three steps and one worked example. */
export default function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <Popup title="How to play" onClose={onClose}>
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
    </Popup>
  );
}
