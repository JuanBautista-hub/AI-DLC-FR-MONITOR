import type { ArtifactAnalysis, Invariant } from './workspace.models';

export interface BlockSelection {
  readonly path: string;
  readonly contentRevision: string;
  readonly startLine: number;
  readonly endLine: number;
}

export interface BlockSource {
  readonly path: string;
  readonly markdown: string;
  readonly analysis: ArtifactAnalysis;
}

export interface BlockContext extends BlockSelection {
  readonly selection: BlockSelection;
  readonly sectionId?: string;
  readonly blockText: string;
}

export type BlockAiKind = 'ask' | 'summarize';
export type BlockAiIntent = Readonly<{ kind: BlockAiKind; path: string; blockText: string }>;
export type BlockAction = BlockAiKind | 'edit' | 'verify';

export function availableBlockActions(editable: boolean): readonly BlockAction[] {
  return editable ? ['edit', 'ask', 'summarize', 'verify'] : ['ask', 'summarize', 'verify'];
}

/** Resuelve tanto la línea inicial del mapa de Previa como la línea de un encabezado del panel. */
export function resolveBlock(source: BlockSource, selection: BlockSelection): BlockContext | null {
  const { path, markdown, analysis } = source;
  if (!path || path !== selection.path || analysis.contentRevision !== selection.contentRevision) return null;
  const lines = markdown.split(/(\r\n|\r|\n)/);
  const lineCount = (lines.length + 1) / 2;
  const { startLine: anchor, endLine: last } = selection;
  if (!Number.isInteger(anchor) || !Number.isInteger(last) || anchor < 1 || last < anchor || last > lineCount)
    return null;

  // Todos los encabezados anteriores que aún contienen el ancla forman una pila; el último es el más interno.
  let index = analysis.sections.length - 1;
  while (index >= 0 && analysis.sections[index].line > anchor) index--;
  const section = analysis.sections[index];
  const next = section && analysis.sections.find((candidate, i) => i > index && candidate.level <= section.level);
  const startLine = section?.line ?? anchor;
  const endLine = section ? (next ? next.line - 1 : lineCount) : last;
  return {
    selection: { ...selection },
    path,
    contentRevision: analysis.contentRevision,
    startLine,
    endLine,
    sectionId: section?.id,
    blockText: lines.slice(2 * (startLine - 1), 2 * endLine - 1).join(''),
  };
}

export function verifyBlock(source: BlockSource, context: BlockContext): Invariant[] | null {
  const current = resolveBlock(source, context.selection);
  return current
    ? source.analysis.invariants.filter(({ line }) => line >= current.startLine && line <= current.endLine)
    : null;
}

export function createBlockIntent(source: BlockSource, context: BlockContext, kind: BlockAiKind): BlockAiIntent | null {
  const current = resolveBlock(source, context.selection);
  return current ? { kind, path: current.path, blockText: current.blockText } : null;
}
