import type { ScriptCard } from '../lib/scriptTypes';
import { blockPresentation } from '../lib/blockPresentation';
import { MarkdownContent } from './MarkdownContent';
import { CodeFileHeader } from './CodeFileHeader';
import type { CodeFileInfo } from './CodeFileHeader';

interface CardViewProps {
  card: ScriptCard;
  theme: 'dark' | 'light';
  checks: Record<string, boolean>;
  onCheck: (key: string, value: boolean) => void;
  activeBlock?: number;
  onBlockSelect?: (index: number) => void;
  showLineNumbers?: boolean;
  labelledBy?: string;
}

export function CardView({ card, theme, checks, onCheck, activeBlock, onBlockSelect, showLineNumbers = true, labelledBy = 'card-title' }: CardViewProps) {
  const speechOnly = card.blocks.length > 0 && card.blocks.every(block => block.type === 'SAY');
  return <article className={`cue-card ${speechOnly ? 'speech-only' : ''}`} aria-labelledby={labelledBy}>
    <div className="cue-sections">{card.blocks.length ? card.blocks.map((block, index) => {
      const { icon: Icon, label, tone, compact } = blockPresentation(block);
      const activeClass = activeBlock === undefined ? '' : index === activeBlock ? 'block-active' : 'block-inactive';
      const hasFence = /^ {0,3}(?:`{3,}|~{3,})/m.test(block.markdown);
      const inlineAction = block.type === 'ACTION' && !hasFence && !block.metadata.where && !/^\s*[-*+]\s/m.test(block.markdown) && !block.markdown.includes('\n\n');
      const fileInfo: CodeFileInfo | undefined = block.type === 'SHOW' || block.type === 'EDIT' || block.type === 'CODE'
        ? { ...block.metadata, operation: block.type === 'EDIT' ? block.subtype : undefined, readOnly: block.type === 'SHOW' } : undefined;
      const location = block.type === 'ACTION' && block.metadata.where && <div className="action-location"><span>Where</span><div className="action-location-value"><MarkdownContent markdown={block.metadata.where} theme={theme} prefix={`${block.id}:where`} checks={checks} onCheck={onCheck} /></div></div>;
      return <section key={block.id} data-block-index={index} data-block-type={block.type} data-block-subtype={block.subtype} className={`cue-section cue-${block.type.toLowerCase()} tone-${tone} ${compact ? 'compact-cue' : 'spoken-cue'} ${inlineAction ? 'inline-action' : ''} ${activeClass}`} aria-label={label} aria-current={index === activeBlock ? 'step' : undefined} onClick={() => onBlockSelect?.(index)}>
        <div className="cue-label"><button type="button" className="block-badge" onClick={event => { event.stopPropagation(); onBlockSelect?.(index); event.currentTarget.closest<HTMLElement>('main')?.focus({ preventScroll: true }); }} disabled={!onBlockSelect} aria-label={`Select block ${index + 1}: ${label}`}><Icon size={16} aria-hidden="true" /><span>{label}</span></button></div>
        <div className="markdown">
          {fileInfo && !hasFence && Object.values(fileInfo).some(Boolean) && <CodeFileHeader {...fileInfo} />}
          {block.type === 'ACTION' && block.metadata.target && <div className="action-target"><MarkdownContent markdown={block.metadata.target} theme={theme} prefix={`${block.id}:target`} checks={checks} onCheck={onCheck} /></div>}
          {hasFence && location}
          {block.markdown && <MarkdownContent markdown={block.markdown} theme={theme} prefix={`${card.id}:${index}`} checks={checks} onCheck={onCheck} interactiveChecks={block.type !== 'EXPECT'} codeFileHeaders={block.type === 'CODE' || block.type === 'SHOW' || block.type === 'EDIT'} fileInfo={hasFence ? fileInfo : undefined} showLineNumbers={showLineNumbers} />}
          {!hasFence && location}
        </div>
      </section>;
    }) : <p className="muted">This card is blank. Continue when you're ready.</p>}</div>
  </article>;
}
