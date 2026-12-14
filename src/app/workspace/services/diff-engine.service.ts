import { Injectable, inject } from '@angular/core';
import { forkJoin, map, of, throwError } from 'rxjs';

import { calculateDiff } from '../models/artifact-history.models';
import type { ArtifactHistory } from '../models/artifact-history.models';
import { VersionHistoryClient } from './version-history-client.service';

export interface DiffSelection {
  readonly path: string;
  readonly version: string;
}

@Injectable({ providedIn: 'root' })
export class DiffEngine {
  private readonly client = inject(VersionHistoryClient);

  compare(base: DiffSelection, target: DiffSelection, histories: ReadonlyMap<string, ArtifactHistory>) {
    const baseInfo = histories.get(base.path)?.versions.find((v) => v.id === base.version);
    const targetInfo = histories.get(target.path)?.versions.find((v) => v.id === target.version);
    if (!baseInfo || !targetInfo) {
      return throwError(() => new Error('La versión seleccionada no pertenece al historial del artefacto.'));
    }
    if (base.path === target.path && baseInfo.revision === targetInfo.revision) {
      return of(calculateDiff('', '', baseInfo.id, targetInfo.id));
    }
    return forkJoin({
      baseBlob: this.client.content(base.path, baseInfo.revision),
      targetBlob: this.client.content(target.path, targetInfo.revision),
    }).pipe(
      map(({ baseBlob, targetBlob }) =>
        calculateDiff(baseBlob.content, targetBlob.content, baseInfo.id, targetInfo.id),
      ),
    );
  }
}
