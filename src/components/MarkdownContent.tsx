import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from './CodeBlock';
import { rehypeCodeFileHeaders } from '../lib/rehypeCodeFileHeaders';

type AstNode = { type: string; value?: string; children?: AstNode[]; tagName?: string; properties?: Record<string, unknown> };
function textContent(node: AstNode): string {
  return node.value ?? node.children?.map(textContent).join('') ?? '';
}

export function MarkdownContent({ markdown, theme, prefix, checks, onCheck, codeFileHeaders = false }: {
  markdown: string;
  theme: 'dark' | 'light';
  prefix: string;
  checks: Record<string, boolean>;
  onCheck: (key: string, value: boolean) => void;
  codeFileHeaders?: boolean;
}) {
  return <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={codeFileHeaders ? [rehypeCodeFileHeaders] : []} skipHtml components={{
    code({ node, children, className, ...props }) {
      const isFilePath = /^\/(?:src\/|prisma\/|tests\/|package\.json)/.test(node ? textContent(node as AstNode) : String(children));
      return <code {...props} className={[className, isFilePath ? 'inline-file-path font-semibold' : ''].filter(Boolean).join(' ') || undefined}>{isFilePath ? <span className="text-[1.12em]">{children}</span> : children}</code>;
    },
    pre({ node, children }) {
      const codeNode = node?.children.find(n => n.type === 'element' && n.tagName === 'code');
      if (codeNode?.type !== 'element') return <pre>{children}</pre>;
      const classes = codeNode.properties.className;
      const language = Array.isArray(classes) ? String(classes.find(c => String(c).startsWith('language-')) ?? '').replace('language-', '') : '';
      return <CodeBlock code={textContent(codeNode as AstNode).replace(/\n$/, '')} language={language || 'text'} theme={theme} filePath={typeof node?.properties.dataFilePath === 'string' ? node.properties.dataFilePath : undefined} filePart={typeof node?.properties.dataFilePart === 'string' ? node.properties.dataFilePart : undefined} />;
    },
    input() { return null; },
    li({ node, children, className, ...props }) {
      const checkbox = node?.children.find(n => n.type === 'element' && n.tagName === 'input' && n.properties.type === 'checkbox');
      if (checkbox?.type !== 'element') return <li className={className} {...props}>{children}</li>;
      const key = `${prefix}:${node?.position?.start.offset ?? 0}`;
      return <li className="task-list-item"><input type="checkbox" aria-label={textContent(node as AstNode).trim()} checked={checks[key] ?? Boolean(checkbox.properties.checked)} onChange={event => onCheck(key, event.target.checked)} /><div>{children}</div></li>;
    },
    a({ node: _node, ...props }) { return <a {...props} target="_blank" rel="noreferrer" />; },
    table({ children }) { return <div className="table-scroll"><table>{children}</table></div>; },
  }}>{markdown}</Markdown>;
}
