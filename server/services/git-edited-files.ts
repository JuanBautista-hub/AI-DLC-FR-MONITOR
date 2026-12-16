'use strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { terminalFiles } from './terminal-files';

type EditedFile = { path: string; editedAt: number };
const inFlight = new Map<string, Promise<EditedFile[]>>();

export function gitEditedFiles(project: string, limit: number): Promise<EditedFile[]> {
  const pending = inFlight.get(project);
  if (pending) return pending;
  // No usar el repositorio padre de un proyecto seleccionado.
  if (!existsSync(join(project, '.git'))) return Promise.resolve([]);

  const result = new Promise<EditedFile[]>((resolve) => {
    execFile(
      'git',
      [
        '-C',
        project,
        '--no-optional-locks',
        '-c',
        'core.fsmonitor=false',
        'status',
        '--porcelain=v1',
        '-z',
        '--untracked-files=all',
        '--ignore-submodules=all',
      ],
      { cwd: dirname(process.execPath), windowsHide: true, timeout: 2500, maxBuffer: 1024 * 1024 },
      (error, output) => {
        if (error) return resolve([]);
        try {
          const disk = terminalFiles(project, limit);
          const entries = output.split('\0');
          const files: EditedFile[] = [];
          for (let index = 0; index < entries.length; index++) {
            const entry = entries[index];
            if (entry.length < 4) continue;
            if (/[RC]/.test(entry.slice(0, 2))) index++; // El segundo nombre es el origen.
            const path = entry.slice(3);
            try {
              files.push({ path, editedAt: disk.modified(path) });
            } catch {
              // Git puede informar eliminaciones y rutas no admitidas por el visor.
            }
          }
          resolve(files.sort((a, b) => b.editedAt - a.editedAt).slice(0, 100));
        } catch {
          resolve([]);
        }
      },
    );
  }).finally(() => inFlight.delete(project));
  inFlight.set(project, result);
  return result;
}
