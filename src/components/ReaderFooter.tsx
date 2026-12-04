import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import type { ScriptBlock, ScriptCard } from '../lib/scriptTypes';
import type { ReminderSettings } from '../lib/storage';
import { blockReminders } from '../lib/reminders';
import { cardPreview } from '../lib/parseDeck';
import { formatElapsed, useStopwatch } from '../hooks/useStopwatch';

export function ReaderFooter({ block, previous, next, progress, reminders, onPrevious, onNext }: { block?: ScriptBlock; previous?: ScriptCard; next?: ScriptCard; progress: number; reminders: ReminderSettings; onPrevious: () => void; onNext: () => void }) {
  const stopwatch = useStopwatch();
  const cues = blockReminders(block, reminders);
  return <footer className="reader-footer">
    <div className="footer-progress" role="progressbar" aria-label="Script progress, excluding references" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div>
    <div className="manual-timer" role="group" aria-label="Manual timer"><Timer size={15} aria-hidden="true" /><output aria-label="Elapsed time">{formatElapsed(stopwatch.elapsed)}</output><button aria-label={stopwatch.running ? 'Pause timer' : 'Start timer'} title={stopwatch.running ? 'Pause timer' : 'Start timer'} onClick={stopwatch.toggle}>{stopwatch.running ? <Pause size={14} /> : <Play size={14} />}</button><button aria-label="Reset timer" title="Reset timer" onClick={stopwatch.reset}><RotateCcw size={14} /></button></div>
    <div className="reading-reminders" aria-label="Reading reminders">{cues.map(cue => <span key={cue}>{cue}</span>)}</div>
    <nav className="card-navigation" aria-label="Recording cards"><span className="footer-percent">{progress}%</span><button className="previous-card" disabled={!previous} onClick={onPrevious} title={previous?.title} aria-label="Previous card"><ChevronLeft size={16} /><span>Previous</span></button><button className="next-card-preview" disabled={!next} onClick={onNext} title={next ? cardPreview(next) : 'End of script'} aria-label={next ? `Next card: ${next.number} — ${next.title}` : 'End of script'}><span className="preview-label">{next ? 'Next' : 'End of script'}</span>{next && <><span className="preview-title">{next.title}</span><ChevronRight size={15} /></>}</button></nav>
  </footer>;
}
