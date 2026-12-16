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

export interface FileSnapshot {
  path: string;
  version: string;
  content: string;
  blob?: Blob;
}

export function fileList(selected: string, files: readonly AgentFile[]) {
  return { selected, files, initial: selected || files[0]?.path || '' };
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
