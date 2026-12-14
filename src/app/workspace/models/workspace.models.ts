/** Modelo de encabezado del workspace (US1.1). */
export interface Section {
  id: string;
  title: string;
  /** Nivel H1–H6 (1–6). */
  level: number;
  /** Línea 1-based en el documento. */
  line: number;
}

/** Marca `INVARIANT` derivada del Markdown visible, sin persistencia. */
export interface Invariant {
  id: string;
  text: string;
  line: number;
  endLine: number;
  valid: boolean;
  reason: string | null;
}

/** Tarea Markdown (`- [ ]`, `- [x]` o `- [X]`) derivada del contenido. */
export interface TaskItem {
  id: string;
  text: string;
  checked: boolean;
  line: number;
}

/** Resultado efímero de un recorrido del documento actual. */
export interface ArtifactAnalysis {
  contentRevision: string;
  sections: Section[];
  invariants: Invariant[];
  invariantCount: number;
  tasks: TaskItem[];
}

/** Estado independiente de los filtros rápidos del panel. */
export interface FilterSelection {
  pendingTasks: boolean;
  invariants: boolean;
}

/** Borrador efímero por ruta, descartado al terminar la sesión. */
export interface Draft {
  path: string;
  content: string;
  baseMtime: number;
  error: string | null;
}

export { slugifyHeading } from '../../document/models/document-view.models';
