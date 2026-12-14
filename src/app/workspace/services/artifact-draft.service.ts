import { Injectable } from '@angular/core';

import type { Draft } from '../models/workspace.models';

/** Único propietario de los borradores efímeros durante la sesión. */
@Injectable({ providedIn: 'root' })
export class ArtifactDraftService {
  private readonly drafts = new Map<string, Draft>();

  getDraft(path: string): Draft | null {
    return this.drafts.get(path) ?? null;
  }

  setDraft(path: string, content: string, baseMtime: number): void {
    if (!path.trim()) throw new Error('La ruta del borrador es obligatoria.');
    if (!Number.isFinite(baseMtime) || baseMtime < 0) throw new Error('La versión base del borrador no es válida.');
    const existing = this.drafts.get(path);
    this.drafts.set(path, { path, content, baseMtime: existing?.baseMtime ?? baseMtime, error: null });
  }

  setDraftError(path: string, error: string): void {
    const draft = this.drafts.get(path);
    if (draft) this.drafts.set(path, { ...draft, error });
  }

  clearDraft(path: string): void {
    this.drafts.delete(path);
  }
}
