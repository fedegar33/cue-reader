import { Eye, Plus, Replace, Trash2 } from 'lucide-react';
import type { BlockMetadata } from '../lib/scriptTypes';

export interface CodeFileInfo extends BlockMetadata { part?: string; operation?: string; readOnly?: boolean }

export function CodeFileHeader({ file, symbol, lines, target, part, operation, readOnly }: CodeFileInfo) {
  const OperationIcon = operation === 'DELETE' ? Trash2 : operation === 'REPLACE' ? Replace : Plus;
  return <div className={['code-file-header', operation ? `file-operation-${operation.toLowerCase()}` : ''].filter(Boolean).join(' ')}>
    <div className="file-header-main">
      {operation && <span className="file-operation"><OperationIcon size={14} aria-hidden="true" />EDIT · {operation}</span>}
      {readOnly && <span className="file-operation"><Eye size={14} aria-hidden="true" />Read Only</span>}
      {file && <span className="code-file-path">{file}</span>}
    </div>
    <div className="file-header-details">
      {symbol && <span className="code-file-part" title="Symbol">{symbol}</span>}
      {lines && <span className="code-file-part" title="Source lines">Lines {lines}</span>}
      {target && <span className="code-file-part file-target" title="Code target"><span className="metadata-label">Target: </span>{target}</span>}
      {part && <span className="code-file-part">{part}</span>}
    </div>
  </div>;
}
