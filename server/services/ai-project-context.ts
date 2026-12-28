'use strict';
import * as fs from 'node:fs';
import * as path from 'node:path';

/** Recuperación local limitada a artefactos del intent activo y CodeKB. */
export function createProjectContext(config: { root: string; projectRoot: string }) {
  function search(prompt: string, excluded = new Set<string>(), signal?: AbortSignal, space?: string) {
    const root = path.resolve(config.root);
    const safePart = (value: string) => /^[\w-]+$/.test(value) && !value.startsWith('.');
    const resolve = (rel: string) => {
      let current = root;
      if (fs.lstatSync(current).isSymbolicLink()) return null;
      for (const segment of rel.split(path.sep)) {
        current = path.join(current, segment);
        if (fs.lstatSync(current).isSymbolicLink()) return null;
      }
      return current;
    };
    const readSmall = (file: string) => {
      try {
        const full = resolve(file);
        if (!full) return '';
        const stat = fs.lstatSync(full);
        return stat.isFile() && stat.size <= 256 * 1024 ? fs.readFileSync(full, 'utf8') : '';
      } catch {
        return '';
      }
    };
    const selectedSpace = typeof space === 'string' && space.trim() ? space.trim() : 'default';
    const project = path.basename(config.projectRoot);
    if (!safePart(selectedSpace)) return { files: [], examined: 0, project, intent: '', stage: '' };
    const base = path.join('spaces', selectedSpace);
    const intents = path.join(base, 'intents');
    const cursor = readSmall(path.join(intents, 'active-intent')).trim();
    let intent = '';
    try {
      const directory = resolve(intents);
      if (directory && safePart(cursor)) {
        const names = fs
          .readdirSync(directory, { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && safePart(entry.name))
          .map((entry) => entry.name)
          .sort();
        const matches = names.filter((name) => name.endsWith(`-${cursor}`));
        intent = names.includes(cursor) ? cursor : matches.length === 1 ? matches[0] : '';
      }
    } catch {
      // El intent puede desaparecer al cambiar de espacio.
    }
    const intentDir = path.join(intents, intent);
    const state = intent ? readSmall(path.join(intentDir, 'aidlc-state.md')) : '';
    const stage = state.match(/^\s*- \*\*Current Stage\*\*:\s*([\w-]+)[ \t]*$/m)?.[1] || '';
    const normalize = (text: string) =>
      text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const stop = new Set([
      'que',
      'para',
      'del',
      'los',
      'las',
      'una',
      'como',
      'por',
      'con',
      'cual',
      'esta',
      'este',
      'son',
    ]);
    const terms = [...new Set(normalize(prompt).match(/[\p{L}\p{N}]{3,}/gu) || [])]
      .filter((term) => !stop.has(term))
      .slice(0, 32);
    const candidates: { rel: string; content: string; score: number }[] = [];
    let examined = 0;
    let directories = 0;
    function walk(rel: string, depth = 0) {
      if (examined >= 200 || directories++ >= 300 || depth > 10 || signal?.aborted) return;
      let entries: fs.Dirent[];
      try {
        const absolute = resolve(rel);
        if (!absolute) return;
        entries = fs.readdirSync(absolute, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
      } catch {
        return;
      }
      for (const entry of entries) {
        if (examined >= 200 || signal?.aborted) break;
        if (
          entry.name.startsWith('.') ||
          /(?:credential|credencial|secret|password|contrase|token|\.pem$|\.key$|^id_|^audit$)/i.test(entry.name)
        )
          continue;
        const child = path.join(rel, entry.name);
        if (entry.isSymbolicLink()) continue;
        if (entry.isDirectory()) walk(child, depth + 1);
        else if (entry.isFile() && /\.(md|markdown|txt)$/i.test(entry.name)) {
          const relative = child.split(path.sep).join('/');
          if (excluded.has(relative.toLowerCase())) continue;
          examined++;
          const text = readSmall(child);
          if (!text.trim() || text.includes('\0')) continue;
          const normalized = normalize(text);
          const match = terms.map((term) => normalized.indexOf(term)).filter((index) => index >= 0);
          if (!match.length) continue;
          const start = Math.max(0, Math.min(...match) - 500);
          candidates.push({ rel: relative, content: text.slice(start, start + 2000), score: match.length });
        }
      }
    }
    if (terms.length) {
      if (intent) walk(intentDir);
      walk(path.join(base, 'codekb'));
    }
    const files = candidates
      .sort((a, b) => b.score - a.score || a.rel.localeCompare(b.rel))
      .slice(0, 5)
      .map(({ rel, content }) => ({ rel, content, ext: 'text', truncated: true }));
    // Documentos base del CodeKB: permiten responder preguntas generales como
    // «¿de qué trata el proyecto?» aunque las palabras no coincidan con el texto.
    const baseNames = new Set(['business-overview.md', 'architecture.md', 'technology-stack.md']);
    const seen = new Set(files.map((file) => file.rel.toLowerCase()));
    const queue: { rel: string; depth: number }[] = [{ rel: path.join(base, 'codekb'), depth: 0 }];
    let visited = 0;
    while (queue.length && files.length < 8 && visited++ < 80) {
      const current = queue.shift()!;
      if (current.depth > 3) continue;
      let entries: fs.Dirent[];
      try {
        const absolute = resolve(current.rel);
        if (!absolute) continue;
        entries = fs.readdirSync(absolute, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (files.length >= 8) break;
        if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
        const child = path.join(current.rel, entry.name);
        if (entry.isDirectory()) {
          queue.push({ rel: child, depth: current.depth + 1 });
          continue;
        }
        if (!entry.isFile() || !baseNames.has(entry.name.toLowerCase())) continue;
        const relative = child.split(path.sep).join('/');
        if (seen.has(relative.toLowerCase()) || excluded.has(relative.toLowerCase())) continue;
        const text = readSmall(child);
        if (!text.trim() || text.includes('\0')) continue;
        seen.add(relative.toLowerCase());
        examined++;
        const capped = text.length > 8000;
        files.push({ rel: relative, content: text.slice(0, 8000), ext: 'text', truncated: capped });
      }
    }
    return { files, examined, project, intent, stage };
  }
  return { search };
}
