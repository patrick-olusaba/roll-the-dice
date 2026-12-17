import { ReactNode, useState } from 'react';
import { Popup } from './Popup';

const PAGES: { title: string; body: ReactNode }[] = [
  { title: 'Welcome to Lucky Cup', body: (<>
    <div className="banner"><b>Lucky <span>Cup</span></b></div>
    <p>Two dice, one cup. Guess whether the total of both dice lands over or under your target, press ROLL, and watch the cup spill.</p></>) },
  { title: 'Set your bet', body: (<p>Type an amount in the bet box or use the quick buttons: MIN, half, double and MAX.<br />Every round you play is saved in History, where you can open any round to see its details.</p>) },
  { title: 'Pick a side and a target', body: (<p>Choose a target total from 3 to 11, then pick Over or Under.<br />Riskier picks pay more: the payout and your win chance update as you change them.<br />Auto lets you queue several rounds at the same bet, with optional stop conditions.</p>) },
];

export default function HelpPopup({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  return (
    <Popup title={PAGES[i].title} onClose={onClose}>
      <div className="help-body">{PAGES[i].body}</div>
      <div className="help-nav">
        {i > 0 ? <button className="nav" onClick={() => setI(i - 1)}>BACK</button> : <span />}
        <div className="dots">{PAGES.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
        {i < PAGES.length - 1 ? <button className="nav" onClick={() => setI(i + 1)}>NEXT</button> : <span />}
      </div>
    </Popup>
  );
}
