export type Side = 'over' | 'under';

export interface HistoryItem {
  id: number; round: number; time: string; dice: [number, number]; side: Side;
  target: number; bet: number; mult: number; win: number; seed: string; hash: string;
}
export interface AutoCfg { left: number; stopOnWin: boolean; decrease: number; increase: number; start: number }

export interface DieThrow { value: number; x: number; y: number; rot: number; delay: number; flight: number }

/** What gets stored in localStorage. */
export interface Saved { balance: number; bet: number; side: Side; target: number; sound: boolean; nonce: number; history: HistoryItem[] }

/** Money moved since the page was opened. */
export interface Session { rounds: number; wagered: number; won: number }
