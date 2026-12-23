import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

import { parseProblem, type ViewerProblem } from '../../intents/models/intent-view.models';
import {
  adaptRunners,
  adaptTerminalInfo,
  type LaunchResponse,
  type LaunchRunner,
  type RawRunners,
  type TerminalInfo,
} from '../models/launch.models';

export class CliLaunchProblemError extends Error {
  constructor(readonly problem: ViewerProblem) {
    super(problem.detail || problem.title);
    this.name = 'CliLaunchProblemError';
  }
}

function toProblemError(error: unknown): CliLaunchProblemError {
  if (error instanceof CliLaunchProblemError) return error;
  if (error instanceof HttpErrorResponse) {
    return new CliLaunchProblemError(parseProblem(error.error, error.status));
  }
  return new CliLaunchProblemError(parseProblem(null, 0));
}

@Injectable({ providedIn: 'root' })
export class CliLaunchService {
  private readonly http = inject(HttpClient);

  getRunners(): Observable<LaunchRunner[]> {
    return this.http.get<RawRunners>('/api/cli/runners').pipe(
      map((raw) => adaptRunners(raw)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  preview(runnerId: string, description: string): Observable<LaunchResponse> {
    return this.launch(runnerId, description, 'preview');
  }

  copy(runnerId: string, description: string): Observable<LaunchResponse> {
    return this.launch(runnerId, description, 'copy');
  }

  send(runnerId: string, description: string): Observable<LaunchResponse> {
    return this.launch(runnerId, description, 'send');
  }

  terminalInfo(): Observable<TerminalInfo> {
    return this.http.get<{ info?: unknown }>('/api/agent').pipe(
      map((raw) => adaptTerminalInfo(raw?.info)),
      catchError((error: unknown) => throwError(() => toProblemError(error))),
    );
  }

  private launch(
    runnerId: string,
    description: string,
    action: 'preview' | 'copy' | 'send',
  ): Observable<LaunchResponse> {
    return this.http
      .post<LaunchResponse>('/api/cli/launch', { runnerId, description, action })
      .pipe(catchError((error: unknown) => throwError(() => toProblemError(error))));
  }
}
