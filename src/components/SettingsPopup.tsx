import type { Settings } from '../Utils/settings';
import { Popup } from './Popup';

interface Props { settings: Settings; sound: boolean; onChange: (s: Settings) => void; onPreview: () => void; onClose: () => void }

/** Volume, quick roll and reduced effects. Saved on this device. */
export default function SettingsPopup({ settings, sound, onChange, onPreview, onClose }: Props) {
  const set = (p: Partial<Settings>) => onChange({ ...settings, ...p });
  return (
    <Popup title="Settings" onClose={onClose}>
      <div className="auto-body">
        <section>
          <h4>Sound</h4>
          <label className="row vol">
            <span>Volume{sound ? '' : ' (sound is off)'}</span>
            <input type="range" min={0} max={100} value={Math.round(settings.volume * 100)} aria-label="Volume"
              onChange={(e) => set({ volume: Number(e.target.value) / 100 })} onPointerUp={onPreview} onKeyUp={onPreview} />
          </label>
        </section>
        <section>
          <h4>Speed and effects</h4>
          <label className="row">
            <span>Quick roll<small>Shorter animation, about 1 second</small></span>
            <span className="switch"><input type="checkbox" checked={settings.quick} onChange={(e) => set({ quick: e.target.checked })} /><i /></span>
          </label>
          <label className="row">
            <span>Reduce effects<small>No confetti, screen shake or dust puffs</small></span>
            <span className="switch"><input type="checkbox" checked={settings.calm} onChange={(e) => set({ calm: e.target.checked })} /><i /></span>
          </label>
        </section>
      </div>
      <div className="auto-actions"><button className="nav go" onClick={onClose}>DONE</button></div>
    </Popup>
  );
}
