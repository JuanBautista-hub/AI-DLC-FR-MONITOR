'use strict';
export {};
// Utilidades de sistema de archivos (lectura tolerante a errores y rutas seguras).
const fs = require('fs');
const path = require('path');
const os = require('os');
const { config } = require('../infra/config');

const readText = (p) => {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return null;
  }
};
const readBuffer = (p) => {
  try {
    return fs.readFileSync(p);
  } catch {
    return null;
  }
};
const isDir = (p) => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};
const isFile = (p) => {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
};
const statSafe = (p) => {
  try {
    return fs.statSync(p);
  } catch {
    return null;
  }
};
const listDir = (p) => {
  try {
    return fs.readdirSync(p, { withFileTypes: true });
  } catch {
    return [];
  }
};

function countFiles(dir) {
  let n = 0;
  for (const e of listDir(dir)) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    n += e.isDirectory() ? countFiles(p) : 1;
  }
  return n;
}

function collectFiles(dir, out) {
  for (const e of listDir(dir)) {
    if (e.name.startsWith('.') || e.name.endsWith('.viewer-tmp')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) collectFiles(p, out);
    else out.push(p);
  }
}

// Resuelve una ruta relativa a la raíz AI-DLC; rechaza salir de ella y segmentos ocultos.
function resolveSafe(rel) {
  const base = config.root;
  const full = path.resolve(base, rel || '');
  if (full !== base && !full.startsWith(base + path.sep)) return null;
  const segs = path.relative(base, full).split(path.sep).filter(Boolean);
  if (segs.some((s) => s.startsWith('.'))) return null;
  try {
    // No seguir enlaces en rutas controladas por el cliente.
    let current = base;
    for (const segment of segs) {
      current = path.join(current, segment);
      try {
        if (fs.lstatSync(current).isSymbolicLink()) return null;
      } catch (error) {
        if (error.code === 'ENOENT') break;
        return null;
      }
    }
  } catch {
    return null;
  }
  return full;
}

function expandPath(p) {
  if (!p) return config.projectRoot;
  if (p === '~') return os.homedir();
  if (p.startsWith('~/') || p.startsWith('~\\')) return path.join(os.homedir(), p.slice(2));
  return path.resolve(p);
}

export {
  readText,
  readBuffer,
  isDir,
  isFile,
  statSafe,
  listDir,
  countFiles,
  collectFiles,
  resolveSafe,
  expandPath,
  fs,
  path,
};
module.exports = {
  readText,
  readBuffer,
  isDir,
  isFile,
  statSafe,
  listDir,
  countFiles,
  collectFiles,
  resolveSafe,
  expandPath,
  fs,
  path,
};
