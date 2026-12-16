import { watch, type FSWatcher } from 'node:fs';
import { dirname, join } from 'node:path';
import { edits, editContext } from './session-edits';
import { terminalFiles } from './terminal-files';
const { config } = require('../infra/config');
const store = require('./store');

// Vigilar carpetas permite detectar también reemplazos atómicos por renombrado.
const watchers = new Map<string, FSWatcher>();
let timer: ReturnType<typeof setTimeout> | undefined;
let previous = '';
export function stopEditObserver() {
  clearTimeout(timer);
  timer = undefined;
  for (const watcher of watchers.values()) watcher.close();
  watchers.clear();
  previous = '';
}
export function scheduleEdits() {
  if (!timer)
    timer = setTimeout(() => {
      timer = undefined;
      try {
        publishEdits();
      } catch {
        console.warn('No se pudo actualizar la lista de ediciones.');
      }
    }, 80);
}
export function publishEdits() {
  const project = config.projectRoot;
  const context = editContext();
  if (edits.list(project).length) {
    const disk = terminalFiles(project, config.maxFile);
    edits.refresh((name) => {
      try {
        return disk.modified(name);
      } catch {
        return null;
      }
    });
  }
  const files = edits.list(project);
  const dirs = new Set(files.map((f) => dirname(join(project, f.path))));
  for (const [dir, w] of watchers)
    if (!dirs.has(dir)) {
      w.close();
      watchers.delete(dir);
    }
  for (const dir of dirs) {
    if (watchers.has(dir)) continue;
    try {
      const w = watch(dir, { persistent: false }, scheduleEdits);
      w.on('error', () => {
        w.close();
        watchers.delete(dir);
        console.warn('Se interrumpió la vigilancia de ediciones.');
      });
      watchers.set(dir, w);
    } catch {
      console.warn('No se pudo vigilar la carpeta de edición.');
    }
  }
  const signature = JSON.stringify([project, context, files]);
  if (signature === previous) return;
  previous = signature;
  store.publish({ type: 'agent', event: 'edited', project, context, files });
}
