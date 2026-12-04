import { X } from 'lucide-react';
import type { ReaderSettings } from '../lib/storage';
import { Dialog } from './Dialog';

export function SettingsModal({ open, onClose, settings, onChange }: { open: boolean; onClose: () => void; settings: ReaderSettings; onChange: (settings: ReaderSettings) => void }) {
  return <Dialog open={open} onClose={onClose} className="settings-modal" labelledBy="settings-title">
    <div className="modal-header"><h2 id="settings-title">Reader settings</h2><button className="icon-button" aria-label="Close settings" onClick={onClose}><X size={20} /></button></div>
    <fieldset className="setting-group"><legend>Code & reading</legend>
      <label><span>Show line numbers</span><input type="checkbox" checked={settings.lineNumbers} onChange={event => onChange({ ...settings, lineNumbers: event.target.checked })} /></label>
      <label><span>Smooth auto-scroll<small>Respects your system's reduced motion setting.</small></span><input type="checkbox" checked={settings.smoothScroll} onChange={event => onChange({ ...settings, smoothScroll: event.target.checked })} /></label>
    </fieldset>
    <fieldset className="setting-group"><legend>Discreet reminders</legend>
      <label><span>Pause ~1s after a click</span><input type="checkbox" checked={settings.reminders.pauseAfterClick} onChange={event => onChange({ ...settings, reminders: { ...settings.reminders, pauseAfterClick: event.target.checked } })} /></label>
      <label><span>File → Save after editing</span><input type="checkbox" checked={settings.reminders.saveFile} onChange={event => onChange({ ...settings, reminders: { ...settings.reminders, saveFile: event.target.checked } })} /></label>
      <label><span>Keep narrating during actions</span><input type="checkbox" checked={settings.reminders.avoidSilence} onChange={event => onChange({ ...settings, reminders: { ...settings.reminders, avoidSilence: event.target.checked } })} /></label>
    </fieldset>
    <div className="shortcuts-grid" aria-label="Keyboard shortcuts">{[['Next / previous block', 'Space / Shift Space'], ['Next / previous card', '→ / ←'], ['First / last card', 'Home / End'], ['References / card index', 'R / G'], ['Import / text size', 'I / − +']].map(([label, keys]) => <div key={label}><span>{label}</span><kbd>{keys}</kbd></div>)}</div>
    <p className="modal-description">Shortcuts pause in text fields and open panels. The timer is manual and never advances your script.</p>
  </Dialog>;
}
