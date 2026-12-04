import { BookMarked, Moon, Settings2, Sun, Upload } from 'lucide-react';
import type { ScriptCard } from '../lib/scriptTypes';

interface ReaderToolbarProps {
  card?: ScriptCard;
  cardIndex: number;
  totalCards: number;
  blockIndex: number;
  progress: number;
  referenceCount: number;
  theme: 'dark' | 'light';
  fontSize: number;
  fontOpen: boolean;
  setFontOpen: (open: boolean) => void;
  resize: (delta: number) => void;
  onTheme: () => void;
  onImport: () => void;
  onJump: () => void;
  onReferences: () => void;
  onSettings: () => void;
}

export function ReaderToolbar({ card, cardIndex, totalCards, blockIndex, progress, referenceCount, theme, fontSize, fontOpen, setFontOpen, resize, onTheme, onImport, onJump, onReferences, onSettings }: ReaderToolbarProps) {
  return <header className="reader-toolbar">
    <div className="toolbar-script"><button className="icon-button import-script-button" aria-label="Import script" title="Import script (I)" onClick={onImport}><Upload size={18} /></button><div className="toolbar-title-group"><h1 id="card-title" className="toolbar-card-title" title={card?.title}>{card?.title || 'Cue reader'}</h1>{card?.phase && <span className="current-phase" title={[card.phase, card.time].filter(Boolean).join(' · ')}>{card.phase}{card.time ? ` · ${card.time}` : ''}</span>}</div></div>
    <button className="reader-progress" onClick={onJump} aria-label={`Card ${totalCards ? cardIndex + 1 : 0} of ${totalCards}, block ${card?.blocks.length ? blockIndex + 1 : 0} of ${card?.blocks.length ?? 0}, ${progress} percent. Open card index`} title="Card index (G) · progress excludes references"><span>{totalCards ? cardIndex + 1 : 0}/{totalCards}</span><span className="block-progress">Block {card?.blocks.length ? blockIndex + 1 : 0}/{card?.blocks.length ?? 0}</span></button>
    <div className="toolbar-tools">
      <button className="references-button" disabled={!referenceCount} aria-label={`Open references (${referenceCount})`} title="References (R)" onClick={onReferences}><BookMarked size={17} /><span>References <span className="reference-count">{referenceCount}</span></span></button>
      <div className="font-menu" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFontOpen(false); }}>
        <button className="icon-button font-toggle" aria-label="Text size" title="Text size" aria-expanded={fontOpen} aria-controls="font-panel" onClick={() => setFontOpen(!fontOpen)}>Aa</button>
        {fontOpen && <div id="font-panel" className="font-panel" role="group" aria-label="Text size controls"><span>Text size</span><div className="font-controls"><button onClick={() => resize(-2)} disabled={fontSize <= 18} aria-label="Decrease font size">A−</button><output aria-live="polite">{fontSize}</output><button onClick={() => resize(2)} disabled={fontSize >= 36} aria-label="Increase font size">A+</button></div></div>}
      </div>
      <button className="icon-button" title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={onTheme}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
      <button className="icon-button" aria-label="Reader settings" title="Reader settings" onClick={onSettings}><Settings2 size={18} /></button>
    </div>
  </header>;
}
