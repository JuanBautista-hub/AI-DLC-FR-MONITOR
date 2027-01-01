import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

interface ActiveRunState {
  readonly runId?: string;
  readonly runDir?: string;
  readonly logFile?: string;
  readonly pid?: number;
  readonly port?: number;
  readonly url?: string;
}

const repositoryRoot = path.resolve(__dirname, '..', '..');
const e2eDataRoot = path.join(repositoryRoot, 'dist', 'e2e-data');
const activeRunFile = path.join(e2eDataRoot, 'active-run.json');

function terminateProcess(pid: number): void {
  if (!Number.isInteger(pid) || pid <= 0) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
    return;
  }
  try {
    process.kill(pid, 'SIGTERM');
  } catch {
    /* el proceso ya terminó */
  }
}

function removeRunDirectory(runDir: unknown): void {
  if (typeof runDir !== 'string' || !runDir.trim()) return;
  const resolved = path.resolve(runDir);
  if (!resolved.startsWith(e2eDataRoot + path.sep)) return;
  fs.rmSync(resolved, { recursive: true, force: true });
}

export default async function globalTeardown(): Promise<void> {
  let state: ActiveRunState | null = null;
  try {
    state = JSON.parse(fs.readFileSync(activeRunFile, 'utf8')) as ActiveRunState;
  } catch {
    state = null;
  }
  if (state) {
    if (typeof state.pid === 'number') terminateProcess(state.pid);
    removeRunDirectory(state.runDir);
  }
  fs.rmSync(activeRunFile, { force: true });
  try {
    if (fs.existsSync(e2eDataRoot) && fs.readdirSync(e2eDataRoot).length === 0) {
      fs.rmdirSync(e2eDataRoot);
    }
  } catch {
    /* limpieza best-effort del directorio padre */
  }
}
