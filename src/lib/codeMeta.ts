export interface CodeMeta {
  startLine: number;
  highlightRanges: Array<readonly [number, number]>;
}

/** Highlight positions are relative to the snippet, independently of startLine. */
export function parseCodeMeta(meta = ''): CodeMeta {
  const requestedStart = Number(meta.match(/\bstartLine\s*=\s*(\d+)\b/)?.[1]);
  const startLine = Number.isSafeInteger(requestedStart) && requestedStart > 0 ? requestedStart : 1;
  const highlightRanges: CodeMeta['highlightRanges'] = [];
  const selections = meta.match(/\{([^}]+)\}/)?.[1] ?? '';
  for (const selection of selections.split(',')) {
    const range = selection.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!range) continue;
    const first = Number(range[1]);
    const last = Number(range[2] ?? range[1]);
    if (Number.isSafeInteger(first) && Number.isSafeInteger(last) && first > 0 && last >= first) highlightRanges.push([first, last]);
  }
  return { startLine, highlightRanges };
}

export function isHighlightedLine(line: number, meta: CodeMeta) {
  return meta.highlightRanges.some(([first, last]) => line >= first && line <= last);
}
