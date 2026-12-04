import { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { parseDeck } from '../lib/parseDeck';
import { exampleMarkdown } from '../data/example';
import { exampleV2Markdown } from '../data/exampleV2';
import { Dialog } from './Dialog';
import { ScriptErrors } from './ScriptErrors';
import ledgercartExample from '../../examples/ledgercart-example.md?raw';

export function ImportModal({ open, onClose, onImport }: { open: boolean; onClose: () => void; onImport: (markdown: string) => void }) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [filename, setFilename] = useState('');
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const parsed = parseDeck(draft);
  const count = parsed.cards.length;
  const referenceCount = parsed.references.length;
  function apply(markdown: string) {
    const deck = parseDeck(markdown);
    if (deck.diagnostics.length) { setError('Resolve the format issues below before opening this script.'); return; }
    if (!deck.cards.length && !deck.references.length) { setError('Add some Markdown before opening your script.'); return; }
    onImport(markdown); onClose(); setError(''); setDraft(''); setFilename('');
  }
  async function readFile(file?: File) {
    if (!file) return;
    if (!/\.(md|markdown)$/i.test(file.name)) { setError('Please choose a .md or .markdown file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Choose a script smaller than 5 MB.'); return; }
    try { setDraft(await file.text()); setFilename(file.name); setError(''); }
    catch { setError('This file could not be read. Try pasting its content below.'); }
  }
  async function loadAttached() {
    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}ledgercart-reconciliation.md`);
      if (!response.ok) throw new Error('Could not load');
      const markdown = await response.text();
      if (!markdown.startsWith('# LedgerCart')) throw new Error('Invalid script');
      setDraft(markdown); setFilename('ledgercart-reconciliation.md'); setError('');
    } catch { setError('The sample could not be loaded. You can still upload your own copy.'); }
    finally { setLoading(false); }
  }
  return <Dialog open={open} onClose={onClose} className="import-modal" labelledBy="import-title">
    <div className="modal-header"><div><span className="eyebrow">A FRESH TAKE</span><h2 id="import-title">Bring your own script.</h2></div><button className="icon-button" aria-label="Close import" onClick={onClose}><X size={20} /></button></div>
    <p className="modal-description">Drop in your Markdown. We'll take care of the cue cards.</p>
    <div className={`drop-zone ${dragging ? 'dragging' : ''}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); void readFile(e.dataTransfer.files[0]); }}>
      <Upload size={25} strokeWidth={1.5} /><button className="file-select" onClick={() => input.current?.click()}>Choose a Markdown file</button><span>{filename || 'or drag & drop it here · .md, up to 5 MB'}</span>
      <input ref={input} type="file" accept=".md,.markdown,text/markdown" className="sr-only" tabIndex={-1} aria-label="Upload Markdown file" onChange={e => { void readFile(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
    <div className="paste-heading"><label htmlFor="markdown-input">Or paste Markdown</label><span>{count || referenceCount ? `${count} ${count === 1 ? 'card' : 'cards'}${referenceCount ? ` · ${referenceCount} ${referenceCount === 1 ? 'reference' : 'references'}` : ''} detected` : 'Phase → Card → Blocks'}</span></div>
    <textarea id="markdown-input" value={draft} onChange={e => { setDraft(e.target.value); setError(''); }} placeholder={'# My walkthrough\n\n## Phase: Introduction\n\n### Card: Start here\n> Duration: 30s\n\n#### SAY\nLet’s walk through this together.'} spellCheck={false} aria-invalid={parsed.diagnostics.length > 0} />
    <div className="sample-options"><FileText size={15} /><span>Try a script:</span><button onClick={() => { setDraft(ledgercartExample); setFilename('ledgercart-example.md'); setError(''); }}>LedgerCart example</button><span className="sample-divider">/</span><button onClick={() => { setDraft(exampleMarkdown); setFilename('Quick demo'); setError(''); }}>Quick demo</button><span className="sample-divider">/</span><button onClick={() => { setDraft(exampleV2Markdown); setFilename('Chronological v2'); setError(''); }}>Chronological v2</button><span className="sample-divider">/</span><button disabled={loading} onClick={() => void loadAttached()}>{loading ? 'Loading…' : 'Legacy LedgerCart'}</button></div>
    <ScriptErrors diagnostics={parsed.diagnostics} />
    {error && <p className="error-message" role="alert">{error}</p>}
    <div className="modal-footer"><span>Progress stays on this device.</span><button className="primary-button" disabled={!draft.trim() || parsed.diagnostics.length > 0} onClick={() => apply(draft)}>Open script</button></div>
  </Dialog>;
}
