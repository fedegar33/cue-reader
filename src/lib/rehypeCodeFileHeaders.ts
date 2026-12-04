import type { Element, Root } from 'hast';

function readFileHeader(heading: Element) {
  const [pathNode, ...suffixNodes] = heading.children;
  if (pathNode?.type !== 'element' || pathNode.tagName !== 'code') return;
  if (pathNode.children.some(node => node.type !== 'text') || suffixNodes.some(node => node.type !== 'text')) return;
  const filePath = pathNode.children.map(node => node.type === 'text' ? node.value : '').join('');
  if (!filePath.startsWith('/') || filePath.includes('\n')) return;
  const suffix = suffixNodes.map(node => node.type === 'text' ? node.value : '').join('').trim();
  const part = suffix.match(/^·\s*(\d+)\s*\/\s*(\d+)$/);
  if (suffix && !part) return;
  return { filePath, filePart: part ? `${part[1]}/${part[2]}` : undefined };
}

/** Attach a file heading only to its immediately following code block.
 * Working on the parsed tree keeps header-like text inside fences untouched.
 * This plugin is enabled for CODE, SHOW and EDIT cue blocks.
 */
export function rehypeCodeFileHeaders() {
  return (tree: Root) => {
    function visit(parent: Root | Element) {
      for (let i = 0; i < parent.children.length; i++) {
        const node = parent.children[i];
        if (node.type !== 'element') continue;
        if (node.tagName === 'h4') {
          const header = readFileHeader(node);
          let nextIndex = i + 1;
          while (nextIndex < parent.children.length) {
            const sibling = parent.children[nextIndex];
            if (sibling.type !== 'text' || sibling.value.trim()) break;
            nextIndex++;
          }
          const next = parent.children[nextIndex];
          if (header && next?.type === 'element' && next.tagName === 'pre' && next.children.some(child => child.type === 'element' && child.tagName === 'code')) {
            next.properties.dataFilePath = header.filePath;
            if (header.filePart) next.properties.dataFilePart = header.filePart;
            // Remove the heading and interstitial whitespace; the file bar will
            // be rendered inside the same CodeBlock container as Shiki.
            parent.children.splice(i, nextIndex - i);
          }
        }
        visit(node);
      }
    }
    visit(tree);
  };
}
