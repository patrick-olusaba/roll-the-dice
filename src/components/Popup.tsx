import { ReactNode } from 'react';

export function Popup({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  return (
    <div className="overlay">
      <div className={wide ? 'dlg wide' : 'dlg'}>
        <div className="dlg-head"><span>{title}</span><button className="x" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}
