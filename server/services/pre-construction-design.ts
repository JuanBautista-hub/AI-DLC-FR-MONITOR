'use strict';
export {};
// Lectura de solo lectura de los artefactos de diseño Pre-Construction del intent
// seleccionado: `<record>/inception/pre-construction/database-schema.md` y
// `ui-mockups.md`. Las rutas quedan confinadas a la carpeta canónica del intent y
// se rechazan rutas fuera de ella o symlinks; nunca se escribe en el árbol aidlc/.
const { config } = require('../infra/config');
const { isDir, listDir, readText, resolveSafe, statSafe, path } = require('../lib/fs-utils');
const aidlc = require('./aidlc');

const DESIGN_ARTIFACT_FILES = {
  'database-schema': 'database-schema.md',
  'ui-mockups': 'ui-mockups.md',
};

class PreConstructionDesignError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'PreConstructionDesignError';
    this.status = status;
    Object.setPrototypeOf(this, PreConstructionDesignError.prototype);
  }
}

function isValidIntentSlug(value) {
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value.trim());
}

function isSafeFileName(value) {
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value);
}

function findIntentDir(intentSlug, space?: unknown) {
  if (!isValidIntentSlug(intentSlug)) return null;
  const intentsDir = aidlc.intentDirs(space);
  const candidate = intentSlug.trim();
  let dirName = '';
  if (isDir(path.join(intentsDir, candidate))) {
    dirName = candidate;
  } else {
    for (const entry of listDir(intentsDir)) {
      if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name.endsWith(`-${candidate}`)) {
        dirName = entry.name;
        break;
      }
    }
    if (!dirName) {
      try {
        const meta = JSON.parse(readText(path.join(intentsDir, 'intents.json')) || '[]');
        if (Array.isArray(meta)) {
          for (const item of meta) {
            if (!item || (item.slug !== candidate && item.dirName !== candidate)) continue;
            if (typeof item.dirName === 'string' && isDir(path.join(intentsDir, item.dirName))) {
              dirName = item.dirName;
              break;
            }
          }
        }
      } catch {
        /* sin metadatos legibles */
      }
    }
  }
  if (!dirName) return null;
  const recordDir = path.join(intentsDir, dirName);
  const relFromRoot = path.relative(config.root, recordDir);
  if (!relFromRoot || relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) return null;
  const safe = resolveSafe(relFromRoot);
  if (!safe) return null;
  return safe;
}

function intentRecordDir(intentSlug, space?: unknown) {
  return findIntentDir(intentSlug, space);
}

// Resuelve una ruta confinada a `<record>/inception/pre-construction/` del intent.
// Devuelve null si el intent no existe y lanza 400 si la ruta sale de la carpeta
// canónica o atraviesa un symlink.
function resolveArtifactPath(intentSlug, fileName, space?: unknown) {
  if (!isValidIntentSlug(intentSlug)) {
    throw new PreConstructionDesignError(400, 'El intent indicado no es válido.');
  }
  if (!isSafeFileName(fileName)) {
    throw new PreConstructionDesignError(400, 'La ruta del artefacto no está permitida.');
  }
  const recordDir = findIntentDir(intentSlug, space);
  if (!recordDir) return null;
  const canonicalDir = path.resolve(recordDir, config.preConstructionArtifactsDir);
  if (canonicalDir !== recordDir && !canonicalDir.startsWith(recordDir + path.sep)) {
    throw new PreConstructionDesignError(400, 'La ruta del artefacto no está permitida.');
  }
  const full = path.resolve(canonicalDir, fileName);
  if (!full.startsWith(canonicalDir + path.sep)) {
    throw new PreConstructionDesignError(400, 'La ruta del artefacto no está permitida.');
  }
  const relFromRoot = path.relative(config.root, full);
  if (!relFromRoot || relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) {
    throw new PreConstructionDesignError(400, 'La ruta del artefacto no está permitida.');
  }
  const safe = resolveSafe(relFromRoot);
  if (!safe) {
    throw new PreConstructionDesignError(400, 'La ruta del artefacto no está permitida.');
  }
  return safe;
}

function artifactRelativePath(fileName) {
  return `${String(config.preConstructionArtifactsDir).replace(/\\/g, '/')}/${fileName}`;
}

function readArtifactAt(intentSlug, fileName, kind, space?: unknown) {
  const full = resolveArtifactPath(intentSlug, fileName, space);
  if (!full) return null;
  const base = {
    path: artifactRelativePath(fileName),
    kind,
  };
  const stat = statSafe(full);
  if (!stat || !stat.isFile()) return { ...base, exists: false, content: null };
  const content = readText(full);
  return { ...base, exists: true, content: content === null ? null : content };
}

function readDesignArtifact(intentSlug, kind, space?: unknown) {
  const fileName = DESIGN_ARTIFACT_FILES[kind];
  if (!fileName) {
    throw new PreConstructionDesignError(400, 'El tipo de artefacto indicado no es válido.');
  }
  return readArtifactAt(intentSlug, fileName, kind, space);
}

function listDesignArtifacts(intentSlug, space?: unknown) {
  const slug = typeof intentSlug === 'string' ? intentSlug.trim() : '';
  if (!isValidIntentSlug(slug)) return null;
  const recordDir = findIntentDir(slug, space);
  if (!recordDir) return null;
  const database = readArtifactAt(slug, DESIGN_ARTIFACT_FILES['database-schema'], 'database-schema', space);
  const uiMockups = readArtifactAt(slug, DESIGN_ARTIFACT_FILES['ui-mockups'], 'ui-mockups', space);
  if (!database || !uiMockups) return null;
  return { intent: slug, database, uiMockups };
}

export {
  DESIGN_ARTIFACT_FILES,
  PreConstructionDesignError,
  isValidIntentSlug,
  intentRecordDir,
  resolveArtifactPath,
  readDesignArtifact,
  listDesignArtifacts,
};
module.exports = {
  DESIGN_ARTIFACT_FILES,
  PreConstructionDesignError,
  isValidIntentSlug,
  intentRecordDir,
  resolveArtifactPath,
  readDesignArtifact,
  listDesignArtifacts,
};
