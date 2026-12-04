import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { HighlighterCore, ThemedToken } from 'shiki/core';
import { isHighlightedLine, parseCodeMeta } from '../lib/codeMeta';
import { CodeFileHeader } from './CodeFileHeader';
import type { CodeFileInfo } from './CodeFileHeader';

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

interface CodeBlockProps {
  code: string;
  language?: string;
  theme: 'dark' | 'light';
  filePath?: string;
  filePart?: string;
  fileInfo?: CodeFileInfo;
  meta?: string;
  showLineNumbers?: boolean;
}

export function CodeBlock({ code, language = 'text', theme, filePath, filePart, fileInfo, meta, showLineNumbers = true }: CodeBlockProps) {
  const [highlighted, setHighlighted] = useState<{ code: string; theme: string; tokens: ThemedToken[][] }>();
  const [copyStatus, setCopyStatus] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lang = aliases[language.toLowerCase()] ?? 'text';
  const lineMeta = parseCodeMeta(meta);
  // A snippet without a known offset must not imply source-file line numbers.
  const requestedStart = Number(meta?.match(/\bstartLine\s*=\s*(\d+)\b/)?.[1]);
  const sourceNumbered = showLineNumbers && Number.isSafeInteger(requestedStart) && requestedStart > 0;
  const file: CodeFileInfo = { ...fileInfo, ...(filePath ? { file: filePath } : {}), ...(filePart ? { part: filePart } : {}) };
  const hasFileHeader = Boolean(file.file || file.part || file.symbol || file.lines || file.target || file.operation || file.readOnly);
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
    {hasFileHeader && <CodeFileHeader {...file} />}
    <div className="code-toolbar"><span>{language || 'text'}</span><button onClick={copy} title="Copy code" aria-label="Copy code">{copyStatus === 'Copied' ? <Check size={14} /> : <Copy size={14} />}<span aria-live="polite">{copyStatus || 'Copy'}</span></button></div>
    <pre tabIndex={0} aria-label={`${language} code`} className={lineMeta.highlightRanges.length ? 'has-highlighted-lines' : undefined}><code>{code.split('\n').map((line, i) => {
      const diff = lang === 'diff' && line.startsWith('+') ? 'diff-add' : lang === 'diff' && line.startsWith('-') ? 'diff-remove' : '';
      const highlightedLine = isHighlightedLine(i + 1, lineMeta);
      const className = ['code-line', diff, highlightedLine ? 'highlighted-line' : ''].filter(Boolean).join(' ');
      return <span key={i} className={className} data-line={lineMeta.startLine + i}>
        {sourceNumbered && <span className="line-number" aria-hidden="true">{lineMeta.startLine + i}</span>}
        <span className="line-content">{tokens?.[i]?.length ? tokens[i].map((token, j) => <span key={j} style={{ color: token.color, fontStyle: token.fontStyle && (token.fontStyle & 1) ? 'italic' : undefined, fontWeight: token.fontStyle && (token.fontStyle & 2) ? 700 : undefined, textDecoration: token.fontStyle && (token.fontStyle & 4) ? 'underline' : undefined }}>{token.content}</span>) : line || '\u00a0'}</span>
      </span>;
    })}</code></pre>
  </div>;
}
