import type { VersionInfo } from '../models/artifact-history.models';

export type PanelLoadState = 'idle' | 'loading' | 'ready' | 'empty' | 'partial' | 'error';

export interface ArtifactVersionSelection {
  readonly path: string;
  readonly version: VersionInfo;
}

export interface ComparisonSelection {
  readonly base: ArtifactVersionSelection;
  readonly target: ArtifactVersionSelection;
}

export function canCompareSelections(
  basePath: string,
  baseVersionId: string,
  targetPath: string,
  targetVersionId: string,
): boolean {
  return Boolean(basePath && baseVersionId && targetPath && targetVersionId);
}

export function quickQueryIsAccepted(hasPendingRequest: boolean): boolean {
  return !hasPendingRequest;
}

export function isSelectableArtifact(artifact: { readonly readable: boolean; readonly path: string }): boolean {
  return artifact.readable && Boolean(artifact.path) && artifact.path.startsWith('aidlc/');
}

export function isCurrentSelectionRequest(
  requestId: number,
  currentRequestId: number,
  selectedPath: string,
  requestedPath: string,
): boolean {
  return requestId === currentRequestId && selectedPath === requestedPath;
}
