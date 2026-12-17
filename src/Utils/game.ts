import type { HistoryItem, Side } from './type';
export const MIN_TARGET = 3;
export const MAX_TARGET = 11;
export const MIN_BET = 1;
export const MAX_BET = 500;
export const START_BALANCE = 100000;
export const RTP = 0.96;
export const BET_STEPS = [1, 5, 10, 20, 50, 100, 250, 500];
export const QUICK_BETS = [10, 20, 50, 100];

/** Number of the 36 two-dice outcomes that win. Over = sum > target, Under = sum < target. */
export const ways = (side: Side, target: number): number => {
  let n = 0;
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++) {
      const s = a + b;
      if (side === 'over' ? s > target : s < target) n++;
    }
  return n;
};

export const multiplier = (side: Side, target: number): number => {
  const w = ways(side, target);
  return w ? Number(((RTP * 36) / w).toFixed(2)) : 0;
};

export const isWin = (side: Side, target: number, sum: number): boolean =>
  side === 'over' ? sum > target : sum < target;

export const fmt = (n: number): string => n.toLocaleString('en-US');
/** Kenyan shillings, e.g. KSh 1,200 (negative: -KSh 20). */
export const money = (n: number): string => `${n < 0 ? '-' : ''}KSh ${fmt(Math.abs(n))}`;


export const clock = (): string => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

/** How many times each total 2..12 came up (index 0 = total 2). */
export const totalCounts = (history: HistoryItem[]): number[] => {
  const counts = Array<number>(11).fill(0);
  history.forEach((h) => { counts[h.dice[0] + h.dice[1] - 2]++; });
  return counts;
};
