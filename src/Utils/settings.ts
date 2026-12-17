export interface Settings { volume: number; quick: boolean; calm: boolean }

const KEY = 'lucky-cup-settings-v1';
const calmByDefault = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export function loadSettings(): Settings {
  const d: Settings = { volume: 0.7, quick: false, calm: calmByDefault() };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      volume: typeof s.volume === 'number' ? Math.min(1, Math.max(0, s.volume)) : d.volume,
      quick: typeof s.quick === 'boolean' ? s.quick : d.quick,
      calm: typeof s.calm === 'boolean' ? s.calm : d.calm,
    };
  } catch { return d; }
}

export function writeSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is optional */ }
}
