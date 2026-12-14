import { diffLines } from 'diff';

export interface VersionInfo {
  readonly id: string;
  readonly revision: string;
  readonly commit: string;
  readonly message?: string;
  readonly timestamp?: string;
  readonly branch?: string | null;
}

export interface ArtifactMeta {
  readonly path: string;
  readonly intent: string;
  readonly stage: string;
  readonly unit: string | null;
  readonly branch: string | null;
}

export interface ArtifactHistory {
  readonly meta: ArtifactMeta;
  readonly branch: string | null;
  readonly versions: readonly VersionInfo[];
}

export interface RevisionContent {
  readonly content: string;
  readonly revision: string;
}

export interface DiffHunk {
  readonly type: 'add' | 'remove' | 'context';
  readonly lines: readonly string[];
}

export interface DiffResult {
  readonly id: string;
  readonly baseVersion: string;
  readonly targetVersion: string;
  readonly hunks: readonly DiffHunk[];
  readonly totalLines: number;
  readonly truncated: boolean;
}

export const VISIBLE_DIFF_LINES = 1000;

export function calculateDiff(base: string, target: string, baseVersion: string, targetVersion: string): DiffResult {
  const hunks: DiffHunk[] = [];
  let totalLines = 0;
  if (base !== target) {
    for (const change of diffLines(base, target)) {
      const remaining = VISIBLE_DIFF_LINES - totalLines;
      totalLines += change.count;
      if (remaining > 0 && change.count > 0) {
        const lines = change.value.replace(/\r?\n$/, '').split(/\r?\n/, remaining);
        hunks.push({ type: change.added ? 'add' : change.removed ? 'remove' : 'context', lines });
      }
    }
  }
  return {
    id: JSON.stringify([baseVersion, targetVersion]),
    baseVersion,
    targetVersion,
    hunks,
    totalLines,
    truncated: totalLines > VISIBLE_DIFF_LINES,
  };
}
