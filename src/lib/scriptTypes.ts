export type BlockType = 'SAY' | 'TALKING_POINTS' | 'EXPECT' | 'PREDICT' | 'ACTION' | 'SHOW' | 'EDIT' | 'CHECK' | 'DO' | 'CODE' | 'DECISION' | 'VERIFY' | 'FREE';
export const actionOperations = ['OPEN_FILE', 'CREATE_FILE', 'CREATE_FOLDER', 'DELETE_FILE', 'OPEN_BROWSER', 'RUN_COMMAND', 'CLICK', 'SAVE_FILE', 'SWITCH_APP', 'WAIT_FOR', 'OPEN_TERMINAL', 'SWITCH_TERMINAL'] as const;
export const codeOperations = ['SHOW', 'INSERT', 'APPEND', 'REPLACE', 'DELETE'] as const;
export type CodeOperation = typeof codeOperations[number];

export interface BlockMetadata {
  file?: string;
  symbol?: string;
  lines?: string;
  target?: string;
  where?: string;
}

interface BlockContent {
  id: string;
  markdown: string;
  metadata: BlockMetadata;
  sourceLine?: number;
}

// Legacy action IDs stay readable; the recording parser validates the contract.
export type ScriptBlock = BlockContent & (
  | { type: 'SAY' | 'EXPECT'; subtype?: never }
  | { type: 'TALKING_POINTS'; subtype?: 'WHILE_WAITING' }
  | { type: 'CODE'; subtype?: CodeOperation }
  | { type: Exclude<BlockType, 'SAY' | 'EXPECT' | 'TALKING_POINTS' | 'CODE'>; subtype?: string }
);

export interface ScriptCard {
  id: string;
  number: string;
  title: string;
  phase?: string;
  time?: string;
  durationSeconds?: number;
  sectionId?: string;
  sourceIndex: number;
  isReference: boolean;
  blocks: ScriptBlock[];
}

export interface ScriptSection {
  id: string;
  title: string;
  kind: 'phase' | 'reference';
  cards: ScriptCard[];
  sourceLine: number;
}

export interface ScriptDiagnostic { line: number; message: string }

export interface Deck {
  title: string;
  cards: ScriptCard[];
  references: ScriptCard[];
  sections: ScriptSection[];
  diagnostics: ScriptDiagnostic[];
  format: 'recording' | 'legacy';
}
