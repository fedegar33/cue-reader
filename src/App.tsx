import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { CardView } from './components/CardView';
import { ImportModal } from './components/ImportModal';
import { CardJumpDrawer } from './components/CardJumpDrawer';
import { ReferencesDrawer } from './components/ReferencesDrawer';
import { SettingsModal } from './components/SettingsModal';
import { ReaderToolbar } from './components/ReaderToolbar';
import { ReaderFooter } from './components/ReaderFooter';
import { ScriptErrors } from './components/ScriptErrors';
import { parseDeck } from './lib/parseDeck';
import { clampPosition, deckProgress, moveBlock } from './lib/navigation';
import { defaultState, readState, STORAGE_KEY } from './lib/storage';

export default function App() {
  const [state, setState] = useState(readState);
  const [importOpen, setImportOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [referencesOpen, setReferencesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const main = useRef<HTMLElement>(null);
  const focusAfterImport = useRef(false);
  const lastScroll = useRef({ cardId: '', markdown: '' });
  const deck = useMemo(() => parseDeck(state.markdown), [state.markdown]);
  const position = clampPosition(deck.cards, { cardIndex: state.index, blockIndex: state.blockIndex });
  const { cardIndex: index, blockIndex } = position;
  const card = deck.cards[index];
  const progress = deckProgress(deck.cards, position);
  const modalOpen = importOpen || jumpOpen || referencesOpen || settingsOpen;

  const goTo = useCallback((target: number) => {
    setFontOpen(false);
    const next = clampPosition(deck.cards, { cardIndex: target, blockIndex: 0 });
    setState(state => ({ ...state, index: next.cardIndex, blockIndex: next.blockIndex }));
  }, [deck.cards]);
  const stepBlock = useCallback((direction: 1 | -1) => {
    setFontOpen(false);
    setState(state => {
      const next = moveBlock(deck.cards, { cardIndex: state.index, blockIndex: state.blockIndex }, direction);
      return { ...state, index: next.cardIndex, blockIndex: next.blockIndex };
    });
  }, [deck.cards]);
  const resize = useCallback((delta: number) => setState(state => ({ ...state, fontSize: Math.max(18, Math.min(36, state.fontSize + delta)) })), []);
  const onCheck = useCallback((key: string, value: boolean) => setState(state => ({ ...state, checks: { ...state.checks, [key]: value } })), []);

  useEffect(() => {
    if (!modalOpen && focusAfterImport.current) {
      focusAfterImport.current = false;
      main.current?.focus({ preventScroll: true });
    }
  }, [modalOpen]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'dark' ? '#111413' : '#f7f9f7');
  }, [state.theme]);
  useEffect(() => {
    function persist() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); setSaveError(false); }
      catch { setSaveError(true); }
    }
    const timer = setTimeout(persist, 180);
    window.addEventListener('pagehide', persist);
    return () => { clearTimeout(timer); window.removeEventListener('pagehide', persist); };
  }, [state]);

  const cardId = card?.id;
  useEffect(() => {
    const container = main.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`[data-block-index="${blockIndex}"]`);
    const changedCard = lastScroll.current.cardId !== cardId || lastScroll.current.markdown !== state.markdown;
    lastScroll.current = { cardId: cardId ?? '', markdown: state.markdown };
    if (changedCard && blockIndex === 0) { container.scrollTo({ top: 0, behavior: 'instant' }); return; }
    if (!target) return;
    const viewport = container.getBoundingClientRect();
    const bounds = target.getBoundingClientRect();
    if (bounds.top >= viewport.top + 8 && bounds.bottom <= viewport.bottom - 8) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    container.scrollTo({ top: Math.max(0, container.scrollTop + bounds.top - viewport.top - 12), behavior: !changedCard && state.settings.smoothScroll && !reduceMotion ? 'smooth' : 'instant' });
  }, [blockIndex, cardId, state.markdown, state.settings.smoothScroll]);

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      const target = event.target;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="slider"]'))) return;
      // R toggles its own panel; other navigation stays paused in every modal.
      if (referencesOpen && event.key.toLowerCase() === 'r') { event.preventDefault(); setReferencesOpen(false); return; }
      if (modalOpen) return;
      if (event.key === ' ' && target instanceof HTMLElement && target.closest('button, a, summary')) return;
      switch (event.key) {
        case ' ': event.preventDefault(); stepBlock(event.shiftKey ? -1 : 1); break;
        case 'ArrowRight': event.preventDefault(); goTo(index + 1); break;
        case 'ArrowLeft': event.preventDefault(); goTo(index - 1); break;
        case 'Home': event.preventDefault(); goTo(0); break;
        case 'End': event.preventDefault(); goTo(deck.cards.length - 1); break;
        case '+': case '=': event.preventDefault(); resize(2); break;
        case '-': event.preventDefault(); resize(-2); break;
        case 'g': case 'G': event.preventDefault(); setFontOpen(false); setJumpOpen(true); break;
        case 'r': case 'R': event.preventDefault(); setFontOpen(false); setReferencesOpen(true); break;
        case 'i': case 'I': event.preventDefault(); setFontOpen(false); setImportOpen(true); break;
        case 'Escape': setFontOpen(false); break;
      }
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [modalOpen, referencesOpen, index, deck.cards.length, goTo, stepBlock, resize]);

  return <div className="app-shell" style={{ '--spoken-size': `${state.fontSize / 16}rem`, '--code-size': `${state.fontSize * .65 / 16}rem` } as CSSProperties}>
    <a className="skip-link" href="#script">Skip to script</a>
    <ReaderToolbar card={card} cardIndex={index} totalCards={deck.cards.length} blockIndex={blockIndex} progress={progress} referenceCount={deck.references.length} theme={state.theme} fontSize={state.fontSize} fontOpen={fontOpen} setFontOpen={setFontOpen} resize={resize} onImport={() => { setFontOpen(false); setImportOpen(true); }} onJump={() => { setFontOpen(false); setJumpOpen(true); }} onReferences={() => { setFontOpen(false); setReferencesOpen(true); }} onSettings={() => { setFontOpen(false); setSettingsOpen(true); }} onTheme={() => { setFontOpen(false); setState(state => ({ ...state, theme: state.theme === 'dark' ? 'light' : 'dark' })); }} />
    {saveError && <p className="storage-warning" role="status">Changes are saved for this session only.</p>}
    <main ref={main} id="script" className="reader-main" tabIndex={-1} onPointerDown={() => setFontOpen(false)}>
      <div className="reader-container w-full">
        <ScriptErrors diagnostics={deck.diagnostics} />
        {card ? <CardView card={card} theme={state.theme} checks={state.checks} onCheck={onCheck} activeBlock={blockIndex} onBlockSelect={blockIndex => setState(state => ({ ...state, blockIndex }))} showLineNumbers={state.settings.lineNumbers} /> : <div className="empty-deck"><h1>{deck.references.length ? 'Your reference cards are ready' : 'Open a script'}</h1>{deck.references.length > 0 && <button className="text-button" onClick={() => setReferencesOpen(true)}>Open references</button>}<button className="primary-button" onClick={() => setImportOpen(true)}>Import script</button><button className="text-button" onClick={() => setState({ ...defaultState, theme: state.theme, fontSize: state.fontSize, settings: state.settings })}>Load demo</button></div>}
      </div>
    </main>
    <ReaderFooter block={card?.blocks[blockIndex]} previous={deck.cards[index - 1]} next={deck.cards[index + 1]} progress={progress} reminders={state.settings.reminders} onPrevious={() => goTo(index - 1)} onNext={() => goTo(index + 1)} />
    <ImportModal open={importOpen} onClose={() => setImportOpen(false)} onImport={markdown => { focusAfterImport.current = true; setState(state => ({ ...state, markdown, index: 0, blockIndex: 0, checks: {} })); }} />
    <CardJumpDrawer open={jumpOpen} onClose={() => setJumpOpen(false)} deck={deck} current={index} onJump={goTo} onImport={() => { setJumpOpen(false); setImportOpen(true); }} />
    <ReferencesDrawer open={referencesOpen} onClose={() => setReferencesOpen(false)} cards={deck.references} theme={state.theme} checks={state.checks} onCheck={onCheck} showLineNumbers={state.settings.lineNumbers} />
    <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={state.settings} onChange={settings => setState(state => ({ ...state, settings }))} />
  </div>;
}
