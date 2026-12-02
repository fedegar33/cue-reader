import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { HighlighterCore, ThemedToken } from 'shiki/core';

let highlighterPromise: Promise<HighlighterCore> | undefined;
function getHighlighter() {
  highlighterPromise ??= Promise.all([
    import('shiki/core'), import('shiki/engine/javascript'),
  ]).then(([{ createHighlighterCore }, { createJavaScriptRegexEngine }]) => createHighlighterCore({
    engine: createJavaScriptRegexEngine(),
    themes: [import('shiki/themes/github-dark.mjs'), import('shiki/themes/github-light.mjs')],
    langs: [import('shiki/langs/typescript.mjs'), import('shiki/langs/tsx.mjs'), import('shiki/langs/bash.mjs'), import('shiki/langs/json.mjs'), import('shiki/langs/prisma.mjs'), import('shiki/langs/diff.mjs')],
  }));
  return highlighterPromise;
}
const aliases: Record<string, string> = { ts: 'typescript', tsx: 'tsx', typescript: 'typescript', bash: 'bash', sh: 'bash', shell: 'bash', json: 'json', prisma: 'prisma', diff: 'diff' };

export function CodeBlock({ code, language = 'text', theme, filePath, filePart }: { code: string; language?: string; theme: 'dark' | 'light'; filePath?: string; filePart?: string }) {
  const [highlighted, setHighlighted] = useState<{ code: string; theme: string; tokens: ThemedToken[][] }>();
  const [copyStatus, setCopyStatus] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lang = aliases[language.toLowerCase()] ?? 'text';
  useEffect(() => {
    let active = true;
    getHighlighter().then(highlighter => {
      const { tokens } = highlighter.codeToTokens(code, { lang, theme: theme === 'dark' ? 'github-dark' : 'github-light' });
      if (active) setHighlighted({ code, theme, tokens });
    }).catch(() => { if (active) setHighlighted(undefined); });
    return () => { active = false; };
  }, [code, lang, theme]);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try { await navigator.clipboard.writeText(code); setCopyStatus('Copied'); }
    catch { setCopyStatus('Copy unavailable'); }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopyStatus(''), 2200);
  }
  const tokens = highlighted?.code === code && highlighted.theme === theme ? highlighted.tokens : undefined;
  return <div className="code-block">
    {filePath && <div className="code-file-header"><span className="code-file-path">{filePath}</span>{filePart && <span className="code-file-part">{filePart}</span>}</div>}
    <div className="code-toolbar"><span>{language || 'text'}</span><button onClick={copy} title="Copy code" aria-label="Copy code">{copyStatus === 'Copied' ? <Check size={14} /> : <Copy size={14} />}<span aria-live="polite">{copyStatus || 'Copy'}</span></button></div>
    <pre tabIndex={0} aria-label={`${language} code`}><code>{code.split('\n').map((line, i) => <span key={i} className={`code-line ${lang === 'diff' && line.startsWith('+') ? 'diff-add' : lang === 'diff' && line.startsWith('-') ? 'diff-remove' : ''}`}>
      <span className="line-number" aria-hidden="true">{i + 1}</span><span className="line-content">{tokens?.[i] ? tokens[i].map((token, j) => <span key={j} style={{ color: token.color, fontStyle: token.fontStyle && (token.fontStyle & 1) ? 'italic' : undefined, fontWeight: token.fontStyle && (token.fontStyle & 2) ? 700 : undefined }}>{token.content}</span>) : line || '\u00a0'}</span>
    </span>)}</code></pre>
  </div>;
}
