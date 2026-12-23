import type { ViewStatus } from '../../intents/models/intent-view.models';

export interface CodekbHeading {
  readonly level: number;
  readonly text: string;
  readonly id: string;
}

export interface CodekbRun {
  readonly date: string;
  readonly commit: string;
  readonly shortCommit: string;
  readonly scopeKind: string;
  readonly intent: string;
  readonly analyzedPaths: number;
  readonly shallowPaths: number;
  readonly sourcePath: string;
  readonly sourceTitle: string;
}

export interface CodekbDocument {
  readonly path: string;
  readonly name: string;
  readonly title: string;
  readonly size: number;
  readonly mtimeMs: number;
  readonly category: string;
  readonly categoryLabel: string;
  readonly order: number;
  readonly headings: readonly CodekbHeading[];
}

export interface CodekbProject {
  readonly id: string;
  readonly name: string;
  readonly documents: readonly CodekbDocument[];
  readonly run: CodekbRun | null;
  readonly updatedAt: number;
}

export interface CodekbIndex {
  readonly space: string;
  readonly projectRoot: string;
  readonly codekbRoot: string;
  readonly activeProject: string;
  readonly projects: readonly CodekbProject[];
}

export interface CodekbFile {
  readonly project: string;
  readonly path: string;
  readonly name: string;
  readonly title: string;
  readonly content: string;
  readonly size: number;
  readonly mtimeMs: number;
  readonly headings: readonly CodekbHeading[];
  readonly category: string;
  readonly categoryLabel: string;
}

export interface CodekbDocGroup {
  readonly category: string;
  readonly label: string;
  readonly order: number;
  readonly documents: readonly CodekbDocument[];
}

export interface RawCodekbHeading {
  readonly level?: number;
  readonly text?: string;
  readonly id?: string;
}

export interface RawCodekbRun {
  readonly date?: string;
  readonly commit?: string;
  readonly shortCommit?: string;
  readonly scopeKind?: string;
  readonly intent?: string;
  readonly analyzedPaths?: number;
  readonly shallowPaths?: number;
  readonly sourcePath?: string;
  readonly sourceTitle?: string;
}

export interface RawCodekbDocument {
  readonly path?: string;
  readonly name?: string;
  readonly title?: string;
  readonly size?: number;
  readonly mtimeMs?: number;
  readonly category?: string;
  readonly categoryLabel?: string;
  readonly order?: number;
  readonly headings?: ReadonlyArray<RawCodekbHeading | null> | null;
}

export interface RawCodekbProject {
  readonly id?: string;
  readonly name?: string;
  readonly documents?: ReadonlyArray<RawCodekbDocument | null> | null;
  readonly run?: RawCodekbRun | null;
  readonly updatedAt?: number;
}

export interface RawCodekbIndex {
  readonly space?: string;
  readonly projectRoot?: string;
  readonly codekbRoot?: string;
  readonly activeProject?: string;
  readonly projects?: ReadonlyArray<RawCodekbProject | null> | null;
}

export interface RawCodekbFile {
  readonly project?: string;
  readonly path?: string;
  readonly name?: string;
  readonly title?: string;
  readonly content?: string;
  readonly size?: number;
  readonly mtimeMs?: number;
  readonly headings?: ReadonlyArray<RawCodekbHeading | null> | null;
  readonly category?: string;
  readonly categoryLabel?: string;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function adaptHeadings(raw: ReadonlyArray<RawCodekbHeading | null> | null | undefined): CodekbHeading[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((heading): heading is RawCodekbHeading => Boolean(heading && text(heading.text)))
    .map((heading) => ({
      level: Math.max(1, Math.min(6, Math.round(num(heading.level) || 2))),
      text: text(heading.text),
      id: text(heading.id),
    }));
}

export function emptyCodekbIndex(): CodekbIndex {
  return { space: '', projectRoot: '', codekbRoot: '', activeProject: '', projects: [] };
}

export function adaptCodekbIndex(raw: RawCodekbIndex | null | undefined): CodekbIndex {
  const projects = Array.isArray(raw?.projects)
    ? raw.projects
        .filter((project): project is RawCodekbProject => Boolean(project && (project.id || project.name)))
        .map((project) => {
          const id = text(project.id) || text(project.name);
          const documents = Array.isArray(project.documents)
            ? project.documents
                .filter((doc): doc is RawCodekbDocument => Boolean(doc && doc.path))
                .map((doc) => ({
                  path: text(doc.path),
                  name: text(doc.name) || text(doc.path).split('/').pop() || '',
                  title: text(doc.title) || text(doc.name) || text(doc.path),
                  size: num(doc.size),
                  mtimeMs: num(doc.mtimeMs),
                  category: text(doc.category) || 'other',
                  categoryLabel: text(doc.categoryLabel) || 'Otros documentos',
                  order: num(doc.order) || 90,
                  headings: adaptHeadings(doc.headings),
                }))
            : [];
          const rawRun = project.run;
          const run = rawRun
            ? {
                date: text(rawRun.date),
                commit: text(rawRun.commit),
                shortCommit: text(rawRun.shortCommit) || text(rawRun.commit).slice(0, 7),
                scopeKind: text(rawRun.scopeKind),
                intent: text(rawRun.intent),
                analyzedPaths: num(rawRun.analyzedPaths),
                shallowPaths: num(rawRun.shallowPaths),
                sourcePath: text(rawRun.sourcePath),
                sourceTitle: text(rawRun.sourceTitle),
              }
            : null;
          return {
            id,
            name: text(project.name) || id,
            documents,
            run,
            updatedAt: num(project.updatedAt),
          };
        })
    : [];
  return {
    space: text(raw?.space) || 'default',
    projectRoot: text(raw?.projectRoot),
    codekbRoot: text(raw?.codekbRoot) || `spaces/${text(raw?.space) || 'default'}/codekb`,
    activeProject: text(raw?.activeProject),
    projects,
  };
}

export function adaptCodekbFile(
  raw: RawCodekbFile | null | undefined,
  fallbackProject = '',
  fallbackPath = '',
): CodekbFile {
  const path = text(raw?.path) || fallbackPath;
  return {
    project: text(raw?.project) || fallbackProject,
    path,
    name: text(raw?.name) || path.split('/').pop() || '',
    title: text(raw?.title) || path.split('/').pop() || 'Documento',
    content: text(raw?.content),
    size: num(raw?.size),
    mtimeMs: num(raw?.mtimeMs),
    headings: adaptHeadings(raw?.headings),
    category: text(raw?.category) || 'other',
    categoryLabel: text(raw?.categoryLabel) || 'Otros documentos',
  };
}

export function codekbIndexStatus(index: CodekbIndex): ViewStatus {
  if (index.projects.length === 0) return 'empty';
  if (index.projects.every((project) => project.documents.length === 0)) return 'empty';
  return 'success';
}

/** Agrupa los documentos por la categoría dinámica que entregue la API. */
export function groupCodekbDocuments(documents: readonly CodekbDocument[]): CodekbDocGroup[] {
  const groups = new Map<string, { category: string; label: string; order: number; documents: CodekbDocument[] }>();
  for (const doc of documents) {
    const key = `${doc.category}:${doc.categoryLabel}`;
    const current = groups.get(key) ?? {
      category: doc.category,
      label: doc.categoryLabel,
      order: doc.order,
      documents: [],
    };
    current.documents.push(doc);
    current.order = Math.min(current.order, doc.order);
    groups.set(key, current);
  }
  return [...groups.values()].sort(
    (a, b) => a.order - b.order || a.label.localeCompare(b.label) || a.category.localeCompare(b.category),
  );
}

/** Filtra por título, ruta, categoría o encabezados del documento (sin distinguir mayúsculas). */
export function filterCodekbDocuments(documents: readonly CodekbDocument[], query: string): CodekbDocument[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...documents];
  return documents.filter((doc) =>
    [doc.title, doc.name, doc.path, doc.categoryLabel, ...doc.headings.map((heading) => heading.text)].some((value) =>
      value.toLowerCase().includes(needle),
    ),
  );
}

/** Documentos relacionados: primero los de la misma categoría y luego el resto. */
export function relatedCodekbDocuments(
  documents: readonly CodekbDocument[],
  currentPath: string,
  limit = 3,
): CodekbDocument[] {
  const current = documents.find((doc) => doc.path === currentPath);
  const others = documents.filter((doc) => doc.path !== currentPath);
  return [...others]
    .sort((a, b) => {
      const aSame = current && a.category === current.category ? 0 : 1;
      const bSame = current && b.category === current.category ? 0 : 1;
      return aSame - bSame || a.order - b.order || a.title.localeCompare(b.title);
    })
    .slice(0, Math.max(0, limit));
}

export function formatCodekbDate(value: string | number | null | undefined): string {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    try {
      return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
        .format(new Date(value))
        .replace('.', '');
    } catch {
      return '';
    }
  }
  const raw = text(value).trim();
  if (!raw) return '';
  const dateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateOnly) {
    try {
      return new Intl.DateTimeFormat('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
        .format(new Date(Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))))
        .replace('.', '');
    } catch {
      return raw;
    }
  }
  return raw;
}

export function formatCodekbSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function scopeKindLabel(kind: string): string {
  const value = kind.trim().toLowerCase();
  if (!value) return 'Sin alcance';
  if (value === 'partial') return 'Parcial';
  if (value === 'full' || value === 'complete' || value === 'completed') return 'Completo';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function codekbCategoryIcon(category: string): string {
  const icons: Readonly<Record<string, string>> = {
    vision: 'fa-solid fa-lightbulb',
    architecture: 'fa-solid fa-sitemap',
    platform: 'fa-solid fa-cubes',
    api: 'fa-solid fa-code',
    activity: 'fa-solid fa-clock-rotate-left',
    other: 'fa-solid fa-file-lines',
  };
  return icons[category] ?? icons['other'];
}
