import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import type { ArtifactHistory, RevisionContent } from '../models/artifact-history.models';

@Injectable({ providedIn: 'root' })
export class VersionHistoryClient {
  private readonly http = inject(HttpClient);

  history(path: string) {
    return this.http.get<ArtifactHistory>('/api/artifact/history', { params: { path } });
  }

  content(path: string, revision: string) {
    return this.http.get<RevisionContent>('/api/artifact/content', { params: { path, revision } });
  }
}
