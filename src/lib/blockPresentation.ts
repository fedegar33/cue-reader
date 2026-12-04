import { AppWindow, AudioLines, CheckCircle2, Clock, Code2, Crosshair, Eye, FileCode, FilePlus, FileX, FolderPlus, Globe, Lightbulb, List, MousePointer2, MousePointerClick, PauseCircle, Plus, RefreshCw, Replace, Save, SaveAll, ScanSearch, Sparkles, SquareTerminal, StickyNote, Terminal, Trash2, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ScriptBlock } from './scriptTypes';

export interface BlockPresentation { icon: LucideIcon; label: string; tone: string; compact: boolean; detail?: string }
const actions: Record<string, { icon: LucideIcon; label: string }> = {
  OPEN_FILE: { icon: FileCode, label: 'Open File' },
  CREATE_FILE: { icon: FilePlus, label: 'Create File' },
  DELETE_FILE: { icon: FileX, label: 'Delete File' },
  CREATE_FOLDER: { icon: FolderPlus, label: 'Create Folder' },
  FOCUS_CODE: { icon: Crosshair, label: 'Focus Code' },
  OPEN_BROWSER: { icon: Globe, label: 'Open Browser' },
  RELOAD_BROWSER: { icon: RefreshCw, label: 'Reload Browser' },
  CLICK: { icon: MousePointerClick, label: 'Click' },
  RUN_COMMAND: { icon: Terminal, label: 'Run Command' },
  OPEN_TERMINAL: { icon: SquareTerminal, label: 'Open Terminal' },
  SWITCH_TERMINAL: { icon: Terminal, label: 'Switch Terminal' },
  SWITCH_APP: { icon: AppWindow, label: 'Switch App' },
  SAVE_FILE: { icon: Save, label: 'Save File' },
  SAVE_ALL: { icon: SaveAll, label: 'Save All' },
  WAIT_FOR: { icon: Clock, label: 'Wait For' },
  PAUSE: { icon: PauseCircle, label: 'Pause' },
};

export function blockPresentation(block: Pick<ScriptBlock, 'type' | 'subtype'>): BlockPresentation {
  if (block.type === 'ACTION') {
    const action = actions[block.subtype ?? ''] ?? { icon: Zap, label: block.subtype || 'Action' };
    return { ...action, tone: block.subtype === 'SAVE_FILE' || block.subtype === 'SAVE_ALL' ? 'save' : 'action', compact: true };
  }
  if (block.type === 'EDIT') {
    const operation = block.subtype ?? 'EDIT';
    const icon = operation === 'DELETE' ? Trash2 : operation === 'REPLACE' ? Replace : Plus;
    const tone = operation === 'DELETE' ? 'delete' : operation === 'INSERT' || operation === 'APPEND' ? 'insert' : 'replace';
    return { icon, label: `EDIT · ${operation}`, tone, compact: true };
  }
  if (block.type === 'CODE' && block.subtype) {
    const operations: Record<string, BlockPresentation> = {
      SHOW: { icon: Eye, label: 'Inspect code', tone: 'show', compact: true },
      INSERT: { icon: Plus, label: 'Insert code', tone: 'insert', compact: true },
      APPEND: { icon: Plus, label: 'Append code', tone: 'insert', compact: true },
      REPLACE: { icon: Replace, label: 'Replace code', tone: 'replace', compact: true },
      DELETE: { icon: Trash2, label: 'Delete code', tone: 'delete', compact: true },
    };
    if (operations[block.subtype]) return operations[block.subtype];
  }
  switch (block.type) {
    case 'SAY': return { icon: AudioLines, label: 'SAY', tone: 'say', compact: false };
    case 'TALKING_POINTS': return { icon: List, label: block.subtype === 'WHILE_WAITING' ? 'While waiting' : 'Talking points', tone: 'talking', compact: true };
    case 'EXPECT': return { icon: ScanSearch, label: 'Expected result', tone: 'expect', compact: true };
    case 'PREDICT': return { icon: Sparkles, label: 'PREDICT', tone: 'predict', compact: false };
    case 'SHOW': return { icon: Eye, label: 'SHOW · Read Only', tone: 'show', compact: true };
    case 'CHECK': return { icon: CheckCircle2, label: 'CHECK · Verify', tone: 'check', compact: true };
    case 'VERIFY': return { icon: CheckCircle2, label: 'VERIFY · Check', tone: 'check', compact: true };
    case 'DO': return { icon: MousePointer2, label: 'DO', tone: 'do', compact: true };
    case 'CODE': return { icon: Code2, label: 'CODE', tone: 'code', compact: true };
    case 'DECISION': return { icon: Lightbulb, label: 'DECISION', tone: 'decision', compact: true };
    default: return { icon: StickyNote, label: 'Notes', tone: 'notes', compact: true };
  }
}
