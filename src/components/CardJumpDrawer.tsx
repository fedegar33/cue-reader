import { useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { Deck } from '../lib/parseDeck';
import { Dialog } from './Dialog';

export function CardJumpDrawer({ open, onClose, deck, current, onJump, onImport }: { open: boolean; onClose: () => void; deck: Deck; current: number; onJump: (index: number) => void; onImport: () => void }) {
  const [query, setQuery] = useState('');
  const filtered = deck.cards.map((card, index) => ({ card, index })).filter(({ card }) => `${card.number} ${card.title} ${card.phase ?? ''}`.toLowerCase().includes(query.toLowerCase()));
  return <Dialog open={open} onClose={onClose} className="jump-drawer" labelledBy="jump-title">
    <div className="modal-header"><div><span className="eyebrow">YOUR SCRIPT, AT A GLANCE</span><h2 id="jump-title">Jump to a card</h2></div><button className="icon-button" onClick={onClose} aria-label="Close card index"><X size={20} /></button></div>
    <div className="search-field"><Search size={17} /><input data-initial-focus aria-label="Search cards" placeholder="Find a title, number, or phase…" value={query} onChange={e => setQuery(e.target.value)} /><kbd>esc</kbd></div>
    <div className="drawer-deck-title">{deck.title || 'Untitled script'}<span>{deck.cards.length} cards</span></div>
    <nav aria-label="Card index" className="card-list">{filtered.map(({ card, index }) => <button key={card.id} aria-current={index === current ? 'step' : undefined} className={index === current ? 'selected' : ''} onClick={() => { onJump(index); onClose(); setQuery(''); }}>
      <span className="jump-number">{card.number}</span><span className="jump-info"><strong>{card.title}</strong><small>{card.phase ?? 'Notes'}{card.time ? ` · ${card.time}` : ''}</small></span>{index === current && <Check size={16} />}
    </button>)}{!filtered.length && <p className="empty-search">No cards match “{query}”. Try a card number.</p>}</nav>
    <div className="drawer-footer"><button className="text-button" onClick={onImport}>Import script</button><span>← / → to navigate</span></div>
  </Dialog>;
}
