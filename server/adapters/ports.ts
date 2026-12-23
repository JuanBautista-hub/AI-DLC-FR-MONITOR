'use strict';

import type { IncomingMessage, ServerResponse } from 'node:http';

export interface HttpPort {
  send(res: ServerResponse, code: number, body: unknown, type?: string): void;
  sendProblem(
    res: ServerResponse,
    status: number,
    problem: { type?: string; title?: string; detail?: string; instance?: string },
  ): void;
  sendFailure(res: ServerResponse, status: number, error: unknown, context: string): void;
  sameOrigin(req: IncomingMessage): boolean;
  trustedLocal(req: IncomingMessage): boolean;
  readBody(req: IncomingMessage, limit: number): Promise<string>;
  PROBLEMS: Record<'origin' | 'invalidRequest' | 'internal', { type: string; title: string; detail: string }>;
}

export interface SettingsPort {
  getJSON<T>(key: string, fallback: T): T;
  setJSON(key: string, value: unknown): void;
}

export interface WorkspaceRecord {
  path: string;
  root: string;
  name: string;
  createdAt: string;
  lastOpenedAt: string;
}

export interface WorkspaceRecordInput extends Partial<WorkspaceRecord> {
  path: string;
  root: string;
  name: string;
}

export interface WorkspacesPort {
  listWorkspaces(): WorkspaceRecord[];
  saveWorkspace(workspace: WorkspaceRecordInput): void;
}

export interface ProviderTransport {
  fetch: typeof globalThis.fetch;
}

export interface TerminalSession {
  pid: number;
  write(data: string): void;
  resize(cols: number, rows: number): void;
  kill(): void;
  onData(callback: (data: string) => void): unknown;
  onExit(callback: (event: { exitCode: number }) => void): unknown;
}

export interface PtyPort {
  available: boolean;
  error: string;
  open(options: { cwd: string; cols: number; rows: number }): TerminalSession;
  close(session: TerminalSession): void | Promise<void>;
}
