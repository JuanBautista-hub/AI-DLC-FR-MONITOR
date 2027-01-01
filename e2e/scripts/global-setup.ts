import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { resolveEnvironment, type E2EEnvironment } from '../helpers/environment';
import { assertFixturePathsSafe, fixturePaths } from '../helpers/fixture';
import {
  buildPrerequisiteCheck,
  formatMissingBrowserMessage,
  formatMissingServerMessage,
} from '../helpers/prerequisites';

interface ActiveRunState {
  readonly runId: string;
  readonly runDir: string;
  readonly logFile: string;
  readonly pid: number;
  readonly port: number;
  readonly url: string;
}

const POLL_INTERVAL_MS = 250;

function missingServerError(environment: E2EEnvironment, cause: string): Error {
  const error = new Error(formatMissingServerMessage({ url: environment.baseUrl, port: environment.port, cause }));
  error.name = 'missing-server';
  return error;
}

function missingBrowserError(environment: E2EEnvironment, cause: string): Error {
  const check = buildPrerequisiteCheck({
    environment,
    browserAvailable: false,
    serverReachable: true,
  });
  const error = new Error(check.message ?? formatMissingBrowserMessage(environment.browserChannel));
  error.name = 'missing-browser';
  if (cause) error.cause = new Error(cause);
  return error;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '127.0.0.1');
  });
}

function checkServerReady(url: string, timeoutMs = 2000): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

function runNpmScript(script: string, repositoryRoot: string, timeoutMs: number): { ok: boolean; timedOut: boolean } {
  const result = spawnSync(script, {
    cwd: repositoryRoot,
    shell: true,
    encoding: 'utf8',
    timeout: Math.max(1000, timeoutMs),
    windowsHide: true,
  });
  const code = (result.error as NodeJS.ErrnoException | undefined)?.code;
  const timedOut = code === 'ETIMEDOUT' || result.signal === 'SIGTERM';
  return { ok: !result.error && result.status === 0, timedOut };
}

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

function removeRunArtifacts(activeRunFile: string, runDir: string | null): void {
  fs.rmSync(activeRunFile, { force: true });
  if (runDir) fs.rmSync(runDir, { recursive: true, force: true });
}

export default async function globalSetup(): Promise<void> {
  const environment = resolveEnvironment(process.env);
  assertFixturePathsSafe(fixturePaths.repositoryRoot);

  const requiredFixtureFiles = [fixturePaths.activeIntentFile, fixturePaths.stateFile, fixturePaths.artifactFile];
  for (const file of requiredFixtureFiles) {
    if (!fs.existsSync(file)) {
      throw missingServerError(environment, 'no se encontró el fixture sintético de la suite');
    }
  }

  // Comprobación de prerequisito de navegador del sistema (sin descargar navegadores).
  let browser;
  try {
    browser = await chromium.launch({
      channel: environment.browserChannel,
      headless: true,
      timeout: 30000,
    });
  } catch (error) {
    throw missingBrowserError(environment, error instanceof Error ? error.message : '');
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch {
        /* cierre best-effort */
      }
    }
  }

  const startedAt = Date.now();
  const deadline = startedAt + environment.serverStartTimeoutMs;
  const remaining = () => deadline - Date.now();

  if (!(await isPortAvailable(environment.port))) {
    throw missingServerError(environment, 'el puerto está ocupado por otro proceso');
  }

  // Construcción del servidor y de la app Angular en dist/ (sin build:css ni npm start).
  for (const script of ['npm run build:server', 'npm run build:app']) {
    const budget = remaining();
    if (budget <= 0) {
      throw missingServerError(environment, 'tiempo de espera agotado antes de terminar el build');
    }
    const build = runNpmScript(script, fixturePaths.repositoryRoot, budget);
    if (!build.ok) {
      throw missingServerError(
        environment,
        build.timedOut
          ? 'tiempo de espera agotado durante el build'
          : `falló el build (${script.replace('npm run ', '')})`,
      );
    }
  }

  const serverEntry = path.join(fixturePaths.repositoryRoot, 'dist', 'server.js');
  if (!fs.existsSync(serverEntry)) {
    throw missingServerError(environment, 'no se generó dist/server.js tras el build');
  }

  const runId = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const e2eDataRoot = path.join(fixturePaths.repositoryRoot, 'dist', 'e2e-data');
  const runDir = path.join(e2eDataRoot, runId);
  const activeRunFile = path.join(e2eDataRoot, 'active-run.json');
  const logFile = path.join(runDir, 'server.log');
  fs.rmSync(runDir, { recursive: true, force: true });
  fs.mkdirSync(runDir, { recursive: true });
  fs.mkdirSync(e2eDataRoot, { recursive: true });

  // El visor resuelve `/api/file` relativo a la raíz AI-DLC y `terminal-context.ts`
  // devuelve el artefacto relativo a `PROJECT_ROOT`. Con ambos apuntando al árbol
  // `aidlc` sintético, `artifactPath` queda como `spaces/...` y el visor puede
  // cargarlo desde la navegación de `Revisar artefacto`.
  const serverEnv: NodeJS.ProcessEnv = {
    ...process.env,
    PROJECT_ROOT: fixturePaths.aidlcRoot,
    AIDLC_ROOT: fixturePaths.aidlcRoot,
    AIDLC_DATA_DIR: runDir,
    AIDLC_NO_WATCH: '1',
    PORT: String(environment.port),
  };

  let child: ReturnType<typeof spawn> | null = null;
  let activeState: ActiveRunState | null = null;
  try {
    const logFd = fs.openSync(logFile, 'a');
    try {
      child = spawn(process.execPath, [serverEntry], {
        cwd: fixturePaths.repositoryRoot,
        env: serverEnv,
        stdio: ['ignore', logFd, logFd],
        windowsHide: true,
      });
    } finally {
      fs.closeSync(logFd);
    }
    const pid = child.pid;
    if (!pid) {
      throw missingServerError(environment, 'el servidor local no arrancó');
    }
    activeState = {
      runId,
      runDir,
      logFile,
      pid,
      port: environment.port,
      url: environment.baseUrl,
    };
    fs.writeFileSync(activeRunFile, `${JSON.stringify(activeState, null, 2)}\n`, 'utf8');

    const readinessUrl = `${environment.baseUrl}/api/overview`;
    let ready = false;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) break;
      if (await checkServerReady(readinessUrl)) {
        ready = true;
        break;
      }
      await sleep(POLL_INTERVAL_MS);
    }
    if (!ready) {
      const cause =
        child.exitCode !== null
          ? 'el servidor local se detuvo durante el arranque'
          : 'tiempo de espera agotado esperando al servidor';
      throw missingServerError(environment, cause);
    }
  } catch (error) {
    if (child && child.pid) terminateProcess(child.pid);
    removeRunArtifacts(activeRunFile, runDir);
    throw error;
  }
}
