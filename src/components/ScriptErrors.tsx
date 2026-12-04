import type { ScriptDiagnostic } from '../lib/scriptTypes';

export function ScriptErrors({ diagnostics }: { diagnostics: ScriptDiagnostic[] }) {
  if (!diagnostics.length) return null;
  return <div className="script-errors" role="alert">
    <p>Fix {diagnostics.length === 1 ? 'this format issue' : `these ${diagnostics.length} format issues`} before recording:</p>
    <ul>{diagnostics.map((diagnostic, index) => <li key={index}><strong>Line {diagnostic.line}:</strong> {diagnostic.message}</li>)}</ul>
  </div>;
}
