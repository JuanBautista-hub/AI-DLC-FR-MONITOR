'use strict';

export {};

// Descubrimiento y validación de spaces AI-DLC bajo <aidlc>/spaces/<space>.
const fs = require('fs');
const path = require('path');
const { config } = require('../infra/config');

const DEFAULT_SPACE = 'default';
const SPACE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

class SpaceError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'SpaceError';
    this.status = status;
    this.code = code;
    Object.setPrototypeOf(this, SpaceError.prototype);
  }
}

function isValidSpaceName(value: unknown): boolean {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name || name === '.' || name === '..') return false;
  if (name.includes('..') || name.includes('/') || name.includes('\\') || name.includes('\0')) return false;
  return SPACE_NAME.test(name);
}

function spacesRoot(root = config.root): string {
  return path.join(root, 'spaces');
}

function listSpaces(root = config.root) {
  const base = spacesRoot(root);
  const names: string[] = [];
  try {
    for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.isSymbolicLink() || entry.name.startsWith('.')) continue;
      if (!isValidSpaceName(entry.name)) continue;
      const full = path.join(base, entry.name);
      try {
        const stat = fs.lstatSync(full);
        if (stat.isSymbolicLink() || !stat.isDirectory()) continue;
      } catch {
        continue;
      }
      names.push(entry.name);
    }
  } catch {
    /* sin carpeta spaces o raíz ilegible: lista vacía */
  }
  names.sort((a, b) => {
    if (a === DEFAULT_SPACE) return -1;
    if (b === DEFAULT_SPACE) return 1;
    return a.localeCompare(b);
  });
  return {
    spaces: names.map((name) => ({ name, default: name === DEFAULT_SPACE })),
    default: names.includes(DEFAULT_SPACE) ? DEFAULT_SPACE : null,
  };
}

function resolveSpace(rawSpace: unknown, root = config.root) {
  const supplied = typeof rawSpace === 'string' ? rawSpace.trim() : rawSpace == null ? '' : String(rawSpace).trim();
  let requested = supplied || DEFAULT_SPACE;

  // Compatibilidad hacia atrás: si no se indicó space y no existe default,
  // se conserva el cursor histórico active-space si es un space válido.
  if (!supplied) {
    const active = (() => {
      try {
        return fs.readFileSync(path.join(root, 'active-space'), 'utf8').trim();
      } catch {
        return '';
      }
    })();
    if (active && isValidSpaceName(active) && !fs.existsSync(path.join(spacesRoot(root), DEFAULT_SPACE))) {
      requested = active;
    }
  }

  if (!isValidSpaceName(requested)) {
    throw new SpaceError(400, 'SPACE_INVALID', 'El espacio indicado no es válido.');
  }

  const base = path.resolve(spacesRoot(root));
  const dir = path.resolve(base, requested);
  if (dir !== base && !dir.startsWith(base + path.sep)) {
    throw new SpaceError(400, 'SPACE_INVALID', 'El espacio indicado no es válido.');
  }

  let stat;
  try {
    stat = fs.lstatSync(dir);
  } catch {
    throw new SpaceError(404, 'SPACE_NOT_FOUND', 'El espacio indicado no existe.');
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new SpaceError(400, 'SPACE_INVALID', 'El espacio indicado no es válido.');
  }

  return { space: requested, dir };
}

function spaceFromQuery(url: URL): string | undefined {
  const raw = url.searchParams.get('space');
  if (raw === null) return undefined;
  const value = raw.trim();
  return value || undefined;
}

function isSpaceError(error: unknown): error is SpaceError {
  return error instanceof SpaceError;
}

export {
  DEFAULT_SPACE,
  SpaceError,
  isValidSpaceName,
  spacesRoot,
  listSpaces,
  resolveSpace,
  spaceFromQuery,
  isSpaceError,
};
