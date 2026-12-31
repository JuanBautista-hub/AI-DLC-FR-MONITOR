'use strict';
// Proveedor de contexto AI-DLC, Gates pendientes y artefacto asociado.
// Solo lectura del árbol del intent, con confinamiento estricto a la raíz del proyecto.
const fs = require('fs');
const path = require('path');

const SPACE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export function createTerminalContextProvider(deps: {
  root: string;
  projectRoot: string;
  readFile?: (file: string) => string;
  readdir?: (dir: string) => string[];
  stat?: (file: string) => { isFile(): boolean; mtimeMs: number };
  realpath?: (target: string) => string;
}) {
  const root = path.resolve(deps.root || '');
  const projectRoot = path.resolve(deps.projectRoot || '');
  const readFile = deps.readFile || ((file: string) => fs.readFileSync(file, 'utf8'));
  const readdir = deps.readdir || ((dir: string) => fs.readdirSync(dir));
  const stat = deps.stat || ((file: string) => fs.statSync(file));
  const realpath = deps.realpath || ((target: string) => fs.realpathSync(target));

  function isInsideProject(target: string): boolean {
    const relative = path.relative(projectRoot, target);
    if (relative === '') return true;
    return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
  }

  function isConfined(target: string): boolean {
    if (!isInsideProject(target)) return false;
    try {
      return isInsideProject(path.resolve(realpath(target)));
    } catch {
      return false;
    }
  }

  function relativeToProject(target: string): string {
    return path.relative(projectRoot, target).split(path.sep).join('/');
  }

  function activeSpace(): string {
    try {
      const raw = String(readFile(path.join(root, 'active-space')) || '').trim();
      return SPACE_PATTERN.test(raw) ? raw : 'default';
    } catch {
      return 'default';
    }
  }

  function resolveIntentDir(intentsDir: string): string | null {
    let raw = '';
    try {
      raw = String(readFile(path.join(intentsDir, 'active-intent')) || '').trim();
    } catch {
      return null;
    }
    if (!raw || raw.includes('/') || raw.includes('\\') || raw.includes('..')) return null;
    let names: string[] = [];
    try {
      names = readdir(intentsDir);
    } catch {
      return null;
    }
    if (names.includes(raw)) return path.join(intentsDir, raw);
    const match = names.find((name) => name.endsWith('-' + raw));
    return match ? path.join(intentsDir, match) : null;
  }

  function parseState(text: string) {
    const status: Record<string, string> = {};
    const gates: Array<{ id: string; phase: string }> = [];
    let section = '';
    let currentPhase = '';
    let interpretable = false;
    for (const line of text.split(/\r?\n/)) {
      if (/^##\s+/.test(line)) {
        section = line.replace(/^##\s+/, '').trim();
        continue;
      }
      if (section === 'Stage Progress') {
        const heading = line.match(/^###\s+([A-Za-z]+)\s+PHASE/i);
        if (heading) {
          currentPhase = heading[1].toLowerCase();
          continue;
        }
        const stageLine = line.match(/^- \[(.)\]\s+(\S+)/);
        if (stageLine) {
          interpretable = true;
          if (stageLine[1] === '?') gates.push({ id: stageLine[2], phase: currentPhase });
        }
      } else if (section === 'Current Status') {
        const entry = line.match(/^- \*\*(.+?)\*\*:\s*(.*)$/);
        if (entry) status[entry[1].trim().toLowerCase()] = entry[2].trim();
      }
    }
    return {
      phase: status['lifecycle phase'] || null,
      stage: status['current stage'] || null,
      value: status['status'] || null,
      interpretable,
      gates,
    };
  }

  function resolveArtifact(intentDir: string, gateId: string, phase: string) {
    const empty = { artifactPath: null, artifactExists: false };
    if (!phase || !gateId || gateId.includes('/') || gateId.includes('\\') || gateId.includes('..')) {
      return empty;
    }
    const dirs: string[] = [];
    if (phase === 'construction') {
      const construction = path.join(intentDir, 'construction');
      let units: string[] = [];
      try {
        units = readdir(construction);
      } catch {
        units = [];
      }
      for (const unit of units) {
        if (!unit || unit.includes('/') || unit.includes('\\') || unit.includes('..')) continue;
        const folder = path.join(construction, unit, gateId);
        if (isConfined(folder)) dirs.push(folder);
      }
    } else {
      const folder = path.join(intentDir, phase, gateId);
      if (isConfined(folder)) dirs.push(folder);
    }
    const candidates: Array<{ rel: string; mtimeMs: number }> = [];
    for (const folder of dirs) {
      let names: string[] = [];
      try {
        names = readdir(folder);
      } catch {
        continue;
      }
      for (const name of names) {
        if (!name.toLowerCase().endsWith('.md') || name.includes('/') || name.includes('\\')) continue;
        const full = path.join(folder, name);
        if (!isConfined(full)) continue;
        try {
          const info = stat(full);
          if (!info || typeof info.isFile !== 'function' || !info.isFile()) continue;
          const mtimeMs = Number.isFinite(Number(info.mtimeMs)) ? Number(info.mtimeMs) : 0;
          candidates.push({ rel: relativeToProject(full), mtimeMs });
        } catch {
          /* candidato ilegible */
        }
      }
    }
    if (!candidates.length) return empty;
    candidates.sort((a, b) => {
      if (b.mtimeMs !== a.mtimeMs) return b.mtimeMs - a.mtimeMs;
      return a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0;
    });
    return { artifactPath: candidates[0].rel, artifactExists: true };
  }

  function unreadable() {
    return {
      context: { intent: '', phase: null, stage: null, status: null, contextState: 'unreadable' },
      gates: [],
      gateState: 'unreadable',
    };
  }

  function read() {
    try {
      const intentsDir = path.join(root, 'spaces', activeSpace(), 'intents');
      const intentDir = resolveIntentDir(intentsDir);
      if (!intentDir) {
        return {
          context: { intent: null, phase: null, stage: null, status: null, contextState: 'no-intent' },
          gates: [],
          gateState: 'manual',
        };
      }
      let text: string;
      try {
        text = String(readFile(path.join(intentDir, 'aidlc-state.md')) || '');
      } catch {
        return unreadable();
      }
      const parsed = parseState(text);
      const gates = parsed.gates.map((gate) => {
        const artifact = resolveArtifact(intentDir, gate.id, gate.phase);
        return {
          id: gate.id,
          stage: gate.id,
          artifactPath: artifact.artifactPath,
          artifactExists: artifact.artifactExists,
        };
      });
      return {
        context: {
          intent: path.basename(intentDir),
          phase: parsed.phase,
          stage: parsed.stage,
          status: parsed.value,
          contextState: 'ok',
        },
        gates,
        gateState: parsed.interpretable ? 'ok' : 'manual',
      };
    } catch {
      return unreadable();
    }
  }

  return { read };
}

module.exports = { createTerminalContextProvider };
