'use strict';
import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process';
import { win32 } from 'node:path';

export type TerminalMode = 'window' | 'tab';
export type TerminalResult = 'accepted' | 'platform' | 'directory' | 'missing' | 'launch';

export interface TerminalHost {
  platform: typeof process.platform;
  localAppData?: string;
  programFiles?: string;
  spawn: (file: string, args: string[], options: SpawnOptions) => Pick<ChildProcess, 'once' | 'unref'>;
}

const STARTUP_OBSERVATION_MS = 750;
const DRIVE_ABSOLUTE = /^[a-z]:[\\/]/i;
const INVALID_PATH_CHARS = /[;"\p{Cc}]/u;

function executableUnder(base: string | undefined, ...parts: string[]) {
  if (!base || !DRIVE_ABSOLUTE.test(base) || INVALID_PATH_CHARS.test(base)) return undefined;
  return win32.join(base, ...parts, 'wt.exe');
}

function launchError(error: unknown): TerminalResult {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT' ? 'missing' : 'launch';
}

function observeStartup(child: Pick<ChildProcess, 'once' | 'unref'>): Promise<TerminalResult> {
  return new Promise((resolve) => {
    let settled = false;
    let spawned = false;
    const timer = setTimeout(() => finish(spawned ? 'accepted' : 'launch'), STARTUP_OBSERVATION_MS);
    function finish(result: TerminalResult) {
      clearTimeout(timer);
      settled = true;
      child.unref();
      resolve(result);
    }
    child.once('error', (error) => {
      if (!settled) finish(launchError(error));
      else console.error('[windows-terminal] Error del proceso después del intento de inicio.');
    });
    child.once('exit', (code) => {
      if (!settled) finish(code === 0 ? 'accepted' : 'launch');
    });
    child.once('spawn', () => {
      spawned = true;
    });
  });
}

function start(file: string, args: string[], host: TerminalHost): Promise<TerminalResult> {
  try {
    const child = host.spawn(file, args, { detached: true, stdio: 'ignore', shell: false });
    return observeStartup(child);
  } catch (error) {
    return Promise.resolve(launchError(error));
  }
}

export async function launchWindowsTerminal(
  mode: TerminalMode,
  projectRoot: string,
  host: TerminalHost = {
    platform: process.platform,
    localAppData: process.env.LOCALAPPDATA,
    programFiles: process.env.ProgramFiles,
    spawn,
  },
): Promise<TerminalResult> {
  if (host.platform !== 'win32') return 'platform';
  // wt interpreta el punto y coma como separador incluso dentro de un argumento.
  const unc = /^[\\/]{2}[^?.\\/][^\\/]*[\\/][^\\/]+/;
  if ((!DRIVE_ABSOLUTE.test(projectRoot) && !unc.test(projectRoot)) || INVALID_PATH_CHARS.test(projectRoot)) {
    return 'directory';
  }

  // El destino 0 deja a Windows Terminal elegir la ventana más reciente o crear la primera.
  const args = ['-w', mode === 'window' ? 'new' : '0', 'new-tab', '--startingDirectory', projectRoot];
  const alias = executableUnder(host.localAppData, 'Microsoft', 'WindowsApps');
  const fallback = executableUnder(host.programFiles, 'Windows Terminal');
  const result = alias ? await start(alias, args, host) : 'missing';
  return result === 'missing' && fallback ? start(fallback, args, host) : result;
}
