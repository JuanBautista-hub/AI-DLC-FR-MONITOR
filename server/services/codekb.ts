'use strict';
export {};
// CodeKB: descubrimiento dinámico de proyectos y documentos Markdown del espacio activo.
const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../infra/config');
const { readText, listDir, statSafe, resolveSafe } = require('../lib/fs-utils');
const { spaceDir } = require('./aidlc');

const MAX_DEPTH = 6;
const MAX_DOCS_PER_PROJECT = 500;

const CATEGORY_RULES = [
  { test: /business[-_ ]?overview/i, category: 'vision', label: 'Visión', order: 10, rank: 0 },
  { test: /^architecture/i, category: 'architecture', label: 'Arquitectura', order: 20, rank: 0 },
  { test: /code[-_ ]?structure/i, category: 'architecture', label: 'Arquitectura', order: 20, rank: 1 },
  { test: /component[-_ ]?inventory/i, category: 'architecture', label: 'Arquitectura', order: 20, rank: 2 },
  { test: /^dependenc/i, category: 'platform', label: 'Plataforma', order: 30, rank: 0 },
  { test: /technology[-_ ]?stack/i, category: 'platform', label: 'Plataforma', order: 30, rank: 1 },
  { test: /api[-_ ]?documentation/i, category: 'api', label: 'API y calidad', order: 40, rank: 0 },
  { test: /code[-_ ]?quality/i, category: 'api', label: 'API y calidad', order: 40, rank: 1 },
  { test: /timestamp|reverse[-_ ]?engineering/i, category: 'activity', label: 'Actividad', order: 50, rank: 0 },
];

function prettyTitle(value) {
  const text = String(value || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

function slugifyHeading(text) {
  const base = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base.length > 0 ? base : 'seccion';
}

function cleanHeadingText(raw) {
  return String(raw || '')
    .replace(/\s+#+\s*$/, '')
    .replace(/[*_`]/g, '')
    .trim();
}

function extractHeadings(markdown) {
  const headings = [];
  const seenByBase = new Map();
  let inFence = false;
  for (const line of String(markdown || '')
    .replace(/\r\n/g, '\n')
    .split('\n')) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(/^(#{1,4})\s+(.+)$/);
    if (!match) continue;
    const text = cleanHeadingText(match[2]);
    if (!text) continue;
    const base = slugifyHeading(text);
    const seen = seenByBase.get(base) ?? 0;
    seenByBase.set(base, seen + 1);
    headings.push({ level: match[1].length, text, id: seen === 0 ? base : `${base}-${seen}` });
  }
  return headings;
}

function firstHeading(markdown) {
  const match = String(markdown || '')
    .replace(/\r\n/g, '\n')
    .match(/^#\s+(.+)$/m);
  return match ? cleanHeadingText(match[1]) : '';
}

function classify(relativePath) {
  const base = path
    .basename(relativePath)
    .toLowerCase()
    .replace(/\.(md|markdown)$/i, '');
  const match = CATEGORY_RULES.find((rule) => rule.test.test(base));
  if (match) return match;
  return { category: 'other', label: 'Otros documentos', order: 90, rank: 50 };
}

function lstatSafe(target) {
  try {
    return fs.lstatSync(target);
  } catch {
    return null;
  }
}

function scanMarkdownFiles(currentDir, prefix, depth, out) {
  if (depth > MAX_DEPTH || out.length >= MAX_DOCS_PER_PROJECT) return;
  const entries = listDir(currentDir).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (out.length >= MAX_DOCS_PER_PROJECT) return;
    if (entry.name.startsWith('.') || entry.name.endsWith('.viewer-tmp')) continue;
    const full = path.join(currentDir, entry.name);
    const stat = lstatSafe(full);
    if (!stat || stat.isSymbolicLink()) continue;
    if (stat.isDirectory()) {
      scanMarkdownFiles(full, `${prefix}${entry.name}/`, depth + 1, out);
    } else if (stat.isFile() && /\.(md|markdown)$/i.test(entry.name) && stat.size <= config.maxFile) {
      out.push({
        full,
        rel: `${prefix}${entry.name}`,
        size: stat.size,
        mtimeMs: stat.mtimeMs,
      });
    }
  }
}

function parseScopeCounts(markdown) {
  const text = String(markdown || '').replace(/\r\n/g, '\n');
  const blocks = [...text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((match) => match[1]);
  const yaml = blocks.find((block) => /\banalyzed:\s*(?:\n|$)/.test(block) || /\bshallow:\s*(?:\n|$)/.test(block));
  const counts = { analyzedPaths: 0, analyzedTotal: 0, shallowPaths: 0 };
  if (!yaml) return counts;
  let section = '';
  let sub = '';
  for (const line of yaml.split('\n')) {
    if (/^analyzed:\s*$/.test(line)) {
      section = 'analyzed';
      sub = '';
      continue;
    }
    if (/^shallow:\s*$/.test(line)) {
      section = 'shallow';
      sub = '';
      continue;
    }
    if (/^\S/.test(line)) {
      section = '';
      sub = '';
      continue;
    }
    if (!section) continue;
    const subMatch = line.match(/^\s+([A-Za-z0-9_-]+):\s*$/);
    if (subMatch) {
      sub = subMatch[1].toLowerCase();
      continue;
    }
    if (/^\s+-\s+/.test(line)) {
      if (section === 'analyzed') {
        counts.analyzedTotal += 1;
        if (sub === 'paths' || !sub) counts.analyzedPaths += 1;
      } else if (section === 'shallow' && (sub === 'paths' || !sub)) {
        counts.shallowPaths += 1;
      }
    }
  }
  if (counts.analyzedPaths === 0) counts.analyzedPaths = counts.analyzedTotal;
  return counts;
}

function parseRunMeta(markdown) {
  const text = String(markdown || '').replace(/\r\n/g, '\n');
  const date = (text.match(/^[-*]\s*Date:\s*(.+)$/im) || [])[1];
  const commit = (text.match(/^[-*]\s*Commit:\s*(.+)$/im) || [])[1];
  const scopeKind = (text.match(/^\s*kind:\s*(.+)$/m) || [])[1];
  const intent = (text.match(/^\s*intent:\s*(.+)$/m) || [])[1];
  const counts = parseScopeCounts(text);
  const run = {
    date: date ? date.trim() : '',
    commit: commit ? commit.trim() : '',
    scopeKind: scopeKind ? scopeKind.trim() : '',
    intent: intent ? intent.trim() : '',
    analyzedPaths: counts.analyzedPaths,
    shallowPaths: counts.shallowPaths,
  };
  if (!run.date && !run.commit && !run.scopeKind && run.analyzedPaths === 0 && run.shallowPaths === 0) return null;
  return run;
}

function isTimestampDocument(doc, content) {
  if (/timestamp|reverse[-_ ]?engineering/i.test(doc.rel)) return true;
  if (/^#\s+Reverse Engineering Timestamp/im.test(content || '')) return true;
  return /^##\s+Run Record\b/m.test(content || '');
}

function buildProject(id, name, files) {
  const documents = [];
  let timestampCandidate = null;
  for (const file of files) {
    if (file.rel.split('/').some((segment) => segment.startsWith('.') || segment === '..')) continue;
    const content = readText(file.full);
    if (content === null) continue;
    const headings = extractHeadings(content);
    const title = firstHeading(content) || prettyTitle(path.basename(file.rel));
    const meta = classify(file.rel);
    const document = {
      path: file.rel,
      name: path.basename(file.rel),
      title,
      size: file.size,
      mtimeMs: file.mtimeMs,
      category: meta.category,
      categoryLabel: meta.label,
      order: meta.order,
      rank: meta.rank,
      headings,
    };
    documents.push(document);
    if (!timestampCandidate && isTimestampDocument(document, content)) {
      timestampCandidate = { document, meta: parseRunMeta(content) };
    }
  }
  documents.sort(
    (a, b) => a.order - b.order || a.rank - b.rank || a.title.localeCompare(b.title) || a.path.localeCompare(b.path),
  );
  let run = null;
  if (timestampCandidate) {
    const parsed = timestampCandidate.meta || {};
    run = {
      date: parsed.date || '',
      commit: parsed.commit || '',
      shortCommit: parsed.commit ? parsed.commit.slice(0, 7) : '',
      scopeKind: parsed.scopeKind || '',
      intent: parsed.intent || '',
      analyzedPaths: parsed.analyzedPaths || 0,
      shallowPaths: parsed.shallowPaths || 0,
      sourcePath: timestampCandidate.document.path,
      sourceTitle: timestampCandidate.document.title,
    };
  }
  const updatedAt = documents.reduce((latest, doc) => Math.max(latest, doc.mtimeMs || 0), 0);
  return {
    id,
    name,
    documents: documents.map(({ rank, ...doc }) => doc),
    run,
    updatedAt,
  };
}

function listCodekb(space?: unknown) {
  const { space: selectedSpace, dir } = spaceDir(space);
  const codekbPath = path.join(dir, 'codekb');
  const projects = [];
  const rootFiles = [];

  for (const entry of listDir(codekbPath).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(codekbPath, entry.name);
    const stat = lstatSafe(full);
    if (!stat || stat.isSymbolicLink()) continue;
    if (stat.isDirectory()) {
      const files = [];
      scanMarkdownFiles(full, '', 0, files);
      if (files.length > 0) projects.push(buildProject(entry.name, entry.name, files));
    } else if (stat.isFile() && /\.(md|markdown)$/i.test(entry.name) && stat.size <= config.maxFile) {
      rootFiles.push({ full, rel: entry.name, size: stat.size, mtimeMs: stat.mtimeMs });
    }
  }

  if (rootFiles.length > 0) {
    const name = path.basename(path.resolve(config.projectRoot || '')) || 'General';
    projects.push(buildProject('@root', name, rootFiles));
  }

  projects.sort((a, b) => a.name.localeCompare(b.name));
  const projectName = path.basename(path.resolve(config.projectRoot || '')).toLowerCase();
  const active =
    projects.find(
      (project) => project.id.toLowerCase() === projectName || project.name.toLowerCase() === projectName,
    ) || projects[0];
  return {
    space: selectedSpace,
    projectRoot: config.projectRoot,
    codekbRoot: `spaces/${selectedSpace}/codekb`,
    activeProject: active ? active.id : '',
    projects,
  };
}

function readCodekbFile(projectId, relativePath, space?: unknown) {
  const { dir } = spaceDir(space);
  const codekbPath = path.resolve(dir, 'codekb');
  const id = String(projectId || '').trim();
  if (!id) return { ok: false, status: 400, detail: 'Falta indicar el proyecto del CodeKB.' };
  let baseDir;
  if (id === '@root') {
    baseDir = codekbPath;
  } else {
    if (!/^[\w.-]+$/.test(id) || id === '.' || id === '..') {
      return { ok: false, status: 400, detail: 'El proyecto indicado no es válido.' };
    }
    baseDir = path.resolve(codekbPath, id);
    if (baseDir !== codekbPath && !baseDir.startsWith(codekbPath + path.sep)) {
      return { ok: false, status: 400, detail: 'El proyecto indicado no es válido.' };
    }
  }
  const rel = String(relativePath || '')
    .replace(/\\/g, '/')
    .trim();
  if (!rel || rel.startsWith('/') || rel.includes('\u0000')) {
    return { ok: false, status: 400, detail: 'La ruta del documento no es válida.' };
  }
  const segments = rel.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..' || segment.startsWith('.'))) {
    return { ok: false, status: 400, detail: 'La ruta del documento no es válida.' };
  }
  if (!/\.(md|markdown)$/i.test(rel)) {
    return { ok: false, status: 400, detail: 'Solo se pueden leer documentos Markdown del CodeKB.' };
  }
  const full = path.resolve(baseDir, ...segments);
  if (full !== baseDir && !full.startsWith(baseDir + path.sep)) {
    return { ok: false, status: 400, detail: 'La ruta del documento no es válida.' };
  }
  const relativeFromRoot = path.relative(config.root, full).split(path.sep).join('/');
  const safe = resolveSafe(relativeFromRoot);
  if (!safe) return { ok: false, status: 400, detail: 'La ruta del documento no es válida.' };
  const stat = statSafe(safe);
  if (!stat || !stat.isFile()) return { ok: false, status: 404, detail: 'El documento no existe.' };
  if (stat.size > config.maxFile) return { ok: false, status: 400, detail: 'El documento excede el tamaño máximo.' };
  const content = readText(safe);
  if (content === null) return { ok: false, status: 404, detail: 'El documento no se pudo leer.' };
  const headings = extractHeadings(content);
  const title = firstHeading(content) || prettyTitle(path.basename(rel));
  const meta = classify(rel);
  return {
    ok: true,
    file: {
      project: id,
      space: spaceDir(space).space,
      path: segments.join('/'),
      name: path.basename(rel),
      title,
      content,
      size: stat.size,
      mtimeMs: stat.mtimeMs,
      headings,
      category: meta.category,
      categoryLabel: meta.label,
    },
  };
}

export { listCodekb, readCodekbFile, parseRunMeta, parseScopeCounts, extractHeadings, classify };
module.exports = {
  listCodekb,
  readCodekbFile,
  parseRunMeta,
  parseScopeCounts,
  extractHeadings,
  classify,
};
