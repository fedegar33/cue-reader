import type { ScriptBlock } from './scriptTypes';
import type { ReminderSettings } from './storage';

export function blockReminders(block: ScriptBlock | undefined, settings: ReminderSettings): string[] {
  if (!block) return [];
  const reminders: string[] = [];
  if (settings.pauseAfterClick && block.type === 'ACTION' && ['CLICK', 'OPEN_FILE', 'OPEN_BROWSER', 'RELOAD_BROWSER'].includes(block.subtype ?? '')) reminders.push('Pause ~1s after clicking');
  if (settings.saveFile && (block.type === 'EDIT' || (block.type === 'CODE' && block.subtype && block.subtype !== 'SHOW'))) reminders.push('File → Save');
  if (settings.avoidSilence && ['ACTION', 'SHOW', 'EDIT', 'CODE'].includes(block.type)) reminders.push('Keep narrating');
  return reminders;
}
