import type { CueCard } from '../lib/parseDeck';
import { MarkdownContent } from './MarkdownContent';

const cueInfo = {
  SAY: 'Say',
  PREDICT: 'Predict',
  VERIFY: 'Verify',
  DECISION: 'Decision',
  DO: 'Do',
  CODE: 'Code',
  FREE: '',
};

export function CardView({ card, theme, checks, onCheck }: { card: CueCard; theme: 'dark' | 'light'; checks: Record<string, boolean>; onCheck: (key: string, value: boolean) => void }) {
  return <article className="cue-card" aria-labelledby="card-title">
    <div className="card-heading">
      <h1 id="card-title">{card.title}</h1>
    </div>
    <div className="cue-sections">{card.sections.length ? card.sections.map((section, i) => {
      const label = cueInfo[section.kind];
      return <section key={i} className={`cue-section cue-${section.kind.toLowerCase()}`} aria-label={label || 'Notes'}>
        {label && <div className="cue-label"><span>{label}</span></div>}
        <div className="markdown"><MarkdownContent markdown={section.markdown} theme={theme} prefix={`${card.id}:${i}`} checks={checks} onCheck={onCheck} /></div>
      </section>;
    }) : <p className="muted">This card is blank. Continue when you're ready.</p>}</div>
  </article>;
}
