import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Moon, Sun, Upload } from 'lucide-react';
import { CardView } from './components/CardView';
import { ImportModal } from './components/ImportModal';
import { CardJumpDrawer } from './components/CardJumpDrawer';
import { parseDeck } from './lib/parseDeck';
import { defaultState, readState, STORAGE_KEY } from './lib/storage';

export default function App() {
  const [state, setState] = useState(readState);
  const [importOpen, setImportOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const main = useRef<HTMLElement>(null);
  const deck = useMemo(() => parseDeck(state.markdown), [state.markdown]);
  const index = Math.min(state.index, Math.max(0, deck.cards.length - 1));
  const card = deck.cards[index];
  const progress = deck.cards.length ? Math.round((index + 1) / deck.cards.length * 100) : 0;
  const modalOpen = importOpen || jumpOpen;

  function goTo(target: number) {
    setFontOpen(false);
    setState(s => ({ ...s, index: Math.max(0, Math.min(target, deck.cards.length - 1)) }));
  }
  function resize(delta: number) { setState(s => ({ ...s, fontSize: Math.max(18, Math.min(36, s.fontSize + delta)) })); }

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'dark' ? '#111413' : '#f7f9f7');
  }, [state.theme]);
  useEffect(() => {
    const timer = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); setSaveError(false); }
      catch { setSaveError(true); }
    }, 180);
    return () => clearTimeout(timer);
  }, [state]);
  useEffect(() => { main.current?.scrollTo({ top: 0 }); }, [index, state.markdown]);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      const target = event.target;
      if (modalOpen || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]'))) return;
      if (event.key === ' ' && target instanceof HTMLElement && target.closest('button, a, summary')) return;
      switch (event.key) {
        case 'ArrowRight': case ' ': event.preventDefault(); goTo(index + 1); break;
        case 'ArrowLeft': event.preventDefault(); goTo(index - 1); break;
        case 'Home': event.preventDefault(); goTo(0); break;
        case 'End': event.preventDefault(); goTo(deck.cards.length - 1); break;
        case '+': case '=': event.preventDefault(); resize(2); break;
        case '-': event.preventDefault(); resize(-2); break;
        case 'g': case 'G': event.preventDefault(); setFontOpen(false); setJumpOpen(true); break;
        case 'i': case 'I': event.preventDefault(); setFontOpen(false); setImportOpen(true); break;
        case 'Escape': setFontOpen(false); break;
      }
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });

  return <div className="app-shell" style={{ '--spoken-size': `${state.fontSize / 16}rem`, '--code-size': `${state.fontSize * .65 / 16}rem` } as CSSProperties}>
    <a className="skip-link" href="#script">Skip to script</a>
    <header className="reader-toolbar">
      <div className="toolbar-script">
        <button className="icon-button import-script-button" aria-label="Import script" title="Import script (I)" onClick={() => { setFontOpen(false); setImportOpen(true); }}><Upload size={18} /></button>
        {card && <h1 id="card-title" className="toolbar-card-title" title={card.title}>{card.title}</h1>}
      </div>
      <div className="font-menu" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFontOpen(false); }}>
        <button className="icon-button font-toggle" aria-label="Text size" title="Text size" aria-expanded={fontOpen} aria-controls="font-panel" onClick={() => setFontOpen(open => !open)}>Aa</button>
        {fontOpen && <div id="font-panel" className="font-panel" role="group" aria-label="Text size controls">
          <span>Text size</span><div className="font-controls"><button onClick={() => resize(-2)} disabled={state.fontSize <= 18} aria-label="Decrease font size">A−</button><output aria-live="polite">{state.fontSize}</output><button onClick={() => resize(2)} disabled={state.fontSize >= 36} aria-label="Increase font size">A+</button></div>
        </div>}
      </div>
      <button className="icon-button" title={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} mode`} aria-label={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} mode`} onClick={() => { setFontOpen(false); setState(s => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' })); }}>{state.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
      <button className="reader-progress" onClick={() => { setFontOpen(false); setJumpOpen(true); }} aria-label={`Card ${deck.cards.length ? index + 1 : 0} of ${deck.cards.length}, ${progress} percent. Open card index`} title="Card index (G)"><span>{deck.cards.length ? index + 1 : 0}/{deck.cards.length}</span><span className="percent">{progress}%</span></button>
    </header>
    {saveError && <p className="storage-warning" role="status">Changes are saved for this session only.</p>}
    <main ref={main} id="script" className="reader-main" tabIndex={-1} onPointerDown={() => setFontOpen(false)}>
      <div className="reader-container w-full">
        {card ? <CardView card={card} theme={state.theme} checks={state.checks} onCheck={(key, value) => setState(s => ({ ...s, checks: { ...s.checks, [key]: value } }))} /> : <div className="empty-deck"><h1>Open a script</h1><button className="primary-button" onClick={() => setImportOpen(true)}>Import script</button><button className="text-button" onClick={() => setState({ ...defaultState })}>Load demo</button></div>}
      </div>
    </main>
    <ImportModal open={importOpen} onClose={() => setImportOpen(false)} onImport={markdown => setState(s => ({ ...s, markdown, index: 0, checks: {} }))} />
    <CardJumpDrawer open={jumpOpen} onClose={() => setJumpOpen(false)} deck={deck} current={index} onJump={goTo} onImport={() => { setJumpOpen(false); setImportOpen(true); }} />
  </div>;
}
