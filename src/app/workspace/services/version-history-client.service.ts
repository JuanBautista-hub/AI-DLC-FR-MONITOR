import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { ViewerDataService } from '../../intents/services/viewer-data.service';
import type { ArtifactHistory, RevisionContent } from '../models/artifact-history.models';

@Injectable({ providedIn: 'root' })
export class VersionHistoryClient {
  private readonly http = inject(HttpClient);
  private readonly viewer = inject(ViewerDataService);

  private spaceParams(extra: Record<string, string>): Record<string, string> {
    const service = this.viewer as { activeSpace?: () => string };
    const space = typeof service.activeSpace === 'function' ? service.activeSpace() : '';
    return space && space !== 'default' ? { ...extra, space } : extra;
  }

  history(path: string) {
    return this.http.get<ArtifactHistory>('/api/artifact/history', { params: this.spaceParams({ path }) });
  }

  content(path: string, revision: string) {
    return this.http.get<RevisionContent>('/api/artifact/content', { params: this.spaceParams({ path, revision }) });
  }
}
