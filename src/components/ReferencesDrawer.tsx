import { useState } from 'react';
import { BookMarked, Search, X } from 'lucide-react';
import type { ScriptCard } from '../lib/scriptTypes';
import { CardView } from './CardView';
import { Dialog } from './Dialog';

interface ReferencesDrawerProps {
  open: boolean;
  onClose: () => void;
  cards: ScriptCard[];
  theme: 'dark' | 'light';
  checks: Record<string, boolean>;
  onCheck: (key: string, value: boolean) => void;
  showLineNumbers: boolean;
}

export function ReferencesDrawer({ open, onClose, cards, theme, checks, onCheck, showLineNumbers }: ReferencesDrawerProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const selected = cards.find(card => card.id === selectedId) ?? cards[0];
  const filtered = cards.filter(card => `${card.number} ${card.phase ?? ''} ${card.title}`.toLowerCase().includes(query.toLowerCase()));
  return <Dialog open={open} onClose={onClose} className="references-drawer" labelledBy="references-title">
    <div className="modal-header"><h2 id="references-title"><BookMarked size={21} aria-hidden="true" />References <span className="muted">{cards.length}</span></h2><button className="icon-button" aria-label="Close references" onClick={onClose}><X size={20} /></button></div>
    <div className="references-layout">
      <aside className="reference-index">
        <div className="search-field"><Search size={16} /><input aria-label="Search references" placeholder="Find a reference…" value={query} onChange={event => setQuery(event.target.value)} /></div>
        <nav className="card-list" aria-label="References">{filtered.map(card => <button key={card.id} className={card.id === selected?.id ? 'selected' : ''} aria-current={card.id === selected?.id ? 'page' : undefined} onClick={() => setSelectedId(card.id)}><span className="jump-info"><small>{card.phase || card.number}</small><strong>{card.title}</strong></span></button>)}</nav>
        {!filtered.length && <p className="empty-search">No references match your search.</p>}
      </aside>
      <div className="reference-content" key={selected?.id}>
        {selected ? <><h3 id="reference-card-title">{selected.title}</h3><CardView card={selected} theme={theme} checks={checks} onCheck={onCheck} showLineNumbers={showLineNumbers} labelledBy="reference-card-title" /></> : <p className="muted">Place preparation, reference or post-recording cards under ## Reference: &lt;name&gt;.</p>}
      </div>
    </div>
    <div className="drawer-footer"><span>Your current card and block stay in place.</span><span><kbd>R</kbd> or <kbd>Esc</kbd> to close</span></div>
  </Dialog>;
}
