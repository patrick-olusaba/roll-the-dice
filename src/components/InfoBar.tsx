import { MAX_BET, money } from '../Utils/game';

interface Props { sound: boolean; onHelp: () => void; onGuide: () => void; onSound: () => void; onSettings: () => void; onPayTable: () => void }

/** Thin bar under the table: help, how to play, pay table, sound switch, settings and max bet. */
export default function InfoBar({ sound, onHelp, onGuide, onSound, onSettings, onPayTable }: Props) {
  return (
    <div className="info-bar">
      <button onClick={onHelp}>▪ HELP</button>
      <button onClick={onGuide}>? HOW TO PLAY</button>
      <button onClick={onPayTable}>▦ PAY TABLE</button>
      <button onClick={onSound} title="Sound">{sound ? '🔊︎' : '🔇︎'}</button>
      <button onClick={onSettings}>⚙ SETTINGS</button>
      <span className="maxbet">MAX BET: {money(MAX_BET)}</span>    </div>
  );
}
