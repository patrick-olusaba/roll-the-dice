/** Small stroke icons for the stepper buttons. */
export const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const UP = 'M6 15l6-6 6 6', DOWN = 'M6 9l6 6 6-6', PLUS = 'M12 5v14M5 12h14', MINUS = 'M5 12h14';
