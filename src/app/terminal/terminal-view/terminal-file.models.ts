/** Decisiones de navegación cuando hay una edición local. */
export type TransitionAction = 'continue' | 'save' | 'discard' | 'reload' | 'save-copy' | 'cancel';

export function allowedTransitionActions(dirty: boolean, changedOnDisk: boolean): readonly TransitionAction[] {
  if (!dirty) return ['continue'];
  return changedOnDisk ? ['reload', 'save-copy', 'cancel'] : ['save', 'discard', 'cancel'];
}

export interface AgentFile {
  readonly path: string;
  readonly editedAt: number;
}

export interface IntentFileLocation {
  readonly intent: string;
  readonly phase: string;
  readonly stage: string;
  readonly unit: string;
  readonly bolt: string;
}

export interface FileSnapshot {
  path: string;
  version: string;
  content: string;
  blob?: Blob;
  location?: IntentFileLocation | null;
}

export function fileList(selected: string, files: readonly AgentFile[]) {
  return { selected, files, initial: selected || files[0]?.path || '' };
}

export class FileTabs {
  paths: string[] = [];
  active = '';

  open(path: string): void {
    if (!path) return;
    if (!this.paths.includes(path)) this.paths = [...this.paths, path];
    this.active = path;
  }

  close(path: string): void {
    const index = this.paths.indexOf(path);
    if (index < 0) return;
    this.paths = this.paths.filter((item) => item !== path);
    if (this.active === path) this.active = this.paths[Math.min(index, this.paths.length - 1)] || '';
  }
}

export class FileEditor {
  current: FileSnapshot | null = null;
  text = '';
  error = '';
  busy = false;
  editing = false;
  next = '';
  choices: readonly TransitionAction[] = [];
  get dirty() {
    return !!this.current && this.text !== this.current.content;
  }
  get actions() {
    return this.current ? ['view', 'edit', 'save', 'reload', 'discard', 'copy', 'summarize', 'ask'] : [];
  }
  load(file: FileSnapshot) {
    this.current = file;
    this.text = file.content;
    this.editing = false;
    this.cancel();
  }
  check(next: string, version: string) {
    this.next = next;
    this.choices = allowedTransitionActions(this.dirty, version !== this.current?.version);
  }
  cancel() {
    this.next = '';
    this.choices = [];
    this.error = '';
  }
  async run(operation: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      await operation();
    } catch (failure) {
      const e = failure as { error?: { detail?: string }; message?: string };
      this.error = e.error?.detail || e.message || 'No se pudo realizar la operación.';
    } finally {
      this.busy = false;
    }
  }
}

/** Acepta únicamente eventos de edición atribuidos por la integración del agente. */
export function recordAgentEdit(files: readonly AgentFile[], path: string, editedAt: number): readonly AgentFile[] {
  if (!path.trim()) return files;
  return [...files.filter((file) => file.path !== path), { path, editedAt }].sort((a, b) => b.editedAt - a.editedAt);
}

export const DRAFT_STORAGE_KEY = 'aidlc-viewer:unsaved-draft';

export interface StoredDraft {
  readonly project: string;
  readonly path: string;
  readonly content: string;
  readonly baseContent: string;
  readonly version: string;
}

/** Crea una copia local recuperable solo cuando hay cambios sin guardar. */
export function createStoredDraft(project: string, file: FileSnapshot, text: string): StoredDraft | null {
  if (!project || text === file.content) return null;
  return { project, path: file.path, content: text, baseContent: file.content, version: file.version };
}

export function parseStoredDraft(raw: string | null | undefined): StoredDraft | null {
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw) as Partial<StoredDraft>;
    if (
      typeof draft?.project !== 'string' ||
      typeof draft.path !== 'string' ||
      typeof draft.content !== 'string' ||
      typeof draft.baseContent !== 'string' ||
      typeof draft.version !== 'string' ||
      !draft.project ||
      !draft.path
    )
      return null;
    return {
      project: draft.project,
      path: draft.path,
      content: draft.content,
      baseContent: draft.baseContent,
      version: draft.version,
    };
  } catch {
    return null;
  }
}
